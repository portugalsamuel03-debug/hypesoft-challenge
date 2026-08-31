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
          <main id="main-content" tabIndex={-1} className="mx-auto w-full min-w-0 max-w-[1600px] flex-1 p-4 py-6 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </Providers>
  );
}
