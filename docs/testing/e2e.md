# Testes E2E com Playwright

Os testes percorrem navegador → Auth.js → Keycloak → API → MongoDB reais.
Não interceptam respostas nem substituem a autenticação. Os testes de integração
.NET continuam cobrindo diretamente os retornos 401/403, regras e cache da API.

## Executar

Na raiz do repositório, configure `.env` a partir de `.env.example` e rode:

```bash
docker compose up -d --build
docker compose ps
```

Espere os seis serviços ficarem `healthy`. Em seguida:

```bash
cd frontend
npm ci
npx playwright install chromium
npm run test:e2e
# Opcional: abrir o relatório da última execução
npm run test:e2e:report
```

Node.js e o Chromium do Playwright são necessários somente para executar esta suíte.
Não são novos serviços do Compose. Os comandos funcionam no PowerShell e em shells
Unix. Em Linux sem dependências de navegador, use `npx playwright install --with-deps chromium`.

## Cobertura dos cenários

| Projeto | Cenário |
|---|---|
| desktop | Rota privada sem sessão redireciona ao login |
| desktop | Login Manager e ações de criação sem exclusão |
| desktop | Login User com interface somente de leitura |
| desktop | Sair encerra a sessão do app e volta a proteger rotas |
| desktop | Dashboard: busca + categoria, estado vazio, limpeza e ordenação de estoque; seletor de ordenação por categoria em 320px |
| desktop | Admin cria categoria/produto, busca, atualiza estoque, confere estoque baixo no dashboard, edita produto/categoria e exclui ambos |
| mobile | Navegação em 320/390px, formulário em paisagem, validação visível, Escape/foco, transição para desktop e ausência de overflow da página |

O teste de saída verifica a sessão **do app**, não revogação de tokens ou logout global
SSO no Keycloak. Desktop usa Chromium em 1280×800; mobile usa Chromium com toque e
viewport inicial 390×844. A suíte não representa teste em um dispositivo iOS físico.

O cenário de saída também verifica que as leituras autenticadas da sessão e de uma
rota privada não emitem `Set-Cookie`, e que `/api/auth/session` retorna `null` depois
do logout. Isso cobre a regressão de respostas concorrentes que restauravam o cookie
durante a saída. A sessão tem expiração fixa desde o login, sem renovação por leitura
([ADR 0007](../adr/0007-read-only-session-queries.md)). Para repetir esse cenário:

```bash
npm run test:e2e -- --project=desktop --grep "sair remove" --repeat-each=12
```

## Dados, configuração e diagnóstico

Os defaults são os usuários públicos do realm de demonstração. Para alterar portas,
defina `E2E_BASE_URL` e `E2E_API_URL`; a configuração aceita apenas hosts locais.
Credenciais podem ser substituídas por `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD`,
`E2E_MANAGER_EMAIL` / `E2E_MANAGER_PASSWORD` e `E2E_USER_EMAIL` / `E2E_USER_PASSWORD`.
O frontend e o client Keycloak também precisam aceitar essas URLs (ver ADR 0004).

O CRUD usa nomes únicos `E2E ...` e guarda os IDs retornados pela API. Um `finally`
remove somente esses IDs (produto antes da categoria), inclusive se uma asserção
falhar. Não há reset do banco, exclusão do seed nem uso de `down -v`.
Se o processo for encerrado à força, essa limpeza não é garantida; os nomes E2E
permitem localizar os registros pela interface. Não use dados de produção nesta suíte.

Um único worker e zero retries mantêm os fluxos de escrita previsíveis. O rate limit
de produção continua ativo (100 req/min): se executar várias suítes em sequência ou
usar a UI simultaneamente, espere a janela de um minuto antes de tentar de novo.

Falhas geram screenshot e trace em `frontend/test-results`, além do relatório HTML
em `frontend/playwright-report`. Esses diretórios são ignorados pelo Git e pelo
build Docker, pois traces podem conter tokens/cookies de teste. Não publique os
arquivos sem revisá-los. Veja a [documentação do Playwright](https://playwright.dev/docs/intro).
