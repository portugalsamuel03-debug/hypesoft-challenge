import { NavigationLinks } from "@/components/layout/navigation-links";

export function Sidebar() {
  return (
    <aside className="hidden w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
      <div className="flex h-16 items-center gap-2 px-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">H</div>
        <span className="text-lg font-semibold">Hypesoft</span>
      </div>

      <NavigationLinks />

      <div className="px-6 py-4 text-xs text-sidebar-muted">Hypesoft &copy; 2026</div>
    </aside>
  );
}
