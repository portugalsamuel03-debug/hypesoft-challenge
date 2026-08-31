import NextAuth from "next-auth";
import type { OAuthConfig } from "next-auth/providers";

// Decodifica só o payload do JWT (sem validar assinatura — a validação de
// verdade quem faz é o backend .NET a cada chamada de API; aqui é só pra
// ler a claim de roles e decidir o que mostrar na tela). Usa atob (não
// Buffer) porque o middleware.ts roda em Edge runtime, onde Buffer não existe.
function extractRealmRoles(accessToken: string): string[] {
  try {
    const base64Url = accessToken.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = JSON.parse(atob(base64));
    return decoded.realm_access?.roles ?? [];
  } catch {
    return [];
  }
}

interface KeycloakProfile {
  sub: string;
  name?: string;
  preferred_username?: string;
  email?: string;
}

// Provider montado na mão (não o preset next-auth/providers/keycloak) por
// causa de uma limitação real do Auth.js v5: ele descobre os endpoints do
// OIDC fazendo uma requisição pra "{issuer}/.well-known/openid-configuration"
// usando o `issuer` como URL de busca — não existe mais um jeito de separar
// "endereço usado pra buscar a configuração" de "identidade do issuer"
// (o antigo campo `wellKnown` de versões anteriores virou inofensivo, não é
// mais lido nesse fluxo). Como o SERVIDOR do Next.js (dentro do container)
// só alcança o Keycloak via "keycloak:8080", enquanto o NAVEGADOR só alcança
// via "localhost:8080", nenhum valor único de `issuer` serviria pros dois.
//
// Solução: pular a descoberta automática e declarar os endpoints à mão.
// `type: "oauth"` (não "oidc") evita que o Auth.js exija validar a
// assinatura do id_token (que precisaria buscar as chaves JWKS, mesmo
// problema de novo) — em vez disso ele usa o access_token pra chamar
// userinfo direto. As roles continuam vindo do access_token (ver
// extractRealmRoles), não do id_token nem do userinfo.
function keycloakProvider(): OAuthConfig<KeycloakProfile> {
  const publicIssuer = process.env.KEYCLOAK_ISSUER!;
  const internalIssuer = process.env.KEYCLOAK_ISSUER_INTERNAL ?? publicIssuer;

  return {
    id: "keycloak",
    name: "Keycloak",
    type: "oauth",
    // Precisa bater exatamente com o "iss" que o Keycloak devolve (o valor
    // público e fixo, ver KC_HOSTNAME no docker-compose.yml) — sem isso, a
    // checagem anti-mix-up (RFC 9207) do oauth4webapi rejeita o callback
    // comparando contra um valor default interno da biblioteca.
    issuer: publicIssuer,
    clientId: process.env.KEYCLOAK_CLIENT_ID!,
    clientSecret: process.env.KEYCLOAK_CLIENT_SECRET!,
    authorization: {
      url: `${publicIssuer}/protocol/openid-connect/auth`,
      params: { scope: "openid profile email" },
    },
    token: `${internalIssuer}/protocol/openid-connect/token`,
    userinfo: `${internalIssuer}/protocol/openid-connect/userinfo`,
    checks: ["pkce", "state"],
    profile(profile) {
      return {
        id: profile.sub,
        name: profile.name ?? profile.preferred_username,
        email: profile.email,
      };
    },
  };
}

// O Keycloak manda as roles dentro de "realm_access.roles" no token, não
// como um campo padrão do OIDC — por isso os callbacks abaixo copiam isso
// manualmente pro JWT da sessão do NextAuth em cada login.
export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  providers: [keycloakProvider()],
  callbacks: {
    // Sem isso, usar `auth` direto como middleware.ts NÃO bloqueia nada — ele
    // só anexa a sessão à requisição. É este callback que faz o "redirect pro
    // /login se não estiver autenticado" de verdade.
    authorized({ auth }) {
      return !!auth?.user;
    },
    async jwt({ token, account }) {
      if (account?.access_token) {
        token.accessToken = account.access_token;
        // Guardado para o logout integrado: o Keycloak so encerra a sessao SSO
        // sem pedir confirmacao ao usuario se receber o id_token_hint. Fica
        // apenas no JWT do servidor — o callback `session` abaixo nao o expoe
        // ao cliente, que nunca precisa dele.
        token.idToken = account.id_token;
        // O Keycloak só inclui "realm_access.roles" no ACCESS token por
        // padrão (o mapper de roles não manda isso pro ID token/userinfo,
        // que é de onde vem o `profile`) — por isso decodificamos o próprio
        // access token aqui em vez de ler de `profile`.
        token.roles = extractRealmRoles(account.access_token);
      }
      return token;
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken as string;
      session.roles = (token.roles as string[]) ?? [];
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
});
