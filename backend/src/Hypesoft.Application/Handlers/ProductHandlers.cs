using AutoMapper;
using Hypesoft.Application.Commands;
using Hypesoft.Application.DTOs;
using Hypesoft.Application.Queries;
using Hypesoft.Domain.Entities;
using Hypesoft.Domain.Repositories;
using MediatR;

namespace Hypesoft.Application.Handlers;

// Um Handler por Command/Query, cada um fazendo uma coisa só — é o que torna
// CQRS+MediatR testável: dá pra testar "criar produto" sem precisar montar um
// Controller ou um pipeline HTTP inteiro.
public class CreateProductCommandHandler(IProductRepository products, ICategoryRepository categories, IMapper mapper)
    : IRequestHandler<CreateProductCommand, ProductDto>
{
    public async Task<ProductDto> Handle(CreateProductCommand request, CancellationToken cancellationToken)
    {
        var product = new Product(request.Name, request.Description, request.Price, request.CategoryId, request.StockQuantity);
        await products.AddAsync(product, cancellationToken);
        var dtos = await GetProductsQueryHandler.MapWithCategoryNameAsync([product], categories, mapper, cancellationToken);
        return dtos[0];
    }
}

public class UpdateProductCommandHandler(IProductRepository products, ICategoryRepository categories, IMapper mapper)
    : IRequestHandler<UpdateProductCommand, ProductDto>
{
    public async Task<ProductDto> Handle(UpdateProductCommand request, CancellationToken cancellationToken)
    {
        var product = await products.GetByIdAsync(request.Id, cancellationToken)
            ?? throw new KeyNotFoundException($"Produto '{request.Id}' não encontrado.");

        product.Update(request.Name, request.Description, request.Price, request.CategoryId);
        await products.UpdateAsync(product, cancellationToken);
        var dtos = await GetProductsQueryHandler.MapWithCategoryNameAsync([product], categories, mapper, cancellationToken);
        return dtos[0];
    }
}

public class UpdateProductStockCommandHandler(IProductRepository products, ICategoryRepository categories, IMapper mapper)
    : IRequestHandler<UpdateProductStockCommand, ProductDto>
{
    public async Task<ProductDto> Handle(UpdateProductStockCommand request, CancellationToken cancellationToken)
    {
        var product = await products.GetByIdAsync(request.Id, cancellationToken)
            ?? throw new KeyNotFoundException($"Produto '{request.Id}' não encontrado.");

        product.UpdateStock(request.Quantity);
        await products.UpdateAsync(product, cancellationToken);
        var dtos = await GetProductsQueryHandler.MapWithCategoryNameAsync([product], categories, mapper, cancellationToken);
        return dtos[0];
    }
}

public class DeleteProductCommandHandler(IProductRepository products) : IRequestHandler<DeleteProductCommand>
{
    public async Task Handle(DeleteProductCommand request, CancellationToken cancellationToken)
    {
        _ = await products.GetByIdAsync(request.Id, cancellationToken)
            ?? throw new KeyNotFoundException($"Produto '{request.Id}' não encontrado.");

        await products.DeleteAsync(request.Id, cancellationToken);
    }
}

public class GetProductsQueryHandler(IProductRepository products, ICategoryRepository categories, IMapper mapper)
    : IRequestHandler<GetProductsQuery, PagedResultDto<ProductDto>>
{
    public async Task<PagedResultDto<ProductDto>> Handle(GetProductsQuery request, CancellationToken cancellationToken)
    {
        var (items, totalCount) = await products.GetPagedAsync(
            request.Page,
            request.PageSize,
            request.SearchTerm,
            request.CategoryId,
            request.SortBy,
            request.Descending,
            cancellationToken);

        var dtos = await MapWithCategoryNameAsync(items, categories, mapper, cancellationToken);

        return new PagedResultDto<ProductDto>
        {
            Items = dtos,
            Page = request.Page,
            PageSize = request.PageSize,
            TotalCount = totalCount,
        };
    }

    // Mongo não faz join automático (e o provider EF Core tem tradução de
    // LINQ limitada para isso — ver ADR de riscos). Resolver o nome da
    // categoria em memória, com um dicionário, é mais simples e barato do que
    // uma consulta N+1 por produto.
    internal static async Task<List<ProductDto>> MapWithCategoryNameAsync(
        IReadOnlyList<Product> items,
        ICategoryRepository categories,
        IMapper mapper,
        CancellationToken cancellationToken)
    {
        var allCategories = await categories.GetAllAsync(cancellationToken);
        // Um dicionário só, com nome e cor: a cor viaja no mesmo DTO para a
        // tabela de produtos colorir a tag sem uma segunda consulta.
        var byId = allCategories.ToDictionary(c => c.Id, c => (c.Name, c.Color));

        return items.Select(p =>
        {
            var dto = mapper.Map<ProductDto>(p);
            if (byId.TryGetValue(p.CategoryId, out var category))
            {
                dto.CategoryName = category.Name;
                dto.CategoryColor = category.Color;
            }
            return dto;
        }).ToList();
    }
}

public class GetProductByIdQueryHandler(IProductRepository products, ICategoryRepository categories, IMapper mapper)
    : IRequestHandler<GetProductByIdQuery, ProductDto?>
{
    public async Task<ProductDto?> Handle(GetProductByIdQuery request, CancellationToken cancellationToken)
    {
        var product = await products.GetByIdAsync(request.Id, cancellationToken);
        if (product is null)
        {
            return null;
        }

        var dtos = await GetProductsQueryHandler.MapWithCategoryNameAsync([product], categories, mapper, cancellationToken);
        return dtos[0];
    }
}

public class GetLowStockProductsQueryHandler(IProductRepository products, ICategoryRepository categories, IMapper mapper)
    : IRequestHandler<GetLowStockProductsQuery, IReadOnlyList<ProductDto>>
{
    public async Task<IReadOnlyList<ProductDto>> Handle(GetLowStockProductsQuery request, CancellationToken cancellationToken)
    {
        var items = await products.GetLowStockAsync(cancellationToken);
        return await GetProductsQueryHandler.MapWithCategoryNameAsync(items, categories, mapper, cancellationToken);
    }
}
