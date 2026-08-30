using Hypesoft.Domain.ValueObjects;
using MongoDB.Bson;
using MongoDB.Bson.Serialization;
using MongoDB.Bson.Serialization.Serializers;

namespace Hypesoft.Infrastructure.Data;

// Money é um Value Object do Domain (não conhece MongoDB). Este serializer é
// quem traduz Money <-> decimal no BSON, guardando a regra de negócio no
// Domain e o detalhe de banco aqui na Infrastructure.
public class MoneySerializer : SerializerBase<Money>
{
    public override Money Deserialize(BsonDeserializationContext context, BsonDeserializationArgs args)
    {
        var amount = context.Reader.ReadDecimal128();
        return new Money(Decimal128.ToDecimal(amount));
    }

    public override void Serialize(BsonSerializationContext context, BsonSerializationArgs args, Money value)
    {
        context.Writer.WriteDecimal128(new Decimal128(value.Amount));
    }
}
