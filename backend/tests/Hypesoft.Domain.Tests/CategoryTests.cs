using FluentAssertions;
using Hypesoft.Domain.Entities;

namespace Hypesoft.Domain.Tests;

public class CategoryTests
{
    [Fact]
    public void Constructor_WithValidData_SetsProperties()
    {
        var category = new Category("Eletrônicos", "Descrição");

        category.Name.Should().Be("Eletrônicos");
        category.Description.Should().Be("Descrição");
    }

    [Fact]
    public void Constructor_TrimsName()
    {
        var category = new Category("  Eletrônicos  ", null);

        category.Name.Should().Be("Eletrônicos");
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData(null)]
    public void Constructor_WithEmptyName_Throws(string? name)
    {
        var act = () => new Category(name!, null);

        act.Should().Throw<ArgumentException>();
    }

    [Fact]
    public void Update_ChangesNameAndDescription()
    {
        var category = new Category("Antiga", "Velha");

        category.Update("Nova", "Atual");

        category.Name.Should().Be("Nova");
        category.Description.Should().Be("Atual");
    }
}
