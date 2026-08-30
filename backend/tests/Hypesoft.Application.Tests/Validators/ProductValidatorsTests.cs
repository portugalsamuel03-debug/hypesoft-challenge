using FluentAssertions;
using Hypesoft.Application.Commands;
using Hypesoft.Application.Validators;
using Hypesoft.Domain.Entities;
using Hypesoft.Domain.Repositories;
using Moq;

namespace Hypesoft.Application.Tests.Validators;

using Hypesoft.Application.Tests;

public class ProductValidatorsTests
{
    private readonly Mock<ICategoryRepository> _categories = new();
    private readonly Category _category = new Category("Eletrônicos", null).WithId("cat-1");

    public ProductValidatorsTests()
    {
        _categories.Setup(c => c.GetByIdAsync(_category.Id, It.IsAny<CancellationToken>())).ReturnsAsync(_category);
        _categories.Setup(c => c.GetByIdAsync(It.Is<string>(id => id != _category.Id), It.IsAny<CancellationToken>()))
            .ReturnsAsync((Category?)null);
    }

    [Fact]
    public async Task CreateProductCommandValidator_ValidCommand_Passes()
    {
        var validator = new CreateProductCommandValidator(_categories.Object);
        var command = new CreateProductCommand("Mouse", "Sem fio", 10, _category.Id, 5);

        var result = await validator.ValidateAsync(command);

        result.IsValid.Should().BeTrue();
    }

    [Fact]
    public async Task CreateProductCommandValidator_EmptyName_Fails()
    {
        var validator = new CreateProductCommandValidator(_categories.Object);
        var command = new CreateProductCommand("", "Sem fio", 10, _category.Id, 5);

        var result = await validator.ValidateAsync(command);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == "Name");
    }

    [Fact]
    public async Task CreateProductCommandValidator_NegativePrice_Fails()
    {
        var validator = new CreateProductCommandValidator(_categories.Object);
        var command = new CreateProductCommand("Mouse", null, -5, _category.Id, 5);

        var result = await validator.ValidateAsync(command);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == "Price");
    }

    [Fact]
    public async Task CreateProductCommandValidator_CategoryDoesNotExist_Fails()
    {
        var validator = new CreateProductCommandValidator(_categories.Object);
        var command = new CreateProductCommand("Mouse", null, 10, "categoria-inexistente", 5);

        var result = await validator.ValidateAsync(command);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == "CategoryId");
    }
}
