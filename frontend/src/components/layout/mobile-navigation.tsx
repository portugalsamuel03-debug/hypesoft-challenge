"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";

import { NavigationLinks } from "@/components/layout/navigation-links";
import { Brand, WorkspaceNote } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";

export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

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
          <NavigationLinks onNavigate={() => setOpen(false)} />
          <WorkspaceNote />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
