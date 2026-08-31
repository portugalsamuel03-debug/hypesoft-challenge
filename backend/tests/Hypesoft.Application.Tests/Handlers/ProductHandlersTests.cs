using FluentAssertions;
using Hypesoft.Application.Commands;
using Hypesoft.Application.Handlers;
using Hypesoft.Domain.Entities;
using Hypesoft.Domain.Repositories;
using Moq;

namespace Hypesoft.Application.Tests.Handlers;

public class ProductHandlersTests
{
    private readonly Mock<IProductRepository> _products = new();
    private readonly Mock<ICategoryRepository> _categories = new();
    private readonly Category _category = new Category("Eletrônicos", null).WithId("cat-1");

    public ProductHandlersTests()
    {
        _categories.Setup(c => c.GetAllAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync([_category]);
        _categories.Setup(c => c.GetByIdAsync(_category.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(_category);
    }

    [Fact]
    public async Task CreateProductCommandHandler_ValidCommand_AddsProductAndReturnsDto()
    {
        var handler = new CreateProductCommandHandler(_products.Object, _categories.Object, TestMapper.Create());
        var command = new CreateProductCommand("Mouse", "Sem fio", 89.9m, _category.Id, 40);

        var result = await handler.Handle(command, CancellationToken.None);

        result.Name.Should().Be("Mouse");
        result.Price.Should().Be(89.9m);
        result.CategoryName.Should().Be("Eletrônicos");
        _products.Verify(p => p.AddAsync(It.Is<Product>(x => x.Name == "Mouse"), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task UpdateProductCommandHandler_ProductNotFound_Throws()
    {
        _products.Setup(p => p.GetByIdAsync("missing", It.IsAny<CancellationToken>())).ReturnsAsync((Product?)null);
        var handler = new UpdateProductCommandHandler(_products.Object, _categories.Object, TestMapper.Create());
        var command = new UpdateProductCommand("missing", "Novo", null, 10, _category.Id);

        var act = () => handler.Handle(command, CancellationToken.None);

        await act.Should().ThrowAsync<KeyNotFoundException>();
    }

    [Fact]
    public async Task UpdateProductStockCommandHandler_UpdatesQuantity()
    {
        var product = new Product("Produto", null, 10, _category.Id, 5);
        _products.Setup(p => p.GetByIdAsync(product.Id, It.IsAny<CancellationToken>())).ReturnsAsync(product);
        var handler = new UpdateProductStockCommandHandler(_products.Object, _categories.Object, TestMapper.Create());

        var result = await handler.Handle(new UpdateProductStockCommand(product.Id, 99), CancellationToken.None);

        result.StockQuantity.Should().Be(99);
        _products.Verify(p => p.UpdateAsync(product, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task DeleteProductCommandHandler_ProductNotFound_Throws()
    {
        _products.Setup(p => p.GetByIdAsync("missing", It.IsAny<CancellationToken>())).ReturnsAsync((Product?)null);
        var handler = new DeleteProductCommandHandler(_products.Object);

        var act = () => handler.Handle(new DeleteProductCommand("missing"), CancellationToken.None);

        await act.Should().ThrowAsync<KeyNotFoundException>();
    }

    [Fact]
    public async Task DeleteProductCommandHandler_ProductExists_DeletesIt()
    {
        var product = new Product("Produto", null, 10, _category.Id, 5);
        _products.Setup(p => p.GetByIdAsync(product.Id, It.IsAny<CancellationToken>())).ReturnsAsync(product);
        var handler = new DeleteProductCommandHandler(_products.Object);

        await handler.Handle(new DeleteProductCommand(product.Id), CancellationToken.None);

        _products.Verify(p => p.DeleteAsync(product.Id, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetProductsQueryHandler_ResolvesCategoryNameFromRepository()
    {
        var product = new Product("Produto", null, 10, _category.Id, 5);
        _products.Setup(p => p.GetPagedAsync(1, 10, null, null, It.IsAny<ProductSortField>(), It.IsAny<bool>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((new List<Product> { product }, 1L));
        var handler = new GetProductsQueryHandler(_products.Object, _categories.Object, TestMapper.Create());

        var result = await handler.Handle(new Hypesoft.Application.Queries.GetProductsQuery(), CancellationToken.None);

        result.TotalCount.Should().Be(1);
        result.Items.Single().CategoryName.Should().Be("Eletrônicos");
    }

    // A ordenação precisa chegar ao repositório: se o handler a engolisse, a
    // lista voltaria sempre por nome e a coluna clicada não faria nada — sem
    // erro nenhum, que é o tipo de falha silenciosa que só um teste pega.
    [Fact]
    public async Task GetProductsQueryHandler_ForwardsSortingToRepository()
    {
        _products.Setup(p => p.GetPagedAsync(1, 10, null, null, ProductSortField.Price, true, It.IsAny<CancellationToken>()))
            .ReturnsAsync((new List<Product>(), 0L));
        var handler = new GetProductsQueryHandler(_products.Object, _categories.Object, TestMapper.Create());
        var query = new Hypesoft.Application.Queries.GetProductsQuery(SortBy: ProductSortField.Price, Descending: true);

        await handler.Handle(query, CancellationToken.None);

        _products.Verify(
            p => p.GetPagedAsync(1, 10, null, null, ProductSortField.Price, true, It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task GetProductsQueryHandler_DefaultsToNameAscending()
    {
        _products.Setup(p => p.GetPagedAsync(It.IsAny<int>(), It.IsAny<int>(), null, null, It.IsAny<ProductSortField>(), It.IsAny<bool>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((new List<Product>(), 0L));
        var handler = new GetProductsQueryHandler(_products.Object, _categories.Object, TestMapper.Create());

        await handler.Handle(new Hypesoft.Application.Queries.GetProductsQuery(), CancellationToken.None);

        _products.Verify(
            p => p.GetPagedAsync(1, 10, null, null, ProductSortField.Name, false, It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task GetProductByIdQueryHandler_ProductExists_ReturnsDtoWithCategoryName()
    {
        var product = new Product("Monitor", "27 polegadas", 1299.90m, _category.Id, 12).WithId("prod-1");
        _products.Setup(p => p.GetByIdAsync("prod-1", It.IsAny<CancellationToken>())).ReturnsAsync(product);
        var handler = new GetProductByIdQueryHandler(_products.Object, _categories.Object, TestMapper.Create());

        var result = await handler.Handle(new Hypesoft.Application.Queries.GetProductByIdQuery("prod-1"), CancellationToken.None);

        result.Should().NotBeNull();
        result!.Name.Should().Be("Monitor");
        result.Price.Should().Be(1299.90m);
        result.CategoryName.Should().Be("Eletrônicos");
    }

    [Fact]
    public async Task GetProductByIdQueryHandler_ProductNotFound_ReturnsNull()
    {
        _products.Setup(p => p.GetByIdAsync("missing", It.IsAny<CancellationToken>())).ReturnsAsync((Product?)null);
        var handler = new GetProductByIdQueryHandler(_products.Object, _categories.Object, TestMapper.Create());

        var result = await handler.Handle(new Hypesoft.Application.Queries.GetProductByIdQuery("missing"), CancellationToken.None);

        result.Should().BeNull();
    }
}
