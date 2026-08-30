using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;

namespace Hypesoft.API.Extensions;

// Valida o JWT emitido pelo Keycloak. Duas URLs diferentes de propósito:
// "Authority" é o endereço INTERNO da rede docker (a API roda dentro do
// container e precisa alcançar "keycloak:8080" para baixar as chaves
// públicas/JWKS). "ValidIssuer" é o endereço PÚBLICO (http://localhost:8080)
// porque é esse o valor que vem dentro do claim "iss" do token — o
// navegador do usuário pediu o token via localhost, não via o nome interno
// do container. Sem essa separação, a validação do issuer falha sempre.
public static class AuthenticationExtensions
{
    public static IServiceCollection AddKeycloakAuthentication(this IServiceCollection services, IConfiguration configuration)
    {
        var internalAuthority = configuration["Keycloak:Authority"]!;
        var publicIssuer = configuration["Keycloak:PublicIssuer"]!;

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.Authority = internalAuthority;
                options.MetadataAddress = $"{internalAuthority}/.well-known/openid-configuration";
                options.RequireHttpsMetadata = false; // ambiente local, sem TLS entre os containers
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidIssuer = publicIssuer,
                    ValidateAudience = false, // client público de desafio não tem audience mapper dedicado
                    NameClaimType = "preferred_username",
                };

                options.Events = new JwtBearerEvents
                {
                    // O Keycloak manda as roles em "realm_access": { "roles": [...] },
                    // não como claims "role" soltas. O ASP.NET só entende
                    // ClaimTypes.Role para [Authorize(Roles = ...)], então
                    // precisamos "traduzir" esse claim aqui, uma vez, por token.
                    OnTokenValidated = context =>
                    {
                        var realmAccessClaim = context.Principal?.FindFirst("realm_access")?.Value;
                        if (string.IsNullOrEmpty(realmAccessClaim) || context.Principal?.Identity is not ClaimsIdentity identity)
                        {
                            return Task.CompletedTask;
                        }

                        using var json = JsonDocument.Parse(realmAccessClaim);
                        if (json.RootElement.TryGetProperty("roles", out var roles))
                        {
                            foreach (var role in roles.EnumerateArray())
                            {
                                identity.AddClaim(new Claim(ClaimTypes.Role, role.GetString() ?? string.Empty));
                            }
                        }

                        return Task.CompletedTask;
                    },
                };
            });

        services.AddAuthorization();

        return services;
    }
}
