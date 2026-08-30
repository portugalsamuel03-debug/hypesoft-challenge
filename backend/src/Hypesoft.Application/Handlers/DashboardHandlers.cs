using AutoMapper;
using Hypesoft.Application.DTOs;
using Hypesoft.Application.Queries;
using Hypesoft.Domain.Repositories;
using MediatR;

namespace Hypesoft.Application.Handlers;

public class GetDashboardSummaryQueryHandler(IProductRepository products, ICategoryRepository categories, IMapper mapper)
    : IRequestHandler<GetDashboardSummaryQuery, DashboardSummaryDto>
{
    public async Task<DashboardSummaryDto> Handle(GetDashboardSummaryQuery request, CancellationToken cancellationToken)
    {
        var allProducts = await products.GetAllAsync(cancellationToken);
        var allCategories = await categories.GetAllAsync(cancellationToken);
        var categoryNames = allCategories.ToDictionary(c => c.Id, c => c.Name);

        var lowStock = allProducts.Where(p => p.IsLowStock()).ToList();

        return new DashboardSummaryDto
        {
            TotalProducts = allProducts.Count,
            TotalStockValue = allProducts.Sum(p => p.TotalStockValue()),
            LowStockProducts = await GetProductsQueryHandler.MapWithCategoryNameAsync(lowStock, categories, mapper, cancellationToken),
            ProductsByCategory = allProducts
                .GroupBy(p => p.CategoryId)
                .Select(g => new ProductsByCategoryDto
                {
                    CategoryId = g.Key,
                    CategoryName = categoryNames.GetValueOrDefault(g.Key, "Sem categoria"),
                    ProductCount = g.Count(),
                })
                .OrderByDescending(x => x.ProductCount)
                .ToList(),
        };
    }
}
