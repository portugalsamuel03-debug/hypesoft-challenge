using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using Hypesoft.Application.DTOs;

namespace Hypesoft.API.IntegrationTests;

// Exercita a stack real: Controller -> MediatR -> Handler -> Repositório ->
// Mongo (em container). Só a autenticação é fake (TestAuthHandler) — ver
// CustomWebApplicationFactory para o porquê.
[Collection("Integration")]
public class ProductsEndpointsTests(CustomWebApplicationFactory factory)
{
    private readonly HttpClient _client = factory.CreateClient();

    private async Task<string> GetSeededCategoryIdAsync()
    {
        _client.AuthenticateAs("User");
        var categories = await _client.GetFromJsonAsync<List<CategoryDto>>("/api/categories");
        return categories!.First().Id;
    }

    [Fact]
    public async Task GetProducts_WithoutToken_ReturnsUnauthorized()
    {
        _client.DefaultRequestHeaders.Authorization = null;

        var response = await _client.GetAsync("/api/products");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task GetProducts_AsUser_ReturnsOk()
    {
        _client.AuthenticateAs("User");

        var response = await _client.GetAsync("/api/products");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var body = await response.Content.ReadFromJsonAsync<PagedResultDto<ProductDto>>();
        body!.Items.Should().NotBeNull();
    }

    [Fact]
    public async Task CreateProduct_AsUser_ReturnsForbidden()
    {
        var categoryId = await GetSeededCategoryIdAsync();
        _client.AuthenticateAs("User");

        var response = await _client.PostAsJsonAsync("/api/products", new
        {
            name = "Produto Teste",
            price = 10m,
            categoryId,
            stockQuantity = 5,
        });

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task CreateProduct_AsManager_ReturnsCreated()
    {
        var categoryId = await GetSeededCategoryIdAsync();
        _client.AuthenticateAs("Manager");

        var response = await _client.PostAsJsonAsync("/api/products", new
        {
            name = "Produto Criado No Teste",
            price = 42.5m,
            categoryId,
            stockQuantity = 3,
        });

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var product = await response.Content.ReadFromJsonAsync<ProductDto>();
        product!.Name.Should().Be("Produto Criado No Teste");
        product.IsLowStock.Should().BeTrue();
    }

    [Fact]
    public async Task CreateProduct_WithUnknownCategory_ReturnsBadRequest()
    {
        _client.AuthenticateAs("Admin");

        var response = await _client.PostAsJsonAsync("/api/products", new
        {
            name = "Produto Sem Categoria Valida",
            price = 10m,
            categoryId = "000000000000000000000000",
            stockQuantity = 1,
        });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task DeleteProduct_AsManager_ReturnsForbidden_ButAsAdmin_ReturnsNoContent()
    {
        var categoryId = await GetSeededCategoryIdAsync();
        _client.AuthenticateAs("Admin");
        var created = await _client.PostAsJsonAsync("/api/products", new
        {
            name = "Produto Para Excluir",
            price = 5m,
            categoryId,
            stockQuantity = 1,
        });
        var product = await created.Content.ReadFromJsonAsync<ProductDto>();

        _client.AuthenticateAs("Manager");
        var forbidden = await _client.DeleteAsync($"/api/products/{product!.Id}");
        forbidden.StatusCode.Should().Be(HttpStatusCode.Forbidden);

        _client.AuthenticateAs("Admin");
        var noContent = await _client.DeleteAsync($"/api/products/{product.Id}");
        noContent.StatusCode.Should().Be(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task GetProductById_ExistingProduct_ReturnsOkWithCategoryName()
    {
        _client.AuthenticateAs("User");
        var page = await _client.GetFromJsonAsync<PagedResultDto<ProductDto>>("/api/products?page=1&pageSize=1");
        var seeded = page!.Items.First();

        var response = await _client.GetAsync($"/api/products/{seeded.Id}");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var body = await response.Content.ReadFromJsonAsync<ProductDto>();
        body!.Id.Should().Be(seeded.Id);
        body.Name.Should().Be(seeded.Name);
        body.CategoryName.Should().NotBeNullOrWhiteSpace();
    }

    // ObjectId sintaticamente valido mas inexistente: garante que a resposta e
    // 404 e nao um 500 vindo do driver do Mongo ao desserializar nada.
    [Fact]
    public async Task GetProductById_UnknownId_ReturnsNotFound()
    {
        _client.AuthenticateAs("User");

        var response = await _client.GetAsync("/api/products/000000000000000000000000");

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task GetProductById_WithoutToken_ReturnsUnauthorized()
    {
        _client.DefaultRequestHeaders.Authorization = null;

        var response = await _client.GetAsync("/api/products/000000000000000000000000");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    // Ordenacao acontece no banco, junto da paginacao. Este teste pede pageSize
    // menor que o catalogo de proposito: se a ordenacao fosse aplicada apos
    // paginar, a primeira pagina traria os N primeiros por NOME e so depois os
    // ordenaria por preco — o teste passaria por acidente com pageSize grande.
    [Theory]
    [InlineData("Price", false)]
    [InlineData("Price", true)]
    [InlineData("Stock", false)]
    [InlineData("Stock", true)]
    public async Task GetProducts_SortsInTheDatabaseAcrossPages(string sortBy, bool descending)
    {
        _client.AuthenticateAs("User");

        var all = await _client.GetFromJsonAsync<PagedResultDto<ProductDto>>($"/api/products?pageSize=100&sortBy={sortBy}&descending={descending}");
        var firstPage = await _client.GetFromJsonAsync<PagedResultDto<ProductDto>>($"/api/products?page=1&pageSize=3&sortBy={sortBy}&descending={descending}");

        decimal Key(ProductDto product) => sortBy == "Price" ? product.Price : product.StockQuantity;

        var keys = all!.Items.Select(Key).ToList();
        keys.Should().BeEquivalentTo(
            descending ? keys.OrderByDescending(k => k) : keys.OrderBy(k => k),
            options => options.WithStrictOrdering());

        // A primeira pagina precisa ser o inicio da lista ordenada inteira.
        firstPage!.Items.Select(p => p.Id).Should().Equal(all.Items.Take(3).Select(p => p.Id));
    }

    [Fact]
    public async Task GetProducts_UnknownSortField_ReturnsBadRequest()
    {
        _client.AuthenticateAs("User");

        var response = await _client.GetAsync("/api/products?sortBy=Categoria");

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }
}
