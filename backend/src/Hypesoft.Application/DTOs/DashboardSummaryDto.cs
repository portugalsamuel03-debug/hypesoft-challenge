namespace Hypesoft.Application.DTOs;

public class DashboardSummaryDto
{
    public int TotalProducts { get; set; }
    public decimal TotalStockValue { get; set; }
    public IReadOnlyList<ProductDto> LowStockProducts { get; set; } = [];
    public IReadOnlyList<ProductsByCategoryDto> ProductsByCategory { get; set; } = [];
}

// Formato pronto para o gráfico do Recharts no front (categoria + contagem).
public class ProductsByCategoryDto
{
    public string CategoryId { get; set; } = string.Empty;
    public string CategoryName { get; set; } = string.Empty;
    public int ProductCount { get; set; }
}
