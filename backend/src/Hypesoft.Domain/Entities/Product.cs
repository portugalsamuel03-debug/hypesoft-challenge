using Hypesoft.Domain.ValueObjects;

namespace Hypesoft.Domain.Entities;

public class Product
{
    // Regra de negócio do desafio (estoque baixo = menos de 10 unidades) vive
    // aqui, não espalhada em queries do front ou do banco — um único lugar
    // para mudar se o critério mudar amanhã.
    public const int LowStockThreshold = 10;

    public string Id { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public Money Price { get; private set; } = 0m;
    public string CategoryId { get; private set; } = string.Empty;
    public int StockQuantity { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    private Product() { }

    public Product(string name, string? description, decimal price, string categoryId, int stockQuantity)
    {
        SetName(name);
        Description = description;
        Price = new Money(price);
        SetCategoryId(categoryId);
        SetStockQuantity(stockQuantity);
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = CreatedAt;
    }

    public void Update(string name, string? description, decimal price, string categoryId)
    {
        SetName(name);
        Description = description;
        Price = new Money(price);
        SetCategoryId(categoryId);
        UpdatedAt = DateTime.UtcNow;
    }

    // Estoque tem seu próprio método (em vez de entrar no Update geral) porque
    // é atualizado por um fluxo separado no requisito ("atualização manual da
    // quantidade" — tela e permissão diferentes do CRUD completo do produto).
    public void UpdateStock(int quantity)
    {
        SetStockQuantity(quantity);
        UpdatedAt = DateTime.UtcNow;
    }

    public bool IsLowStock() => StockQuantity < LowStockThreshold;

    public decimal TotalStockValue() => Price.Amount * StockQuantity;

    private void SetName(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            throw new ArgumentException("O nome do produto é obrigatório.", nameof(name));
        }

        Name = name.Trim();
    }

    private void SetCategoryId(string categoryId)
    {
        if (string.IsNullOrWhiteSpace(categoryId))
        {
            throw new ArgumentException("O produto precisa pertencer a uma categoria.", nameof(categoryId));
        }

        CategoryId = categoryId;
    }

    private void SetStockQuantity(int quantity)
    {
        if (quantity < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(quantity), "A quantidade em estoque não pode ser negativa.");
        }

        StockQuantity = quantity;
    }
}
