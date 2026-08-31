"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

import { TableHead } from "@/components/ui/table";
import { cn } from "@/lib/utils";

// Cabeçalho de tabela ordenável, compartilhado por Produtos, Estoque e a lista
// de estoque baixo do dashboard. Existia uma cópia quase idêntica em cada um.
//
// Genérico na coluna para cada tabela usar seu próprio conjunto: Produtos manda
// o valor para a API (`ProductSortField`), as outras duas ordenam em memória.
// O componente não sabe de onde vem a ordenação — só desenha o estado e avisa
// o clique.
interface SortableHeadProps<TColumn extends string> {
  column: TColumn;
  label: string;
  activeColumn: TColumn;
  descending: boolean;
  onSort: (column: TColumn) => void;
  className?: string;
}

export function SortableHead<TColumn extends string>({
  column,
  label,
  activeColumn,
  descending,
  onSort,
  className,
}: SortableHeadProps<TColumn>) {
  const active = activeColumn === column;
  const ascending = active && !descending;
  const Icon = active ? (ascending ? ArrowUp : ArrowDown) : ArrowUpDown;

  return (
    // aria-sort no <th> é o que anuncia a ordenação a leitores de tela; o ícone
    // sozinho não diz nada para quem não vê.
    <TableHead scope="col" aria-sort={active ? (ascending ? "ascending" : "descending") : "none"} className={className}>
      <button
        type="button"
        onClick={() => onSort(column)}
        aria-label={`Ordenar por ${label.toLocaleLowerCase("pt-BR")}`}
        title={`Ordenar ${ascending ? "decrescente" : "crescente"}`}
        className={cn(
          "inline-flex min-h-11 items-center gap-1.5 rounded-sm text-xs font-medium hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          className?.includes("text-right") && "flex-row-reverse",
          active && "text-primary",
        )}
      >
        {label}<Icon aria-hidden="true" className="h-3.5 w-3.5" />
      </button>
    </TableHead>
  );
}
