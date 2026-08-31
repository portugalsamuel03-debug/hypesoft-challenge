using Hypesoft.Domain.Entities;
using Hypesoft.Application.DTOs;
using MediatR;

namespace Hypesoft.Application.Commands;

public record CreateCategoryCommand(string Name, string? Description, CategoryColor Color = CategoryColor.Violet) : IRequest<CategoryDto>;

public record UpdateCategoryCommand(string Id, string Name, string? Description, CategoryColor Color = CategoryColor.Violet) : IRequest<CategoryDto>;

public record DeleteCategoryCommand(string Id) : IRequest;
