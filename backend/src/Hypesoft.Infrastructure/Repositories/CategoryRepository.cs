using Hypesoft.Domain.Entities;
using Hypesoft.Domain.Repositories;
using Hypesoft.Infrastructure.Data;
using MongoDB.Bson;
using MongoDB.Driver;

namespace Hypesoft.Infrastructure.Repositories;

public class CategoryRepository(MongoDbContext context) : ICategoryRepository
{
    private readonly IMongoCollection<Category> _collection = context.Categories;

    public async Task<Category?> GetByIdAsync(string id, CancellationToken cancellationToken = default) =>
        await _collection.Find(c => c.Id == id).FirstOrDefaultAsync(cancellationToken);

    public async Task<IReadOnlyList<Category>> GetAllAsync(CancellationToken cancellationToken = default) =>
        await _collection.Find(FilterDefinition<Category>.Empty)
            .SortBy(c => c.Name)
            .ToListAsync(cancellationToken);

    public async Task<bool> ExistsByNameAsync(string name, string? excludeId = null, CancellationToken cancellationToken = default)
    {
        // Regex ^nome$ case-insensitive em vez de igualdade direta: "Bebidas"
        // e "bebidas" devem contar como o mesmo nome de categoria.
        var filter = Builders<Category>.Filter.Regex(
            c => c.Name,
            new BsonRegularExpression($"^{System.Text.RegularExpressions.Regex.Escape(name)}$", "i"));

        if (!string.IsNullOrEmpty(excludeId))
        {
            filter &= Builders<Category>.Filter.Ne(c => c.Id, excludeId);
        }

        return await _collection.Find(filter).AnyAsync(cancellationToken);
    }

    public Task AddAsync(Category category, CancellationToken cancellationToken = default) =>
        _collection.InsertOneAsync(category, cancellationToken: cancellationToken);

    public Task UpdateAsync(Category category, CancellationToken cancellationToken = default) =>
        _collection.ReplaceOneAsync(c => c.Id == category.Id, category, cancellationToken: cancellationToken);

    public Task DeleteAsync(string id, CancellationToken cancellationToken = default) =>
        _collection.DeleteOneAsync(c => c.Id == id, cancellationToken);
}
