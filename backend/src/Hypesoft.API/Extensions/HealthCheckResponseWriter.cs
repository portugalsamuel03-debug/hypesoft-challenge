using System.Text.Json;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace Hypesoft.API.Extensions;

// O writer padrão do ASP.NET responde só a string "Healthy"/"Unhealthy", sem
// dizer QUAL dependência caiu. Este devolve o estado por check, o que é o que
// o desafio chama de "health checks detalhados" e o que torna o endpoint útil
// pra diagnóstico real.
//
// "description" é uma mensagem nossa, escrita à mão nos health checks. A
// exceção (check.Value.Exception) é deliberadamente OMITIDA: stack trace e
// string de conexão não devem vazar num endpoint público e sem autenticação.
// O erro completo continua indo pro log estruturado do Serilog.
public static class HealthCheckResponseWriter
{
    public static Task WriteDetailedJson(HttpContext context, HealthReport report)
    {
        context.Response.ContentType = "application/json; charset=utf-8";

        var payload = new
        {
            status = report.Status.ToString(),
            totalDurationMs = Math.Round(report.TotalDuration.TotalMilliseconds, 1),
            checks = report.Entries.Select(check => new
            {
                name = check.Key,
                status = check.Value.Status.ToString(),
                description = check.Value.Description,
                durationMs = Math.Round(check.Value.Duration.TotalMilliseconds, 1),
            }),
        };

        return context.Response.WriteAsync(JsonSerializer.Serialize(payload));
    }
}
