using Hypesoft.Domain.Entities;
using Hypesoft.Infrastructure.Configurations;
using Microsoft.Extensions.Options;
using MongoDB.Driver;

namespace Hypesoft.Infrastructure.Data;

// "Contexto" no sentido de agrupar a conexão + as coleções tipadas num só
// lugar (injetado como singleton). Não é um DbContext do EF — decidimos usar
// o MongoDB.Driver oficial direto em vez do MongoDB.EntityFrameworkCore por
// causa das limitações de tradução de LINQ do provider (ver ADR 0002).
public class MongoDbContext
{
    public IMongoDatabase Database { get; }
    public IMongoCollection<Product> Products => Database.GetCollection<Product>("products");
    public IMongoCollection<Category> Categories => Database.GetCollection<Category>("categories");

    public MongoDbContext(IOptions<MongoDbSettings> settings)
    {
        BsonConfiguration.Configure();

        var client = new MongoClient(settings.Value.ConnectionString);
        Database = client.GetDatabase(settings.Value.DatabaseName);
    }

    // Índices exigidos pelo desafio (name, categoryId, stockQuantity) para
    // manter as consultas de busca/filtro/estoque-baixo rápidas mesmo com o
    // catálogo crescendo. Chamado uma vez no startup (ver Program.cs).
    public async Task EnsureIndexesAsync(CancellationToken cancellationToken = default)
    {
        var productIndexes = new List<CreateIndexModel<Product>>
        {
            new(Builders<Product>.IndexKeys.Ascending(p => p.Name)),
            new(Builders<Product>.IndexKeys.Ascending(p => p.CategoryId)),
            new(Builders<Product>.IndexKeys.Ascending(p => p.StockQuantity)),
        };
        await Products.Indexes.CreateManyAsync(productIndexes, cancellationToken);

        var categoryIndexes = new List<CreateIndexModel<Category>>
        {
            new(Builders<Category>.IndexKeys.Ascending(c => c.Name), new CreateIndexOptions { Unique = true }),
        };
        await Categories.Indexes.CreateManyAsync(categoryIndexes, cancellationToken);
    }
}
