using Hypesoft.Application.DTOs;
using MediatR;

namespace Hypesoft.Application.Commands;

// Commands = "eu quero mudar algo" (CQRS). Cada um vira uma mensagem que o
// MediatR entrega a exatamente um Handler — o Controller nunca fala com o
// repositório diretamente, sempre passa por aqui.
public record CreateProductCommand(
    string Name,
    string? Description,
    decimal Price,
    string CategoryId,
    int StockQuantity) : IRequest<ProductDto>;

public record UpdateProductCommand(
    string Id,
    string Name,
    string? Description,
    decimal Price,
    string CategoryId) : IRequest<ProductDto>;

public record UpdateProductStockCommand(string Id, int Quantity) : IRequest<ProductDto>;

public record DeleteProductCommand(string Id) : IRequest;
