"use client";

import { signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import { ChevronRight, LogOut } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MobileNavigation } from "@/components/layout/mobile-navigation";

interface HeaderProps {
  userName: string;
  roles: string[];
}

export function Header({ userName, roles }: HeaderProps) {
  const pathname = usePathname();
  const currentPage = pathname === "/products" ? "Produtos" : pathname === "/categories" ? "Categorias" : "Visão geral";
  const initials = userName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("");

  return (
    <header className="flex min-h-20 items-center justify-between gap-3 border-b bg-card px-4 py-3 sm:px-6 lg:px-8">
      <MobileNavigation />
      <div className="hidden items-center gap-3 text-xs text-muted-foreground md:flex">
        <span>Workspace</span><ChevronRight aria-hidden="true" className="h-3 w-3" />
        <span className="font-medium text-foreground">{currentPage}</span>
      </div>
      <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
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
        <Button variant="ghost" size="icon" className="shrink-0" onClick={() => signOut({ callbackUrl: "/login" })} title="Sair" aria-label="Sair">
          <LogOut aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
        </Button>
      </div>
    </header>
  );
}
