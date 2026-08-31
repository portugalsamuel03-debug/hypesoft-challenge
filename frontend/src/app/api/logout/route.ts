import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

// Logout integrado com o Keycloak (RP-Initiated Logout do OIDC).
//
// O `signOut` do Auth.js encerra apenas a sessão DO APP. A sessão SSO do
// Keycloak continua viva no navegador, então o próximo "Entrar" recebe um
// código de autorização na hora e volta ao dashboard sem pedir credenciais.
// O desafio pede "logout integrado com Keycloak", não só local.
//
// Devolve a URL em JSON em vez de redirecionar: o cliente precisa chamar isto
// ENQUANTO a sessão ainda existe (para haver id_token) e só então executar o
// `signOut`. Um redirect aqui inverteria a ordem — ou o Keycloak encerraria a
// sessão antes de o app limpar a sua, ou a sessão já não existiria para ler.
//
// `id_token_hint` em vez de só `client_id`: sem ele o Keycloak exibe uma página
// de confirmação ("Do you want to log out?"), porque não tem como provar que o
// pedido partiu da aplicação. Com o hint, encerra direto e volta pro /login.
// O token é lido do JWT do servidor e nunca é exposto na sessão do cliente.
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const appUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const fallback = NextResponse.json({ url: `${appUrl}/login` });

  const issuer = process.env.KEYCLOAK_ISSUER;
  const clientId = process.env.KEYCLOAK_CLIENT_ID;
  if (!issuer || !clientId) return fallback;

  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  const idToken = token?.idToken;
  if (typeof idToken !== "string" || idToken.length === 0) return fallback;

  const url = new URL(`${issuer}/protocol/openid-connect/logout`);
  url.searchParams.set("id_token_hint", idToken);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("post_logout_redirect_uri", `${appUrl}/login`);

  return NextResponse.json({ url: url.toString() });
}
