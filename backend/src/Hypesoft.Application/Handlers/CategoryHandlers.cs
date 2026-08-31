using AutoMapper;
using Hypesoft.Application.Commands;
using Hypesoft.Application.DTOs;
using Hypesoft.Application.Queries;
using Hypesoft.Domain.Entities;
using Hypesoft.Domain.Repositories;
using MediatR;

namespace Hypesoft.Application.Handlers;

public class CreateCategoryCommandHandler(ICategoryRepository categories, IMapper mapper)
    : IRequestHandler<CreateCategoryCommand, CategoryDto>
{
    public async Task<CategoryDto> Handle(CreateCategoryCommand request, CancellationToken cancellationToken)
    {
        var category = new Category(request.Name, request.Description, request.Color);
        await categories.AddAsync(category, cancellationToken);
        return mapper.Map<CategoryDto>(category);
    }
}

public class UpdateCategoryCommandHandler(ICategoryRepository categories, IMapper mapper)
    : IRequestHandler<UpdateCategoryCommand, CategoryDto>
{
    public async Task<CategoryDto> Handle(UpdateCategoryCommand request, CancellationToken cancellationToken)
    {
        var category = await categories.GetByIdAsync(request.Id, cancellationToken)
            ?? throw new KeyNotFoundException($"Categoria '{request.Id}' não encontrada.");

        category.Update(request.Name, request.Description, request.Color);
        await categories.UpdateAsync(category, cancellationToken);
        return mapper.Map<CategoryDto>(category);
    }
}

public class DeleteCategoryCommandHandler(ICategoryRepository categories, IProductRepository products)
    : IRequestHandler<DeleteCategoryCommand>
{
    public async Task Handle(DeleteCategoryCommand request, CancellationToken cancellationToken)
    {
        _ = await categories.GetByIdAsync(request.Id, cancellationToken)
            ?? throw new KeyNotFoundException($"Categoria '{request.Id}' não encontrada.");

        // Integridade referencial "manual": Mongo não tem FK, então a
        // checagem de "categoria em uso" precisa acontecer aqui na Application.
        if (await products.ExistsForCategoryAsync(request.Id, cancellationToken))
        {
            throw new InvalidOperationException("Não é possível excluir uma categoria que possui produtos associados.");
        }

        await categories.DeleteAsync(request.Id, cancellationToken);
    }
}

public class GetCategoriesQueryHandler(ICategoryRepository categories, IMapper mapper)
    : IRequestHandler<GetCategoriesQuery, IReadOnlyList<CategoryDto>>
{
    public async Task<IReadOnlyList<CategoryDto>> Handle(GetCategoriesQuery request, CancellationToken cancellationToken)
    {
        var items = await categories.GetAllAsync(cancellationToken);
        return mapper.Map<List<CategoryDto>>(items);
    }
}

public class GetCategoryByIdQueryHandler(ICategoryRepository categories, IMapper mapper)
    : IRequestHandler<GetCategoryByIdQuery, CategoryDto?>
{
    public async Task<CategoryDto?> Handle(GetCategoryByIdQuery request, CancellationToken cancellationToken)
    {
        var category = await categories.GetByIdAsync(request.Id, cancellationToken);
        return category is null ? null : mapper.Map<CategoryDto>(category);
    }
}
