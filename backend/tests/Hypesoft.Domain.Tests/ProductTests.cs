using FluentAssertions;
using Hypesoft.Domain.Entities;

namespace Hypesoft.Domain.Tests;

// Testa a entidade sem nenhum mock: é o ponto do Domain ser "puro" (sem
// dependência de framework) — as regras de negócio se provam sozinhas.
public class ProductTests
{
    [Fact]
    public void Constructor_WithValidData_SetsAllProperties()
    {
        var product = new Product("Mouse", "Sem fio", 89.90m, "cat-1", 40);

        product.Name.Should().Be("Mouse");
        product.Description.Should().Be("Sem fio");
        product.Price.Amount.Should().Be(89.90m);
        product.CategoryId.Should().Be("cat-1");
        product.StockQuantity.Should().Be(40);
        product.CreatedAt.Should().BeCloseTo(DateTime.UtcNow, TimeSpan.FromSeconds(5));
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData(null)]
    public void Constructor_WithEmptyName_Throws(string? name)
    {
        var act = () => new Product(name!, "desc", 10, "cat-1", 1);

        act.Should().Throw<ArgumentException>();
    }

    [Fact]
    public void Constructor_WithNegativePrice_Throws()
    {
        var act = () => new Product("Produto", null, -1, "cat-1", 1);

        act.Should().Throw<ArgumentOutOfRangeException>();
    }

    [Fact]
    public void Constructor_WithNegativeStock_Throws()
    {
        var act = () => new Product("Produto", null, 10, "cat-1", -1);

        act.Should().Throw<ArgumentOutOfRangeException>();
    }

    [Fact]
    public void Constructor_WithoutCategory_Throws()
    {
        var act = () => new Product("Produto", null, 10, "", 1);

        act.Should().Throw<ArgumentException>();
    }

    [Theory]
    [InlineData(0, true)]
    [InlineData(9, true)]
    [InlineData(10, false)]
    [InlineData(50, false)]
    public void IsLowStock_UsesThresholdOfTenUnits(int quantity, bool expectedLowStock)
    {
        var product = new Product("Produto", null, 10, "cat-1", quantity);

        product.IsLowStock().Should().Be(expectedLowStock);
    }

    [Fact]
    public void UpdateStock_WithValidQuantity_UpdatesStockAndTimestamp()
    {
        var product = new Product("Produto", null, 10, "cat-1", 5);
        var updatedAtBefore = product.UpdatedAt;

        product.UpdateStock(20);

        product.StockQuantity.Should().Be(20);
        product.UpdatedAt.Should().BeOnOrAfter(updatedAtBefore);
    }

    [Fact]
    public void UpdateStock_WithNegativeQuantity_Throws()
    {
        var product = new Product("Produto", null, 10, "cat-1", 5);

        var act = () => product.UpdateStock(-5);

        act.Should().Throw<ArgumentOutOfRangeException>();
    }

    [Fact]
    public void Update_ChangesNameDescriptionPriceAndCategory_ButNotStock()
    {
        var product = new Product("Antigo", "Velho", 10, "cat-1", 30);

        product.Update("Novo", "Atual", 25, "cat-2");

        product.Name.Should().Be("Novo");
        product.Description.Should().Be("Atual");
        product.Price.Amount.Should().Be(25);
        product.CategoryId.Should().Be("cat-2");
        product.StockQuantity.Should().Be(30, "atualizar dados do produto não deve mexer no estoque");
    }

    [Fact]
    public void TotalStockValue_MultipliesPriceByQuantity()
    {
        var product = new Product("Produto", null, 15.5m, "cat-1", 4);

        product.TotalStockValue().Should().Be(62m);
    }
}
