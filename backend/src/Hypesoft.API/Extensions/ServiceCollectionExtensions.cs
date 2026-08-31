using System.Threading.RateLimiting;
using Hypesoft.Infrastructure.Services;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.OpenApi.Models;

namespace Hypesoft.API.Extensions;

// Agrupa a configuração "de infraestrutura da API" (Swagger, CORS, rate
// limit, health checks) fora do Program.cs — ele fica só com a ordem dos
// `Add...`/`Use...`, mais fácil de ler de cima a baixo.
public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddSwaggerDocumentation(this IServiceCollection services)
    {
        services.AddEndpointsApiExplorer();
        services.AddSwaggerGen(options =>
        {
            options.SwaggerDoc("v1", new OpenApiInfo
            {
                Title = "Hypesoft — Gestão de Produtos",
                Version = "v1",
                Description = "API de gestão de produtos, categorias e estoque (desafio técnico Hypesoft).",
            });

            var jwtScheme = new OpenApiSecurityScheme
            {
                Scheme = "bearer",
                BearerFormat = "JWT",
                Name = "Authorization",
                In = ParameterLocation.Header,
                Type = SecuritySchemeType.Http,
                Description = "Token JWT emitido pelo Keycloak. Formato: Bearer {token}",
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" },
            };
            options.AddSecurityDefinition("Bearer", jwtScheme);
            options.AddSecurityRequirement(new OpenApiSecurityRequirement { { jwtScheme, [] } });
        });

        return services;
    }

    public static IServiceCollection AddCorsPolicy(this IServiceCollection services, IConfiguration configuration)
    {
        var allowedOrigins = configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];

        services.AddCors(options =>
        {
            options.AddPolicy("Default", policy =>
            {
                policy.WithOrigins(allowedOrigins)
                    .AllowAnyHeader()
                    .AllowAnyMethod()
                    .AllowCredentials();
            });
        });

        return services;
    }

    // Janela fixa simples (100 requisições/minuto por IP) — suficiente para o
    // requisito de rate limiting do desafio sem trazer Redis para um único
    // processo de API.
    public static IServiceCollection AddApiRateLimiting(this IServiceCollection services)
    {
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
                RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 100,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0,
                    }));
        });

        return services;
    }

    public static IServiceCollection AddApiHealthChecks(this IServiceCollection services)
    {
        // Timeout curto de propósito: um health check que trava é pior que um
        // que falha — o orquestrador ficaria esperando em vez de saber o estado.
        services.AddHttpClient(KeycloakHealthCheck.HttpClientName, client =>
            client.Timeout = TimeSpan.FromSeconds(5));

        // A tag "ready" separa dependências externas de "o processo está vivo":
        // /health/live não roda check nenhum (liveness = o processo responde) e
        // /health/ready roda os dois. Sem essa separação, uma queda do Mongo ou
        // do Keycloak faria o orquestrador concluir que o processo morreu.
        services.AddHealthChecks()
            .AddCheck<MongoHealthCheck>("mongodb", tags: ["ready"])
            .AddCheck<KeycloakHealthCheck>("keycloak", tags: ["ready"]);

        return services;
    }
}
