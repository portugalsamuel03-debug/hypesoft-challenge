namespace Hypesoft.API;

// Nomes de role exatamente como cadastrados no realm do Keycloak
// (infra/keycloak/realm-export.json). Ficam aqui (API), não no Domain — quem
// é "Admin" é uma decisão de autenticação/autorização, não uma regra de
// negócio do produto/estoque.
public static class Roles
{
    public const string Admin = "Admin";
    public const string Manager = "Manager";
    public const string User = "User";

    public const string ManagerOrAdmin = $"{Admin},{Manager}";
    public const string Any = $"{Admin},{Manager},{User}";
}
