import NextAuth from "next-auth";
import Keycloak from "next-auth/providers/keycloak";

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

// O Keycloak manda as roles dentro de "realm_access.roles" no token, não
// como um campo padrão do OIDC — por isso os callbacks abaixo copiam isso
// manualmente pro JWT da sessão do NextAuth em cada login.
export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  providers: [
    Keycloak({
      clientId: process.env.KEYCLOAK_CLIENT_ID!,
      clientSecret: process.env.KEYCLOAK_CLIENT_SECRET!,
      issuer: process.env.KEYCLOAK_ISSUER!,
    }),
  ],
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
