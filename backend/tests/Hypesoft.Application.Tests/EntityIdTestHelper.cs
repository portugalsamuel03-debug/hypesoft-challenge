using System.Reflection;
using Hypesoft.Domain.Entities;

namespace Hypesoft.Application.Tests;

// Id só é preenchido de verdade pelo driver do Mongo na hora de inserir (ver
// StringObjectIdGenerator em BsonConfiguration.cs) — em testes de unidade,
// sem banco nenhum, a entidade nasce com Id vazio. Isso simula "já foi
// salva", sem precisar de um Mongo de verdade só pra isso.
internal static class EntityIdTestHelper
{
    public static Category WithId(this Category category, string id) => SetId(category, id);

    public static Product WithId(this Product product, string id) => SetId(product, id);

    private static T SetId<T>(T entity, string id)
    {
        var property = typeof(T).GetProperty("Id", BindingFlags.Public | BindingFlags.Instance)!;
        property.SetValue(entity, id);
        return entity;
    }
}
