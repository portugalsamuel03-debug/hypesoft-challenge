# ADR 0007 — Consultas de sessão sem renovação de cookies

**Status:** Aceito

**Contexto:** a regressão E2E do redesign encontrou um logout intermitente:
o app voltava ao login, mas a navegação seguinte ainda estava autenticada.
O trace mostrou GETs de sessão e prefetches autenticados reemitindo
`authjs.session-token` junto ao logout. Trocar apenas a navegação não resolveu.

**Decisão:** manter a implementação padrão de `signOut` do Auth.js, incluindo
CSRF e notificações entre abas, e tornar as consultas de autenticação somente
leitura no HTTP. O middleware executa a mesma função `auth` e preserva a decisão
de autorização/redirect; depois remove `Set-Cookie` de respostas GET/HEAD.
O handler GET faz o mesmo apenas em `/api/auth/session`. Assim, uma leitura
atrasada não pode restaurar o cookie apagado pelo logout.

Signin, callback OAuth, CSRF e handlers POST continuam escrevendo cookies.
Provider OIDC, JWT, roles e validação da API não foram substituídos.

**Consequências:** a validade do cookie/JWT fica fixa a partir da emissão no login;
consultar a sessão ou navegar não prolonga sua duração. Não implementamos refresh
do access token nem revogação de JWTs já emitidos.
Uma futura estratégia de renovação deve tratar explicitamente a concorrência
com logout, idealmente com estado de sessão/revogação no servidor.

**Atualização (31/08):** o logout SSO global, listado aqui como não implementado,
foi adicionado depois — ver [ADR 0008](0008-rp-initiated-logout.md). A decisão de
leitura sem renovação de cookie permanece válida e é preservada: o `signOut` do
Auth.js continua sendo o padrão, e a etapa do Keycloak acontece depois dele.

**Verificação:** o E2E exige respostas de leitura sem `Set-Cookie`, sessão nula
após sair e redirect ao tentar uma nova rota privada. As asserções usam booleanos
para não imprimir cookies ou tokens no relatório em caso de regressão.

Referências: código instalado de `next-auth`/`@auth/core` e
[endpoints REST do NextAuth](https://next-auth.js.org/getting-started/rest-api).
