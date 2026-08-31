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
  const currentPage = pathname === "/products" ? "Produtos" : pathname === "/categories" ? "Categorias" : "Visão geral";
  const initials = userName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("");

  return (
    <header className="flex min-h-20 flex-col gap-3 border-b bg-card px-4 py-3 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
      <div className="flex min-w-0 items-center justify-between gap-3 md:hidden">
        <Brand className="gap-2.5 [&>img]:h-7 [&>img]:w-8 [&>span]:text-xl" />
        <MobileNavigation />
      </div>
      <div className="hidden items-center gap-3 text-xs text-muted-foreground md:flex">
        <span>Workspace</span><ChevronRight aria-hidden="true" className="h-3 w-3" />
        <span className="font-medium text-foreground">{currentPage}</span>
      </div>
      <div className="flex min-w-0 items-center gap-3 border-t pt-3 md:ml-auto md:border-0 md:pt-0">
        <div aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary md:h-9 md:w-9">{initials}</div>
        <div className="min-w-0 flex-1 md:flex-none md:text-right">
          <p className="truncate text-sm font-medium leading-tight" title={userName}>{userName}</p>
          <div className="flex flex-wrap gap-1 md:justify-end">
            {roles.map((role) => (
              <Badge key={role} variant="secondary" className="mt-1 px-1.5 py-0 text-[10px] font-medium">
                {role}
              </Badge>
            ))}
          </div>
        </div>
        <Button variant="ghost" className="shrink-0 border px-3 text-muted-foreground md:w-11 md:border-0 md:px-0" onClick={() => signOut({ callbackUrl: "/login" })} title="Sair" aria-label="Sair">
          <LogOut aria-hidden="true" className="h-4 w-4" />
          <span className="md:hidden">Sair</span>
        </Button>
      </div>
    </header>
  );
}
