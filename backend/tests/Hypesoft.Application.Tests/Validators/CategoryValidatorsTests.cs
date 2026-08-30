using FluentAssertions;
using Hypesoft.Application.Commands;
using Hypesoft.Application.Validators;
using Hypesoft.Domain.Repositories;
using Moq;

namespace Hypesoft.Application.Tests.Validators;

public class CategoryValidatorsTests
{
    private readonly Mock<ICategoryRepository> _categories = new();

    [Fact]
    public async Task CreateCategoryCommandValidator_NewName_Passes()
    {
        _categories.Setup(c => c.ExistsByNameAsync("Móveis", null, It.IsAny<CancellationToken>())).ReturnsAsync(false);
        var validator = new CreateCategoryCommandValidator(_categories.Object);

        var result = await validator.ValidateAsync(new CreateCategoryCommand("Móveis", null));

        result.IsValid.Should().BeTrue();
    }

    [Fact]
    public async Task CreateCategoryCommandValidator_DuplicateName_Fails()
    {
        _categories.Setup(c => c.ExistsByNameAsync("Eletrônicos", null, It.IsAny<CancellationToken>())).ReturnsAsync(true);
        var validator = new CreateCategoryCommandValidator(_categories.Object);

        var result = await validator.ValidateAsync(new CreateCategoryCommand("Eletrônicos", null));

        result.IsValid.Should().BeFalse();
    }

    [Fact]
    public async Task CreateCategoryCommandValidator_EmptyName_Fails()
    {
        var validator = new CreateCategoryCommandValidator(_categories.Object);

        var result = await validator.ValidateAsync(new CreateCategoryCommand("", null));

        result.IsValid.Should().BeFalse();
    }
}
