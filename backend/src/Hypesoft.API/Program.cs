using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using FluentValidation;
using Hypesoft.API.Caching;
using Hypesoft.API.Extensions;
using Hypesoft.API.Middlewares;
using Hypesoft.Application;
using Hypesoft.Application.Behaviors;
using Hypesoft.Infrastructure;
using Hypesoft.Infrastructure.Data;
using Hypesoft.Infrastructure.Services;
using Serilog;

// Bootstrap logger: existe para capturar erro de configuração/DI ANTES do
// host terminar de montar (se isso falhar, é o único jeito de saber por quê).
Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

try
{
    var builder = WebApplication.CreateBuilder(args);

    builder.Host.UseSerilog((context, services, configuration) => configuration
        .ReadFrom.Configuration(context.Configuration)
        .ReadFrom.Services(services));

    var applicationAssembly = typeof(Hypesoft.Application.Commands.CreateProductCommand).Assembly;

    // MediatR = o "roteador" do CQRS: cada Command/Query vira uma mensagem
    // entregue a exatamente um Handler daquele assembly.
    builder.Services.AddMediatR(cfg =>
    {
        cfg.RegisterServicesFromAssembly(applicationAssembly);
        cfg.AddOpenBehavior(typeof(ValidationBehavior<,>));
        cfg.AddOpenBehavior(typeof(InvalidateCatalogCacheBehavior<,>));
    });
    builder.Services.AddValidatorsFromAssembly(applicationAssembly);
    builder.Services.AddAutoMapper(typeof(MappingProfile).Assembly);

    builder.Services.AddInfrastructure(builder.Configuration);

    // Enums como STRING no JSON. O System.Text.Json serializa como número por
    // padrão, então CategoryColor.Violet virava 0 na resposta — o frontend
    // recebe o nome ("Violet") e um número não casaria com nenhuma cor,
    // silenciosamente caindo sempre no default. Também deixa o payload legível
    // para quem lê a API pelo Swagger.
    builder.Services.AddControllers().AddJsonOptions(options =>
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
    builder.Services.AddSwaggerDocumentation();
    builder.Services.AddCorsPolicy(builder.Configuration);
    builder.Services.AddApiRateLimiting();
    builder.Services.AddApiHealthChecks();
    builder.Services.AddKeycloakAuthentication(builder.Configuration);
    var catalogCache = new CatalogCachePolicy();
    builder.Services.AddSingleton(catalogCache);
    builder.Services.AddOutputCache(options =>
    {
        options.SizeLimit = 32 * 1024 * 1024;
        options.MaximumBodySize = 1024 * 1024;
        // A política padrão ignora requests autenticados; esta é restrita ao catálogo.
        // Compartilha a MESMA instância com o behavior de invalidação.
        options.AddPolicy(CatalogCachePolicy.Name, catalogCache);
    });

    var app = builder.Build();

    // Índices + seed de dados rodam uma vez no boot. Se o Mongo ainda não
    // subiu (compose iniciando tudo junto), falha aqui é aceitável — o
    // container reinicia e tenta de novo (restart: unless-stopped no compose).
    using (var scope = app.Services.CreateScope())
    {
        var context = scope.ServiceProvider.GetRequiredService<MongoDbContext>();
        await context.EnsureIndexesAsync();

        var seeder = scope.ServiceProvider.GetRequiredService<DataSeeder>();
        await seeder.SeedAsync();
    }

    app.UseSerilogRequestLogging();

    if (app.Environment.IsDevelopment())
    {
        app.UseSwagger();
        app.UseSwaggerUI();
    }

    app.UseMiddleware<CorrelationIdMiddleware>();
    app.UseMiddleware<ExceptionHandlingMiddleware>();
    app.UseMiddleware<SecurityHeadersMiddleware>();

    app.UseCors("Default");
    app.UseRateLimiter();

    app.UseAuthentication();
    app.UseAuthorization();
    app.UseOutputCache();

    app.MapControllers();
    // liveness = o processo responde; readiness = as dependencias respondem.
    // Separados por tag pra que uma queda do Mongo ou do Keycloak nao seja lida
    // pelo orquestrador como "o processo morreu, reinicie".
    app.MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = _ => false });
    app.MapHealthChecks("/health/ready", new HealthCheckOptions
    {
        Predicate = check => check.Tags.Contains("ready"),
        ResponseWriter = HealthCheckResponseWriter.WriteDetailedJson,
    });

    app.Run();
}
catch (Exception ex)
{
    Log.Fatal(ex, "A aplicação falhou ao iniciar.");
}
finally
{
    Log.CloseAndFlush();
}

// Classe parcial pública vazia: é o "gancho" que o WebApplicationFactory<Program>
// dos testes de integração precisa pra rodar a API inteira num host de teste.
// Programas com top-level statements não expõem uma classe Program por padrão.
public partial class Program;
