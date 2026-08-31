# Hypesoft — Sistema de Gestão de Produtos

Desafio técnico da Hypesoft: um sistema de gestão de produtos, categorias e
estoque com dashboard, autenticação via Keycloak e autorização por role.

> Repositório do desafio original: https://github.com/hypesoftlabs/desafio-1
> Repositório desta implementação: https://github.com/portugalsamuel03-debug/hypesoft-challenge

## Sumário

- [Visão geral](#visão-geral)
- [Stack](#stack)
- [Arquitetura](#arquitetura)
- [Como rodar](#como-rodar)
- [URLs e credenciais](#urls-e-credenciais)
- [Funcionalidades](#funcionalidades)
- [Testes](#testes)
- [Decisões técnicas (ADRs)](#decisões-técnicas-adrs)
- [O que ficou de fora](#o-que-ficou-de-fora)
- [Postman](#postman)
- [Estrutura de pastas](#estrutura-de-pastas)

## Visão geral

CRUD de produtos e categorias, controle de estoque com alerta de estoque
baixo, dashboard com métricas e gráfico, e login via Keycloak (OAuth2/OIDC)
com três roles (`Admin`, `Manager`, `User`) cada uma com um nível de acesso
diferente na API e na interface.

Interface clara inspirada na organização do [ShopSense](https://dribbble.com/shots/24351485-ShopSense-Sales-Dashboard),
com violeta `#7D00FF`, tipografia Geist local e símbolo Hypesoft no login,
na navegação e no ícone do app. O [SVG original](https://www.hypesoft.com.br/icon.svg)
é servido pelo próprio frontend; não depende do site da marca em runtime.
Uso de identidade visual para este desafio técnico, sem apresentar a aplicação
como produto oficial da Hypesoft. Origem registrada em
[brand/README.md](frontend/public/brand/README.md).

## Stack

| Camada | Tecnologias |
|---|---|
| Backend | .NET 9, Clean Architecture + DDD, CQRS com MediatR, MongoDB (via `MongoDB.Driver`), FluentValidation, AutoMapper, Serilog |
| Frontend | Next.js 14 (App Router), TypeScript, TailwindCSS, componentes estilo shadcn/ui, TanStack Query, React Hook Form + Zod, Recharts |
| Infra | MongoDB, Keycloak, Nginx, Docker Compose |
| Testes | xUnit + FluentAssertions + Moq + Testcontainers (backend), Vitest + Testing Library e Playwright E2E (frontend) |

## Arquitetura

```mermaid
flowchart TB
    subgraph Cliente
        Browser["Navegador"]
    end

    subgraph Docker["docker compose"]
        Frontend["Next.js<br/>:3000"]
        Nginx["Nginx<br/>:80 (proxy /api e /swagger)"]
        API["Hypesoft.API<br/>:5000"]
        Keycloak["Keycloak<br/>:8080"]
        Mongo[("MongoDB<br/>:27017")]
        MongoExpress["Mongo Express<br/>:8081"]
    end

    Browser -->|login/logout, dashboard, CRUD| Frontend
    Browser -->|redirect OAuth2| Keycloak
    Browser -->|JavaScript: HTTP + Bearer token| API
    Frontend -->|troca code por token / userinfo| Keycloak
    Nginx --> API
    Nginx --> Keycloak
    API -->|valida JWT| Keycloak
    API --> Mongo
    MongoExpress --> Mongo
```

O backend segue Clean Architecture com quatro camadas:

```
Hypesoft.Domain          # Entidades ricas, Value Objects, interfaces de repositório — sem dependência de framework
Hypesoft.Application     # Commands/Queries/Handlers (CQRS via MediatR), DTOs, Validators
Hypesoft.Infrastructure  # Implementação dos repositórios (MongoDB.Driver), seed, health checks
Hypesoft.API             # Controllers, autenticação, middlewares, Swagger
```

Regra seguida à risca: **controller nunca fala com repositório direto** —
tudo passa por um Command ou Query do MediatR.

Veja os [diagramas C4 de contexto, containers e componentes](docs/architecture/c4.md)
para os limites do sistema, o fluxo real de autenticação e os componentes internos
da API, incluindo cache e invalidação.

## Como rodar

Pré-requisitos: Docker e Docker Compose. Nada mais precisa estar instalado
na máquina — todo o resto (Mongo, Keycloak, .NET, Node) roda em container.

```bash
git clone https://github.com/portugalsamuel03-debug/hypesoft-challenge.git
cd hypesoft-challenge
cp .env.example .env
docker compose up -d
```

Aguarde todos os containers ficarem `healthy` (leva cerca de 1–2 minutos na
primeira vez, por causa do build das imagens e do boot do Keycloak):

```bash
docker compose ps
```

Pronto — acesse http://localhost:3000 e faça login com um dos usuários de
teste (tabela abaixo). O banco já sobe populado com 4 categorias e 13
produtos de exemplo.

Para derrubar tudo (incluindo os dados): `docker compose down -v`.

## URLs e credenciais

| Serviço | URL |
|---|---|
| Frontend | http://localhost:3000 |
| API | http://localhost:5000 |
| Swagger | http://localhost:5000/swagger |
| Mongo Express | http://localhost:8081 |
| Keycloak (admin console) | http://localhost:8080 |

**Usuários de teste** (senha entre parênteses):

| Usuário | Role | Pode... |
|---|---|---|
| `admin@hypesoft.com` (`Admin@123`) | Admin | Tudo, incluindo excluir produtos/categorias |
| `manager@hypesoft.com` (`Manager@123`) | Manager | Criar/editar produtos e categorias, atualizar estoque |
| `user@hypesoft.com` (`User@123`) | User | Só leitura (dashboard, listagens) |

**Admin do Keycloak** (para ver/editar o realm pela UI): `admin` / `admin123`.
**Mongo Express**: `admin` / `admin123`. Todas essas credenciais são só de
ambiente local — ver `.env.example`.

## Funcionalidades

- **Mobile** — cabeçalho com marca/menu e usuário/saída em linhas separadas, menu
  lateral acessível, navegação por teclado, tabelas com rolagem horizontal própria
  e formulários adaptados a telas pequenas e modo paisagem.
- **Produtos** — CRUD completo (nome, descrição, preço, categoria, estoque),
  busca por nome, filtro por categoria, paginação.
- **Categorias** — CRUD simples; exclusão é bloqueada (409) se a categoria
  tiver produtos associados.
- **Estoque** — atualização manual da quantidade (fluxo separado do CRUD do
  produto); produtos com menos de 10 unidades aparecem como "estoque baixo".
- **Dashboard** — total de produtos, valor total em estoque
  (Σ preço × quantidade), lista de estoque baixo, gráfico de produtos por
  categoria e proporção de produtos com estoque regular (10 ou mais unidades).
  Estoque baixo com busca, filtro por categoria e ordenação por produto/categoria/
  quantidade; menor estoque primeiro por padrão e seletor de ordenação no mobile.
  Todos os indicadores usam os dados reais da API, sem séries históricas fictícias.
- **Observabilidade** — logs estruturados com Serilog e correlationId; `/health/live`
  responde só pela vivacidade do processo e `/health/ready` checa Mongo e Keycloak
  de verdade, devolvendo JSON com status e duração por dependência.
- **Performance** — Output Cache autenticado de 30s com invalidação por escrita
  ([ADR 0006](docs/adr/0006-output-cache.md)), índices em `Name`/`CategoryId`/
  `StockQuantity`, paginação e compressão gzip no Nginx (-78% no payload de
  produtos).
- **Autenticação** — login via Keycloak, saída da sessão do app, rotas protegidas no
  frontend (middleware), autorização por role tanto na API
  (`[Authorize(Roles = ...)]`) quanto na UI (botões escondidos conforme a
  role — só de UX, quem garante é a API).
  Consultas não renovam o cookie, para impedir restauração da sessão por respostas
  atrasadas durante o logout ([ADR 0007](docs/adr/0007-read-only-session-queries.md)).
  A saída é integrada com o Keycloak (RP-Initiated Logout): além de limpar a
  sessão do app, encerra a sessão SSO, então o "Entrar" seguinte volta a pedir
  credenciais. A validade do cookie fica fixa desde o login; não há refresh do
  access token nem revogação de tokens já emitidos.
- **Identidade visual** — tela de login do Keycloak com tema próprio
  (`infra/keycloak/themes/hypesoft`), herdando `keycloak.v2` e sobrescrevendo só as
  cores e a marca, para o login não quebrar a identidade entre o app e o Keycloak.

## Testes

### Cache de consultas

Produtos (lista e estoque baixo), categorias e resumo do dashboard usam **Output Cache
em memória por 30 segundos**. Todas as consultas continuam autenticadas; filtros e
paginação têm entradas separadas. Criar, editar, excluir ou atualizar estoque invalida
as consultas imediatamente pelo pipeline MediatR. O cache é local a uma instância da
API, com limite de 32 MiB; browsers/proxies recebem `private, no-store`.
Detalhes e limitações na [ADR 0006](docs/adr/0006-authenticated-catalog-output-cache.md).

### Executar a suíte

```bash
# Backend (precisa de Docker rodando — os testes de integração sobem um MongoDB real)
cd backend
dotnet test Hypesoft.sln

# Frontend
cd frontend
npm ci
npm run test

# E2E: com o Compose healthy, usa login real e limpa os dados criados
npx playwright install chromium
npm run test:e2e
```

74 testes no backend (Domain, Application/Handlers, integração de todos os
endpoints incluindo `GET /{id}`, validators, cache, invalidação e autorização) e 25 no frontend (utils, formulários,
hooks, navegação mobile e filtros/ordenação do dashboard) — todos passando.
Há também **7 cenários E2E** (Chromium desktop/mobile) com Keycloak, API e Mongo reais,
cobrindo login, permissões, saída da sessão, CRUD, estoque, filtros/ordenação e mobile.
Veja [como rodar e diagnosticar os E2E](docs/testing/e2e.md).

Cobertura de linhas do backend em **90,4%** (branches 61,7%), acima dos 85% pedidos
no desafio. Para medir:

```bash
dotnet test backend/Hypesoft.sln --collect:"XPlat Code Coverage"
```

`Money.ToString("C")` fica sem teste de propósito: o formato de moeda depende da
cultura do processo e a API não fixa `InvariantGlobalization`, então um literal
seria frágil entre máquinas.

## Decisões técnicas (ADRs)

Decisões que fugiram do caminho óbvio, com o porquê, ficam registradas em
`docs/adr/`:

- [0001 — Fixar versão do AutoMapper](docs/adr/0001-automapper-version-pin.md)
- [0002 — MongoDB.Driver em vez do provider EF Core Mongo](docs/adr/0002-mongodb-driver-over-ef-core.md)
- [0003 — Client Keycloak confidencial + NextAuth](docs/adr/0003-keycloak-confidential-client-nextauth.md)
- [0004 — Provider Keycloak manual no NextAuth (sem discovery automático)](docs/adr/0004-nextauth-manual-oauth-endpoints.md)
- [0005 — Testes de integração com Testcontainers + auth fake](docs/adr/0005-integration-tests-testcontainers.md)
- [0006 — Output Cache autenticado em memória](docs/adr/0006-authenticated-catalog-output-cache.md)
- [0007 — Consultas de sessão sem renovação de cookies](docs/adr/0007-read-only-session-queries.md)
- [0008 — Logout integrado com o Keycloak (RP-Initiated Logout)](docs/adr/0008-rp-initiated-logout.md)

O [HANDOFF.md](HANDOFF.md) tem o histórico bloco a bloco do desenvolvimento,
incluindo os problemas não-óbvios encontrados no caminho (e como foram
resolvidos) — útil se algum comportamento parecer estranho e você quiser
entender a razão.

## O que ficou de fora

Deliberadamente não implementados neste escopo, com o motivo. Os primeiros estão
em **"Pontos Extras (Opcionais)"** do desafio; os dois últimos são de
**"Diferenciais"** e ficaram de fora conscientemente:

| Item | Por quê |
|---|---|
| GraphQL | REST já atende o caso de uso; GraphQL adicionaria complexidade sem ganho neste escopo. |
| SignalR / WebSockets | Nenhuma funcionalidade do desafio precisa de atualização em tempo real. |
| PWA | Fora do escopo funcional pedido; não há caso de uso offline aqui. |
| i18n | A aplicação é toda em português e tem público único. A tela do Keycloak segue em inglês: localizá-la exigiria habilitar i18n no realm, o que só faria sentido junto de um i18n de verdade no app. |
| Exportação em PDF | Nenhum relatório do escopo precisa sair da tela; o dashboard é operacional, não um documento. |
| Redis | O Output Cache em memória atende a instância única atual; Redis e invalidação distribuída fariam sentido ao escalar horizontalmente. |
| Métricas customizadas / APM | Há logs estruturados com correlationId e health checks por dependência. Métricas exigiriam um coletor (Prometheus/OpenTelemetry) no Compose, e a regra do projeto foi não arriscar o `docker compose up` por observabilidade que ninguém consumiria numa avaliação local. |
| Testes de mutação | A suíte tem 74 testes e 90,4% de cobertura; mutação seria o passo seguinte, para medir a *qualidade* dessas asserções — mas o retorno não se paga no prazo desta entrega. |

## Postman

Collection em [`postman/Hypesoft.postman_collection.json`](postman/Hypesoft.postman_collection.json),
com uma pasta "Auth" que pega o token do Keycloak automaticamente (script
de pre-request) e salva numa variável de coleção usada pelas outras
requisições. Importe a collection e o ambiente
[`postman/Hypesoft.postman_environment.json`](postman/Hypesoft.postman_environment.json)
no Postman, rode a requisição "Login" dentro de "Auth" primeiro, e as
demais requisições já saem autenticadas.

## Estrutura de pastas

```
backend/src/
├── Hypesoft.Domain/          # Entities, ValueObjects, Repositories (interfaces)
├── Hypesoft.Application/     # Commands, Queries, Handlers, DTOs, Validators
├── Hypesoft.Infrastructure/  # Repositórios (MongoDB.Driver), seed, health checks
└── Hypesoft.API/             # Controllers, Auth, Middlewares, Extensions
backend/tests/
├── Hypesoft.Domain.Tests/
├── Hypesoft.Application.Tests/
└── Hypesoft.API.IntegrationTests/

frontend/src/
├── app/                # Rotas (App Router) — (app)/ é a área autenticada, login/ fica fora
├── components/{ui,forms,charts,layout,providers}/
├── hooks/              # TanStack Query hooks + useRoles
├── services/           # Chamadas HTTP à API
├── types/
└── lib/                # api-client, utils

infra/
├── keycloak/           # Realm exportado (roles, client, usuários de teste)
└── nginx/              # Reverse proxy (/api, /swagger)

docs/adr/                # Registro de decisões técnicas
```
