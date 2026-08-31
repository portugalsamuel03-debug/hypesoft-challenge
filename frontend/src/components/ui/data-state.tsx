import { AlertCircle, Inbox, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";

export function DataState({ kind, message, onRetry }: { kind: "loading" | "error" | "empty"; message: string; onRetry?: () => void }) {
  const Icon = kind === "error" ? AlertCircle : kind === "loading" ? LoaderCircle : Inbox;
  return (
    <div role={kind === "error" ? "alert" : "status"} className="flex flex-col items-center gap-3 px-4 py-12 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <Icon aria-hidden="true" className={kind === "loading" ? "h-5 w-5 motion-safe:animate-spin" : "h-5 w-5"} />
      </span>
      <p className="text-sm text-muted-foreground">{message}</p>
      {onRetry && <Button variant="outline" size="sm" onClick={onRetry}>Tentar novamente</Button>}
    </div>
  );
}
