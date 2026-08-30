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
        CancellationToken cancellationToken = default)
    {
        var filter = BuildFilter(searchTerm, categoryId);

        var totalCount = await _collection.CountDocumentsAsync(filter, cancellationToken: cancellationToken);
        var items = await _collection.Find(filter)
            .SortBy(p => p.Name)
            .Skip((page - 1) * pageSize)
            .Limit(pageSize)
            .ToListAsync(cancellationToken);

        return (items, totalCount);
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
