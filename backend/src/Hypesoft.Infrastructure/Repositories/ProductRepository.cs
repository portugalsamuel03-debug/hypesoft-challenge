using System.Linq.Expressions;
using Hypesoft.Domain.Entities;
using Hypesoft.Domain.Repositories;
using Hypesoft.Infrastructure.Data;
using MongoDB.Bson;
using MongoDB.Driver;

namespace Hypesoft.Infrastructure.Repositories;

public class ProductRepository(MongoDbContext context) : IProductRepository
{
    private readonly IMongoCollection<Product> _collection = context.Products;

    public async Task<Product?> GetByIdAsync(string id, CancellationToken cancellationToken = default) =>
        await _collection.Find(p => p.Id == id).FirstOrDefaultAsync(cancellationToken);

    public async Task<(IReadOnlyList<Product> Items, long TotalCount)> GetPagedAsync(
        int page,
        int pageSize,
        string? searchTerm = null,
        string? categoryId = null,
        ProductSortField sortBy = ProductSortField.Name,
        bool descending = false,
        CancellationToken cancellationToken = default)
    {
        var filter = BuildFilter(searchTerm, categoryId);

        var totalCount = await _collection.CountDocumentsAsync(filter, cancellationToken: cancellationToken);
        var items = await _collection.Find(filter)
            .Sort(BuildSort(sortBy, descending))
            .Skip((page - 1) * pageSize)
            .Limit(pageSize)
            .ToListAsync(cancellationToken);

        return (items, totalCount);
    }

    // Ordena no banco, dentro da mesma consulta que pagina. O desempate por Name
    // existe porque preço e estoque repetem: sem um critério estável, dois
    // produtos com o mesmo valor podem trocar de lugar entre páginas e sumir ou
    // aparecer duas vezes na navegação.
    private static SortDefinition<Product> BuildSort(ProductSortField sortBy, bool descending)
    {
        var builder = Builders<Product>.Sort;
        var direction = descending
            ? (Func<Expression<Func<Product, object?>>, SortDefinition<Product>>)(field => builder.Descending(field))
            : field => builder.Ascending(field);

        return sortBy switch
        {
            ProductSortField.Price => builder.Combine(direction(p => p.Price), builder.Ascending(p => p.Name)),
            ProductSortField.Stock => builder.Combine(direction(p => p.StockQuantity), builder.Ascending(p => p.Name)),
            _ => direction(p => p.Name),
        };
    }

    public async Task<IReadOnlyList<Product>> GetAllAsync(CancellationToken cancellationToken = default) =>
        await _collection.Find(FilterDefinition<Product>.Empty).ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<Product>> GetLowStockAsync(CancellationToken cancellationToken = default) =>
        await _collection.Find(p => p.StockQuantity < Product.LowStockThreshold)
            .SortBy(p => p.StockQuantity)
            .ToListAsync(cancellationToken);

    public async Task<bool> ExistsForCategoryAsync(string categoryId, CancellationToken cancellationToken = default) =>
        await _collection.Find(p => p.CategoryId == categoryId).AnyAsync(cancellationToken);

    public Task AddAsync(Product product, CancellationToken cancellationToken = default) =>
        _collection.InsertOneAsync(product, cancellationToken: cancellationToken);

    public Task UpdateAsync(Product product, CancellationToken cancellationToken = default) =>
        _collection.ReplaceOneAsync(p => p.Id == product.Id, product, cancellationToken: cancellationToken);

    public Task DeleteAsync(string id, CancellationToken cancellationToken = default) =>
        _collection.DeleteOneAsync(p => p.Id == id, cancellationToken);

    private static FilterDefinition<Product> BuildFilter(string? searchTerm, string? categoryId)
    {
        var builder = Builders<Product>.Filter;
        var filter = builder.Empty;

        if (!string.IsNullOrWhiteSpace(searchTerm))
        {
            // Busca por nome "contém", case-insensitive — regex é aceitável
            // aqui porque o índice em Name já existe e o catálogo do desafio
            // é pequeno; um Atlas Search entraria só em escala bem maior.
            filter &= builder.Regex(
                p => p.Name,
                new BsonRegularExpression(System.Text.RegularExpressions.Regex.Escape(searchTerm), "i"));
        }

        if (!string.IsNullOrWhiteSpace(categoryId))
        {
            filter &= builder.Eq(p => p.CategoryId, categoryId);
        }

        return filter;
    }
}
