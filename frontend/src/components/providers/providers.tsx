"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SessionProvider } from "next-auth/react";

// Combina os dois providers client-side que a área autenticada precisa:
// SessionProvider habilita useSession() (usado pra esconder botões de
// criar/editar/excluir conforme a role), QueryProvider é o cache do
// TanStack Query.
export function Providers({ children }: { children: React.ReactNode }) {
  // useState (não uma constante no módulo) porque cada requisição no servidor
  // precisa do seu próprio QueryClient — compartilhar um só entre usuários
  // vazaria cache de um pro outro.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </SessionProvider>
  );
}
