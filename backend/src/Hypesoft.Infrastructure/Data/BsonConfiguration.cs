using Hypesoft.Domain.Entities;
using Hypesoft.Domain.ValueObjects;
using MongoDB.Bson;
using MongoDB.Bson.Serialization;
using MongoDB.Bson.Serialization.Serializers;
using MongoDB.Bson.Serialization.IdGenerators;

namespace Hypesoft.Infrastructure.Data;

// Registra, uma única vez no boot, como o driver do Mongo deve (des)serializar
// as entidades do Domain. Isso existe para o Domain poder ter setters
// privados e um Value Object (Money) sem precisar de nenhum atributo do
// MongoDB.Driver — a entidade continua sem saber que é o Mongo do outro lado.
public static class BsonConfiguration
{
    private static bool _configured;

    public static void Configure()
    {
        if (_configured)
        {
            return;
        }

        BsonSerializer.RegisterSerializer(new MoneySerializer());

        // Sem AutoMap() de propósito: as entidades têm um construtor público
        // com parâmetros (usado pelo Domain) e um privado sem parâmetros
        // (só para o Mongo). O AutoMap() detecta o construtor público via
        // convenção e o registra como "creator" junto do nosso SetCreator
        // abaixo — os dois são validados no Freeze() e o automático quebra
        // (nem todo argumento bate com um campo do BSON). Mapear cada membro
        // na mão evita essa convenção e deixa só o construtor privado ativo.
        BsonClassMap.RegisterClassMap<Category>(cm =>
        {
            cm.SetIgnoreExtraElements(true);
            cm.MapIdMember(c => c.Id).SetIdGenerator(StringObjectIdGenerator.Instance);
            cm.MapMember(c => c.Name);
            cm.MapMember(c => c.Description);
            // Como string, nao como int: o valor fica legivel no Mongo Express e
            // sobrevive a reordenacao do enum. Categorias gravadas antes deste
            // campo existir nao tem o elemento e caem no default (Violet).
            cm.MapMember(c => c.Color).SetSerializer(new EnumSerializer<CategoryColor>(BsonType.String));
            cm.MapMember(c => c.CreatedAt);
            cm.MapMember(c => c.UpdatedAt);
            cm.SetCreator(() => (Category)Activator.CreateInstance(typeof(Category), nonPublic: true)!);
        });

        BsonClassMap.RegisterClassMap<Product>(cm =>
        {
            cm.SetIgnoreExtraElements(true);
            cm.MapIdMember(p => p.Id).SetIdGenerator(StringObjectIdGenerator.Instance);
            cm.MapMember(p => p.Name);
            cm.MapMember(p => p.Description);
            cm.MapMember(p => p.Price);
            cm.MapMember(p => p.CategoryId);
            cm.MapMember(p => p.StockQuantity);
            cm.MapMember(p => p.CreatedAt);
            cm.MapMember(p => p.UpdatedAt);
            cm.SetCreator(() => (Product)Activator.CreateInstance(typeof(Product), nonPublic: true)!);
        });

        _configured = true;
    }
}
