export { auth as middleware } from "@/auth";

// Protege toda rota, exceto as de auth do próprio NextAuth, assets estáticos
// e a página de login (senão vira um redirect infinito: /login -> exige
// login -> redireciona pra /login -> ...).
export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|login).*)"],
};
