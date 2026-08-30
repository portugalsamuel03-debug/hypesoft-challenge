namespace Hypesoft.Application.DTOs;

// Envelope genérico de paginação: evita reescrever Page/PageSize/TotalCount
// em cada DTO de listagem (Produtos hoje, o que mais precisar amanhã).
public class PagedResultDto<T>
{
    public IReadOnlyList<T> Items { get; set; } = [];
    public int Page { get; set; }
    public int PageSize { get; set; }
    public long TotalCount { get; set; }
    public int TotalPages => PageSize == 0 ? 0 : (int)Math.Ceiling(TotalCount / (double)PageSize);
}
