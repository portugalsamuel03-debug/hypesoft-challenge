using AutoMapper;
using Hypesoft.Application.DTOs;
using Hypesoft.Domain.Entities;

namespace Hypesoft.Application;

// Um único lugar para todo o mapeamento Entity -> DTO. Sem isso, cada Handler
// reescreveria "new ProductDto { Name = product.Name, ... }" na mão.
public class MappingProfile : Profile
{
    public MappingProfile()
    {
        CreateMap<Product, ProductDto>()
            .ForMember(d => d.Price, opt => opt.MapFrom(s => s.Price.Amount))
            .ForMember(d => d.IsLowStock, opt => opt.MapFrom(s => s.IsLowStock()))
            .ForMember(d => d.CategoryName, opt => opt.Ignore());

        CreateMap<Category, CategoryDto>();
    }
}
