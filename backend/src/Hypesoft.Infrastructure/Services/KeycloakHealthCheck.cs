using System.Net.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace Hypesoft.Infrastructure.Services;

// Mesmo espírito do MongoHealthCheck: checar a dependência de verdade, não só
// responder 200. A API não consegue validar NENHUM token se o Keycloak estiver
// fora — ela baixa o JWKS de lá — então "API de pé, Keycloak fora" significa
// que toda requisição autenticada vai falhar. Sem este check, /health/ready
// diria "healthy" nesse cenário.
//
// Usa o endereço INTERNO (Keycloak:Authority, "http://keycloak:8080/..."),
// porque é de dentro da rede docker que a API realmente precisa alcançá-lo —
// e não o PublicIssuer, que é só o valor esperado no claim "iss" do token.
// Ver AuthenticationExtensions.cs.
public class KeycloakHealthCheck(IHttpClientFactory httpClientFactory, IConfiguration configuration) : IHealthCheck
{
    public const string HttpClientName = "keycloak-health";

    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext healthCheckContext,
        CancellationToken cancellationToken = default)
    {
        var authority = configuration["Keycloak:Authority"];
        if (string.IsNullOrWhiteSpace(authority))
        {
            return HealthCheckResult.Unhealthy("Keycloak:Authority não configurado.");
        }

        // O documento de descoberta OIDC é público e não carrega segredo algum,
        // então é seguro usá-lo como sonda — nada sensível vai parar no log.
        var discovery = $"{authority.TrimEnd('/')}/.well-known/openid-configuration";

        try
        {
            var client = httpClientFactory.CreateClient(HttpClientName);
            using var response = await client.GetAsync(discovery, cancellationToken);

            return response.IsSuccessStatusCode
                ? HealthCheckResult.Healthy("Keycloak respondendo.")
                : HealthCheckResult.Unhealthy($"Keycloak respondeu {(int)response.StatusCode}.");
        }
        catch (Exception ex)
        {
            return HealthCheckResult.Unhealthy("Falha ao alcançar o Keycloak.", ex);
        }
    }
}
