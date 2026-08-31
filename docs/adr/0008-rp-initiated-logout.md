# ADR 0008 — Logout integrado com o Keycloak (RP-Initiated Logout)

**Status:** Aceito

**Contexto:** "Logout integrado com Keycloak" é requisito funcional do desafio, mas
o `signOut` do Auth.js encerra apenas a sessão do app. A sessão SSO do Keycloak
seguia viva no navegador: clicar em "Entrar" logo depois recebia um código de
autorização na hora e voltava ao dashboard sem pedir credenciais. A ADR 0007 já
registrava essa lacuna como não implementada.

**Decisão:** usar RP-Initiated Logout do OIDC, em três etapas na ordem exata:

1. `GET /api/logout` monta a URL do `end_session_endpoint` enquanto a sessão ainda
   existe — é dela que sai o `id_token`. Devolve a URL em JSON, sem redirecionar.
2. `signOut({ redirect: false })` padrão do Auth.js limpa a sessão local, com CSRF
   e notificação entre abas preservados (ADR 0007).
3. O navegador vai para o Keycloak, que encerra o SSO e retorna ao `/login`.

Usamos `id_token_hint`, não apenas `client_id`: sem o hint o Keycloak exibe uma
página de confirmação ("Do you want to log out?"), porque não consegue provar que
o pedido partiu da aplicação. O `id_token` fica só no JWT do servidor, lido via
`getToken`; o callback `session` não o expõe ao cliente.

`/api/logout` está fora do matcher do middleware. Ela roda depois do `signOut`,
quando não há mais sessão — protegida, o redirect para `/login` aconteceria antes
de encerrar o SSO. A rota apenas monta uma URL e não lê nada além do próprio JWT.

A rota é `force-dynamic`. Sem isso o Next pré-renderiza o GET no build, quando as
variáveis do Keycloak ainda não existem (vêm do Compose, não são build args), e a
resposta congelada cai sempre no fallback.

**Consequências:** sair do app passa a exigir o Keycloak alcançável para encerrar o
SSO; se ele estiver fora, a sessão local é limpa mesmo assim e o usuário volta ao
`/login` — o app nunca fica preso. O `id_token` passa a ser guardado no JWT, o que
aumenta o cookie de sessão. Continua sem refresh de access token e sem revogação
de tokens já emitidos (ADR 0007).

**Verificação:** o E2E de logout exige, além da sessão nula e do redirect, que um
novo "Entrar" apresente o formulário do Keycloak — que é exatamente o sintoma que
existia antes. Sem essa asserção, a regressão voltaria silenciosa.
