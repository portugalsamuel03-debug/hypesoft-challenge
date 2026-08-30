using System.Net.Http.Headers;

namespace Hypesoft.API.IntegrationTests;

internal static class HttpClientExtensions
{
    // "Bearer Admin" / "Bearer Manager,Admin" — o TestAuthHandler interpreta
    // isso como as roles do usuário de teste. Sem chamar isso, a requisição
    // vai sem Authorization nenhum (simula usuário anônimo, pra testar 401).
    public static void AuthenticateAs(this HttpClient client, params string[] roles) =>
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", string.Join(",", roles));
}
