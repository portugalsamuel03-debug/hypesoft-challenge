using FluentAssertions;
using Hypesoft.Domain.ValueObjects;

namespace Hypesoft.Domain.Tests;

public class MoneyTests
{
    [Fact]
    public void Constructor_WithNegativeAmount_Throws()
    {
        var act = () => new Money(-0.01m);

        act.Should().Throw<ArgumentOutOfRangeException>();
    }

    [Fact]
    public void Constructor_WithZero_DoesNotThrow()
    {
        var act = () => new Money(0);

        act.Should().NotThrow();
    }

    [Fact]
    public void ImplicitConversion_ToAndFromDecimal_RoundTrips()
    {
        Money money = 42.50m;
        decimal amount = money;

        amount.Should().Be(42.50m);
    }
}
