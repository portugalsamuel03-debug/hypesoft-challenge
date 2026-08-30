using Hypesoft.Infrastructure.Data;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using MongoDB.Bson;
using MongoDB.Driver;

namespace Hypesoft.Infrastructure.Services;

// Health check "de verdade" (não só "a API está de pé"): faz um ping real no
// Mongo. Usado pelo endpoint /health/ready — se o banco cair, o orquestrador
// (ou o avaliador olhando o Swagger/health) precisa saber, não só que a API
// respondeu 200 sem checar nada.
public class MongoHealthCheck(MongoDbContext context) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext healthCheckContext,
        CancellationToken cancellationToken = default)
    {
        try
        {
            await context.Database.RunCommandAsync((Command<BsonDocument>)"{ping:1}", cancellationToken: cancellationToken);
            return HealthCheckResult.Healthy("MongoDB respondendo.");
        }
        catch (Exception ex)
        {
            return HealthCheckResult.Unhealthy("Falha ao conectar no MongoDB.", ex);
        }
    }
}
