"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";

import { NavigationLinks } from "@/components/layout/navigation-links";
import { Brand, WorkspaceNote } from "@/components/layout/brand";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

// Recebe nome e roles porque o cabeçalho mobile passou a ser uma linha só: lá
// cabe o avatar, mas não o nome por extenso nem as roles. Aqui há largura para
// mostrar os dois sem truncar.
export function MobileNavigation({ userName, roles }: { userName: string; roles: string[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const initials = userName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("");

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 768px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    closeOnDesktop();
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0 md:hidden" aria-label="Abrir menu">
          <Menu aria-hidden="true" className="h-5 w-5" />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-foreground/30 backdrop-blur-sm" />
        <Dialog.Content className="fixed inset-y-0 left-0 z-50 flex h-dvh w-[min(20rem,85vw)] flex-col overflow-y-auto bg-sidebar text-sidebar-foreground shadow-xl">
          <div className="flex min-h-16 items-center justify-between gap-3 px-4">
            <Brand />
            <Dialog.Title className="sr-only">Menu de navegação</Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label="Fechar menu">
                <X aria-hidden="true" className="h-5 w-5" />
              </Button>
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">Acesse o dashboard, os produtos e as categorias.</Dialog.Description>
          <div className="flex items-center gap-3 border-y px-4 py-4">
            <div aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary">{initials}</div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium leading-tight" title={userName}>{userName}</p>
              <div className="flex flex-wrap gap-1">
                {roles.map((role) => (
                  <Badge key={role} variant="secondary" className="mt-1 px-1.5 py-0 text-[10px] font-medium">
                    {role}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
          <NavigationLinks onNavigate={() => setOpen(false)} />
          <WorkspaceNote />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
