# HANDOFF — Desafio Técnico Hypesoft

> **Para o assistente de IA que está lendo isto:** este documento é autossuficiente.
> Ele contém tudo que você precisa para continuar o projeto sem histórico de conversa
> anterior. Leia por completo antes de escrever qualquer código.
>
> **Para o desenvolvedor:** atualize a seção §2 (Estado atual) ao fim de cada bloco.
> É o que mantém este documento útil.

---

## 1. Contexto

Desafio técnico de processo seletivo da **Hypesoft**. Origem:
https://github.com/hypesoftlabs/desafio-1

**Entrega: segunda-feira, 31/08/2026.**
O escopo foi desenhado para 1–2 semanas e está sendo executado em ~1 dia.

**Desenvolvedor:** Samuel — desenvolvedor **frontend** (React, TypeScript, Next.js).
**Nunca escreveu C#.** Consequências práticas:

- No backend, explique brevemente o porquê de cada padrão ao criar arquivos novos
  (1–2 linhas de comentário no topo, não um tratado). Ele precisa conseguir defender
  cada decisão no vídeo de apresentação.
- No frontend, seja direto — é o território dele, e ele escreve mais rápido do que descreve.

**Regra de ouro do projeto:**
> Um `docker compose up -d` que sobe tudo de primeira vale mais que qualquer feature extra.

---

## 2. Estado atual

**Última atualização:** 31/08/2026, ~15h20

**Git da retomada:** branch `codex/completion`; um commit por tarefa com este HANDOFF
atualizado junto. Commits locais, ainda sem push/integração à `main` nesta sessão.

### Concluído

- [x] Ambiente de desenvolvimento instalado e verificado (ver §3)
- [x] Repositório git inicializado em `C:\Users\portu\Documents\hypesoft-challenge`
- [x] `CLAUDE.md` criado na raiz (contexto e plano de execução)
- [x] `HANDOFF.md` criado (este arquivo)
- [x] **Bloco 0** — `.gitignore`, `.env.example`, `global.json` (SDK 9), estrutura de
      pastas completa de `backend/src/*` e `frontend/src/*` (com `.gitkeep`, ainda vazias)
- [x] **Bloco 1** — `docker-compose.yml` com Mongo, Mongo Express, Keycloak e Nginx.
      Realm `hypesoft` importado automaticamente via JSON com client `hypesoft-app`,
      roles `Admin`/`Manager`/`User` e 3 usuários de teste. Testado com `docker compose
      down -v` + `up -d` do zero: os 4 containers sobem `healthy` e o login OIDC foi
      validado via `curl` (token emitido com a role correta no claim `realm_access`).

- [x] **Bloco 2** — Solução .NET 9 criada (`backend/Hypesoft.sln`) com os projetos
      `Hypesoft.Domain` e `Hypesoft.Application`. Entidades ricas `Product` e `Category`
      (setters privados, regras no próprio Domain: `IsLowStock()` com threshold 10,
      `Money` como Value Object para preço não-negativo). Interfaces de repositório
      (`IProductRepository`, `ICategoryRepository`) no Domain. Application com Commands/
      Queries/Handlers/DTOs/Validators completos para Produtos, Categorias e Dashboard,
      usando MediatR (CQRS de verdade — Handler nunca chamado direto, só via `IRequest`),
      FluentValidation (inclui validação assíncrona: categoria existe? nome de categoria
      duplicado?) e AutoMapper (perfil único `MappingProfile`). Solução builda sem erros
      (`dotnet build Hypesoft.sln`).

- [x] **Bloco 3** — `Hypesoft.Infrastructure` (MongoDB.Driver puro, não EF Core — ver
      ADR 0002) com `MongoDbContext`, repositórios de Produto/Categoria, índices
      (`Name`, `CategoryId`, `StockQuantity`), `DataSeeder` (4 categorias + 13 produtos,
      alguns já abaixo do limite de estoque baixo) e `MongoHealthCheck`. `Hypesoft.API`
      com Controllers REST completos (Products/Categories/Dashboard), Swagger com
      security scheme Bearer já pronto pro Bloco 4, Serilog (console + request logging +
      correlationId), middleware global de erro, headers de segurança, CORS e rate
      limiting (100 req/min por IP). `docker-compose.yml` ganhou o serviço `api`
      (Dockerfile multi-stage) e o Nginx agora faz proxy de verdade para `/api/` e
      `/swagger/`. Testado com `docker compose down -v` + `up -d` do zero: 5/5
      containers healthy, seed rodou, CRUD completo (criar/atualizar/estoque/excluir),
      filtro de estoque baixo, dashboard e bloqueio de exclusão de categoria em uso
      (409) validados via curl direto e via Nginx.

- [x] **Bloco 4** — Backend: JWT Bearer validado contra o Keycloak
      (`AuthenticationExtensions.cs`), roles do realm mapeadas pra `ClaimTypes.Role`,
      `[Authorize]` em todos os controllers com corte por ação: leitura = qualquer
      usuário autenticado, criar/editar/estoque = Manager ou Admin, excluir = só Admin
      (`Roles.cs`). Client `hypesoft-app` virou confidencial (`publicClient: false`,
      secret via env) — necessário pro NextAuth trocar o code por token no servidor
      (ver ADR 0003). Frontend: `frontend/` deixou de ser só pastas vazias — Next.js 14
      (App Router) + TypeScript + Tailwind scaffolded, `next-auth` (Auth.js v5) com
      provider Keycloak, `middleware.ts` protegendo toda rota exceto `/login`,
      `app/login/page.tsx` (botão "Entrar com Keycloak") e `app/page.tsx` (placeholder
      autenticado mostrando usuário + roles + botão Sair). Testado via browser real
      (não só curl): login completo pelo Keycloak, roles corretas na sessão, logout,
      e bloqueio de rota sem sessão — todos validados de ponta a ponta.

- [x] **Bloco 5** — Frontend completo: dashboard (cards de métrica, gráfico de
      produtos por categoria via Recharts, lista de estoque baixo), CRUD de produtos e
      categorias (dialogs com React Hook Form + Zod), busca por nome (debounced),
      filtro por categoria, paginação, atualização de estoque num fluxo separado (clique
      no badge). UI com componentes estilo shadcn/ui (Button/Input/Dialog/Select/Table/
      Card/Badge — código próprio, sem depender do CLI) sobre TailwindCSS com tokens
      HSL, sidebar escura fixa (padrão ShopSense). TanStack Query cuida de cache e
      invalidação (criar/editar/excluir invalida produtos+dashboard juntos). Botões de
      criar/editar exigem Manager/Admin, excluir exige Admin — replicando no front a
      mesma matriz de permissões do backend (só UX; quem garante de verdade é o
      `[Authorize]` da API). Frontend dockerizado (multi-stage, Next.js `output:
      standalone`) e adicionado ao `docker-compose.yml`. Testado via browser real com
      3 roles diferentes: CRUD completo, estoque baixo, bloqueio de exclusão de
      categoria em uso (409 chegando até a UI), e a visibilidade de botões variando
      corretamente por role. `docker compose down -v` + `up -d` do zero: 6/6 containers
      healthy, login completo pelo Keycloak funcionando 100% dockerizado.

- [x] **Bloco 6** — Backend: 3 projetos de teste novos em `backend/tests/`.
      `Hypesoft.Domain.Tests` (24 testes: regras de `Product`/`Category`/`Money`, sem
      nenhum mock — Domain é puro). `Hypesoft.Application.Tests` (17 testes: Handlers com
      Moq para os repositórios + AutoMapper real, Validators do FluentValidation
      incluindo a checagem assíncrona contra repositório). `Hypesoft.API.IntegrationTests`
      (10 testes: `WebApplicationFactory` + MongoDB real via Testcontainers +
      `TestAuthHandler` fake para simular roles sem depender do Keycloak — ver ADR 0005).
      **51/51 testes passando.** Frontend: Vitest + Testing Library, 17 testes em
      `lib/utils`, `CategoryForm`, `ProductForm` e `useRoles`. Um bug de produção real
      foi encontrado e corrigido nesse processo: o `<input type="number" min="0">` do
      formulário de produto bloqueava o submit via validação nativa do HTML5 ANTES do
      Zod rodar — silenciosamente, sem nenhuma mensagem de erro (`noValidate`
      adicionado ao formulário). **17/17 testes passando.**

- [x] **Bloco 7 (quase)** — README.md completo (visão geral, arquitetura com diagrama
      mermaid, guia de instalação, stack, funcionalidades, testes, links pros ADRs,
      justificativa do que ficou de fora). Collection do Postman
      (`postman/Hypesoft.postman_collection.json` + environment) com pasta Auth que
      pega o token do Keycloak automaticamente — testada manualmente contra o stack
      rodando (criar categoria → criar produto → atualizar estoque → dashboard →
      excluir). **Teste do zero de verdade**: `git clone` numa pasta separada
      (`/tmp/hypesoft-clean-test`) + `cp .env.example .env` + `docker compose up -d
      --build` → 6/6 containers healthy, login (User) + dashboard com dados reais
      validados via browser, sem nenhum ajuste manual. **Repositório GitHub público
      criado e com push feito**: https://github.com/portugalsamuel03-debug/hypesoft-challenge
      (branch `main`, renomeada de `master` pra bater com a convenção do CLAUDE.md §12).

- [x] **Complemento obrigatório — cache da API (31/08):** Output Cache nativo,
      autenticado, por 30s em produtos/lista/estoque baixo, categorias e dashboard.
      Chaves por URL/query/Origin e versão do catálogo; todos os comandos de escrita
      invalidam as leituras após sucesso, inclusive leituras concorrentes. Auth e rate
      limiting continuam antes do cache. Limite de 32 MiB, `private, no-store` no HTTP
      e correlationId renovado. ADR 0006. **59/59 testes backend passando**, incluindo
      oito novos cenários com Mongo real (hits, filtros, paginação, CORS, 401 e CRUD).

- [x] **Complemento obrigatório — mobile (31/08):** menu lateral Radix acessível,
      links compartilhados com desktop, indicação da rota ativa, Escape/retorno de
      foco, fechamento ao navegar e ao ampliar para desktop. Layout com `min-w-0`,
      tabelas com rolagem própria, cabeçalhos empilhados e dialogs limitados à viewport
      com rolagem vertical. Cores da sidebar preservadas para Samuel. **20/20 testes
      frontend**, TypeScript e build Docker passando; browser real com login Admin,
      dashboard/produtos/categorias, 320px, paisagem e desktop 1280px, sem overflow
      horizontal da página e sem erros no console. Stack **6/6 healthy**.

- [x] **Extra C4 (31/08):** `docs/architecture/c4.md` com contexto, containers e
      componentes da API, responsabilidades, protocolos, limites de segurança/cache
      e mapa de implantação. Revisado contra código, Compose e Nginx. README corrigido
      para mostrar navegador → API (não servidor Next → API) e ligado ao C4.

- [x] **Extra E2E (31/08):** Playwright/Chromium com seis cenários, sem mock de auth
      ou API: rotas privadas, login Manager/User e ações por role, saída da sessão do
      app, CRUD Admin com atualização de estoque/dashboard e mobile em 320/390px,
      paisagem e transição para desktop. Dados únicos e limpeza por ID em `finally`.
      **6/6 E2E + 20/20 Vitest + TypeScript passando**. Guia em `docs/testing/e2e.md`;
      relatórios/traces ignorados pelo Git e Docker, pois podem conter tokens de teste.
      Build Docker final validado com o novo lockfile; **6/6 containers healthy**,
      frontend, health e Swagger direto/via Nginx retornando 200. Cache hits reais
      medidos localmente: produtos 30ms, categorias 5ms, dashboard 4ms (sem teste de carga).
      Avisos já existentes de AutoMapper, dependências frontend/Edge e engine Node de
      biblioteca de testes foram preservados; não houve atualização ampla de stack.

- [x] **Frontend — identidade Hypesoft (31/08):** redesign autorizado por Samuel,
      inspirado na composição do ShopSense e no violeta `#7D00FF` da marca. Símbolo
      SVG original servido localmente no login, sidebar/drawer e ícone do app;
      indicação de desafio técnico, sem se apresentar como produto oficial. Sidebar
      branca, Geist local efetivamente aplicada, tokens consistentes, cards/tabelas/
      filtros/formulários revisados, mensagens de erro com retry e gráfico de saúde
      do estoque calculado com os dados reais (nenhum histórico inventado).
      Mantidos drawer acessível, roles, CRUD, busca, paginação e autenticação.
      **20/20 Vitest, 6/6 E2E, TypeScript, lint e build Docker passando**. Browser
      real: desktop e 320px, login, três páginas e modal; sem overflow da página e
      sem erros/warnings no console. Docker copia `public/`; middleware libera
      somente os novos assets públicos `brand/` e `icon.svg`, preservando rotas
      privadas. Sem novas dependências nem alterações na API .NET ou no provider OIDC.
      A regressão E2E encontrou uma corrida no logout: leituras concorrentes renovavam
      o cookie. Corrigida removendo `Set-Cookie` somente de leituras de sessão e do
      middleware GET/HEAD, preservando `auth`/redirect, CSRF e signin/callback/POST.
      O `signOut` padrão foi mantido. A validade do cookie fica fixa desde o login;
      não há renovação por leitura — **ADR 0007**. Teste de logout ampliado para
      verificar esse contrato e sessão nula, sem imprimir tokens em falhas.
      Após a correção: **12/12 repetições do logout + 6/6 E2E completos**; Vitest
      segue **20/20**, TypeScript/lint/build aprovados. A tentativa intermediária de
      POST nativo não resolveu a corrida e foi descartada, incluindo seu teste.

- [x] **Dashboard — filtros e ordenação (31/08):** tabela de estoque baixo extraída
      para `LowStockTable`, com busca por nome sem distinção de acentos, filtro por
      categoria, contador e limpeza. Produto/categoria/estoque alternam crescente e
      decrescente, com `aria-sort`; padrão prioriza menor estoque. No mobile, categoria
      abaixo do produto e seletor com as seis ordenações. Filtros locais sobre a lista
      completa do dashboard, sem requisições extras nem mutação do cache. Categoria
      selecionada continua limpável se sua última linha desaparecer após reposição.
      **25/25 Vitest**, TypeScript/lint/build Docker e novo E2E de filtros/ordenação
      desktop + 320px passando. Conferência visual desktop e console sem erros.

- [x] **Cabeçalho mobile — composição (31/08):** marca Hypesoft e botão do menu
      na primeira linha; avatar, nome/roles e saída na segunda, com divisor e
      alinhamento à esquerda. Botão "Sair" com texto no mobile e áreas de toque
      de 44px; nome longo pode truncar, roles podem quebrar linha. Desktop mantém
      breadcrumb, perfil à direita e saída por ícone. Sem mudar o drawer, o fluxo
      de autenticação ou as permissões. **25/25 Vitest + 7/7 E2E completos**,
      TypeScript/lint/build Docker aprovados; **6/6 serviços healthy**. DOM real
      conferido em 320/390/1280px: sem overflow da página, controles sem sobreposição
      e sem erros no console. A captura de screenshots do navegador integrado ficou
      indisponível na conferência final; dimensões/DOM e E2E foram verificados.
      README atualizado com as funcionalidades e contagens atuais de testes.

- [x] **Correção do menu mobile à esquerda (31/08):** em todas as páginas, o botão
      hamburger aparece antes da marca na primeira linha do cabeçalho, mantendo a
      posição à esquerda ao navegar entre Dashboard, Produtos e Categorias. A causa
      era o `justify-between` aplicado à linha compartilhada; a correção é somente
      de composição, sem alterar drawer, rotas ou autenticação. **25/25 Vitest + 7/7
      E2E completos**, TypeScript e lint aprovados; **6/6 serviços healthy** com o
      frontend já rebuildado contendo a correção.

- [x] **Compressão de responses (31/08):** `gzip` habilitado no Nginx para JSON,
      `problem+json`, CSS, JS, XML e SVG, com `gzip_proxied any` (sem ele o Nginx não
      comprime nada vindo de `proxy_pass`) e `gzip_vary on` para emitir
      `Vary: Accept-Encoding`. Item da seção **Diferenciais > Performance** do README
      oficial, que não estava mapeado. Medido via Nginx real: `/api/products?pageSize=50`
      caiu de 4009 para 885 bytes (-78%), payload idêntico após descompressão.
      `nginx -t` aprovado; nenhuma alteração em C#, frontend ou autenticação.

- [x] **Cobertura: `GetById` e validators de exclusão (31/08):** 15 testes novos
      fechando a última lacuna de "Testes de integração para todos os endpoints"
      (Diferenciais). Application: `GetProductByIdQueryHandler` e
      `GetCategoryByIdQueryHandler` (encontrado com `categoryName` resolvido e
      inexistente → `null`), `DeleteProductCommandValidator` e
      `DeleteCategoryCommandValidator` (id válido, vazio e whitespace). Integração:
      `GET /api/products/{id}` e `/api/categories/{id}` com 200, 404 para ObjectId
      inexistente e 401 sem token. **74/74 testes backend** (eram 59); cobertura de
      linhas **87,51% → 90,39%**, branches 55% → 61,7%, Application 90,4% → 96,8%.
      Nenhuma classe de produção permanece em 0%. Só arquivos de teste; zero
      alteração em código de produção.

- [x] **Tema Hypesoft no Keycloak (31/08):** a tela de login deixou de ser o
      padrão cinza-escuro com botão azul. Tema `infra/keycloak/themes/hypesoft`
      herdando `keycloak.v2` (PatternFly v5 do KC 26) e sobrescrevendo apenas
      `styles` — as ~80 propriedades `kcXxxClass` do pai são preservadas, então
      marcação, layout e acessibilidade ficam intactos. Fundo claro com halos
      violeta, cartão branco, botão e foco em `#7D00FF`, símbolo + wordmark +
      ponto violeta iguais ao componente `Brand` do app. O `keycloak.v2` aplica
      `pf-v5-theme-dark` conforme o sistema do usuário; o tema fixa o visual claro
      nos dois casos, porque o símbolo da marca é violeta e some em fundo escuro.
      **7/7 E2E com login real (Manager, User, Admin) passando** contra o Keycloak
      tematizado; mobile 375px sem overflow. Não altera realm roles, client, fluxo
      OIDC nem o ADR 0007.

- [x] **Cards de métrica com chip (31/08):** cada card do dashboard ganhou um chip
      ao lado do número, no ritmo visual do ShopSense (que usa "+6% from last month").
      Como o domínio é estado atual e não série de eventos, **não há histórico** —
      inventar tendência seria mentira na demo. Os chips carregam proporções reais
      derivadas do mesmo payload: nº de categorias, valor médio por produto e o
      percentual do catálogo em estoque baixo (secondary/success/warning). O badge
      duplicado "N categorias" saiu do cabeçalho do gráfico, que já mostra a
      distribuição. **25/25 Vitest, TypeScript e lint aprovados**; 1280px sem
      overflow, frontend rebuildado e healthy.

- [x] **Health checks detalhados (31/08):** `KeycloakHealthCheck` novo — a API
      baixa o JWKS do Keycloak, então "API de pé, Keycloak fora" significa que
      toda requisição autenticada falha, e antes disso `/health/ready` respondia
      "healthy". Sonda o documento de descoberta OIDC (público, sem segredo) pelo
      endereço interno, com `IHttpClientFactory` e timeout de 5s. `/health/live` e
      `/health/ready` foram separados por tag: liveness não roda check nenhum,
      readiness roda os dois — assim a queda de uma dependência não é lida pelo
      orquestrador como "processo morto". Resposta agora é JSON por dependência,
      com status e duração; a exceção é omitida de propósito (endpoint público)
      e continua indo pro Serilog. Verificado parando o Keycloak: readiness 503
      nomeando o check, liveness 200, e recuperação automática. **74/74 backend.**

- [x] **README atualizado (31/08):** contagens (74 backend), cobertura de 90,4%
      com o comando para medir, seção de observabilidade e performance (gzip,
      health checks), tema do Keycloak e a tabela "o que ficou de fora" reescrita
      separando "Pontos Extras (Opcionais)" de "Diferenciais", com justificativa
      para métricas customizadas e testes de mutação — os dois itens de
      Diferenciais que restam em aberto.

- [x] **Rótulo do botão de login (31/08):** "Entrar com Keycloak" virou **"Entrar"**.
      Keycloak é infraestrutura e não precisa aparecer na chamada principal; a nota
      logo abaixo continua dizendo que o redirecionamento é para a autenticação do
      Keycloak, então a integração segue explícita na tela e no vídeo. Os dois
      seletores de E2E que dependiam do texto antigo (`catalog.spec.ts` e
      `helpers.ts`) foram atualizados juntos. **25/25 Vitest + 7/7 E2E**,
      TypeScript e lint aprovados; frontend rebuildado e healthy. Nenhuma mudança
      no `signIn("keycloak")`, no provider OIDC ou nas permissões.

- [x] **Login centralizado no mobile (31/08):** abaixo de `lg` não existe o painel
      violeta à esquerda — a coluna da direita é a página inteira, então o conteúdo
      estava alinhado à esquerda enquanto a nota e o rodapé já eram centralizados.
      Marca, ícone, título, descrição e o rótulo do botão agora centralizam até
      `lg` e voltam ao alinhamento à esquerda no split do desktop. Respiro vertical
      reduzido no mobile (`py-10 sm:py-16`). Medido em 375px: marca, título e botão
      com deslocamento 0 do centro e sem overflow; 1280px inalterado (`left`,
      `space-between`, `flex-start`, painel violeta presente). **25/25 Vitest +
      7/7 E2E**, TypeScript e lint aprovados.

- [x] **Login do Keycloak: rótulos, mobile e marca clicável (31/08):** três ajustes.
      (1) Os rótulos encostavam no campo — **0px medidos**. Não era regressão do
      tema: o template do Keycloak renderiza `.pf-v5-c-form__label` como filho
      direto de `.pf-v5-c-form__group`, sem o wrapper `.pf-v5-c-form__group-label`
      onde o PatternFly aplica o `padding-bottom`. Corrigido no seletor de origem;
      folga do texto ao campo agora de **11px**. (2) Até 768px o título do cartão
      centraliza junto com a marca; os rótulos dos campos continuam à esquerda de
      propósito, alinhados à borda do input — centralizá-los quebraria a
      associação rótulo↔campo. (3) A marca virou link para `http://localhost:3000`
      via `realm.displayNameHtml`; o sanitizador do Keycloak preservou o `<a>` e
      ainda adicionou `rel="nofollow"`. Nome acessível "Voltar para o Hypesoft",
      sem sublinhado, com foco visível para teclado. A regra genérica de link
      pintava a marca de violeta; corrigida para o tom de tinta com o ponto
      violeta. **7/7 E2E**; 375px sem overflow.

- [x] **Divisória do "mostrar senha" (31/08):** o PatternFly separava o botão do
      olho do campo com `border-left: 1px rgb(38,41,45)` — quase preto, vindo do
      tema padrão e não dos nossos tokens. Como o campo é apenas sublinhado (sem
      caixa), a linha vertical cheia ficava solta. Removida nas duas bordas do
      `.pf-v5-c-input-group__item`. Toggle verificado depois da mudança:
      `password → text → password`, rótulo acessível "Show password" preservado.
      **7/7 E2E**.

- [x] **Azul do botão "mostrar senha" (31/08):** o PatternFly desenha a linha
      inferior desse botão num `::after` com tokens `--pf-v5-c-button--m-control--*`
      **separados** dos tokens do `form-control` já sobrescritos antes — por isso o
      azul sobreviveu ali. Sobrescritos os três estados (hover, foco e ativo) para
      o violeta, com a linha em repouso no cinza da borda e o ícone acompanhando
      no hover/foco. Varredura programática de cores computadas na página (cor,
      fundo, quatro bordas e outline, incluindo `::before`/`::after`): **zero azuis
      restantes**. **7/7 E2E**.

- [x] **Keycloak: centralização vertical e marca alinhada ao app (31/08):** duas
      divergências apontadas por Samuel e confirmadas por medição. (1) No mobile o
      cartão ficava no topo (117px) com **320px vazios abaixo** — o
      `.pf-v5-c-login` já ocupa a viewport, mas com `align-items: normal`. Passou a
      centralizar até 768px: **160px acima e 160px abaixo**. (2) A marca parecia
      mudar de tamanho entre as telas: símbolo já era idêntico (36×32), mas o
      wordmark era 25,6px contra 23px do app e o gap 9,6px contra 12px. Agora as
      três medidas espelham `brand.tsx`. Desktop inalterado (122/122, já
      centralizado pela própria PF). **7/7 E2E**, 375px sem overflow.

- [x] **Correção: marca fixa no topo no Keycloak (31/08):** a centralização da
      tarefa anterior descia a marca junto com o cartão, quebrando o alinhamento
      com o app — apontado por Samuel. No app a marca é fixa no topo e só o bloco
      abaixo dela centraliza. Refeito: o `.pf-v5-c-login__container` vira coluna
      flex até 768px e o cartão usa margens automáticas, centralizando **abaixo do
      header** em vez de junto com ele. Medido contra o app: marca a **24px nos
      dois** e início do conteúdo em 263px (app) contra 265px (Keycloak).
      **7/7 E2E**, sem overflow.

- [x] **Correção: bloco de login do Keycloak como unidade (31/08):** fixar a marca
      no topo e centralizar só o cartão (tentativa anterior) criava três zonas
      soltas — logo, vazio e cartão pendurado. O diagnóstico que motivou aquela
      tentativa estava errado: o login do app tem o mesmo vão entre marca e
      conteúdo, mas lá existe um **rodapé ancorando a base**; no Keycloak não há
      nada embaixo, então o cartão ficava órfão. Marca e cartão voltam a ser
      centralizados **juntos**, com vão fixo de 24px entre eles. Estável em todas
      as alturas testadas: 87/87 em 667px, 160/160 em 812px, 122/122 no desktop.
      A marca fica mais baixa que no app — diferença pequena perto de uma
      composição que não fecha. **7/7 E2E**, sem overflow.

- [x] **Keycloak: marca no topo com rodapé ancorando (31/08):** quarta e definitiva
      composição. A marca voltou ao topo — o que Samuel queria desde o início — e o
      que faltava para isso funcionar era a **âncora de baixo**: o login do app tem
      um rodapé, o do Keycloak não tinha. Adicionado o mesmo texto via `::after` do
      container, com o cartão centralizado por margens automáticas entre os dois.
      Marca a **24px nas duas telas** e conteúdo em 263px (app) contra 242px
      (Keycloak). Rodapé só abaixo de 768px; desktop segue 122/122 sem rodapé.
      **7/7 E2E**, sem overflow.

- [x] **Correção: cartão flutuando em telas altas (31/08):** a composição anterior
      quebrava fora de 375px. Causa: `margin: auto` no cartão distribui **todo** o
      espaço sobrando, então numa tela alta os vãos explodiam (169px acima e 215px
      abaixo em 400×900) e ficavam desiguais por causa da altura do rodapé — o
      cartão parecia solto. Minha validação anterior só cobriu 375×667, onde o
      cartão preenche quase a tela e o defeito não aparece. Corrigido tirando o
      rodapé do fluxo (`position: absolute` na base): marca e cartão voltam a ser
      um grupo compacto com **vão fixo de 24px**, centralizado, e a base segue
      ancorada. Verificado em 320×568, 375×667, 400×900, 600×900 e desktop —
      vão constante, sem overflow, desktop inalterado. **7/7 E2E**.

- [x] **Preenchimento automático do navegador (31/08):** os campos preenchidos
      pelo Chrome ficavam com o azul-acinzentado padrão dele, destoando do tema.
      Não é sobrescrevível por `background-color` — a cor vem de folha de estilo
      interna do agente de usuário; o caminho suportado é cobrir o fundo com
      `box-shadow` interno sólido, mais `-webkit-text-fill-color` para o texto e
      uma transição longa que impede o "flash" azul reaplicado pelo Chrome.
      Aplicado no tema do Keycloak **e** no `globals.css` do app: o app também não
      tratava isso, e o campo "Nome" do formulário de produto é candidato a
      preenchimento automático. Regra confirmada no CSSOM dos dois lados após o
      build. **25/25 Vitest + 7/7 E2E**, TypeScript e lint aprovados.

- [x] **Cabeçalho mobile em uma linha (31/08):** as duas linhas empilhadas viraram
      uma só, a pedido de Samuel: menu à esquerda, marca, e **avatar + saída no
      canto superior direito**. O botão "Sair" perdeu o texto e virou ícone
      discreto, como no desktop, mantendo `aria-label` e alvo de toque de 44×44.
      Nome e roles migraram para o **drawer**, onde aparecem por extenso em vez de
      truncados no header. Altura do cabeçalho caiu de duas linhas para 69px.
      Medido em 320 e 375px: menu a 16px da esquerda, saída a 16px da direita,
      marca sem corte, sem overflow; desktop inalterado (80px, breadcrumb e perfil).
      **26/26 Vitest (um novo, cobrindo nome/roles no drawer) + 7/7 E2E.**

- [x] **Destaque por severidade no estoque baixo (31/08):** todos os itens tinham
      o mesmo badge âmbar, então 2 e 9 unidades pesavam igual. Agora há dois
      níveis: **0 mostra "Esgotado"** e **até 3 unidades usa vermelho suave**
      (token novo `--destructive-muted`, variante `critical` no Badge), com peso
      de fonte maior; de 4 a 9 segue âmbar. **A regra de negócio não mudou** — o
      corte é só de leitura, no componente; `Product.IsLowStock` (abaixo de 10)
      continua sendo a única regra, no Domain, e a API não ganhou threshold novo.
      **27/27 Vitest** (um novo cobrindo os limites 0/3/4/9) + 7/7 E2E.

- [x] **Remoção do seletor de ordenação no mobile (31/08):** era um segundo
      controle para o que os cabeçalhos da tabela já faziam, com seis opções num
      dropdown, numa lista que por definição é curta (só itens abaixo de 10
      unidades). Removido a pedido de Samuel. **Nada de função se perdeu:** a
      ordenação continua disponível em 320px pelos próprios cabeçalhos, e busca,
      filtro por categoria e contador seguem como estavam. Registro de origem:
      busca/filtro/ordenação **não são exigência do desafio** — o README oficial
      pede apenas "lista de produtos com estoque baixo"; vieram de pedido do
      Samuel numa sessão anterior (commit `5d7833f`). **27/27 Vitest + 7/7 E2E**,
      com o cenário mobile reescrito para exercitar o cabeçalho.

- [x] **Alinhamento da marca no login desktop (31/08):** a marca ficava na borda
      do padding da seção (688px) enquanto o bloco de conteúdo era centralizado
      pelo `mx-auto max-w-sm` (768px) — **80px de desalinhamento** entre o
      logotipo e o botão "Entrar" em 1280px. Marca, conteúdo e rodapé passaram a
      compartilhar a mesma coluna `max-w-sm`. Desalinhamento **zerado** em 1280 e
      900px; o rodapé não se moveu (centro segue em 960px, porque a coluna já era
      centrada na seção) e o mobile continua centralizado (marca e título em 188px,
      centro da tela 187,5). **27/27 Vitest + 7/7 E2E**.

- [x] **Logout integrado com o Keycloak — ADR 0008 (31/08):** Samuel notou que,
      após sair, clicar em "Entrar" voltava direto ao dashboard sem pedir
      credenciais. Causa: o `signOut` encerrava só a sessão do app; a sessão SSO
      do Keycloak continuava viva. **É requisito obrigatório do desafio**
      ("Logout integrado com Keycloak") e o ADR 0007 já registrava a lacuna como
      não implementada. Implementado RP-Initiated Logout em três etapas:
      `/api/logout` monta a URL do `end_session` enquanto a sessão existe →
      `signOut` padrão limpa a sessão local → o navegador vai ao Keycloak, que
      encerra o SSO e volta pro `/login`. Usa `id_token_hint`; sem ele o Keycloak
      exibe página de confirmação. O `id_token` fica só no JWT do servidor.
      ADR 0008 criado; ADR 0007 e README corrigidos, pois afirmavam que isso não
      existia. **27/27 Vitest + 7/7 E2E**, com asserção nova exigindo que um novo
      "Entrar" apresente o formulário do Keycloak.

- [x] **Auditoria completa e severidade consistente (31/08):** varredura dirigida
      por Playwright (script descartável, removido depois) cobrindo login do app,
      login do Keycloak, dashboard, produtos, categorias e modal em **320, 375,
      768 e 1280px**, medindo overflow, alinhamento marca↔conteúdo, alvos de
      toque, carregamento do tema e erros de console. **Zero problemas** na
      execução final. Um achado veio da inspeção visual, não das métricas: a
      lista de Produtos usava âmbar plano, então um produto com 2 unidades lia
      como crítico no dashboard e como baixo em Produtos — mesma escala aplicada
      nos dois. **74/74 backend + 27/27 Vitest + 7/7 E2E**, 6/6 containers
      healthy, `/health/ready` com Mongo e Keycloak saudáveis.

- [x] **Dropdowns com busca (31/08):** os três seletores de categoria (filtro do
      catálogo, filtro do estoque baixo e formulário de produto) viraram combobox
      com campo de busca. Componente próprio `SearchableSelect`: o Radix Select
      captura as teclas para o typeahead dele, então não aceita input de busca
      dentro. Escrito à mão em vez de adicionar `cmdk`/`react-popover` na véspera
      da entrega. Padrão ARIA de combobox (`aria-expanded`, `aria-controls`,
      `aria-activedescendant`, `listbox`/`option`), teclado completo (setas, Home/
      End, Enter, Escape, Tab), clique fora, retorno de foco ao gatilho e busca
      sem distinção de acento. **6 testes novos** cobrindo filtro, seleção por
      teclado e mouse, mensagem de vazio e retorno de foco: **33/33 Vitest**.
      Os E2E continuaram passando sem alteração porque os papéis `combobox`/
      `option` foram preservados.

- [x] **Critério do estoque baixo explícito (31/08):** o cabeçalho do card dizia
      só "Produtos que precisam de reposição". Agora diz **"Produtos com menos de
      10 unidades em estoque"** — a mesma régua do `Product.IsLowStock`, visível
      para quem lê o dashboard sem conhecer a regra.

- [x] **Correção de teste instável (31/08):** o helper de login do E2E falhava em
      ~1 de 3 execuções no mobile. O clique no menu acontecia logo após o redirect
      do login e, quando caía antes da hidratação do React, se perdia sem erro —
      o drawer nunca abria. Passou a reclicar até o diálogo aparecer, em vez de
      esperar mais por um clique sem efeito. **6/6 execuções seguidas** passando.

- [x] **Rótulo do atalho do dashboard por role (31/08):** Samuel notou que
      "Gerenciar produtos" aparecia para o **User**. Não era vazamento de
      permissão — leitura do catálogo é liberada a qualquer autenticado e a
      sidebar já leva à mesma página —, mas o **verbo prometia** uma ação que a
      API recusa com 403. O botão passou a usar `useRoles`: "Gerenciar produtos"
      para Manager/Admin e **"Ver produtos"** para User. Era o único controle da
      UI sem verificação de role; `Novo produto` e `Nova categoria` já estavam
      corretamente escondidos por `canManage`. Asserção adicionada ao E2E de
      permissões, que já roda com Manager e User reais. **33/33 Vitest + 7/7 E2E.**

- [x] **Página de Estoque (/stock) — 31/08:** "Controle de Estoque" é
      funcionalidade nomeada pelo desafio e era a única das três sem lugar na
      navegação; atualizar quantidade só era possível clicando no número dentro
      de Produtos, afordância que só se descobria lendo o texto de ajuda. Nova
      rota com busca, filtro por categoria, alternância "só estoque baixo",
      coluna de situação (Esgotado/Crítico/Baixo/Regular) e menor estoque
      primeiro. **Zero mudança no backend** — `GET /api/products` e
      `PATCH /{id}/stock` já existiam e são testados.
      **Permissões:** a coluna "Ações" inteira só existe para Manager/Admin,
      espelhando `[Authorize(Roles = ManagerOrAdmin)]`. O E2E confere nas duas
      roles reais **e** que a API responde 403 ao User e 200 ao Manager — a UI
      esconder é só UX. **7 testes de unidade** cobrindo o corte por role,
      severidade, ordenação e filtros.

- [x] **Atalhos no dashboard (31/08):** os três cards de métrica viraram links —
      produtos para `/products`, valor e estoque baixo para `/stock` — com o card
      inteiro clicável e rótulo acessível descrevendo o destino (o conteúdo
      visível é só um número).

- [x] **Severidade de estoque centralizada (31/08):** `src/lib/stock.ts` reúne o
      limite, o corte crítico e os rótulos. Estava duplicado em dois lugares e a
      página nova seria a terceira cópia.

- [x] **Ordenação de produtos no servidor (31/08):** colunas Nome, Preço e
      Estoque ordenáveis na tabela de Produtos. **Feito no backend de propósito:**
      a lista é paginada no servidor, então ordenar as 10 linhas recebidas daria
      "o mais barato DESTA página" como se fosse o mais barato do catálogo.
      Cadeia completa — `ProductSortField` no Domain, parâmetro em
      `IProductRepository.GetPagedAsync`, `Sort` na mesma consulta que pagina no
      Mongo (com desempate por nome, senão itens de mesmo preço trocam de página),
      `SortBy`/`Descending` na `GetProductsQuery` e enum no controller, que
      devolve **400** para campo inválido sem escrever validação.
      **Categoria não é ordenável**: o nome vem de outra coleção, resolvido em
      memória depois da consulta, então o banco não tem por onde ordenar —
      oferecer o controle prometeria o que a API não faz. **81/81 backend**
      (4 novos de integração com Mongo real atravessando páginas, 2 de handler)
      **+ 40/40 Vitest + 8/8 E2E.**

- [x] **Reposição só na página de Estoque (31/08):** a edição de estoque saiu de
      Produtos, a pedido de Samuel. Manter os dois caminhos dividia a
      responsabilidade e preservava justamente a afordância escondida ("clique na
      quantidade") que motivou criar a página de Estoque. Em Produtos: cadastrar
      com estoque inicial, editar nome/preço/categoria e ler a quantidade — o
      badge virou só leitura. O texto de ajuda deixou de instruir um clique que
      não existe mais e passou a apontar para **Estoque** por link. O cenário E2E
      que atualizava estoque por Produtos foi **movido** para a página de Estoque,
      não removido, e continua conferindo que o dashboard reflete a mudança.
      **40/40 Vitest + 8/8 E2E**, TypeScript e lint aprovados.

- [x] **Cores nas categorias (31/08):** categorias ganharam cor, refletida nas
      etiquetas de Produtos e Estoque e no ícone da própria tela de Categorias.
      **Paleta fechada de 8 cores, não hex livre:** com cor arbitrária não há como
      garantir o contraste do texto sobre a etiqueta — o mesmo tipo de defeito
      corrigido hoje no Keycloak. Cada cor tem par fundo/texto acima de 4,5:1.
      Cadeia completa: enum `CategoryColor` no Domain, mapeamento manual no
      `BsonConfiguration` (que não é automático, por causa do `SetCreator`),
      commands/DTOs, controller e seed. `ProductDto` carrega `categoryColor`
      resolvido junto com o nome, sem consulta extra. Seletor de cor no formulário
      como radiogroup navegável por teclado. **82/82 backend + 42/42 Vitest +
      8/8 E2E.**

- [x] **Enums como string no JSON (31/08):** o `System.Text.Json` serializa enum
      como número por padrão, então `CategoryColor.Blue` chegava como `0` e o
      front caía sempre na cor default, sem erro nenhum. `JsonStringEnumConverter`
      registrado na API; o cliente dos testes de integração recebeu as mesmas
      opções, centralizadas em `HttpClientExtensions.Json` — sem isso, 15 testes
      falhavam ao desserializar.

- [x] **Ordenação no Estoque + cabeçalho compartilhado (31/08):** as colunas
      Produto, Categoria e Estoque passaram a ordenar na página de Estoque.
      **Aqui a ordenação é no cliente de propósito** — a página carrega a lista
      inteira, sem paginação, então não existe o risco de "o menor desta página"
      que obrigou a ordenação de Produtos a ir até o banco. Situação ficou de
      fora: deriva da quantidade, ordenar por ela daria o mesmo resultado.
      Aproveitei para extrair `components/ui/sortable-head.tsx`: o mesmo cabeçalho
      existia em três cópias quase idênticas (Produtos, dashboard e agora
      Estoque). O componente é genérico na coluna, então serve tanto para quem
      ordena via API quanto para quem ordena em memória. **44/44 Vitest**
      (2 novos, incluindo `aria-sort`) **+ 8/8 E2E**, que cobrem a ordenação das
      duas tabelas migradas.

- [x] **Sessão expirada leva ao login (31/08):** Samuel encontrou a tela de
      Estoque com "Não foi possível carregar" e 401 em série no console. **Não era
      regressão** — API saudável, token novo respondendo 200: a sessão dele tinha
      passado das 2h do `accessTokenLifespan`, e o ADR 0007 registra que não há
      refresh. O defeito real era o **tratamento**: toda chamada voltava 401 e a
      UI mostrava erro genérico, como se a API estivesse fora. Agora o api-client
      reconhece 401, limpa a sessão local e leva a `/login?expired=1`, onde há um
      aviso explicando. Guarda contra concorrência (`signingOut`): a tela dispara
      várias chamadas juntas e cada 401 iniciaria o seu próprio redirect. Não
      passa pelo logout do Keycloak de propósito — o objetivo é reautenticar, não
      encerrar o SSO. **Não implementa refresh**, que continua sendo decisão do
      ADR 0007. **44/44 Vitest + 9/9 E2E**, com cenário novo que intercepta a API
      com 401 e exige o aviso e a sessão nula.

- [x] **README e C4 atualizados (31/08):** a documentação estava descrevendo o
      sistema anterior a esta sessão. README: funcionalidades reescritas com a
      página de Estoque, ordenação no servidor, cores de categoria, atalhos do
      dashboard e tratamento de sessão expirada; contagens corrigidas para
      **82 backend / 44 Vitest / 9 E2E** e cobertura remedida em **87,5%**
      (caiu de 90,4% porque entrou código de produção novo; segue acima dos 85%
      exigidos); estrutura de pastas com os diretórios novos. C4: containers e
      componentes atualizados (telas, logout RP-initiated, ordenação no
      repositório) e duas notas novas explicando por que a ordenação de produtos
      desce ao banco enquanto Estoque ordena em memória, e o ciclo de vida da
      sessão. Um link de ADR quebrado foi encontrado na conferência e corrigido.

- [x] **Logout com token vencido (31/08):** Samuel tentou sair e caiu numa tela
      de erro do Keycloak: "Invalid parameter: id_token_hint". Reproduzido: com
      um hint inválido o Keycloak responde **400**; só com `client_id`, responde
      **302** para o `/login`. A causa imediata foi o `docker compose down -v` da
      conferência, que reimportou o realm com chaves de assinatura novas e
      invalidou a sessão que estava aberta no navegador dele — mas o mesmo erro
      aconteceria quando o token expira naturalmente (2h). Agora `/api/logout` só
      inclui o `id_token_hint` se ele ainda estiver válido (lê o `exp`, com 30s de
      folga; payload ilegível conta como vencido); sem ele, o Keycloak aceita pelo
      `client_id`. Verificado nos dois caminhos: sessão fresca inclui o hint e sai
      direto para `/login`; hint ausente resolve em 302. **44/44 Vitest + 9/9 E2E.**

### Pendente

| # | Bloco | Status |
|---|-------|--------|
| 0 | Setup do repo (`.gitignore`, `.env.example`, estrutura de pastas, `global.json`) | ✅ Feito |
| 1 | **Infra** — docker-compose (Mongo, Mongo Express, Keycloak, Nginx) | ✅ Feito |
| 2 | Domain + Application (DDD, CQRS, MediatR) | ✅ Feito |
| 3 | Infrastructure + API (Mongo Driver, Controllers, Swagger, Serilog) | ✅ Feito |
| 4 | Auth (Keycloak JWT + roles, back e front) | ✅ Feito |
| 5 | Frontend (Next.js 14 — dashboard, CRUD, busca, filtro, paginação) | ✅ Feito |
| 6 | Testes (xUnit + Vitest) | ✅ Feito |
| 7 | Entrega (README, ADRs, Postman, GitHub público, vídeo) | 🟡 Vídeo + publicar commits da retomada |
| 8 | Cache de consultas frequentes na API | ✅ Feito — ADR 0006, 59/59 testes |
| 9 | Responsividade e navegação mobile | ✅ Feito — 20/20 testes + browser |
| 10 | Extra: documentação C4 | ✅ Feito — contexto, containers, componentes |
| 11 | Extra: testes E2E Playwright | ✅ Feito — 7/7 com serviços reais, incluindo filtros/ordenação |
| 12 | Frontend: identidade visual Hypesoft + composição ShopSense | ✅ Feito — login, navegação, dashboard e catálogo; 20/20 + 6/6 |
| 13 | Dashboard: filtros e ordenação da tabela de estoque baixo | ✅ Feito — 25/25 Vitest + novo E2E desktop/mobile |
| 14 | Refinamento do cabeçalho mobile solicitado por Samuel | ✅ Feito — marca/menu e identificação/saída separados; 25/25 + 7/7 |
| 15 | Correção: menu hamburger sempre à esquerda ao trocar de página | ✅ Feito — ordem fixa menu → marca; 25/25 Vitest + 7/7 E2E |
| 16 | Diferenciais: compressão de responses (gzip no Nginx) | ✅ Feito — -78% no payload, `Vary` correto |
| 17 | Diferenciais: integração de todos os endpoints + cobertura | ✅ Feito — 74/74 testes, 90,39% de linhas |
| 18 | Identidade visual: tema de login do Keycloak | ✅ Feito — marca e violeta no Keycloak; 7/7 E2E |
| 19 | Dashboard: chips de proporção nos cards de métrica | ✅ Feito — dado real, sem tendência inventada |
| 20 | Diferenciais: health checks detalhados de todos os serviços | ✅ Feito — Keycloak + Mongo, JSON por check |
| 21 | UX: rótulo do botão de login sem nome de infraestrutura | ✅ Feito — "Entrar"; nota preserva a menção |
| 22 | Login: centralização do conteúdo no mobile | ✅ Feito — centralizado até `lg`, desktop intacto |
| 23 | Keycloak: espaçamento de rótulos, mobile e marca clicável | ✅ Feito — 0px → 11px, título centrado, marca com link |
| 24 | Keycloak: divisória escura do "mostrar senha" | ✅ Feito — removida; toggle e rótulo preservados |
| 25 | Keycloak: azul residual no foco do "mostrar senha" | ✅ Feito — violeta nos 3 estados; varredura sem azuis |
| 26 | Keycloak: centralização no mobile e marca igual à do app | ✅ Feito — 160/160px; wordmark 23px e gap 12px |
| 27 | Correção: marca fixa no topo no login do Keycloak | ✅ Feito — marca 24px nos dois; conteúdo 263 vs 265px |
| 28 | Correção: login do Keycloak centralizado como bloco único | ✅ Feito — 87/87, 160/160 e 122/122; vão fixo de 24px |
| 29 | Keycloak: marca no topo com rodapé ancorando a base | ✅ Feito — 24px nos dois; três âncoras como no app |
| 30 | Correção: cartão do Keycloak flutuando em telas altas | ✅ Feito — grupo compacto; validado em 5 viewports |
| 31 | Preenchimento automático do navegador nos dois formulários | ✅ Feito — Keycloak e app; regra confirmada no CSSOM |
| 32 | Cabeçalho mobile em uma linha, usuário à direita | ✅ Feito — 69px; nome e roles movidos para o drawer |
| 33 | Destaque por severidade na tabela de estoque baixo | ✅ Feito — "Esgotado" e crítico até 3; regra de negócio intacta |
| 34 | Remoção do seletor de ordenação exclusivo do mobile | ✅ Feito — ordenação segue pelos cabeçalhos; 27/27 + 7/7 |
| 35 | Alinhamento da marca com o conteúdo no login desktop | ✅ Feito — 80px → 0; mobile e rodapé preservados |
| 36 | **Obrigatório**: logout integrado com o Keycloak (SSO) | ✅ Feito — ADR 0008; novo "Entrar" volta a pedir credenciais |
| 37 | Auditoria visual/funcional completa em 4 viewports | ✅ Feito — zero achados; severidade unificada |
| 38 | Dropdowns de categoria com busca por digitação | ✅ Feito — `SearchableSelect`; 33/33 Vitest |
| 39 | Critério "menos de 10 unidades" explícito no dashboard | ✅ Feito |
| 40 | Correção do E2E mobile instável (hidratação) | ✅ Feito — 6/6 execuções seguidas |
| 41 | Rótulo do atalho do dashboard conforme a role | ✅ Feito — "Ver produtos" para User; coberto por E2E |
| 42 | Página dedicada de Estoque com edição por role | ✅ Feito — 40/40 Vitest; E2E confere UI e 403 da API |
| 43 | Atalhos dos cards do dashboard para produtos/estoque | ✅ Feito |
| 44 | Ordenação de produtos (Domain → API → UI) | ✅ Feito — no banco, não na página; 81/81 backend |
| 45 | Reposição de estoque exclusiva da página de Estoque | ✅ Feito — Produtos vira leitura; E2E movido |
| 46 | Cores nas categorias, refletidas nas etiquetas | ✅ Feito — paleta fechada; 82/82 backend, 42/42 Vitest |
| 47 | Ordenação no Estoque e cabeçalho ordenável compartilhado | ✅ Feito — 3 cópias viraram 1; 44/44 Vitest |
| 48 | Sessão expirada leva ao login com aviso | ✅ Feito — 401 deixa de virar erro genérico; 9/9 E2E |
| 49 | README e C4 alinhados ao estado atual | ✅ Feito — contagens, funcionalidades e diagramas |
| 50 | Logout resiliente a token vencido | ✅ Feito — sem tela de erro do Keycloak; 9/9 E2E |

**Próximo passo imediato:** integrar/publicar os commits de `codex/completion` no
GitHub e gravar o **vídeo de 5–10 minutos** (gravação humana, nenhuma
IA grava por você) — roteiro sugerido: demo rápida do CRUD/dashboard logado como Admin,
troca pra Manager/User mostrando os botões sumindo por role, um `docker compose down -v`
+ `up -d` ao vivo pra provar que sobe do zero, e 2-3 minutos comentando as decisões
técnicas mais interessantes (ADRs 0002, 0004 têm mais "história" pra contar).

### ⚠️ Pendências para a próxima sessão/IA (revisão feita em 31/08 de madrugada,
### comparando contra o README oficial do desafio — não estava neste HANDOFF antes)

Revisitando https://github.com/hypesoftlabs/desafio-1 direto (não só o `CLAUDE.md`),
foram encontrados **2 itens que são requisito obrigatório** ("Requisitos Técnicos" do
README oficial, não "Pontos Extras"). Situação atualizada em 31/08:

1. **Cache para consultas frequentes — CONCLUÍDO.** A API usa Output Cache nativo
   nos endpoints acima descritos, TTL de 30s e invalidação por versão após escrita.
   A versão evita repopulação obsoleta por uma leitura concorrente. A política deve
   ser a MESMA instância singleton usada pelo behavior MediatR (registrada explicitamente
   no `Program.cs`). O cache é local ao processo; múltiplas réplicas exigiriam estratégia
   distribuída. O TanStack Query já existia no frontend; faltava o cache da API.
2. **Responsividade mobile — CONCLUÍDA.** A sidebar continua no desktop; em telas
   menores que 768px há botão "Abrir menu" no header e drawer acessível com os mesmos
   links (`mobile-navigation.tsx` e `navigation-links.tsx`). Ao ampliar para desktop o
   modal fecha de verdade, liberando foco e scroll. Tabelas e dialogs não alargam a página.

Samuel inicialmente pretendia ajustar a sidebar por conta própria. Depois de fechar
os obrigatórios e discutir extras, autorizou nesta mesma sessão o redesign do frontend
com a marca Hypesoft e o violeta do print enviado. Esse redesign também está concluído
(linha 12 da tabela), sem começar os outros extras discutidos.
Samuel também solicitou filtros/ordenação na tabela de estoque baixo e melhor
composição do cabeçalho mobile; ambos concluídos nas linhas 13 e 14, em commits separados.

**Nota sobre a referência visual**: a referência oficial
(https://dribbble.com/shots/24351485-ShopSense-Sales-Dashboard — o outro link do README
oficial, "ShopSense Dashboard - Product Page", está morto/404) tem sidebar **clara**
(branca, ícones, sem fundo escuro) com acento roxo/índigo — não escura como o §7 do
`CLAUDE.md` descreve. A versão inicial usava navy. O redesign de 31/08 agora usa sidebar
branca e violeta Hypesoft (`#7D00FF`), conforme nova orientação de Samuel. O símbolo
vem de `https://www.hypesoft.com.br/icon.svg`, mantido sem alteração no projeto.

### 📋 Extras pendentes ("Pontos Extras (Opcionais)" do README oficial)

- GraphQL (alternativa à REST API)
- Real-time updates via SignalR/WebSockets
- Exportação de relatórios em PDF
- Internacionalização (i18n) básica
- PWA com capacidades offline
- [x] Testes E2E Playwright — sete cenários desktop/mobile, incluindo filtros/ordenação (31/08)
- Cobertura de testes 85%+ no backend (via coverlet)
- Redis como estratégia de cache avançada (distinto do item 1 acima, que é o requisito
  básico — Redis é a versão "diferencial")
- [x] Documentação de arquitetura em C4 Model — `docs/architecture/c4.md` (31/08)
- Testes de mutação

Já feitos e que TAMBÉM estavam nessa lista de extras do README oficial (não é preciso
refazer): roles avançadas Admin/Manager/User no Keycloak, Docker multi-stage builds.

Decisão da sessão anterior (conversa com Samuel em 31/08): dado o orçamento de sessão em ~90%
do limite, **não tentar nenhum extra nesta sessão** — prioridade é o vídeo e fechar a
entrega com o que já está pronto e testado. Extras ficam para uma sessão/IA separada,
com este HANDOFF como fonte da verdade de contexto.

**Autorização da sessão atual (31/08):** Samuel pediu os dois complementos obrigatórios
e autorizou escolher extras úteis conforme o tempo disponível. Executar em tarefas
separadas, sempre com §2 + log §13 no mesmo commit. A regra antiga de não começar extras
nesta sessão não se aplica à retomada atual; a gravação do vídeo continua humana.

### Notas técnicas do Bloco 6 (para não redescobrir)

- **Bug de produção real encontrado pelos testes**: `<input type="number" min="0">`
  faz o navegador (e o jsdom nos testes) bloquear o evento `submit` nativamente quando o
  valor está fora do intervalo — o formulário nunca chega a chamar `handleSubmit` do
  RHF, então nenhum erro do Zod aparece. Isso significava que, em produção, um usuário
  digitando um preço negativo no formulário de produto via alguns navegadores/fluxos
  poderia ver o formulário simplesmente "não fazer nada" ao clicar Salvar, sem
  explicação. Corrigido com `noValidate` no `<form>` de `ProductForm` — o Zod já cobre
  as mesmas regras com mensagem melhor. **Isso não apareceu nos testes manuais dos
  Blocos 4/5 porque eu não cheguei a digitar um preço negativo pela UI.**
- **Testes de integração usam MongoDB real via Testcontainers**, não mock nem banco em
  memória — sobem um container `mongo:7` por execução (precisa de Docker rodando).
  Autenticação é a única coisa trocada por um fake (`TestAuthHandler`, lê
  `Authorization: Bearer Admin,Manager` direto como roles) — ver ADR 0005.
- **As 3 classes de teste de integração compartilham UM container** via
  `[Collection("Integration")]` — cada `IClassFixture` isolado subiria seu próprio
  Mongo em paralelo, e a corrida entre eles quebrava o boot da API nos testes
  (`InvalidOperationException: The entry point exited without ever building an IHost`).
- **`Category`/`Product` nascem com `Id` vazio em testes de unidade** — o Id só é
  preenchido de verdade pelo driver do Mongo na hora de inserir
  (`StringObjectIdGenerator`, ver `BsonConfiguration.cs`). Testes de Application usam um
  helper de reflection (`EntityIdTestHelper.WithId(...)`) pra simular "já foi salva".
- **FluentAssertions fixado em 6.12.1** — mesma razão do AutoMapper/MediatR (ADR 0001):
  virou produto comercial a partir da v8.
- **`npm run test` roda Vitest uma vez** (`vitest run`), não em modo watch — para modo
  watch durante desenvolvimento, use `npx vitest` direto.

### Notas técnicas do Bloco 5 (para não redescobrir)

- **O obstáculo real deste bloco foi autenticação, não a UI** — dockerizar o frontend
  quebrou o login que já funcionava (Bloco 4 testou só via `npm run dev` local). Causa:
  uma vez dentro da rede docker, o SERVIDOR do Next.js só alcança o Keycloak via
  `keycloak:8080`, mas o Auth.js v5 (`oauth4webapi`) descobre os endpoints OIDC
  buscando `{issuer}/.well-known/openid-configuration` usando `issuer` tanto como
  identidade (validada contra o "iss" do token) quanto como URL de busca — sem jeito de
  separar os dois com o preset pronto. **Solução registrada na ADR 0004**: Keycloak
  ganhou `KC_HOSTNAME` fixo + `KC_HOSTNAME_BACKCHANNEL_DYNAMIC=true` (issuer/autorização
  sempre públicos, token/userinfo/jwks refletem dinamicamente quem perguntou), e o
  provider do Keycloak em `frontend/src/auth.ts` foi montado na mão (`type: "oauth"`,
  endpoints explícitos), pulando o discovery automático inteiro. Se mexer em
  `auth.ts` ou no `KC_HOSTNAME`, ler a ADR 0004 antes — não é óbvio por que está assim.
- **Componentes "shadcn/ui" em `frontend/src/components/ui/` são código próprio**, não
  gerados pelo CLI `npx shadcn` (evitado por tempo) — seguem o mesmo padrão (Radix UI +
  `class-variance-authority` + `cn()` helper), então dá pra rodar o CLI depois pra
  adicionar mais componentes sem conflito de convenção.
- **`window.confirm`/`alert` nativos** para confirmação de exclusão e erros — funcionam
  bem para o usuário real num navegador de verdade; só não são visíveis/automatizáveis
  em testes headless (não bloqueou a validação, só exigiu confirmar via
  `read_network_requests` que a chamada DELETE/resposta 409 realmente aconteceu).
- **`next.config.mjs` usa `output: "standalone"`** — necessário para o Dockerfile
  multi-stage não precisar copiar `node_modules` inteiro. Se adicionar alguma
  dependência nativa (ex.: `sharp`), pode ser necessário ajustar o Dockerfile.
- **`ENV HOSTNAME=0.0.0.0` no Dockerfile do frontend** — sem isso, o `server.js` do
  output standalone escuta só no IP interno do container (ex.: `172.18.0.x`), e nem o
  `HEALTHCHECK` (`127.0.0.1`) nem nada mais alcança a aplicação.
- **Nginx não faz proxy do frontend** (só de `/api/` e `/swagger/`) — o client OAuth do
  Keycloak só aceita `http://localhost:3000/*` como `redirect_uri`, e o NextAuth
  (`trustHost: true`) monta a URL de callback a partir do Host da requisição recebida.
  Proxiar por trás do Nginx (porta 80) mudaria esse Host e quebraria o login. Frontend é
  acessado direto em `http://localhost:3000`, como a §14 do CLAUDE.md já especifica.

### Notas técnicas do Bloco 4 (para não redescobrir)

- **Client Keycloak virou confidencial** (`publicClient: false`, secret
  `hypesoft-app-secret` em `infra/keycloak/realm-export.json` e `.env.example` como
  `KEYCLOAK_CLIENT_SECRET`) — necessário porque o NextAuth troca o `code` por token no
  servidor do Next.js, que pode guardar segredo com segurança (diferente de uma SPA
  pura). Testes via Postman/curl com password grant agora também precisam do
  `client_secret`. Ver ADR 0003.
- **Backend precisa de DUAS URLs do Keycloak** — `Keycloak:Authority` (interna,
  `http://keycloak:8080/...`, usada pra baixar o JWKS de dentro do container) e
  `Keycloak:PublicIssuer` (`http://localhost:8080/...`, o valor real do claim `iss` no
  token, porque quem pediu o token foi o navegador). Confundir as duas quebra a
  validação do issuer silenciosamente. Ver `AuthenticationExtensions.cs`.
- **Keycloak só manda `realm_access.roles` no ACCESS token, não no ID token/userinfo**
  — isso me pegou no frontend: o callback `jwt` do NextAuth lia `profile.realm_access`
  (vinha do ID token) e sempre dava `roles: []`. A correção foi decodificar o próprio
  `account.access_token` (sem validar assinatura — validação de verdade é o backend a
  cada chamada de API). Ver `frontend/src/auth.ts` (`extractRealmRoles`). Usa `atob`,
  não `Buffer`, porque `middleware.ts` roda em Edge Runtime.
- **`auth` como `middleware.ts` não bloqueia nada sozinho** — só anexa a sessão à
  requisição. É o callback `authorized` em `src/auth.ts` que faz o redirect de verdade
  pra `/login` quando não há sessão. Fácil de esquecer e achar que "a proteção de rota
  não funciona" quando na real só falta esse callback.
- **`signIn("keycloak")` sem `redirectTo` volta pra página de onde foi chamado** (no
  nosso caso, `/login` de novo) — por isso o botão de login especifica
  `redirectTo: "/"` explicitamente.
- **Next.js fixado em 14.2.35** (última patch da major 14, decidida no CLAUDE.md) —
  `npm audit` acusa vulnerabilidades altas que só têm correção na major 16. Aceito como
  risco conhecido/documentado: a maioria dos CVEs é de cenários que não usamos (Image
  Optimizer, Server Actions no Edge, i18n middleware) e trocar de major não estava no
  escopo autorizado.
- **Frontend ainda não está dockerizado** — roda via `npm run dev` local por enquanto.
  Isso é proposital: o Bloco 5 constrói a UI de verdade (dashboard/CRUD) em cima do que
  já existe aqui e dockeriza tudo de uma vez, em vez de dockerizar uma página
  placeholder agora e mexer de novo depois.
- **Health checks e Swagger continuam públicos** (sem `[Authorize]`) de propósito — o
  healthcheck do docker compose precisa responder sem token, e o Swagger precisa ser
  acessível pra quem for testar a API pela primeira vez.

### Notas técnicas do Bloco 3 (para não redescobrir)

- **MongoDB.Driver em vez de MongoDB.EntityFrameworkCore** — decisão pré-autorizada no
  próprio HANDOFF §9 (risco conhecido). Ver ADR 0002 para o raciocínio completo.
- **`BsonConfiguration.cs` não usa `AutoMap()` puro**: as entidades têm um construtor
  público com parâmetros (usado pelo Domain para criar produtos/categorias válidos) e um
  construtor privado sem parâmetros (só para o Mongo popular via reflection). Se você
  chamar só `cm.AutoMap()`, o driver detecta o construtor público como "creator" via
  convenção e registra ele JUNTO com o `SetCreator` explícito — os dois são validados no
  `Freeze()` e o automático quebra com `BsonSerializationException: Creator map ... has N
  arguments, but none are configured`. A correção foi mapear cada membro manualmente
  (`cm.MapMember(...)`) sem chamar `AutoMap()`, deixando só o `SetCreator` apontando pro
  construtor privado. **Se adicionar uma propriedade nova em `Product`/`Category`, ela
  precisa ser adicionada manualmente em `BsonConfiguration.cs` também** — não é automático.
- **Índices do Mongo ficam em PascalCase** (`Name`, `CategoryId`, `StockQuantity`), não
  camelCase — o driver usa o nome da propriedade C# como nome do campo BSON por padrão, e
  não registramos uma `CamelCaseElementNameConvention`. Funcionalmente correto (os campos
  pedidos pelo desafio estão indexados), só um detalhe cosmético caso alguém compare direto
  com o Mongo Express.
- **Runtime image do backend instala `curl`** (não vem por padrão na imagem
  `aspnet:9.0`) só para o `HEALTHCHECK` do compose funcionar.
- **Swagger fica ligado sempre que `ASPNETCORE_ENVIRONMENT=Development`** (é o default no
  `.env.example`). Se alguém trocar para `Production` no `.env`, o Swagger some — isso é
  esperado (`Program.cs` só chama `UseSwagger()` em `IsDevelopment()`).
- **Autenticação ainda não está ligada** — todos os endpoints estão abertos. O Swagger já
  tem o security scheme Bearer configurado (pronto pra colar o token do Keycloak), mas
  nenhum `[Authorize]` foi adicionado ainda; isso é o Bloco 4.

### Notas técnicas do Bloco 2 (para não redescobrir)

- **AutoMapper fixado em 13.0.1** (não a versão mais recente) — tem um advisory de
  segurança (DoS via recursão em grafo circular), mas a correção só existe em versões
  pagas (v15+, AutoMapper virou produto comercial). Nossos DTOs são planos, sem
  referência circular, então o risco não se aplica. Decisão registrada em
  [`docs/adr/0001-automapper-version-pin.md`](docs/adr/0001-automapper-version-pin.md).
- **MediatR 12.4.1** (não a 14.x) pela mesma razão de licenciamento comercial — mantido
  na última major gratuita.
- **Nome da categoria no `ProductDto`** é resolvido em memória (dicionário
  `Dictionary<categoryId, categoryName>` a partir de `ICategoryRepository.GetAllAsync`),
  não via join no banco — Mongo não tem join nativo e o provider EF Core Mongo tem
  tradução de LINQ limitada para isso (risco já registrado na §9). Ver
  `GetProductsQueryHandler.MapWithCategoryNameAsync` em
  `backend/src/Hypesoft.Application/Handlers/ProductHandlers.cs`.
- **Exclusão de categoria com produtos associados é bloqueada** na Application
  (`DeleteCategoryCommandHandler`), não no banco — Mongo não tem foreign key/constraint,
  então essa integridade referencial precisa ser checada manualmente.
- **Ainda não existe Infrastructure nem API** — os repositórios (`IProductRepository`,
  `ICategoryRepository`) são só interfaces por enquanto; a solução builda porque
  Application/Domain não dependem de implementação nenhuma ainda. Isso é esperado até o
  Bloco 3.
- Pastas `Hypesoft.Domain/DomainEvents`, `Hypesoft.Domain/Services` e
  `Hypesoft.Application/Interfaces` continuam vazias (só `.gitkeep`) — não havia
  necessidade funcional real para Domain Events ou serviços de domínio neste escopo;
  não forcei abstração especulativa.

### Notas técnicas do Bloco 1 (para não redescobrir)

- **Nginx healthcheck com `wget localhost` falha dentro do container**: a imagem
  `nginx:alpine` só escuta em IPv4 (`listen 80;`, sem `listen [::]:80;`) porque o
  `nginx.conf` customizado não inclui o `conf.d/default.conf` que habilitaria IPv6.
  `wget http://localhost` resolve para `::1` primeiro e dá "connection refused".
  Solução: usar `http://127.0.0.1` explicitamente no healthcheck.
- **Mongo Express healthcheck** — o BusyBox `wget` da imagem não suporta
  `--user`/`--password`; é preciso montar o header `Authorization: Basic` manualmente
  com `base64` (disponível na imagem) via `CMD-SHELL`.
- **Keycloak healthcheck** — a imagem oficial não tem `curl`/`wget`; o healthcheck usa
  `/dev/tcp` do bash para checar `/health/ready` na porta de management (9000), habilitada
  com `--health-enabled=true`.
- **Nginx ainda não faz proxy para API/Frontend** (não existem até o Bloco 3/5). `/`
  responde com uma página de status simples; `/keycloak/` já faz proxy real. Trocar os
  `return 200` por `proxy_pass` quando os serviços existirem.

---

## 3. Ambiente (verificado e funcionando)

Máquina Windows. Todos os pré-requisitos confirmados na madrugada de 30/08:

| Ferramenta | Versão |
|---|---|
| .NET SDK | 9.0.317 (o 8.0.423 também está instalado; usar o 9) |
| Node.js | 24.13.1 |
| Git | 2.55.0 |
| Docker | 29.7.2, engine WSL2 rodando |
| WSL | Versão padrão 2 |

Notas de ambiente já resolvidas (não repetir o diagnóstico):

- Virtualização estava desligada na BIOS (ASUS H110M-C/BR) e foi habilitada. Docker
  funciona — `docker run --rm hello-world` executou com sucesso.
- Docker Desktop precisa estar **aberto e com o engine verde** antes de qualquer
  `docker compose`. Se der erro 500 no `_ping`, o engine não subiu — não é problema
  de configuração do compose.

**Crie um `global.json` no Bloco 0** fixando o SDK 9, para o .NET 8 não ser escolhido
por engano.

---

## 4. Requisitos do desafio

### 4.1 Funcionalidades obrigatórias

**Gestão de Produtos** — CRUD completo. Campos: nome, descrição, preço, categoria,
quantidade em estoque. Validação de campos obrigatórios. Busca simples por nome.

**Categorias** — criar e gerenciar (lista simples). Produto associado a uma categoria.
Filtrar produtos por categoria.

**Controle de Estoque** — controlar quantidade por produto. Atualização manual.
Exibir produtos com estoque baixo (**menor que 10 unidades**).

**Dashboard** — total de produtos cadastrados; valor total do estoque (Σ preço × quantidade);
lista de produtos com estoque baixo; gráfico básico de produtos por categoria.

**Autenticação** — integração com Keycloak (OAuth2 / OpenID Connect). Login via Keycloak,
proteção de rotas no frontend, autorização baseada em roles, logout integrado.

### 4.2 Requisitos não-funcionais

- **Performance** — resposta da API < 500ms em consultas simples; paginação eficiente;
  cache para consultas frequentes; queries otimizadas (indexar ao menos `name`,
  `categoryId`, `stockQuantity`)
- **Escalabilidade** — separação clara entre camadas; código limpo e bem estruturado
- **Segurança** — rate limiting; validação e sanitização de entradas; headers de segurança;
  CORS configurado; tratamento seguro de dados sensíveis
- **Disponibilidade** — health checks; tratamento adequado de erros; mensagens claras;
  logs estruturados
- **Usabilidade** — interface responsiva (desktop e mobile); validação em tempo real;
  feedback visual

### 4.3 Referência visual

Padrão **ShopSense Dashboard** (Dribbble). Dashboard admin moderno: sidebar clara, cards
de métrica no topo, tabela densa, bastante espaço em branco, cantos arredondados.
Não precisa ser pixel-perfect — precisa parecer profissional e ser responsivo.
Na revisão de 31/08, Samuel escolheu o violeta Hypesoft e o símbolo da marca como
identidade, mantendo a composição da referência e os indicadores reais do domínio.

### 4.4 Critérios de avaliação

- **Técnico (60%)** — arquitetura (Clean Architecture, DDD, CQRS corretos), qualidade de
  código (SOLID, Clean Code), testes, performance, segurança
- **Funcional (25%)** — completude, UX/UI, validações, regras de negócio
- **Profissional (15%)** — documentação, Git Flow, Docker, extras

### 4.5 Entregáveis

- Repositório GitHub **público**
- README detalhado
- `docker-compose.yml` funcional
- Banco populado com dados de exemplo
- API documentada com Swagger
- Testes automatizados
- **Vídeo de 5 a 10 minutos** demonstrando a aplicação e explicando as decisões técnicas

---

## 5. Stack (definida pelo desafio — não substituir)

### Backend

.NET 9 / C# · Clean Architecture + DDD · CQRS + MediatR · Entity Framework Core com
provider MongoDB (`MongoDB.EntityFrameworkCore`) · FluentValidation · AutoMapper ·
Serilog · xUnit + FluentAssertions

### Frontend

**Next.js 14 (App Router)** + TypeScript · TailwindCSS + shadcn/ui · TanStack Query ·
React Hook Form + Zod · Recharts · Vitest + React Testing Library

### Infraestrutura

MongoDB · Keycloak · Docker + Docker Compose · Nginx (reverse proxy)

---

## 6. Estrutura de pastas (o avaliador vai conferir — siga literalmente)

```
backend/src/
├── Hypesoft.Domain/          # Entities, ValueObjects, DomainEvents, Repositories (interfaces), Services
├── Hypesoft.Application/     # Commands, Queries, Handlers, DTOs, Validators, Interfaces
├── Hypesoft.Infrastructure/  # Data, Repositories (impl), Services, Configurations
└── Hypesoft.API/             # Controllers, Middlewares, Filters, Extensions

frontend/src/
├── components/{ui,forms,charts,layout}/
├── pages/          # ou app/ no App Router — manter a intenção da divisão
├── hooks/
├── services/
├── stores/
├── types/
├── utils/
└── lib/
```

---

## 7. Decisões já tomadas (e por quê)

| Decisão | Justificativa |
|---|---|
| **Next.js 14 App Router** em vez de Vite | O desafio permite os dois; Next pontua no diferencial de SSR e é o stack que o desenvolvedor domina |
| **Execução em blocos sequenciais com aprovação** | Evita acumular erro em camada errada; cada bloco termina com commit e algo rodando |
| **Infra (Bloco 1) antes de qualquer código** | Se o Compose não sobe, nenhum outro trabalho importa |
| **Keycloak com realm importado via JSON** | Configurar na UI custa ~1h e não é reproduzível para o avaliador |
| **Extras cortados** | Prazo de 1 dia; entregar o obrigatório redondo pontua mais que extras pela metade |
| **Frontend escrito majoritariamente à mão pelo desenvolvedor** | Ele é dev frontend; economiza orçamento de IA para o backend em C#, onde ele não tem experiência |

---

## 8. Escopo

### Dentro (obrigatório)

As 5 funcionalidades de §4.1, a arquitetura em camadas de §6, CQRS de verdade
(controller **nunca** chama repositório direto — sempre via MediatR), Compose funcional,
Swagger, seed de dados, testes, README, vídeo.

### Dentro por serem baratos

Roles Admin/Manager/User no Keycloak · Docker multi-stage build · rate limiting ·
security headers · 3 ADRs curtos (10–15 linhas cada).

### Fora — extras não selecionados nesta retomada

GraphQL · SignalR/WebSockets · PWA · i18n · exportação PDF · Redis ·
cobertura de 85%.

Na retomada de 31/08, o usuário autorizou reavaliar os extras: **C4 e E2E foram
selecionados e concluídos**, sem adicionar serviços ao Compose.

> Justificar a ausência desses itens no README, com uma frase de raciocínio técnico,
> vale mais do que uma implementação apressada. Exemplo: *"REST já atende o caso de uso;
> GraphQL adicionaria complexidade sem ganho neste escopo."*

---

## 9. Riscos conhecidos

**EF Core + MongoDB provider** — `MongoDB.EntityFrameworkCore` tem limitações reais de
tradução de LINQ (agregações, alguns `GroupBy`, projeções complexas). Se travar: manter as
interfaces de repositório no Domain e implementar com `MongoDB.Driver` puro na
Infrastructure. A arquitetura não muda, só a implementação. **Registrar em ADR.**
Não gastar mais de 30 minutos brigando com o provider.

**Keycloak** — deve subir com realm, client, roles e usuários de teste pré-configurados
via import de JSON no boot.

**Docker Desktop** — precisa estar aberto e verde antes de qualquer `docker compose`.

---

## 10. Convenções

**Commits** — Conventional Commits desde o primeiro arquivo. Git Flow vale 15% da nota.
Commitar por bloco, nunca um commit gigante no final.

```
feat(products): add create product command handler
fix(api): resolve pagination offset in products endpoint
chore(docker): add keycloak realm import
docs(adr): record decision on mongodb driver fallback
test(domain): cover low stock threshold rule
```

Tipos: `feat` `fix` `docs` `style` `refactor` `test` `chore` `perf` `build`

**Branches** — `main` estável; trabalho em `feat/<bloco>`, merge ao fim de cada bloco.

**Código** — SOLID. Sem lógica de negócio em controller. Sem acesso a dados na Application.
Domain sem dependência de framework. Nomes em inglês no código; ADRs e README em português.

---

## 11. Definição de pronto

A entrega está completa quando estes seis itens estiverem fechados:

1. `git clone` + `docker compose up -d` numa pasta limpa sobe tudo
2. Todas as funcionalidades obrigatórias funcionam pela UI
3. Swagger acessível e documentado
4. Testes passando
5. README completo (incluindo o que ficou de fora e por quê)
6. Vídeo de 5–10 minutos gravado

### URLs padrão (o desafio especifica — manter)

| Serviço | URL |
|---|---|
| Frontend | http://localhost:3000 |
| API | http://localhost:5000 |
| Swagger | http://localhost:5000/swagger |
| Mongo Express | http://localhost:8081 |
| Keycloak | http://localhost:8080 |

---

## 12. Como retomar (prompt para o novo assistente)

Se você está assumindo este projeto agora, o desenvolvedor deve te enviar:

> Leia o HANDOFF.md por completo. Ele contém todo o contexto do projeto, o estado atual
> e o que falta. Confirme para mim, em 3 linhas, qual é o próximo bloco e o que ele
> entrega. Depois execute **apenas esse bloco** e pare para minha aprovação antes de
> avançar para o próximo.

**Regras de trabalho:**

- Um bloco por vez. Não avance sem aprovação explícita.
- Ao terminar um bloco: commit em Conventional Commits + atualizar a tabela da §2.
- Se algo do stack exigido não funcionar, implemente o plano B e registre um ADR.
  Documentar uma decisão bem justificada pontua; travar não.
- O desenvolvedor não conhece C#. No backend, comente o porquê dos padrões.

**Se estiver usando o Codex ou outra ferramenta:** copie este arquivo também como
`AGENTS.md` na raiz do repositório — é o nome de arquivo de contexto que essas
ferramentas carregam automaticamente.

---

## 13. Log de progresso

Preencher ao fim de cada bloco. Ajuda a próxima ferramenta a saber onde parou e por quê.

| Data/hora | Bloco | O que foi feito | Pendências / observações |
|---|---|---|---|
| 30/08 ~04h | Ambiente | .NET 9, Node, Git, Docker + WSL2 instalados e verificados. Repo criado, CLAUDE.md e HANDOFF.md na raiz. | Nenhum código escrito ainda. Começar pelo Bloco 0 + 1. |
| 30/08 ~13h30 | Bloco 0 + 1 | Estrutura de pastas criada, `.gitignore`/`.env.example`/`global.json` adicionados. `docker-compose.yml` com Mongo, Mongo Express, Keycloak (realm/roles/usuários via JSON) e Nginx. Testado `down -v` + `up -d` do zero: 4/4 containers healthy, login OIDC validado via curl. | Nginx só serve status page em `/` (API/front ainda não existem). Próximo: Bloco 2 (Domain + Application), aguardando aprovação. |
| 30/08 ~14h30 | Bloco 2 | `backend/Hypesoft.sln` criado com `Hypesoft.Domain` e `Hypesoft.Application`. Entities `Product`/`Category` (ricas, setters privados), VO `Money`, interfaces de repositório no Domain. Commands/Queries/Handlers/DTOs/Validators completos (Produtos, Categorias, Dashboard) com MediatR + FluentValidation (com validação assíncrona via repositório) + AutoMapper. `dotnet build Hypesoft.sln` passa sem erro. ADR 0001 registrado (versão do AutoMapper). | Nenhuma implementação de repositório ainda (Infrastructure não existe) — solução builda porque Application só depende de interfaces. Próximo: Bloco 3 (Infrastructure + API: Mongo Driver/EF Core, Controllers, Swagger, Serilog, seed), aguardando aprovação. |
| 30/08 ~17h40 | Bloco 3 | `Hypesoft.Infrastructure` com MongoDB.Driver puro (ADR 0002 — provider EF Core Mongo descartado por limitação de LINQ), repositórios, índices, seed (4 categorias/13 produtos) e health check real do Mongo. `Hypesoft.API` com Controllers REST, Swagger (+security scheme Bearer), Serilog, middleware de erro global, correlationId, headers de segurança, CORS e rate limiting. `docker-compose.yml` ganhou o serviço `api` (Dockerfile multi-stage) e Nginx faz proxy real pra `/api/` e `/swagger/`. `docker compose down -v` + `up -d` do zero: 5/5 containers healthy, fluxo completo (CRUD, estoque, dashboard, bloqueio de exclusão de categoria em uso) validado via curl direto e via Nginx. | Autenticação ainda não ligada — todos os endpoints estão abertos, mas o Swagger já tem o scheme Bearer pronto. Próximo: Bloco 4 (Auth Keycloak: JWT no back com `[Authorize]` por role, login/logout e rotas protegidas no front), aguardando aprovação. |
| 30/08 ~19h50 | Bloco 4 | Backend: JWT do Keycloak validado (`AuthenticationExtensions.cs`), roles mapeadas pra `ClaimTypes.Role`, `[Authorize]` por role em todos os controllers (leitura=qualquer role, escrita=Manager/Admin, exclusão=Admin). Client Keycloak virou confidencial (ADR 0003). Frontend: Next.js 14 + TypeScript + Tailwind scaffolded em `frontend/`, NextAuth (Auth.js v5) com provider Keycloak, `middleware.ts` protegendo rotas, páginas de login/logout. Dois bugs não-óbvios resolvidos e documentados (roles vindo só do access token, não do profile; `authorized` callback exigido pro middleware bloquear de verdade). Testado via browser real: login completo, roles corretas, logout, bloqueio de rota sem sessão. `docker compose down -v` + `up -d` do zero: 5/5 containers healthy, 401 sem token / 200 com token confirmados. | Frontend ainda roda via `npm run dev` local, não dockerizado (proposital — Bloco 5 constrói a UI de verdade e dockeriza tudo junto). Próximo: Bloco 5 (Frontend: dashboard, CRUD, busca, filtro, paginação, estoque baixo, visual ShopSense), aguardando aprovação. |
| 30/08 ~23h50 | Bloco 5 | Dashboard (cards, gráfico Recharts, estoque baixo), CRUD completo de produtos/categorias (dialogs RHF+Zod), busca debounced, filtro por categoria, paginação, atualização de estoque separada, tudo com componentes estilo shadcn/ui (código próprio) + TanStack Query + sidebar escura (ShopSense). UI esconde ações por role (Manager cria/edita, só Admin exclui) espelhando o backend. Frontend dockerizado (`output: standalone`) e adicionado ao compose — bloco exigiu debugar a fundo por que o login parou de funcionar uma vez containerizado (Auth.js v5 não separa "endereço de busca" de "identidade do issuer" no discovery OIDC); resolvido com `KC_HOSTNAME`+`KC_HOSTNAME_BACKCHANNEL_DYNAMIC` no Keycloak e provider Keycloak manual (sem discovery) no NextAuth — ver ADR 0004. Testado via browser com 3 roles diferentes contra o stack 100% dockerizado, incluindo `down -v`+`up -d` do zero (6/6 containers healthy). | Testes automatizados ainda não escritos (nenhum xUnit, nenhum Vitest). Próximo: Bloco 6 (Testes), aguardando aprovação. |
| 30/08 fim da noite | Bloco 6 | Backend: 3 projetos de teste (`Hypesoft.Domain.Tests`, `Hypesoft.Application.Tests`, `Hypesoft.API.IntegrationTests` com Testcontainers.MongoDb + TestAuthHandler fake — ver ADR 0005). 51/51 passando. Frontend: Vitest + Testing Library, 17 testes (utils, CategoryForm, ProductForm, useRoles). Os testes de ProductForm pegaram um bug de produção real: `<input type="number" min="0">` bloqueava o submit via validação nativa do HTML5 antes do Zod rodar, sem nenhum erro visível — corrigido com `noValidate`. Frontend rebuildado e redeployado no Docker com o fix. 17/17 passando. | Nenhuma pendência técnica conhecida nos 6 blocos obrigatórios. Próximo: Bloco 7 (Entrega — README, Postman, ADRs revisados, teste do zero, vídeo), aguardando aprovação. |
| 30/08 madrugada de segunda | Bloco 7 | README.md completo (arquitetura, instalação, stack, testes, ADRs, o-que-ficou-de-fora). Collection + environment do Postman testados manualmente ponta a ponta. Teste do zero de verdade: clone numa pasta separada + `up -d --build`, 6/6 healthy, login e dashboard validados via browser sem nenhum ajuste manual. Repositório GitHub público criado (`gh repo create`) e push feito — branch renomeada `master`→`main` pra bater com o CLAUDE.md §12: https://github.com/portugalsamuel03-debug/hypesoft-challenge | Falta só o vídeo de 5–10 min (gravação humana). Depois disso o desafio está 100% entregue — nenhum bloco obrigatório pendente. |
| 31/08 ~07h05 | Cache obrigatório | Output Cache autenticado em memória (30s, 32 MiB), variação por URL/query/Origin/versão, invalidação após todos os comandos de escrita, proteção contra repopulação concorrente e correlationId por request. ADR 0006 e README atualizados. 59/59 testes backend, incluindo oito novos cenários de cache. | Docker foi restabelecido após reinicialização do computador para ativar virtualização, sem apagar volumes. Próximo: mobile; depois selecionar extras. Vídeo pendente. |
| 31/08 ~07h13 | Mobile obrigatório | Drawer Radix com navegação compartilhada, rota ativa, Escape/foco e fechamento por rota/breakpoint. Layout, header, tabelas e dialogs ajustados para mobile/paisagem. 20/20 Vitest, TypeScript e build Docker passando. Login Admin e navegação validados no browser real em 320px, paisagem e desktop 1280px, sem erros de console. | 6/6 containers healthy após rebuild de API/frontend. Obrigatórios de código concluídos. Cores preservadas. Próximo: extras C4/E2E conforme tempo; vídeo humano continua pendente. |
| 31/08 ~07h15 | Extra C4 | Documentação C4 em Mermaid: contexto, aplicações/armazenamento e componentes da API; fluxos HTTP/OAuth/CQRS/cache, implantação e limites. Conferida contra código, Compose e Nginx. Corrigida a seta no README: navegador chama API diretamente. | Nenhuma alteração de runtime. Próximo extra: E2E Playwright. Vídeo continua pendente. |
| 31/08 ~07h27 | Extra E2E + verificação final | Playwright 1.62.1/Chromium: seis cenários reais (rotas privadas, Manager/User, saída da sessão, CRUD Admin/estoque/dashboard, mobile/paisagem/desktop). Dados únicos com cleanup por ID; relatórios fora do Git/Docker. 6/6 E2E e 20/20 Vitest, TypeScript, build Docker final e 6/6 healthy. Frontend/health/Swagger direto e Nginx com 200. Cache hits locais: 30/5/4ms em produtos/categorias/dashboard. README e guia E2E atualizados. | Obrigatórios de código + extras C4/E2E concluídos. Restam vídeo humano e publicar/integrar os commits locais de codex/completion. Demais extras não selecionados; avisos antigos da stack mantidos. |
| 31/08 ~08h18 | Frontend: identidade Hypesoft | Sidebar branca, símbolo SVG original local (#7D00FF), Geist aplicada, novo login do app, header/drawer, cards, tabelas, filtros e formulários. Dashboard com distribuição por categoria e proporção real de estoque regular. Estados de erro/retry e acessibilidade. Regressão encontrou corrida no logout, corrigida com consultas de sessão sem renovação de cookies (ADR 0007), mantendo signOut/CSRF/OIDC. 20/20 Vitest, 12/12 repetições do logout + 6/6 E2E, TypeScript/lint/build Docker; browser desktop/mobile sem overflow e sem erros no console. README e origem do asset documentados. | Sem novas dependências, serviços ou mudanças na API .NET/provider OIDC. Cookie com validade fixa desde o login; sem logout SSO global/refresh de token. Tema externo do Keycloak e confirmações nativas de exclusão mantidos. Publicação dos commits e vídeo humano pendentes; demais extras ainda não selecionados. |
| 31/08 ~08h34 | Dashboard: filtros e ordenação | Busca por nome sem distinção de acentos, categoria, contador, limpar filtros e ordenação bidirecional nas três colunas. Menor estoque primeiro; mobile com categoria sob o nome e seletor de ordenação. Opera sobre a lista completa já carregada, sem alterar o cache. 25/25 Vitest, TypeScript/lint/build Docker e novo E2E desktop/320px passando; inspeção visual desktop e console sem erros. Guia E2E atualizado. | Nenhuma mudança na API ou autenticação. Próximo: composição do cabeçalho mobile e regressão E2E completa. Publicação dos commits e vídeo humano continuam pendentes. |
| 31/08 ~08h42 | Cabeçalho mobile + regressão | Marca/menu na primeira linha; avatar, nome/roles e saída com texto na segunda. Separador, alinhamento e áreas de toque de 44px; desktop preservado. 25/25 Vitest + 7/7 E2E completos, TypeScript/lint/build Docker aprovados; 6/6 healthy. DOM e medidas em 320/390/1280px sem overflow ou sobreposição, console sem erros. README com recursos e contagens atuais. | Screenshot integrado indisponível na conferência final; layout conferido por DOM/medidas e regressão E2E. Sem mudanças no drawer, autenticação, API ou permissões. Publicação dos commits e vídeo humano pendentes; demais extras não selecionados. |
| 31/08 ~08h52 | Correção do menu mobile à esquerda | Linha mobile do cabeçalho compartilhado agora renderiza menu hamburger antes da marca, sem `justify-between`; o botão permanece à esquerda ao trocar entre Dashboard, Produtos e Categorias. 25/25 Vitest, TypeScript e lint aprovados; 7/7 E2E completos contra o stack real (6/6 containers healthy). | Nenhuma mudança em drawer, rotas, autenticação, API ou permissões. Screenshot integrado indisponível; posição conferida por DOM e regressão E2E. Publicação dos commits e vídeo humano continuam pendentes; demais extras não selecionados. |
| 31/08 ~09h10 | Diferenciais: gzip | Auditoria do README oficial revelou que "Diferenciais" é uma seção separada de "Pontos Extras (Opcionais)" e que CLAUDE.md/HANDOFF fundiram as duas, tratando itens não-opcionais como extras. Primeiro item fechado: compressão de responses no Nginx (`gzip_proxied any` + `gzip_vary on`) para JSON/problem+json/CSS/JS/XML/SVG. Validado com `nginx -t` e medição real via proxy: 4009 → 885 bytes (-78%), conteúdo idêntico ao não-comprimido. | Cobertura backend medida em 87,51% (acima dos 85% exigidos em Diferenciais, onde o item realmente está — não em Pontos Extras). Lacunas remanescentes de Diferenciais: métricas customizadas, monitoring de performance, health check do Keycloak, integração de todos os endpoints, testes de mutação, Redis, lazy loading e exemplos no Swagger. |
| 31/08 ~09h25 | Diferenciais: GetById e validators | 15 testes novos: handlers `GetProductById`/`GetCategoryById` (achado e null), validators de exclusão (id válido, vazio, whitespace) e integração real dos dois endpoints `/{id}` (200, 404 com ObjectId inexistente, 401 sem token). Fecha "Testes de integração para todos os endpoints". 74/74 backend, cobertura 87,51% → 90,39%, branches 55% → 61,7%, Application 90,4% → 96,8%. | Somente arquivos de teste — nenhuma linha de produção alterada. Nenhuma classe de produção em 0%. `Money.ToString("C")` deixado sem teste de propósito: o formato depende da cultura do processo e a API não define `InvariantGlobalization`, então um literal seria frágil entre máquinas. |
| 31/08 ~09h55 | Tema Hypesoft no Keycloak | Tema de login proprio herdando `keycloak.v2`, sobrescrevendo so `styles`. Marca vinda de `realm.displayNameHtml` (mecanismo do proprio Keycloak) e estilizada por classes reais — a tentativa anterior de esconder o nome do realm com `font-size:0` e remontar via `::before`/`::after` falhou: o no de texto continuava ocupando 24px. Assets movidos para `login/resources/` (fora dali o Keycloak devolve 404). Tokens `--pf-v5-c-form-control--*--after--BorderBottomColor` sobrescritos: a linha de foco do PatternFly e desenhada num `::after` do wrapper, nao na borda do input. 7/7 E2E com login real nas tres roles; 375px sem overflow. | Volume `./infra/keycloak/themes` montado em `/opt/keycloak/themes` — seguro porque a pasta nativa so contem um README (os temas embutidos vivem dentro do jar). Realm recriado com `--force-recreate` para reimportar `loginTheme`. Tela do Keycloak segue em ingles: localizar exigiria habilitar i18n no realm e nao foi feito nesta tarefa. |
| 31/08 ~10h15 | Cards de métrica com chip | Chip ao lado de cada número, seguindo a composição do ShopSense. Sem serie historica no dominio, os chips mostram proporcoes reais do proprio payload — categorias, valor medio por produto e percentual do catalogo em estoque baixo — em vez de variacao mensal fabricada. Badge "N categorias" removido do cabecalho do grafico por duplicar o chip. 25/25 Vitest, TypeScript e lint; 1280px sem overflow. | Nenhuma mudanca na API, nos hooks ou no cache: os tres valores derivam do payload que o dashboard ja carregava. Decisao de nao inventar tendencia registrada no codigo, em comentario acima de MetricCard. |
| 31/08 ~10h40 | Health checks detalhados | `KeycloakHealthCheck` sondando o discovery OIDC pelo endereco interno (`IHttpClientFactory`, timeout 5s). `/health/live` sem checks e `/health/ready` com tag "ready" para Mongo + Keycloak. Writer JSON com status e duracao por dependencia; excecao omitida do payload publico e mantida no Serilog. Falha real validada parando o Keycloak: readiness 503 identificando o check, liveness 200, recuperacao automatica ao voltar. Novo pacote `Microsoft.Extensions.Http` na Infrastructure. | 74/74 backend seguem passando; nenhum teste toca `/health`, entao a mudanca nao afeta a suite. Healthcheck do container da API continua em `/health/ready` — semanticamente correto, e o `depends_on` ja garante o Keycloak saudavel antes da API subir. |
| 31/08 ~10h55 | README + fechamento da auditoria | Contagens e cobertura atualizadas (74 backend, 90,4%), comando de medicao documentado, secoes de observabilidade/performance/identidade visual e tabela "o que ficou de fora" reescrita distinguindo "Pontos Extras (Opcionais)" de "Diferenciais". Regressao final: 7/7 E2E, 25/25 Vitest, 74/74 backend, 6/6 containers healthy. | Restam em aberto de "Diferenciais": metricas customizadas/APM e testes de mutacao — ambos justificados no README. Publicacao dos commits e video humano continuam pendentes. |
| 31/08 ~11h20 | Rotulo do botao de login | "Entrar com Keycloak" -> "Entrar", mantendo a nota abaixo que cita a autenticacao do Keycloak. Decisao de Samuel por um meio-termo: a chamada principal fala a lingua de quem usa e a integracao continua visivel na tela, inclusive para quem assistir o video rapido. Seletores de E2E atualizados nos dois arquivos que casavam pelo texto antigo. 25/25 Vitest, 7/7 E2E, TypeScript e lint. | Nenhuma alteracao em `signIn("keycloak")`, provider OIDC, roles ou middleware — so texto visivel. Comentario no codigo registra o porque, para nao parecer descuido numa leitura futura. |
| 31/08 ~11h40 | Login centralizado no mobile | Conteudo da coluna de login centralizado abaixo de `lg` (marca, icone, titulo, descricao e rotulo do botao), com `text-center lg:text-left` e `justify-center lg:justify-between` no botao. Respiro vertical menor no mobile. Verificado por medicao de DOM: 375px com deslocamento 0 do centro nos tres elementos e sem overflow; 1280px preservado. 25/25 Vitest, 7/7 E2E, TypeScript e lint. | A captura de tela do navegador integrado saiu com a pagina repetida (artefato do painel, nao da pagina) — a conferencia foi feita por `getBoundingClientRect` e `getComputedStyle`, alem da regressao E2E. Nenhuma mudanca em autenticacao, rotas ou permissoes. |
| 31/08 ~12h10 | Keycloak: rotulos, mobile e marca clicavel | Rotulos colados no campo (0px) corrigidos para 11px — causa era o markup do proprio Keycloak, que omite o wrapper `.pf-v5-c-form__group-label` alvo do padding do PatternFly, e nao o tema. Titulo do cartao centralizado ate 768px, com os rotulos mantidos a esquerda para nao quebrar a associacao rotulo-campo. Marca virou link para o app via `displayNameHtml`; sanitizador preservou o `<a>` e adicionou `rel="nofollow"`. 7/7 E2E, 375px sem overflow. | A primeira medicao do gap usou `getBoundingClientRect().bottom` do rotulo, que inclui o padding e por isso reportava 0 mesmo apos a correcao; refeita com `Range.selectNodeContents` sobre o texto. A regra generica `a { color }` do tema pintava a marca de violeta — resolvida com override especifico. Clique no link nao pode ser exercitado: o painel do navegador travou; verificado por `href` e nome acessivel. |
| 31/08 ~12h25 | Divisoria do "mostrar senha" | `border-left` quase preto do `.pf-v5-c-input-group__item` removido — vinha do tema padrao do PatternFly, nao dos tokens da marca, e destoava num campo que e so sublinhado. Toggle de visibilidade reverificado apos a mudanca (`password -> text -> password`) e rotulo acessivel "Show password" intacto. 7/7 E2E. | Area do botao do olho e 50x36px, abaixo dos 44px de alvo de toque usados no app; e o padrao do controle do Keycloak e nao foi alterado nesta tarefa. |
| 31/08 ~12h45 | Azul residual do "mostrar senha" | Tokens `--pf-v5-c-button--m-control--{hover,focus,active}--after--BorderBottomColor` sobrescritos para violeta; linha em repouso no cinza da borda e icone acompanhando. Os tokens do botao sao distintos dos do `form-control`, por isso a correcao anterior nao alcancava este ponto. Varredura de cores computadas em toda a pagina (7 propriedades x elementos x pseudo-elementos) retornou zero azuis. 7/7 E2E. | O primeiro detector de azul classificava o violeta da marca como azul (b=255 dominante); refeito exigindo verde alto, que separa o azul do PatternFly (31,167,248) do violeta (125,0,255). |
| 31/08 ~13h05 | Keycloak centralizado e marca alinhada | Cartao centralizado verticalmente ate 768px (`align-items: center` no `.pf-v5-c-login`, que ja tinha a altura da viewport mas alinhava ao topo): de 117px/320px vazios para 160px/160px. Wordmark de 25,6px para 23px e gap de 9,6px para 12px, espelhando `brand.tsx` — o simbolo ja era 36x32 nos dois. Desktop preservado (122/122). 7/7 E2E. | As medidas da marca agora estao duplicadas em dois lugares (CSS do tema e componente React) por serem stacks distintas; comentario no CSS aponta o arquivo de origem para quem for alterar. |
| 31/08 ~13h25 | Marca fixa no topo no Keycloak | Centralizar o `.pf-v5-c-login` inteiro (tarefa anterior) resolvia o vazio embaixo mas descia a marca, quebrando a padronizacao com o app — onde a marca e fixa no topo e so o conteudo abaixo centraliza. Refeito com o container em coluna flex e margens automaticas no `.pf-v5-c-login__main`, centralizando o cartao apenas no espaco restante. Marca a 24px nas duas telas; inicio do conteudo 263px (app) vs 265px (Keycloak). 7/7 E2E. | Regressao introduzida e corrigida dentro da mesma sessao, detectada por revisao visual de Samuel e nao pelos testes — E2E cobre comportamento, nao composicao. Vale lembrar disso ao avaliar o peso da conferencia manual antes do video. |
| 31/08 ~13h50 | Login do Keycloak como bloco unico | Terceira e ultima composicao. Padrao do PatternFly encostava tudo no topo com um terco de tela vazio; fixar a marca no topo e centralizar so o cartao criava logo orfao, vazio e cartao pendurado. A causa do engano: o login do app tem o mesmo vao, mas com rodape ancorando a base — o Keycloak nao tem rodape. Marca e cartao centralizados juntos, vao de 24px entre eles, estavel em 667/812/desktop (87/87, 160/160, 122/122). 7/7 E2E. | Trade-off aceito e registrado no CSS: a marca fica mais baixa que no app. As tres tentativas estao comentadas no arquivo para nao serem refeitas. Duas regressoes visuais nesta sequencia passaram pelos E2E sem falhar — reforca que a conferencia visual manual antes do video e obrigatoria. |
| 31/08 ~14h15 | Marca no topo com rodape | Quarta composicao e a que resolve as duas objecoes. O impedimento para manter a marca no topo era a falta de ancora inferior: o login do app tem rodape, o do Keycloak nao. Adicionado o mesmo texto por `::after` no container, cartao centralizado por margens automaticas entre marca e rodape. Marca a 24px nas duas telas; conteudo 263px (app) vs 242px (Keycloak). Rodape restrito a <=768px; desktop inalterado. 7/7 E2E. | O texto do rodape usa escapes CSS de 6 digitos porque o Keycloak serve o CSS sem declarar charset. Durante a edicao, um `perl -pi` interpretou ` 0` como byte nulo e corrompeu o arquivo (289 bytes nulos); recuperado com `git checkout --` e refeito por heredoc. As quatro tentativas de composicao estao comentadas no CSS. |
| 31/08 ~14h45 | Cartao flutuando em telas altas | `margin: auto` no cartao distribuia todo o espaco livre: em 400x900 os vaos viravam 169px acima e 215px abaixo, desiguais por causa da altura do rodape, e o cartao parecia solto. Rodape movido para `position: absolute` na base, fora do fluxo; marca e cartao voltam a ser grupo compacto com vao fixo de 24px. Vao constante em 320x568, 375x667, 400x900, 600x900; desktop inalterado (122/122, sem rodape). 7/7 E2E. | Falha de metodo minha: validei a composicao anterior so em 375x667, onde o cartao preenche quase toda a tela e o defeito nao aparece. Telas altas e estreitas, e larguras entre 500 e 768px, precisam entrar na conferencia visual — a partir daqui a varredura usa cinco viewports. |
| 31/08 ~15h10 | Autofill do navegador | Fundo azul-acinzentado do Chrome em campos autopreenchidos neutralizado com `box-shadow` interno solido, `-webkit-text-fill-color` e transicao longa (a cor vem do user-agent stylesheet e nao cede a `background-color`). Aplicado no tema do Keycloak e tambem no `globals.css` do app, que tinha a mesma lacuna. Regra verificada no CSSOM apos o build nos dois. 25/25 Vitest, 7/7 E2E, TypeScript e lint. | O estado `:-webkit-autofill` nao pode ser disparado por script, entao a verificacao foi da presenca e do valor da regra no CSSOM, nao do pixel renderizado — vale conferir no navegador com credenciais salvas. |
| 31/08 ~15h45 | Cabecalho mobile em uma linha | Menu, marca e (a direita) avatar + saida por icone numa unica linha de 69px; nome e roles movidos para o drawer, com avatar e badges. `aria-label="Sair"` e alvo de 44x44 preservados. Menu a 16px da esquerda e saida a 16px da direita em 320 e 375px, marca sem corte, sem overflow; desktop intacto. 26/26 Vitest e 7/7 E2E. | O E2E de login verificava a role no cabecalho e passou a falhar no mobile, onde ela agora vive no drawer. Em vez de afrouxar, o helper virou consciente do layout: no mobile abre o menu, confere a role e fecha — cobrindo tambem esse caminho. Novo teste de unidade garante que nome/roles nao sumam do drawer silenciosamente. |
| 31/08 ~16h20 | Severidade no estoque baixo | Badge deixou de ser uniforme: 0 vira "Esgotado", ate 3 unidades usa vermelho suave (`--destructive-muted` + variante `critical`) e 4 a 9 seguem ambar. Corte apenas de apresentacao, dentro do componente; `Product.IsLowStock` (abaixo de 10) continua sendo a unica regra de negocio e a API nao mudou. 27/27 Vitest com teste cobrindo os limites 0/3/4/9, 7/7 E2E, TypeScript e lint. | A conferencia visual no navegador integrado nao pode ser concluida: recriar o container do Keycloak invalidou as chaves de assinatura, entao o token no cookie do painel parou de ser aceito e o dashboard ficou em estado de erro (comportamento esperado do ADR 0007, sem refresh). API validada por curl (estoques 2,3,4,6,7,8,9) e niveis cobertos por teste de unidade. |
| 31/08 ~16h45 | Remocao do seletor de ordenacao mobile | Dropdown de seis opcoes retirado: duplicava a ordenacao ja oferecida pelos cabecalhos, numa tabela curta por natureza. Busca, filtro por categoria, contador e ordenacao por cabecalho preservados; em 320px a ordenacao continua acessivel. Mapa de rotulos orfao removido (apontado pelo lint). 27/27 Vitest, 7/7 E2E, TypeScript e lint. | Origem verificada a pedido de Samuel: busca/filtro/ordenacao nao constam do README oficial, que pede so "lista de produtos com estoque baixo" — vieram de solicitacao dele em sessao anterior (commit 5d7833f). Cenario E2E mobile reescrito para ordenar pelo cabecalho em vez do seletor, mantendo a assercao em vez de afrouxa-la. |
| 31/08 ~17h10 | Alinhamento da marca no login | Marca, bloco de conteudo e rodape passaram a compartilhar a mesma coluna `max-w-sm`. Antes a marca seguia a borda do padding da secao e o bloco era centralizado pelo `mx-auto`, gerando 80px de desalinhamento com o botao "Entrar" em 1280px. Zerado em 1280 e 900px; rodape sem deslocamento (o centro ja coincidia) e mobile ainda centralizado. 27/27 Vitest, 7/7 E2E, TypeScript e lint. | Defeito presente desde o redesign visual e nao detectado antes porque a conferencia olhava overflow e presenca de elementos, nao alinhamento entre blocos irmaos. Medicao de bordas esquerdas entrou na varredura visual. |
| 31/08 ~18h00 | Logout integrado com Keycloak | Lacuna contra requisito OBRIGATORIO encontrada por Samuel testando: apos sair, "Entrar" voltava ao dashboard sem credenciais, porque so a sessao do app era encerrada. RP-Initiated Logout em tres etapas (monta URL com sessao viva -> signOut padrao -> Keycloak encerra SSO -> /login), com `id_token_hint` para evitar a pagina de confirmacao do Keycloak. `id_token` guardado apenas no JWT do servidor, lido por `getToken`; `/api/logout` fora do matcher do middleware e `force-dynamic`. ADR 0008; ADR 0007 e README corrigidos. 27/27 Vitest, 7/7 E2E. | Duas armadilhas registradas no ADR: sem `force-dynamic` o Next congela a resposta no build (as variaveis do Keycloak sao de runtime) e a rota caia sempre no fallback; e so `client_id`, sem `id_token_hint`, faz o Keycloak parar numa pagina de confirmacao — o teste com curl nao revelou isso porque nao havia sessao para encerrar. |
| 31/08 ~19h00 | Auditoria completa | Varredura dirigida por Playwright em 320/375/768/1280px sobre login do app, login do Keycloak, dashboard, produtos, categorias e modal: overflow, alinhamento, alvos de toque, carregamento do tema e console. Zero achados na execucao final. A inspecao das capturas revelou o que as metricas nao pegaram: a escala de severidade do estoque existia so no dashboard, entao 2 unidades apareciam vermelhas la e ambar em Produtos — unificado. 74/74 backend, 27/27 Vitest, 7/7 E2E, 6/6 healthy. | Duas licoes de metodo registradas: (1) medir logo apos o elemento aparecer no DOM da falso positivo — a primeira execucao acusou "rotulo colado" em todos os viewports porque o CSS do tema ainda estava em voo; passou a esperar as folhas carregarem; (2) o skip link tem 1px por design ate receber foco, e a verificacao correta e checar a altura COM foco, nao ignorar o elemento. Script de auditoria e config temporaria removidos apos o uso. |
| 31/08 ~20h30 | Combobox com busca, criterio explicito e teste instavel | Tres seletores de categoria viraram combobox com busca (`SearchableSelect` proprio, sem dependencia nova; ARIA de combobox, teclado completo, busca sem acento). Cabecalho do estoque baixo passou a declarar "menos de 10 unidades". Helper de E2E corrigido: o clique no menu caia antes da hidratacao e se perdia, causando falha em ~1 de 3 execucoes no mobile. 33/33 Vitest (6 novos), 7/7 E2E, 74/74 backend. | O Radix Select nao aceita campo de busca porque captura as teclas para o proprio typeahead — dai o componente proprio em vez de adaptar o existente. A instabilidade so apareceu por rodar a suite repetidas vezes; uma execucao unica passava e escondia o problema. Verificacao visual do combobox feita por captura via Playwright, porque a sessao do navegador integrado esta com token invalido desde a recriacao do Keycloak. |
| 31/08 ~21h00 | Rotulo do atalho por role | "Gerenciar produtos" aparecia para o User. Nao era vazamento de permissao (leitura do catalogo e liberada e a sidebar ja leva la), mas o verbo prometia uma acao que a API recusa. Passou a usar `useRoles`: "Gerenciar produtos" para Manager/Admin, "Ver produtos" para User. Asercao no E2E de permissoes, que ja executa com Manager e User reais. 33/33 Vitest, 7/7 E2E. | Era o unico controle da UI sem verificacao de role — `Novo produto` e `Nova categoria` ja estavam corretos. Achado por inspecao humana, nao pelos testes: as suites verificavam presenca/ausencia de botoes de escrita, e nunca que o texto de um link condiz com a permissao. |
| 31/08 ~22h30 | Pagina de Estoque e atalhos | Rota /stock com busca, filtro por categoria, alternancia "so estoque baixo", coluna de situacao e menor estoque primeiro; edicao restrita a Manager/Admin espelhando o PATCH. Cards do dashboard viraram atalhos para produtos/estoque. Severidade centralizada em `lib/stock.ts` (estava duplicada). Zero mudanca no backend: os endpoints ja existiam, e o hook `useLowStockProducts` estava escrito e nunca consumido. 40/40 Vitest (7 novos), 7/7 E2E em 3 execucoes seguidas, 74/74 backend. | Dois erros meus no caminho, ambos corrigidos: (1) a primeira versao do E2E fazia PATCH com `quantity: 999` e alterava dado semeado, quebrando cenarios seguintes — passou a reenviar a quantidade ATUAL, provando a autorizacao sem mutar; o dado poluido (Cadeira com 999 un.) foi restaurado para 15 e o dashboard voltou a R.321,30. (2) usei `count()` logo apos navegar, que nao re-tenta: media a tabela ainda vazia e o ramo do User passaria a toa. Passou a esperar a primeira linha antes de contar. |
| 31/08 ~23h50 | Ordenacao de produtos no servidor | Nome, Preco e Estoque ordenaveis, com a ordenacao indo ate o banco: enum `ProductSortField` no Domain, parametro em `GetPagedAsync`, `Sort` na mesma consulta que pagina (desempate por nome para paginacao estavel), query CQRS e enum no controller (400 automatico para campo invalido). Categoria ficou de fora porque o nome e resolvido em memoria apos a consulta. 81/81 backend, 40/40 Vitest, 8/8 E2E em 3 execucoes seguidas. | O E2E novo nasceu instavel duas vezes, pelo mesmo motivo de fundo — ler a tela antes dos dados: (1) o `placeholderData` do TanStack mantem as linhas antigas durante o refetch, entao a leitura pegava a ordem anterior; (2) entre ordenacoes a tabela mostra uma linha unica com `colSpan` de "Carregando...", sem coluna de preco, quebrando o `children[2]`. Resolvido com `expect.poll` sobre a ordem real e filtro por numero de celulas. Validado com 8 repeticoes isoladas + 3 suites completas. |
| 31/08 ~h | Reposicao so em Estoque | Edicao de estoque removida de Produtos: badge virou leitura, dialogo e estado saíram, e o texto de ajuda passou a linkar para Estoque em vez de instruir um clique inexistente. Produtos fica com cadastro (com estoque inicial), edicao de nome/preco/categoria e leitura da quantidade. Cenario E2E de atualizacao de estoque movido para a pagina de Estoque, mantendo a verificacao de que o dashboard reflete a mudanca. 40/40 Vitest, 8/8 E2E. | Separacao de responsabilidade que fecha o raciocinio da tarefa 42: com os dois caminhos, a afordancia escondida continuava existindo e a pagina nova virava opcional. |
| 31/08 ~h | Cores nas categorias | Enum `CategoryColor` (paleta fechada de 8 cores) do Domain ate a UI: mapeamento Bson manual, DTOs, commands, controller, seed e `categoryColor` no ProductDto resolvido junto com o nome. Etiquetas coloridas em Produtos e Estoque, icone colorido em Categorias e seletor em radiogroup no formulario. `JsonStringEnumConverter` na API. 82/82 backend, 42/42 Vitest, 8/8 E2E. | Tres armadilhas encontradas: (1) enum serializava como numero, entao o front recebia `0` e caia na cor default sem erro; corrigido na API e nas opcoes do cliente de teste (15 testes quebraram ate centralizar em `HttpClientExtensions.Json`). (2) O `content` do tailwind.config listava pages/components/app e nao src/lib, onde a paleta ficou — as classes nunca eram geradas e as etiquetas saiam sem fundo, sem erro de build; glob trocado por `./src/**`. (3) Categorias ja gravadas nao tem o campo e caem no default do enum (Violet), por isso ele e o primeiro valor; as quatro do banco receberam cores distintas via API. Nenhum teste automatizado pegaria (1) ou (2): cor nao e verificada por eles. |
| 31/08 ~h | Ordenacao no Estoque | Colunas Produto, Categoria e Estoque ordenaveis na pagina de Estoque, no cliente (a pagina carrega a lista inteira, entao nao ha o risco que obrigou Produtos a ordenar no banco). Situacao ficou de fora por derivar da quantidade. `components/ui/sortable-head.tsx` extraido: as tres tabelas usavam copias quase identicas do mesmo cabecalho. 44/44 Vitest, 8/8 E2E. | O componente e generico na coluna, servindo tanto para ordenacao via API (Produtos) quanto em memoria (Estoque e dashboard). No teste do `aria-sort`, buscar o `columnheader` pelo nome falhou: o nome acessivel e computado de forma diferente no jsdom e no navegador — a assercao passou a ancorar no botao e subir ate o `th`. |
| 31/08 ~h | Sessao expirada | 401 do api-client passou a limpar a sessao local e redirecionar para `/login?expired=1`, com aviso na tela. Antes, o token vencido (2h, sem refresh — ADR 0007) fazia toda chamada falhar e a UI mostrava "nao foi possivel carregar", indistinguivel de API fora do ar. Guarda `signingOut` evita varios redirects concorrentes. 44/44 Vitest, 9/9 E2E com cenario que intercepta a API com 401. | Diagnostico antes de mexer: API saudavel, token novo com 200, token ausente com 401 — confirmando sessao expirada e nao regressao. A correcao trata o sintoma corretamente; implementar refresh continua fora de escopo pelo ADR 0007, que exige tratar a corrida com o logout. |
| 31/08 ~h | README e C4 | Documentacao alinhada ao estado atual: pagina de Estoque, ordenacao no servidor, cores de categoria, atalhos do dashboard, sessao expirada e logout integrado. Contagens corrigidas (82 backend, 44 Vitest, 9 E2E) e cobertura remedida em 87,5% de linhas e 63,6% de branches. C4 com containers/componentes atualizados e duas notas novas (por que a ordenacao de produtos vai ao banco e Estoque ordena em memoria; ciclo de vida da sessao). | A cobertura caiu de 90,4% para 87,5% porque entrou bastante codigo de producao novo (ordenacao, cores, health check do Keycloak, rota de logout) sem teste na mesma proporcao; segue acima dos 85% exigidos. Um link de ADR quebrado (`0006-output-cache.md`, nome real `0006-authenticated-catalog-output-cache.md`) foi introduzido por mim ao reescrever a secao e pego na conferencia de links. |
| 31/08 ~16h30 | Logout com token vencido | `/api/logout` passou a incluir o `id_token_hint` apenas quando ele ainda e valido, lendo o `exp` do payload. Com token vencido, o Keycloak respondia 400 e o usuario caia numa tela de erro em vez de sair; sem o hint, ele aceita pelo `client_id` e devolve 302 para o `/login`. 44/44 Vitest, 9/9 E2E em duas execucoes seguidas. | A assinatura nao e validada aqui de proposito: quem valida e o Keycloak. A pergunta local e so "vale a pena mandar este token". Resta um caso nao coberto: token nao vencido mas assinado por chaves antigas (acontece ao recriar o Keycloak em desenvolvimento) — ai o 400 volta, e a saida e relogar. Uma falha isolada do E2E logo apos o rebuild do container nao se repetiu em duas suites seguidas; era o Next.js ainda frio. |
| | | | |
