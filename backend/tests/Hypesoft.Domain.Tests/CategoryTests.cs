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
    public void Update_ChangesNameDescriptionAndColor()
    {
        var category = new Category("Antiga", "Velha", CategoryColor.Blue);

        category.Update("Nova", "Atual", CategoryColor.Green);

        category.Name.Should().Be("Nova");
        category.Description.Should().Be("Atual");
        category.Color.Should().Be(CategoryColor.Green);
    }

    // Violet e o primeiro valor do enum: categorias gravadas antes do campo
    // existir sao lidas como a cor da marca, nao como um valor invalido.
    [Fact]
    public void Color_DefaultsToBrandViolet()
    {
        new Category("Sem cor", null).Color.Should().Be(CategoryColor.Violet);
    }
}
