namespace Hypesoft.Domain.Entities;

// Setters privados de propósito: uma Category só muda de estado através dos
// métodos abaixo (Rename), nunca por atribuição direta de fora. Isso é o "D"
// de DDD — a entidade protege suas próprias regras em vez de confiar em quem
// a chama.
public class Category
{
    public string Id { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public CategoryColor Color { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    private Category() { }

    public Category(string name, string? description, CategoryColor color = CategoryColor.Violet)
    {
        SetName(name);
        Description = description;
        Color = color;
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = CreatedAt;
    }

    public void Update(string name, string? description, CategoryColor color)
    {
        SetName(name);
        Description = description;
        Color = color;
        UpdatedAt = DateTime.UtcNow;
    }

    private void SetName(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            throw new ArgumentException("O nome da categoria é obrigatório.", nameof(name));
        }

        Name = name.Trim();
    }
}
