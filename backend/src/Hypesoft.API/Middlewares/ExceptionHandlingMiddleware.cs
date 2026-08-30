using System.Net;
using System.Text.Json;
using FluentValidation;
using Serilog;

namespace Hypesoft.API.Middlewares;

// Middleware global de erro: nenhum Controller tem try/catch. Toda exceção
// sobe até aqui e vira uma resposta JSON consistente ({ traceId, message,
// errors }) — o front sempre sabe o formato do erro, não importa o handler.
public class ExceptionHandlingMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (Exception ex)
        {
            await HandleExceptionAsync(context, ex);
        }
    }

    private static async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        var correlationId = context.Items["CorrelationId"]?.ToString() ?? context.TraceIdentifier;

        var (statusCode, message, errors) = exception switch
        {
            ValidationException validationException => (
                HttpStatusCode.BadRequest,
                "Um ou mais campos são inválidos.",
                validationException.Errors.Select(e => e.ErrorMessage).ToArray()),
            KeyNotFoundException => (HttpStatusCode.NotFound, exception.Message, Array.Empty<string>()),
            InvalidOperationException => (HttpStatusCode.Conflict, exception.Message, Array.Empty<string>()),
            ArgumentException => (HttpStatusCode.BadRequest, exception.Message, Array.Empty<string>()),
            _ => (HttpStatusCode.InternalServerError, "Ocorreu um erro inesperado.", Array.Empty<string>()),
        };

        if (statusCode == HttpStatusCode.InternalServerError)
        {
            Log.Error(exception, "Erro não tratado. CorrelationId: {CorrelationId}", correlationId);
        }
        else
        {
            Log.Warning("Erro de requisição ({StatusCode}): {Message}. CorrelationId: {CorrelationId}", (int)statusCode, message, correlationId);
        }

        context.Response.ContentType = "application/json";
        context.Response.StatusCode = (int)statusCode;

        var payload = JsonSerializer.Serialize(new
        {
            traceId = correlationId,
            message,
            errors,
        });

        await context.Response.WriteAsync(payload);
    }
}
