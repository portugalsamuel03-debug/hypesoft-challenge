using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using Hypesoft.Application.DTOs;

namespace Hypesoft.API.IntegrationTests;

// Age é emitido pelo Output Cache em um hit real. Testamos HTTP + Mongo para
// provar que o cache existe, preserva autorização e não esconde alterações.
[Collection("Integration")]
public class CatalogCacheTests(CustomWebApplicationFactory factory)
{
    private readonly HttpClient _client = factory.CreateClient();

    [Theory]
    [InlineData("/api/products")]
    [InlineData("/api/products/low-stock")]
    [InlineData("/api/categories")]
    [InlineData("/api/dashboard/summary")]
    public async Task CachedRead_RequiresAuthentication_AndKeepsRequestHeadersFresh(string url)
    {
        _client.AuthenticateAs("Admin");
        var first = await _client.GetAsync(url);
        first.EnsureSuccessStatusCode();

        _client.AuthenticateAs("User");
        _client.DefaultRequestHeaders.Add("X-Correlation-Id", "second-request");
        var hit = await _client.GetAsync(url);
        hit.Headers.Age.Should().NotBeNull("a segunda leitura deve vir do cache");
        hit.Headers.CacheControl!.NoStore.Should().BeTrue();
        hit.Headers.CacheControl.Private.Should().BeTrue();
        hit.Headers.GetValues("X-Correlation-Id").Should().ContainSingle().Which.Should().Be("second-request");
        (await hit.Content.ReadAsStringAsync()).Should().Be(await first.Content.ReadAsStringAsync());

        _client.DefaultRequestHeaders.Authorization = null;
        var anonymous = await _client.GetAsync(url);
        anonymous.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        anonymous.Headers.Age.Should().BeNull();
    }

    [Fact]
    public async Task ProductCache_SeparatesSearchPaginationAndCategory()
    {
        _client.AuthenticateAs("User");
        var first = await _client.GetFromJsonAsync<PagedResultDto<ProductDto>>("/api/products?page=1&pageSize=1");
        var second = await _client.GetFromJsonAsync<PagedResultDto<ProductDto>>("/api/products?page=2&pageSize=1");
        first!.Items.Should().ContainSingle();
        second!.Items.Should().ContainSingle().Which.Id.Should().NotBe(first.Items[0].Id);

        var missing = await _client.GetFromJsonAsync<PagedResultDto<ProductDto>>(
            $"/api/products?page=1&pageSize=1&search={Guid.NewGuid():N}");
        missing!.Items.Should().BeEmpty();
        var category = await _client.GetFromJsonAsync<PagedResultDto<ProductDto>>(
            "/api/products?page=1&pageSize=1&categoryId=000000000000000000000000");
        category!.Items.Should().BeEmpty();

        var pageSize = await _client.GetFromJsonAsync<PagedResultDto<ProductDto>>("/api/products?page=1&pageSize=2");
        pageSize!.Items.Should().HaveCount(2);
        (await _client.GetAsync("/api/products?page=1&pageSize=1")).Headers.Age.Should().NotBeNull();
    }

    [Fact]
    public async Task Cache_DoesNotReuseCorsHeadersAcrossOrigins()
    {
        _client.AuthenticateAs("User");
        _client.DefaultRequestHeaders.Add("Origin", "http://localhost:3000");
        await _client.GetAsync("/api/categories");
        var allowed = await _client.GetAsync("/api/categories");
        allowed.Headers.Age.Should().NotBeNull();
        allowed.Headers.GetValues("Access-Control-Allow-Origin").Should().ContainSingle().Which.Should().Be("http://localhost:3000");

        _client.DefaultRequestHeaders.Remove("Origin");
        _client.DefaultRequestHeaders.Add("Origin", "http://untrusted.example");
        var denied = await _client.GetAsync("/api/categories");
        denied.Headers.Contains("Access-Control-Allow-Origin").Should().BeFalse();
    }

    [Fact]
    public async Task ProductWrites_InvalidateListsLowStockAndDashboardImmediately()
    {
        _client.AuthenticateAs("Admin");
        var categories = await _client.GetFromJsonAsync<List<CategoryDto>>("/api/categories");
        var categoryId = categories![0].Id;
        var before = await _client.GetFromJsonAsync<DashboardSummaryDto>("/api/dashboard/summary");
        await WarmCatalogAsync();

        var created = await _client.PostAsJsonAsync("/api/products", new
        {
            name = $"Cache {Guid.NewGuid():N}", price = 10, categoryId, stockQuantity = 2,
        });
        created.StatusCode.Should().Be(HttpStatusCode.Created);
        var product = (await created.Content.ReadFromJsonAsync<ProductDto>())!;
        await AssertFreshCatalogAsync();
        var summary = await _client.GetFromJsonAsync<DashboardSummaryDto>("/api/dashboard/summary");
        summary!.TotalProducts.Should().Be(before!.TotalProducts + 1);
        summary.TotalStockValue.Should().Be(before.TotalStockValue + 20);
        summary.LowStockProducts.Should().Contain(p => p.Id == product.Id);

        var updated = await _client.PutAsJsonAsync($"/api/products/{product.Id}", new
        {
            name = product.Name + " updated", price = 20, categoryId,
        });
        updated.EnsureSuccessStatusCode();
        await AssertFreshCatalogAsync();
        summary = await _client.GetFromJsonAsync<DashboardSummaryDto>("/api/dashboard/summary");
        summary!.TotalStockValue.Should().Be(before.TotalStockValue + 40);
        summary.LowStockProducts.Should().Contain(p => p.Id == product.Id && p.Name == product.Name + " updated");

        (await _client.PatchAsJsonAsync($"/api/products/{product.Id}/stock", new { quantity = 10 })).EnsureSuccessStatusCode();
        await AssertFreshCatalogAsync();
        summary = await _client.GetFromJsonAsync<DashboardSummaryDto>("/api/dashboard/summary");
        summary!.TotalStockValue.Should().Be(before.TotalStockValue + 200);
        summary.LowStockProducts.Should().NotContain(p => p.Id == product.Id);

        (await _client.DeleteAsync($"/api/products/{product.Id}")).StatusCode.Should().Be(HttpStatusCode.NoContent);
        await AssertFreshCatalogAsync();
        summary = await _client.GetFromJsonAsync<DashboardSummaryDto>("/api/dashboard/summary");
        summary!.TotalProducts.Should().Be(before.TotalProducts);
        summary.TotalStockValue.Should().Be(before.TotalStockValue);
    }

    [Fact]
    public async Task CategoryWrites_InvalidateCatalog_AndFailedWritesKeepCache()
    {
        _client.AuthenticateAs("Admin");
        await WarmCatalogAsync();
        var name = $"Cache category {Guid.NewGuid():N}";
        var created = await _client.PostAsJsonAsync("/api/categories", new { name });
        created.StatusCode.Should().Be(HttpStatusCode.Created);
        var category = (await created.Content.ReadFromJsonAsync<CategoryDto>())!;
        await AssertFreshCatalogAsync();
        var categories = await _client.GetFromJsonAsync<List<CategoryDto>>("/api/categories");
        categories.Should().Contain(c => c.Id == category.Id);

        var productResponse = await _client.PostAsJsonAsync("/api/products", new
        {
            name = "Category cache product", price = 1, categoryId = category.Id, stockQuantity = 1,
        });
        productResponse.EnsureSuccessStatusCode();
        var product = (await productResponse.Content.ReadFromJsonAsync<ProductDto>())!;
        await WarmCatalogAsync();
        (await _client.PutAsJsonAsync($"/api/categories/{category.Id}", new { name = name + " renamed" })).EnsureSuccessStatusCode();
        await AssertFreshCatalogAsync();
        var summary = await _client.GetFromJsonAsync<DashboardSummaryDto>("/api/dashboard/summary");
        summary!.ProductsByCategory.Should().Contain(c => c.CategoryId == category.Id && c.CategoryName == name + " renamed");
        summary.LowStockProducts.Should().Contain(p => p.Id == product.Id && p.CategoryName == name + " renamed");

        (await _client.DeleteAsync($"/api/categories/{category.Id}")).StatusCode.Should().Be(HttpStatusCode.Conflict);
        (await _client.GetAsync("/api/categories")).Headers.Age.Should().NotBeNull();

        (await _client.DeleteAsync($"/api/products/{product.Id}")).EnsureSuccessStatusCode();
        await WarmCatalogAsync();
        (await _client.DeleteAsync($"/api/categories/{category.Id}")).StatusCode.Should().Be(HttpStatusCode.NoContent);
        await AssertFreshCatalogAsync();
        categories = await _client.GetFromJsonAsync<List<CategoryDto>>("/api/categories");
        categories.Should().NotContain(c => c.Id == category.Id);
    }

    private static readonly string[] CatalogUrls =
        ["/api/products", "/api/products/low-stock", "/api/categories", "/api/dashboard/summary"];

    private async Task WarmCatalogAsync()
    {
        foreach (var url in CatalogUrls)
            (await _client.GetAsync(url)).EnsureSuccessStatusCode();
    }

    private async Task AssertFreshCatalogAsync()
    {
        foreach (var url in CatalogUrls)
        {
            var fresh = await _client.GetAsync(url);
            fresh.EnsureSuccessStatusCode();
            fresh.Headers.Age.Should().BeNull($"{url} deve ser recalculado após uma escrita");
            (await _client.GetAsync(url)).Headers.Age.Should().NotBeNull();
        }
    }
}
