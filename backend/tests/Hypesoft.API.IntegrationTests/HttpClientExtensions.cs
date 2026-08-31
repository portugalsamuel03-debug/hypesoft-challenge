using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Hypesoft.API.IntegrationTests;

internal static class HttpClientExtensions
{
    // Mesmas opções da API (ver Program.cs): enums viajam como string. Sem o
    // conversor aqui, o cliente de teste não consegue ler "categoryColor":
    // "Blue" e falha na desserialização — foi o que quebrou 15 testes quando
    // o JsonStringEnumConverter entrou na API.
    public static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    // "Bearer Admin" / "Bearer Manager,Admin" — o TestAuthHandler interpreta
    // isso como as roles do usuário de teste. Sem chamar isso, a requisição
    // vai sem Authorization nenhum (simula usuário anônimo, pra testar 401).
    public static void AuthenticateAs(this HttpClient client, params string[] roles) =>
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", string.Join(",", roles));

    public static Task<T?> GetJsonAsync<T>(this HttpClient client, string url) =>
        client.GetFromJsonAsync<T>(url, Json);

    public static Task<T?> ReadJsonAsync<T>(this HttpContent content) =>
        content.ReadFromJsonAsync<T>(Json);
}
