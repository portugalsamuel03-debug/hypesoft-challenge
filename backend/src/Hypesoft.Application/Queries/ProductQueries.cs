using Hypesoft.Application.DTOs;
using Hypesoft.Domain.Repositories;
using MediatR;

namespace Hypesoft.Application.Queries;

// Queries = "eu quero ler algo", nunca mudam estado. Separar de Commands
// deixa explícito quais handlers podem ter efeito colateral e quais não.
// SortBy/Descending viajam como parte da consulta ate o banco: a lista e paginada
// no servidor, entao ordenar depois de receber a pagina daria "o mais barato
// DESTA pagina" em vez do mais barato do catalogo.
public record GetProductsQuery(
    int Page = 1,
    int PageSize = 10,
    string? SearchTerm = null,
    string? CategoryId = null,
    ProductSortField SortBy = ProductSortField.Name,
    bool Descending = false) : IRequest<PagedResultDto<ProductDto>>;

public record GetProductByIdQuery(string Id) : IRequest<ProductDto?>;

public record GetLowStockProductsQuery : IRequest<IReadOnlyList<ProductDto>>;
