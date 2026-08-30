import { auth, signOut } from "@/auth";

// Placeholder do Bloco 4: só prova que login/logout e leitura de role via
// Keycloak funcionam. O dashboard de verdade (cards, gráfico, tabela) entra
// no Bloco 5 — o middleware.ts já protege esta rota, então se chegou até
// aqui é porque a sessão existe.
export default async function HomePage() {
  const session = await auth();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-950 text-slate-100">
      <div className="flex flex-col items-center gap-1 text-center">
        <h1 className="text-2xl font-semibold">Bem-vindo, {session?.user?.name ?? session?.user?.email}</h1>
        <p className="text-slate-400">{session?.user?.email}</p>
        <p className="text-sm text-slate-500">
          Roles: {session?.roles?.length ? session.roles.join(", ") : "nenhuma"}
        </p>
      </div>

      <p className="max-w-md text-center text-sm text-slate-500">
        Autenticação via Keycloak funcionando (Bloco 4). O dashboard de produtos,
        categorias e estoque entra no próximo bloco.
      </p>

      <form
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/login" });
        }}
      >
        <button
          type="submit"
          className="rounded-lg border border-slate-700 px-5 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-900"
        >
          Sair
        </button>
      </form>
    </main>
  );
}
