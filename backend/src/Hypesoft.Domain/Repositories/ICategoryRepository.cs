using Hypesoft.Domain.Entities;

namespace Hypesoft.Domain.Repositories;

// Interface fica no Domain, implementação (Mongo) fica na Infrastructure —
// é a "Dependency Inversion" do SOLID: Domain e Application não sabem que o
// banco é MongoDB, só enxergam este contrato.
public interface ICategoryRepository
{
    Task<Category?> GetByIdAsync(string id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Category>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<bool> ExistsByNameAsync(string name, string? excludeId = null, CancellationToken cancellationToken = default);
    Task AddAsync(Category category, CancellationToken cancellationToken = default);
    Task UpdateAsync(Category category, CancellationToken cancellationToken = default);
    Task DeleteAsync(string id, CancellationToken cancellationToken = default);
}
