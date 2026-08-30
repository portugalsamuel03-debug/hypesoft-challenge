# ADR 0004 — Provider Keycloak manual no NextAuth (sem discovery automático)

**Status:** Aceito

**Contexto:** com o frontend dockerizado (Bloco 5), o servidor do Next.js
passou a rodar DENTRO da rede docker. Ele só alcança o Keycloak via
`http://keycloak:8080` (nome do serviço), enquanto o navegador do usuário só
alcança via `http://localhost:8080` (porta publicada no host). O preset
`next-auth/providers/keycloak` (Auth.js v5, biblioteca `oauth4webapi`)
descobre TODOS os endpoints OIDC fazendo uma requisição pra
`{issuer}/.well-known/openid-configuration` — usando o campo `issuer` tanto
como identidade (comparada contra o "iss" dos tokens) quanto como URL de
busca. Não existe mais um jeito de separar os dois (o campo `wellKnown` de
versões antigas do NextAuth não é lido nesse fluxo).

Isso criava um impasse: qualquer valor de `issuer` OU não era alcançável de
dentro do container (se público) OU não batia com o "iss" real do token (se
interno, já que o Keycloak por padrão reflete no "iss" o host que recebeu
cada requisição).

**Decisão:**

1. Keycloak ganhou `KC_HOSTNAME` fixo (`http://localhost:8080`) e
   `KC_HOSTNAME_BACKCHANNEL_DYNAMIC=true` (ver `docker-compose.yml`). Isso
   faz o "iss" dos tokens e o endpoint de autorização (frontchannel, o
   navegador é redirecionado pra lá) serem SEMPRE o valor público fixo,
   enquanto os endpoints de backchannel (token/userinfo/jwks — chamados
   servidor-a-servidor) refletem dinamicamente por onde a pergunta chegou.
2. O provider do Keycloak em `frontend/src/auth.ts` foi montado manualmente
   (não usa o preset `next-auth/providers/keycloak`), com `type: "oauth"`
   (não `"oidc"`) e os endpoints declarados explicitamente: `authorization`
   aponta pro endereço público, `token`/`userinfo` apontam pro endereço
   interno. Isso pula o discovery automático inteiro — nenhum dos dois lados
   (navegador, servidor) precisa alcançar um endereço que não é o seu.
3. `type: "oauth"` evita que o Auth.js exija validar a assinatura do
   `id_token` (que precisaria buscar as chaves JWKS — mesmo problema de
   novo). As roles continuam vindo do `access_token` decodificado na mão
   (`extractRealmRoles`), não do `id_token`/userinfo.

**Justificativa:** essa é uma limitação real e documentada de como o
Auth.js v5 (via `oauth4webapi`) implementa a checagem anti-mix-up da
RFC 9207 — não é uma escolha de design nossa, é o preço de rodar o servidor
de autenticação (Next.js) e o navegador em redes diferentes. A combinação
`KC_HOSTNAME` fixo + `HOSTNAME_BACKCHANNEL_DYNAMIC` é o mecanismo que o
próprio Keycloak oferece pra esse cenário exato (documentado no guia oficial
de hostname v2).

**Consequência:** se um dia o Next.js parar de rodar dentro da mesma rede
docker do Keycloak (ex.: frontend na Vercel, Keycloak self-hosted), essa
configuração pode simplificar bastante — os dois lados passariam a usar o
mesmo endereço público, e o preset padrão do NextAuth funcionaria sem essas
adaptações manuais.
