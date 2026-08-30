namespace Hypesoft.Domain.ValueObjects;

// Value Object: preço nunca deve ser negativo. Encapsular isso aqui (em vez de
// validar decimal solto em vários lugares) garante que um Money invalido nunca
// existe — a regra de negócio mora no Domain, não em cada handler.
public sealed record Money
{
    public decimal Amount { get; }

    public Money(decimal amount)
    {
        if (amount < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(amount), "O preço não pode ser negativo.");
        }

        Amount = amount;
    }

    public static implicit operator decimal(Money money) => money.Amount;
    public static implicit operator Money(decimal amount) => new(amount);

    public override string ToString() => Amount.ToString("C");
}
