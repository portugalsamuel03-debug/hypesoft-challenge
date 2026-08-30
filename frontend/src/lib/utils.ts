import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// Padrão shadcn/ui: junta classes condicionais (clsx) e resolve conflitos do
// Tailwind (twMerge) — por exemplo "px-2" de um componente base + "px-4"
// passado via prop vira só "px-4", não os dois.
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(new Date(value));
}
