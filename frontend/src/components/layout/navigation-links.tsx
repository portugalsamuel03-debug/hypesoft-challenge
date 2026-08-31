"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Boxes, LayoutDashboard, Package, Tags } from "lucide-react";

import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/products", label: "Produtos", icon: Package },
  { href: "/stock", label: "Estoque", icon: Boxes },
  { href: "/categories", label: "Categorias", icon: Tags },
];

export function NavigationLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Navegação principal" className="flex-1 space-y-1.5 px-4 py-6">
      <p className="px-3 pb-3 text-[10px] font-medium uppercase tracking-[0.16em] text-sidebar-muted">Workspace</p>
      {navItems.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={onNavigate}
          aria-current={pathname === href ? "page" : undefined}
          className={cn(
            "group flex min-h-12 items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
            pathname === href ? "bg-sidebar-accent text-primary" : "text-sidebar-muted hover:bg-muted hover:text-sidebar-foreground",
          )}
        >
          <Icon aria-hidden="true" className="h-[18px] w-[18px]" />
          {label}
          {pathname === href && <span aria-hidden="true" className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />}
        </Link>
      ))}
    </nav>
  );
}
