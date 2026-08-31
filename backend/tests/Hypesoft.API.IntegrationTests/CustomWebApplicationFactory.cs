using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.AspNetCore.RateLimiting;
using Testcontainers.MongoDb;

namespace Hypesoft.API.IntegrationTests;

// Sobe um MongoDB de verdade em container (Testcontainers) em vez de mockar
// os repositórios — testes de integração devem exercitar a stack real:
// Controller -> MediatR -> Handler -> Repositório -> Mongo. Autenticação é a
// única coisa trocada por um fake (TestAuthHandler): não faz sentido
// depender do Keycloak de verdade só pra testar autorização por role, isso é
// preocupação da API, não do provedor de identidade.
public class CustomWebApplicationFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly MongoDbContainer _mongo = new MongoDbBuilder().WithImage("mongo:7").Build();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureAppConfiguration((_, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["MongoDb:ConnectionString"] = _mongo.GetConnectionString(),
                ["MongoDb:DatabaseName"] = "hypesoft_integration_tests",
            });
        });

        builder.ConfigureTestServices(services =>
        {
            // A suíte faz mais de 100 requests no mesmo IP; o limite de produção
            // não é o objeto destes testes funcionais e de cache.
            services.PostConfigure<RateLimiterOptions>(options => options.GlobalLimiter = null);
            services.AddAuthentication(TestAuthHandler.SchemeName)
                .AddScheme<AuthenticationSchemeOptions, TestAuthHandler>(TestAuthHandler.SchemeName, _ => { });

            services.PostConfigure<AuthenticationOptions>(options =>
            {
                options.DefaultAuthenticateScheme = TestAuthHandler.SchemeName;
                options.DefaultChallengeScheme = TestAuthHandler.SchemeName;
                options.DefaultScheme = TestAuthHandler.SchemeName;
            });
        });
    }

    public async Task InitializeAsync() => await _mongo.StartAsync();

    async Task IAsyncLifetime.DisposeAsync()
    {
        await _mongo.StopAsync();
        await base.DisposeAsync();
    }
}
