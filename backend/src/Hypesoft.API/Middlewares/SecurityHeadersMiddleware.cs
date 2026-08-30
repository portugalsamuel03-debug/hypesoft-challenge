namespace Hypesoft.API.Middlewares;

// Headers de segurança básicos exigidos pelo desafio (§6). Uma API JSON pura
// não precisa de uma política de CSP elaborada, mas esses quatro cobrem os
// vetores mais comuns (MIME sniffing, clickjacking, vazamento de referrer).
public class SecurityHeadersMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context)
    {
        context.Response.Headers["X-Content-Type-Options"] = "nosniff";
        context.Response.Headers["X-Frame-Options"] = "DENY";
        context.Response.Headers["Referrer-Policy"] = "no-referrer";
        context.Response.Headers["X-XSS-Protection"] = "0";

        await next(context);
    }
}
