import Image from "next/image";

import { cn } from "@/lib/utils";

export function Brand({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <Image src="/brand/hypesoft-symbol.svg" alt="" width={36} height={32} priority className="h-8 w-9 shrink-0" />
      <span className="text-[23px] font-semibold tracking-tight">hypesoft<span className="text-primary">.</span></span>
    </div>
  );
}

export function WorkspaceNote() {
  return (
    <div className="border-t px-6 py-5">
      <p className="text-xs font-medium text-sidebar-foreground">Gestão de produtos</p>
      <p className="mt-1 text-[11px] text-sidebar-muted">Desafio técnico · 2026</p>
    </div>
  );
}
