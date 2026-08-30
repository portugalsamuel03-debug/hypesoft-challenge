# ADR 0003 — Client Keycloak confidencial + NextAuth no Next.js

**Status:** Aceito

**Contexto:** o desafio pede login via Keycloak (OAuth2/OIDC) com proteção de
rotas no frontend. O client `hypesoft-app` foi criado no Bloco 1 como
`publicClient: true` (sem segredo), pensando numa SPA pura rodando só no
navegador. Ao integrar o Next.js (App Router) com NextAuth (Auth.js v5) no
Bloco 4, esse desenho não serve: NextAuth faz a troca do `code` por token no
**servidor** do Next.js, então ele *pode* — e deve — guardar um client
secret com segurança, diferente de uma SPA que roda inteiramente no
navegador do usuário.

**Decisão:** o client `hypesoft-app` virou confidencial
(`publicClient: false`, com `secret` fixo em `infra/keycloak/realm-export.json`
só porque é ambiente local de desafio). O Next.js usa esse secret via
`KEYCLOAK_CLIENT_SECRET` (env) no `next-auth`. Testes diretos via
Postman/curl (password grant) também passam a exigir o `client_secret`.

**Justificativa:** client confidencial com Authorization Code Flow é o
padrão recomendado para aplicações "BFF" (Next.js atuando como
backend-for-frontend) — mais seguro que um client público, porque o
navegador nunca vê o `client_secret` nem o `access_token` bruto do usuário
final além do necessário.

**Consequência:** dois detalhes não óbvios ficaram documentados em
`backend/src/Hypesoft.API/Extensions/AuthenticationExtensions.cs` e
`frontend/src/auth.ts`:

1. O backend precisa de DUAS URLs do Keycloak — uma interna (rede docker,
   para buscar o JWKS) e uma pública (o `iss` real do token, porque quem
   pediu o token foi o navegador via `localhost`).
2. O Keycloak só inclui `realm_access.roles` no **access token**, não no
   `profile`/ID token/userinfo que o NextAuth expõe nos callbacks por
   padrão — por isso o frontend decodifica o próprio access token (sem
   validar assinatura; validação de verdade é responsabilidade do backend a
   cada chamada de API) para extrair as roles e exibi-las na UI.
