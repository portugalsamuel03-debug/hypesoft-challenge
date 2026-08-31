import { NavigationLinks } from "@/components/layout/navigation-links";
import { Brand, WorkspaceNote } from "@/components/layout/brand";

export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground md:flex xl:w-60">
      <div className="flex h-20 shrink-0 items-center px-6">
        <Brand />
      </div>

      <NavigationLinks />

      <WorkspaceNote />
    </aside>
  );
}
