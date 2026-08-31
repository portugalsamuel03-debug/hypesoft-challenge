using Hypesoft.Domain.Entities;

namespace Hypesoft.Domain.Repositories;

public interface IProductRepository
{
    Task<Product?> GetByIdAsync(string id, CancellationToken cancellationToken = default);

    // Retorna também o total (sem paginação) porque a UI precisa montar os
    // controles de paginação (total de páginas) sem uma segunda consulta.
    // A ordenação é parâmetro da consulta, não algo aplicado depois: a lista é
    // paginada no banco, então ordenar só a página já retornada daria "o mais
    // barato desta página" em vez do mais barato do catálogo.
    Task<(IReadOnlyList<Product> Items, long TotalCount)> GetPagedAsync(
        int page,
        int pageSize,
        string? searchTerm = null,
        string? categoryId = null,
        ProductSortField sortBy = ProductSortField.Name,
        bool descending = false,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Product>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Product>> GetLowStockAsync(CancellationToken cancellationToken = default);
    Task<bool> ExistsForCategoryAsync(string categoryId, CancellationToken cancellationToken = default);
    Task AddAsync(Product product, CancellationToken cancellationToken = default);
    Task UpdateAsync(Product product, CancellationToken cancellationToken = default);
    Task DeleteAsync(string id, CancellationToken cancellationToken = default);
}
