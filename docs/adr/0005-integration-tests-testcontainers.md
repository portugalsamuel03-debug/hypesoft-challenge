# ADR 0005 — Testes de integração com Testcontainers + auth fake

**Status:** Aceito

**Contexto:** o Bloco 6 pede testes de integração nos endpoints principais
da API. A API depende de MongoDB (via `MongoDB.Driver`, ver ADR 0002) e de
JWT do Keycloak (ver ADR 0003/0004). Testar contra um Keycloak de verdade
tornaria os testes lentos, frágeis (dependeria de rede/realm configurado) e
fora de escopo — autenticação já foi validada manualmente e via curl no
Bloco 4; o que o Bloco 6 precisa validar é a autorização por role dentro da
própria API.

**Decisão:**

1. **MongoDB real via Testcontainers** (`Testcontainers.MongoDb`), não um
   mock de repositório nem um banco em memória. Os testes de integração
   exercitam a stack completa: Controller → MediatR → Handler → Repositório
   → Mongo — exatamente a garantia que "teste de integração" deveria dar.
2. **Autenticação trocada por um `TestAuthHandler`** que lê
   `Authorization: Bearer <Role1>,<Role2>` e monta um `ClaimsPrincipal` com
   essas roles diretamente, sem validar token nenhum. Isso testa a
   autorização (`[Authorize(Roles = ...)]`) sem depender de um Keycloak de
   verdade — a validação do JWT em si já é responsabilidade do
   `AuthenticationExtensions.cs`, testada manualmente no Bloco 4.
3. **Um único container compartilhado entre as classes de teste**, via
   `[Collection("Integration")]` + `ICollectionFixture`. Cada
   `IClassFixture` isolado subiria seu próprio container em paralelo — a
   corrida entre os dois containers derrubava o boot da API nos testes
   (erro "entry point exited without ever building an IHost").

**Justificativa:** testar contra infraestrutura real (Mongo) mas trocar só
a fronteira de autenticação por um fake é o equilíbrio certo pra este
projeto — cobre os bugs que mais importam (autorização por role, regras de
negócio via handler real, serialização real do Mongo) sem pagar o custo de
orquestrar Keycloak nos testes.
