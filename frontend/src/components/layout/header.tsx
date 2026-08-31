"use client";

import { signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import { ChevronRight, LogOut } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import { Brand } from "@/components/layout/brand";

interface HeaderProps {
  userName: string;
  roles: string[];
}

export function Header({ userName, roles }: HeaderProps) {
  const pathname = usePathname();

  // Sai em duas etapas, nesta ordem: primeiro o `signOut` padrão do Auth.js
  // (CSRF e notificação entre abas preservados — ADR 0007), com `redirect:
  // false` para que ele termine antes de sairmos da página; depois o
  // /api/logout, que encerra a sessão SSO no Keycloak e devolve pro /login.
  // Sem a segunda etapa, o "Entrar" seguinte volta direto ao dashboard, porque
  // o Keycloak ainda considera o usuário logado.
  const handleSignOut = async () => {
    // Ordem importa: a URL de logout precisa ser montada enquanto a sessão ainda
    // existe (é dela que sai o id_token). Só depois o signOut padrão do Auth.js
    // limpa a sessão local, e por último saímos para o Keycloak encerrar o SSO.
    let keycloakLogout = "/login";
    try {
      const response = await fetch("/api/logout");
      if (response.ok) keycloakLogout = (await response.json()).url ?? "/login";
    } catch {
      // Keycloak fora do ar não pode impedir a saída do app: segue para o
      // signOut local e volta pro /login.
    }
    await signOut({ redirect: false });
    window.location.href = keycloakLogout;
  };
  const currentPage = pathname === "/products" ? "Produtos" : pathname === "/categories" ? "Categorias" : "Visão geral";
  const initials = userName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("");

  return (
    <header className="flex min-h-16 items-center gap-3 border-b bg-card px-4 py-3 sm:px-6 md:min-h-20 md:justify-between lg:px-8">
      {/* Mobile: uma linha só. Duas linhas empilhadas ocupavam altura demais e
          separavam o usuário da barra, então avatar e saída vão para o canto
          direito. Nome e roles migram para o drawer, onde há espaço para
          mostrá-los por extenso em vez de truncados. */}
      <div className="flex w-full min-w-0 items-center gap-2 md:hidden">
        <MobileNavigation userName={userName} roles={roles} />
        <Brand className="min-w-0 gap-2.5 [&>img]:h-7 [&>img]:w-8 [&>span]:truncate [&>span]:text-xl" />
        <div aria-hidden="true" className="ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary">{initials}</div>
        <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0 text-muted-foreground" onClick={handleSignOut} title="Sair" aria-label="Sair">
          <LogOut aria-hidden="true" className="h-[18px] w-[18px]" />
        </Button>
      </div>
      <div className="hidden items-center gap-3 text-xs text-muted-foreground md:flex">
        <span>Workspace</span><ChevronRight aria-hidden="true" className="h-3 w-3" />
        <span className="font-medium text-foreground">{currentPage}</span>
      </div>
      <div className="hidden min-w-0 items-center gap-3 md:ml-auto md:flex">
        <div aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary">{initials}</div>
        <div className="min-w-0 text-right">
          <p className="truncate text-sm font-medium leading-tight" title={userName}>{userName}</p>
          <div className="flex flex-wrap justify-end gap-1">
            {roles.map((role) => (
              <Badge key={role} variant="secondary" className="mt-1 px-1.5 py-0 text-[10px] font-medium">
                {role}
              </Badge>
            ))}
          </div>
        </div>
        <Button variant="ghost" className="w-11 shrink-0 px-0 text-muted-foreground" onClick={handleSignOut} title="Sair" aria-label="Sair">
          <LogOut aria-hidden="true" className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
