using FluentAssertions;
using Hypesoft.Application.Commands;
using Hypesoft.Application.Handlers;
using Hypesoft.Domain.Entities;
using Hypesoft.Domain.Repositories;
using Moq;

namespace Hypesoft.Application.Tests.Handlers;

public class CategoryHandlersTests
{
    private readonly Mock<ICategoryRepository> _categories = new();
    private readonly Mock<IProductRepository> _products = new();

    [Fact]
    public async Task DeleteCategoryCommandHandler_CategoryNotFound_Throws()
    {
        _categories.Setup(c => c.GetByIdAsync("missing", It.IsAny<CancellationToken>())).ReturnsAsync((Category?)null);
        var handler = new DeleteCategoryCommandHandler(_categories.Object, _products.Object);

        var act = () => handler.Handle(new DeleteCategoryCommand("missing"), CancellationToken.None);

        await act.Should().ThrowAsync<KeyNotFoundException>();
    }

    [Fact]
    public async Task DeleteCategoryCommandHandler_CategoryHasProducts_ThrowsInvalidOperation()
    {
        var category = new Category("Eletrônicos", null).WithId("cat-1");
        _categories.Setup(c => c.GetByIdAsync(category.Id, It.IsAny<CancellationToken>())).ReturnsAsync(category);
        _products.Setup(p => p.ExistsForCategoryAsync(category.Id, It.IsAny<CancellationToken>())).ReturnsAsync(true);
        var handler = new DeleteCategoryCommandHandler(_categories.Object, _products.Object);

        var act = () => handler.Handle(new DeleteCategoryCommand(category.Id), CancellationToken.None);

        await act.Should().ThrowAsync<InvalidOperationException>();
        _categories.Verify(c => c.DeleteAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task DeleteCategoryCommandHandler_CategoryHasNoProducts_DeletesIt()
    {
        var category = new Category("Eletrônicos", null).WithId("cat-1");
        _categories.Setup(c => c.GetByIdAsync(category.Id, It.IsAny<CancellationToken>())).ReturnsAsync(category);
        _products.Setup(p => p.ExistsForCategoryAsync(category.Id, It.IsAny<CancellationToken>())).ReturnsAsync(false);
        var handler = new DeleteCategoryCommandHandler(_categories.Object, _products.Object);

        await handler.Handle(new DeleteCategoryCommand(category.Id), CancellationToken.None);

        _categories.Verify(c => c.DeleteAsync(category.Id, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CreateCategoryCommandHandler_AddsCategoryAndReturnsDto()
    {
        var handler = new CreateCategoryCommandHandler(_categories.Object, TestMapper.Create());

        var result = await handler.Handle(new CreateCategoryCommand("Móveis", "Casa"), CancellationToken.None);

        result.Name.Should().Be("Móveis");
        _categories.Verify(c => c.AddAsync(It.Is<Category>(x => x.Name == "Móveis"), It.IsAny<CancellationToken>()), Times.Once);
    }
}
