"use client";

import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MobileNavigation } from "@/components/layout/mobile-navigation";

interface HeaderProps {
  userName: string;
  roles: string[];
}

export function Header({ userName, roles }: HeaderProps) {
  return (
    <header className="flex min-h-16 items-center justify-between gap-3 border-b border-border bg-card px-4 py-2 sm:px-6">
      <MobileNavigation />
      <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
        <div className="min-w-0 text-right">
          <p className="truncate text-sm font-medium leading-tight" title={userName}>{userName}</p>
          <div className="flex flex-wrap justify-end gap-1">
            {roles.map((role) => (
              <Badge key={role} variant="secondary" className="text-[10px]">
                {role}
              </Badge>
            ))}
          </div>
        </div>
        <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" onClick={() => signOut({ callbackUrl: "/login" })} title="Sair" aria-label="Sair">
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
