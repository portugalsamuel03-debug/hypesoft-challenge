using Hypesoft.Application.DTOs;
using MediatR;

namespace Hypesoft.Application.Queries;

public record GetCategoriesQuery : IRequest<IReadOnlyList<CategoryDto>>;

public record GetCategoryByIdQuery(string Id) : IRequest<CategoryDto?>;
