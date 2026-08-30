# Hypesoft — Desafio Técnico (Sistema de Gestão de Produtos)

> Contexto permanente do projeto. Leia isto antes de qualquer tarefa.
> Origem do desafio: https://github.com/hypesoftlabs/desafio-1

## 1. Situação

Desafio técnico de processo seletivo. **Prazo: entrega na segunda-feira, 31/08/2026.**
Escopo desenhado para 1–2 semanas, sendo executado em ~1 dia. Prioridade absoluta é
**entregar tudo funcionando**, não entregar tudo implementado.

O desenvolvedor (Samuel) é **frontend (React/TS/Next.js)** e **nunca escreveu C#**.
Portanto:

- No backend, **explique brevemente o porquê** de cada padrão ao criar arquivos novos
  (1–2 linhas de comentário no topo do arquivo, não um tratado).
- No frontend, seja direto — é o território dele.

## 2. Regra de ouro

> Um `docker compose up -d` que sobe tudo de primeira vale mais que qualquer feature extra.

Se precisar escolher entre profundidade e funcionamento, escolha funcionamento.
Se algo do stack exigido não funcionar, **implemente o plano B e registre um ADR
explicando a decisão** — isso pontua, não penaliza.

## 3. Stack obrigatória (definida pelo desafio, não negociar)

**Backend**

- .NET 9 / C#
- Clean Architecture + DDD
- CQRS + MediatR
- Entity Framework Core com provider MongoDB (`MongoDB.EntityFrameworkCore`)
- FluentValidation, AutoMapper, Serilog
- xUnit + FluentAssertions

**Frontend**

- Next.js 14 (App Router) + TypeScript — **decidido**, em vez de Vite, para pontuar no diferencial de SSR
- TailwindCSS + shadcn/ui
- TanStack Query
- React Hook Form + Zod
- Recharts
- Vitest + React Testing Library

**Infra**

- MongoDB (banco principal)
- Keycloak (OAuth2 / OIDC)
- Docker + Docker Compose
- Nginx como reverse proxy

## 4. Estrutura de pastas (o avaliador vai conferir — siga literalmente)

```
backend/src/
├── Hypesoft.Domain/          # Entities, ValueObjects, DomainEvents, Repositories (interfaces), Services
├── Hypesoft.Application/     # Commands, Queries, Handlers, DTOs, Validators, Interfaces
├── Hypesoft.Infrastructure/  # Data, Repositories (impl), Services, Configurations
└── Hypesoft.API/             # Controllers, Middlewares, Filters, Extensions

frontend/src/
├── components/{ui,forms,charts,layout}/
├── pages/          # (ou app/ no App Router — manter a intenção da divisão)
├── hooks/
├── services/
├── stores/
├── types/
├── utils/
└── lib/
```

## 5. Requisitos funcionais

**Produtos** — CRUD completo. Campos: nome, descrição, preço, categoria, quantidade em
estoque. Validação de obrigatórios. Busca por nome.

**Categorias** — CRUD simples. Produto pertence a uma categoria. Filtro por categoria.

**Estoque** — atualização manual da quantidade. Listagem de produtos com estoque baixo
(**< 10 unidades**).

**Dashboard** — total de produtos cadastrados, valor total do estoque
(Σ preço × quantidade), lista de estoque baixo, gráfico de produtos por categoria.

**Autenticação** — login via Keycloak (OAuth2/OIDC), proteção de rotas no frontend,
autorização por roles, logout integrado.

## 6. Requisitos não-funcionais

- API < 500ms em consultas simples; paginação; cache; índices no Mongo
  (indexar ao menos `name`, `categoryId`, `stockQuantity`)
- Rate limiting, validação/sanitização de entrada, security headers, CORS correto
- Health checks, tratamento global de erros, mensagens de erro claras
- Logs estruturados com Serilog + correlationId
- Interface responsiva, validação em tempo real, feedback visual

## 7. Referência visual

Padrão **ShopSense Dashboard** (dribbble). Dashboard admin moderno: sidebar escura,
cards de métrica no topo, tabela densa, muito espaço em branco, cantos arredondados.
Não precisa ser pixel-perfect — precisa parecer profissional e ser responsivo.

## 8. Plano de execução — em ordem, não inverta

Cada bloco termina com **commit** e, se possível, com algo rodando.

| # | Bloco | Entrega do bloco |
|---|-------|------------------|
| 0 | Setup | Repo git, `.gitignore`, `.env.example`, estrutura de pastas vazia |
| 1 | **Infra** | `docker-compose.yml` com Mongo, Mongo Express, Keycloak (realm importado automaticamente), Nginx. Tudo sobe. |
| 2 | Domain + Application | Entidades, VOs, interfaces de repo, Commands/Queries, Handlers MediatR, DTOs, validators |
| 3 | Infrastructure + API | EF Core/Mongo, repositórios, DI, Controllers, Swagger, Serilog, health checks, middleware de erro, seed |
| 4 | Auth | Validação de JWT do Keycloak, autorização por roles, login/logout e rotas protegidas no front |
| 5 | Frontend | Dashboard, CRUD de produtos, categorias, busca, filtro, paginação, estoque baixo |
| 6 | Testes | xUnit no domínio e handlers, integração nos endpoints principais, Vitest em componentes-chave |
| 7 | Entrega | README, ADRs, Postman, teste do zero, **gravar o vídeo** |

**Bloco 1 é o mais crítico.** Se o Compose não sobe, nada mais importa.

## 9. Escopo — o que fazer e o que cortar

**Obrigatório (tudo isso entra)** — as 5 funcionalidades, a arquitetura em camadas,
CQRS de verdade (controller nunca chama repositório direto — sempre via MediatR),
Compose funcional, Swagger, seed de dados, testes, README, vídeo.

**Incluídos por serem baratos** — roles Admin/Manager/User no Keycloak,
Docker multi-stage build, rate limiting, security headers, 3 ADRs curtos.

**Só depois do checkpoint verde (ver §10)** — Redis, E2E com Playwright,
cobertura 85% via coverlet, exportação PDF.

**Não fazer** — GraphQL, SignalR/WebSockets, PWA, i18n. Custam 2–3h cada, alto risco de
quebrar o que já funciona, e agregam pouco. Justificar a ausência no README vale mais
que a implementação apressada.

## 10. Checkpoint verde (portão para os extras)

Nenhum extra começa antes destes seis itens estarem fechados:

1. `git clone` + `docker compose up -d` numa pasta limpa sobe tudo
2. Todas as funcionalidades obrigatórias funcionam pela UI
3. Swagger acessível e documentado
4. Testes passando
5. README completo
6. **Vídeo gravado**

O vídeo vem antes dos extras de propósito: se um extra explodir de madrugada, ainda
existe uma entrega completa e gravada.

## 11. Riscos conhecidos

**EF Core + MongoDB provider** — `MongoDB.EntityFrameworkCore` tem limitações reais de
tradução de LINQ (agregações, alguns `GroupBy`, projeções complexas). Se travar:
manter as interfaces de repositório no Domain e implementar com `MongoDB.Driver` puro na
Infrastructure. A arquitetura não muda, só a implementação. **Registrar em ADR.**
Não gastar mais de 30 minutos brigando com o provider.

**Keycloak** — deve subir com realm, client, roles e usuários **pré-configurados via
import de JSON** no boot. Configurar na mão pela UI custa uma hora e não é reproduzível
para o avaliador.

**Relógio** — se às 18h de domingo o obrigatório não estiver verde, congelar
tudo que for extra e ir direto para README + vídeo.

## 12. Convenções

**Commits** — Conventional Commits, desde o primeiro arquivo. Git Flow vale 15% da nota.
Commitar por bloco, nunca um commit gigante no final.

```
feat(products): add create product command handler
fix(api): resolve pagination offset in products endpoint
chore(docker): add keycloak realm import
docs(adr): record decision on mongodb driver fallback
test(domain): cover low stock threshold rule
```

Tipos: `feat` `fix` `docs` `style` `refactor` `test` `chore` `perf` `build`

**Branches** — `main` estável; trabalho em `feat/<bloco>` com merge ao fim de cada bloco.

**Código** — SOLID, sem lógica de negócio em controller, sem acesso a dados na Application,
Domain sem dependência de framework. Nomes em inglês no código; ADRs e README em português.

## 13. Entregáveis finais

- Repositório GitHub **público**
- README com visão geral, arquitetura, guia de instalação, decisões técnicas e o que
  ficou de fora (com justificativa)
- `docker-compose.yml` funcional + `.env.example`
- Banco populado com dados de exemplo
- Swagger documentado
- Testes automatizados
- ADRs curtos (10–15 linhas cada)
- Collection do Postman
- **Vídeo de 5 a 10 minutos**: demo das funcionalidades, decisões técnicas e por quê,
  tour pela arquitetura, e o que faria diferente com mais tempo

## 14. URLs padrão (manter, o desafio especifica)

| Serviço | URL |
|---|---|
| Frontend | http://localhost:3000 |
| API | http://localhost:5000 |
| Swagger | http://localhost:5000/swagger |
| Mongo Express | http://localhost:8081 |
| Keycloak | http://localhost:8080 |
