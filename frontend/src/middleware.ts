import type { NextMiddleware } from "next/server";

import { auth } from "@/auth";

export const middleware: NextMiddleware = async (request, event) => {
  // Mesma função de autenticação/redirect do export original. Não usamos um
  // callback auth(...) que pudesse substituir a decisão de authorized.
  const response = await (auth as NextMiddleware)(request, event);
  if (response && (request.method === "GET" || request.method === "HEAD")) {
    // Prefetches/leitura não renovam JWT cookies: uma resposta tardia não pode
    // restaurar a sessão depois de signOut. Expiração fixa desde o login (ADR 0007).
    response.headers.delete("set-cookie");
  }
  return response;
};

// Protege toda rota, exceto as de auth do próprio NextAuth, assets estáticos
// e a página de login (senão vira um redirect infinito: /login -> exige
// login -> redireciona pra /login -> ...).
export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|brand/|icon\\.svg|favicon.ico|login).*)"],
};
