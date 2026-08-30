using Hypesoft.Application.DTOs;
using MediatR;

namespace Hypesoft.Application.Queries;

// Queries = "eu quero ler algo", nunca mudam estado. Separar de Commands
// deixa explícito quais handlers podem ter efeito colateral e quais não.
public record GetProductsQuery(
    int Page = 1,
    int PageSize = 10,
    string? SearchTerm = null,
    string? CategoryId = null) : IRequest<PagedResultDto<ProductDto>>;

public record GetProductByIdQuery(string Id) : IRequest<ProductDto?>;

public record GetLowStockProductsQuery : IRequest<IReadOnlyList<ProductDto>>;
