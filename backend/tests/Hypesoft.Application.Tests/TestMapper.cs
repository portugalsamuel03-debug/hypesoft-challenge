using AutoMapper;
using Hypesoft.Application;

namespace Hypesoft.Application.Tests;

// Usa o MappingProfile de verdade (não um mock de IMapper) — assim os testes
// de Handler também detectam se alguém quebrar um mapeamento no profile.
public static class TestMapper
{
    public static IMapper Create()
    {
        var config = new MapperConfiguration(cfg => cfg.AddProfile<MappingProfile>());
        return config.CreateMapper();
    }
}
