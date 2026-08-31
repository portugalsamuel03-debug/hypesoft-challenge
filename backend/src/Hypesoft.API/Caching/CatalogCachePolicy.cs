using System.Globalization;
using Microsoft.AspNetCore.OutputCaching;
using Microsoft.Extensions.Primitives;

namespace Hypesoft.API.Caching;

// O catálogo é igual para todos os usuários autenticados. Cacheamos só essas
// leituras, depois da autorização, sem transformar o cache em acesso público.
public sealed class CatalogCachePolicy : IOutputCachePolicy
{
    public const string Name = "Catalog";
    private long _version;

    // Trocar a versão torna snapshots antigos inacessíveis, mesmo se uma leitura
    // iniciada antes da escrita terminar depois dela. O TTL libera essas entradas.
    public void Invalidate() => Interlocked.Increment(ref _version);

    public ValueTask CacheRequestAsync(OutputCacheContext context, CancellationToken cancellationToken)
    {
        var request = context.HttpContext.Request;
        var canCache = context.HttpContext.User.Identity?.IsAuthenticated == true
            && (HttpMethods.IsGet(request.Method) || HttpMethods.IsHead(request.Method));

        context.EnableOutputCaching = canCache;
        context.AllowCacheLookup = canCache;
        context.AllowCacheStorage = canCache;
        context.AllowLocking = true;
        context.ResponseExpirationTimeSpan = TimeSpan.FromSeconds(30);
        context.CacheVaryByRules.QueryKeys = "*";
        context.CacheVaryByRules.HeaderNames = "Origin";
        context.CacheVaryByRules.VaryByValues["catalog-version"] =
            Volatile.Read(ref _version).ToString(CultureInfo.InvariantCulture);

        // Cache só no servidor: navegadores/proxies não devem reter dados privados.
        context.HttpContext.Response.Headers.CacheControl = "private, no-store";
        return ValueTask.CompletedTask;
    }

    public ValueTask ServeFromCacheAsync(OutputCacheContext context, CancellationToken cancellationToken)
        => ValueTask.CompletedTask;

    public ValueTask ServeResponseAsync(OutputCacheContext context, CancellationToken cancellationToken)
    {
        var response = context.HttpContext.Response;
        if (response.StatusCode != StatusCodes.Status200OK || !StringValues.IsNullOrEmpty(response.Headers.SetCookie))
            context.AllowCacheStorage = false;

        return ValueTask.CompletedTask;
    }
}
