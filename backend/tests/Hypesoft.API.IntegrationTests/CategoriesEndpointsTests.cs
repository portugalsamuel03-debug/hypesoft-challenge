using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using Hypesoft.Application.DTOs;

namespace Hypesoft.API.IntegrationTests;

[Collection("Integration")]
public class CategoriesEndpointsTests(CustomWebApplicationFactory factory)
{
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task GetCategories_AsAnyAuthenticatedRole_ReturnsOk()
    {
        _client.AuthenticateAs("User");

        var response = await _client.GetAsync("/api/categories");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task CreateCategory_WithDuplicateName_ReturnsBadRequest()
    {
        _client.AuthenticateAs("Admin");
        await _client.PostAsJsonAsync("/api/categories", new { name = "Categoria Duplicada" });

        var response = await _client.PostAsJsonAsync("/api/categories", new { name = "Categoria Duplicada" });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task DeleteCategory_WithProductsAssociated_ReturnsConflict()
    {
        _client.AuthenticateAs("Admin");
        var category = await (await _client.PostAsJsonAsync("/api/categories", new { name = "Categoria Em Uso" }))
            .Content.ReadFromJsonAsync<CategoryDto>();
        await _client.PostAsJsonAsync("/api/products", new
        {
            name = "Produto Vinculado",
            price = 10m,
            categoryId = category!.Id,
            stockQuantity = 1,
        });

        var response = await _client.DeleteAsync($"/api/categories/{category.Id}");

        response.StatusCode.Should().Be(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task DeleteCategory_WithoutProducts_ReturnsNoContent()
    {
        _client.AuthenticateAs("Admin");
        var category = await (await _client.PostAsJsonAsync("/api/categories", new { name = "Categoria Vazia Para Excluir" }))
            .Content.ReadFromJsonAsync<CategoryDto>();

        var response = await _client.DeleteAsync($"/api/categories/{category!.Id}");

        response.StatusCode.Should().Be(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task GetCategoryById_ExistingCategory_ReturnsOk()
    {
        _client.AuthenticateAs("User");
        var categories = await _client.GetFromJsonAsync<List<CategoryDto>>("/api/categories");
        var seeded = categories!.First();

        var response = await _client.GetAsync($"/api/categories/{seeded.Id}");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var body = await response.Content.ReadFromJsonAsync<CategoryDto>();
        body!.Id.Should().Be(seeded.Id);
        body.Name.Should().Be(seeded.Name);
    }

    [Fact]
    public async Task GetCategoryById_UnknownId_ReturnsNotFound()
    {
        _client.AuthenticateAs("User");

        var response = await _client.GetAsync("/api/categories/000000000000000000000000");

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }
}
