using Hypesoft.Domain.Entities;

namespace Hypesoft.Application.DTOs;

// DTO nunca é a Entity: o front não deveria depender do shape interno do
// Domain (nem seria capaz, já que Money e os setters privados não existem
// aqui). O AutoMapper faz Product -> ProductDto.
public class ProductDto
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal Price { get; set; }
    public string CategoryId { get; set; } = string.Empty;
    public string? CategoryName { get; set; }
    // Resolvida junto com o nome no handler: sem isso, a tabela de produtos
    // precisaria de uma segunda consulta so para colorir a tag.
    public CategoryColor? CategoryColor { get; set; }
    public int StockQuantity { get; set; }
    public bool IsLowStock { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
