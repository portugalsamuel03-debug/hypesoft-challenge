using Hypesoft.Application.Commands;
using MediatR;

namespace Hypesoft.API.Caching;

// A invalidação fica no pipeline: todos os pontos de escrita passam pelo MediatR.
// Só invalidamos após sucesso; categorias também afetam nomes e gráficos de produtos.
public sealed class InvalidateCatalogCacheBehavior<TRequest, TResponse>(CatalogCachePolicy cache)
    : IPipelineBehavior<TRequest, TResponse> where TRequest : notnull
{
    public async Task<TResponse> Handle(TRequest request, RequestHandlerDelegate<TResponse> next,
        CancellationToken cancellationToken)
    {
        var response = await next();

        if (request is CreateProductCommand or UpdateProductCommand or UpdateProductStockCommand
            or DeleteProductCommand or CreateCategoryCommand or UpdateCategoryCommand or DeleteCategoryCommand)
            cache.Invalidate();

        return response;
    }
}
