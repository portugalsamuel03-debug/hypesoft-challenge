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

// Lê só o "exp" do payload, sem validar assinatura: quem valida é o Keycloak.
// Aqui a pergunta é apenas "vale a pena mandar este token?", e um token vencido
// já se sabe que não vale. Na dúvida (payload ilegível), trata como vencido —
// perder o caminho sem confirmação é melhor que cair numa tela de erro.
function isExpired(idToken: string): boolean {
  try {
    const payload = JSON.parse(Buffer.from(idToken.split(".")[1], "base64url").toString("utf8"));
    if (typeof payload.exp !== "number") return true;
    // 30s de folga para o relógio do container não derrubar um token no limite.
    return payload.exp * 1000 <= Date.now() + 30_000;
  } catch {
    return true;
  }
}

export async function GET(request: NextRequest) {
  const appUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const fallback = NextResponse.json({ url: `${appUrl}/login` });

  const issuer = process.env.KEYCLOAK_ISSUER;
  const clientId = process.env.KEYCLOAK_CLIENT_ID;
  if (!issuer || !clientId) return fallback;

  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  const idToken = typeof token?.idToken === "string" ? token.idToken : null;

  const url = new URL(`${issuer}/protocol/openid-connect/logout`);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("post_logout_redirect_uri", `${appUrl}/login`);

  // O id_token_hint só entra se ainda estiver válido. O Keycloak responde
  // 400 "Invalid parameter: id_token_hint" para um token vencido, e o usuário
  // cai numa página de erro dele em vez de sair — justamente quando a sessão
  // está velha, que é quando mais se quer sair. Sem o hint, o Keycloak aceita
  // o pedido pelo client_id.
  if (idToken && !isExpired(idToken)) {
    url.searchParams.set("id_token_hint", idToken);
  }

  return NextResponse.json({ url: url.toString() });
}
