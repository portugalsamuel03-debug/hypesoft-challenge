using Hypesoft.API.Caching;
using Hypesoft.Application.Commands;
using Hypesoft.Application.DTOs;
using Hypesoft.Application.Queries;
using Hypesoft.Domain.Repositories;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace Hypesoft.API.Controllers;

// Controller "burro" de propósito: só recebe HTTP, monta um Command/Query e
// manda pro MediatR. Nenhuma regra de negócio mora aqui — é a regra de ouro
// do CQRS que o CLAUDE.md pede ("controller nunca chama repositório direto").
//
// Autorização: [Authorize] na classe exige qualquer usuário autenticado
// (Admin/Manager/User) para leitura. Escrita e exclusão são restritas por
// ação abaixo — ver Roles.cs para o motivo de cada corte.
[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
[Authorize]
public class ProductsController(IMediator mediator) : ControllerBase
{
    /// <summary>Lista produtos paginados, com busca por nome, filtro por categoria e ordenação.</summary>
    /// <param name="sortBy">Campo de ordenação: <c>Name</c>, <c>Price</c> ou <c>Stock</c>. Padrão: <c>Name</c>.</param>
    /// <param name="descending">Inverte a ordem. Padrão: crescente.</param>
    [HttpGet]
    [OutputCache(PolicyName = CatalogCachePolicy.Name)]
    [ProducesResponseType(typeof(PagedResultDto<ProductDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<PagedResultDto<ProductDto>>> GetAll(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] string? search = null,
        [FromQuery] string? categoryId = null,
        // Enum e não string: o ASP.NET recusa um valor fora do conjunto com 400
        // automaticamente, então um campo inválido nunca chega à consulta.
        [FromQuery] ProductSortField sortBy = ProductSortField.Name,
        [FromQuery] bool descending = false,
        CancellationToken cancellationToken = default)
    {
        var result = await mediator.Send(
            new GetProductsQuery(page, pageSize, search, categoryId, sortBy, descending),
            cancellationToken);
        return Ok(result);
    }

    /// <summary>Produtos com estoque abaixo de 10 unidades.</summary>
    [HttpGet("low-stock")]
    [OutputCache(PolicyName = CatalogCachePolicy.Name)]
    [ProducesResponseType(typeof(IReadOnlyList<ProductDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ProductDto>>> GetLowStock(CancellationToken cancellationToken)
    {
        var result = await mediator.Send(new GetLowStockProductsQuery(), cancellationToken);
        return Ok(result);
    }

    [HttpGet("{id}")]
    [ProducesResponseType(typeof(ProductDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ProductDto>> GetById(string id, CancellationToken cancellationToken)
    {
        var result = await mediator.Send(new GetProductByIdQuery(id), cancellationToken);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPost]
    [Authorize(Roles = Roles.ManagerOrAdmin)]
    [ProducesResponseType(typeof(ProductDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<ProductDto>> Create(CreateProductRequest request, CancellationToken cancellationToken)
    {
        var command = new CreateProductCommand(request.Name, request.Description, request.Price, request.CategoryId, request.StockQuantity);
        var result = await mediator.Send(command, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = Roles.ManagerOrAdmin)]
    [ProducesResponseType(typeof(ProductDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ProductDto>> Update(string id, UpdateProductRequest request, CancellationToken cancellationToken)
    {
        var command = new UpdateProductCommand(id, request.Name, request.Description, request.Price, request.CategoryId);
        var result = await mediator.Send(command, cancellationToken);
        return Ok(result);
    }

    /// <summary>Atualização manual da quantidade em estoque (fluxo separado do CRUD completo).</summary>
    [HttpPatch("{id}/stock")]
    [Authorize(Roles = Roles.ManagerOrAdmin)]
    [ProducesResponseType(typeof(ProductDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ProductDto>> UpdateStock(string id, UpdateStockRequest request, CancellationToken cancellationToken)
    {
        var result = await mediator.Send(new UpdateProductStockCommand(id, request.Quantity), cancellationToken);
        return Ok(result);
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = Roles.Admin)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(string id, CancellationToken cancellationToken)
    {
        await mediator.Send(new DeleteProductCommand(id), cancellationToken);
        return NoContent();
    }
}

public record CreateProductRequest(string Name, string? Description, decimal Price, string CategoryId, int StockQuantity);
public record UpdateProductRequest(string Name, string? Description, decimal Price, string CategoryId);
public record UpdateStockRequest(int Quantity);
