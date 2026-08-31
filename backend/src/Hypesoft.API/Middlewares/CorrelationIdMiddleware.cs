using Serilog.Context;

namespace Hypesoft.API.Middlewares;

// Todo log de uma mesma requisição carrega o mesmo CorrelationId (recebido no
// header X-Correlation-Id ou gerado aqui). Sem isso, rastrear uma requisição
// específica no meio de logs concorrentes é quase impossível em produção.
public class CorrelationIdMiddleware(RequestDelegate next)
{
    private const string HeaderName = "X-Correlation-Id";

    public async Task InvokeAsync(HttpContext context)
    {
        var correlationId = context.Request.Headers.TryGetValue(HeaderName, out var existing) && !string.IsNullOrWhiteSpace(existing)
            ? existing.ToString()
            : Guid.NewGuid().ToString();

        context.Items["CorrelationId"] = correlationId;
        // Executa também em cache hits, depois que os headers armazenados são lidos.
        context.Response.OnStarting(() =>
        {
            context.Response.Headers[HeaderName] = correlationId;
            return Task.CompletedTask;
        });

        using (LogContext.PushProperty("CorrelationId", correlationId))
        {
            await next(context);
        }
    }
}
