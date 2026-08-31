import { auth } from "@/auth";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { Providers } from "@/components/providers/providers";

// middleware.ts já garante que só chega aqui quem tem sessão — não precisa
// checar de novo, só ler os dados pra exibir na UI.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  return (
    <Providers>
      <div className="flex min-h-screen bg-background">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Header userName={session?.user?.name ?? session?.user?.email ?? "Usuário"} roles={session?.roles ?? []} />
          <main className="min-w-0 flex-1 p-4 sm:p-6">{children}</main>
        </div>
      </div>
    </Providers>
  );
}
