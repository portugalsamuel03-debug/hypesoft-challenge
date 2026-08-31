import { getSession, signOut } from "next-auth/react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

// Erro tipado pra distinguir "campo inválido" (400, com lista de erros do
// FluentValidation) de "não encontrado" (404) etc. — os componentes de
// formulário usam isso pra mostrar a mensagem certa em vez de um genérico
// "algo deu errado".
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors: string[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// O access token do Keycloak vive na sessão do NextAuth (ver src/auth.ts).
// getSession() no cliente busca isso de /api/auth/session — não precisa de
// um SessionProvider global só pra isto.
async function authHeader(): Promise<Record<string, string>> {
  const session = await getSession();
  return session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {};
}

// Uma requisição só de limpeza, mesmo com várias chamadas falhando juntas: a
// tela costuma disparar produtos, categorias e dashboard ao mesmo tempo, e sem
// isso cada 401 iniciaria o seu próprio signOut e redirect.
let signingOut = false;

async function handleExpiredSession() {
  if (typeof window === "undefined" || signingOut) return;
  signingOut = true;
  // `redirect: false` para o destino ser o /login com o aviso, e não a página
  // padrão do Auth.js. Não passa pelo logout do Keycloak: o token já não vale,
  // e o objetivo aqui é reautenticar, não encerrar o SSO.
  await signOut({ redirect: false }).catch(() => undefined);
  window.location.href = "/login?expired=1";
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const auth = await authHeader();
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...auth,
      ...options.headers,
    },
  });

  // Sessão expirada tem tratamento próprio. O access token do Keycloak vale 2h
  // e não há refresh (ADR 0007): passado esse tempo, TODA chamada volta 401 e a
  // tela mostrava "não foi possível carregar", como se a API estivesse fora.
  // O certo é mandar reautenticar — é o que o usuário precisa fazer.
  if (response.status === 401) {
    await handleExpiredSession();
    throw new ApiError(401, "Sua sessão expirou. Entre novamente.");
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(response.status, body?.message ?? response.statusText, body?.errors ?? []);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const apiClient = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) => request<T>(path, { method: "POST", body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) => request<T>(path, { method: "PUT", body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) => request<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
  delete: (path: string) => request<void>(path, { method: "DELETE" }),
};
