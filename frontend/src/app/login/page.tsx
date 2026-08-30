import { signIn } from "@/auth";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-950 text-slate-100">
      <div className="flex flex-col items-center gap-2">
        <h1 className="text-2xl font-semibold">Hypesoft</h1>
        <p className="text-slate-400">Sistema de Gestão de Produtos</p>
      </div>

      <form
        action={async () => {
          "use server";
          await signIn("keycloak", { redirectTo: "/" });
        }}
      >
        <button
          type="submit"
          className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white transition hover:bg-blue-500"
        >
          Entrar com Keycloak
        </button>
      </form>
    </main>
  );
}
