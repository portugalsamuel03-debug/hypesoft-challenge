# ADR 0006 — Output Cache autenticado em memória

**Status:** aceito · **Data:** 31/08/2026

O requisito de cache precisa ser atendido na API, além do TanStack Query no navegador.
Usamos Output Cache nativo do ASP.NET Core, sem nova dependência ou serviço no Compose.
Uma política explícita permite GET/HEAD autenticados (a política padrão não permite).
Autenticação, autorização e rate limiting executam **antes** do cache em todo request.
Só respostas 200 sem cookies são armazenadas, por 30s, até 32 MiB (1 MiB por resposta).
A chave varia por URL completa, query string, Origin (CORS) e versão do catálogo.
Os DTOs são iguais para Admin/Manager/User; não há dados pessoais ou segregação por tenant.
Se isso mudar, a chave deverá incluir o escopo de acesso antes de manter o compartilhamento.
Cada comando de escrita bem-sucedido incrementa a versão global no pipeline MediatR.
Isso invalida listas, estoque baixo e dashboard, inclusive nomes de categorias, sem
permitir que uma leitura concorrente republique dados antigos na versão nova.
Entradas antigas expiram pelo TTL; o limite de memória evita crescimento ilimitado.
`Cache-Control: private, no-store` evita cache no navegador/proxy; correlationId é renovado por request.
O estado é local ao processo: múltiplas réplicas exigiriam cache e invalidação distribuídos.
Alterações externas ao Mongo aparecem após o TTL; não são observadas pelo pipeline.

Referência: [Output Cache no ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/performance/caching/output?view=aspnetcore-9.0).
