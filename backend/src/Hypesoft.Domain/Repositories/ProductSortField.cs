namespace Hypesoft.Domain.Repositories;

// Enum em vez de string solta no contrato do repositório: o conjunto de campos
// ordenáveis é fechado e conhecido, então deixar o compilador garantir isso
// evita que um nome de campo inválido viaje da API até a consulta no banco.
// Fica no Domain porque faz parte do contrato de IProductRepository.
public enum ProductSortField
{
    Name,
    Price,
    Stock,
}
