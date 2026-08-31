"use client";

import { useState } from "react";
import { AlertTriangle, Package, Pencil, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataState } from "@/components/ui/data-state";
import { Input } from "@/components/ui/input";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { SortableHead } from "@/components/ui/sortable-head";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { categoryColorClasses } from "@/lib/category-colors";
import { LOW_STOCK_THRESHOLD, stockLabel, stockSeverity } from "@/lib/stock";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/product";

const collator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });
const normalize = (value: string) => value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLocaleLowerCase("pt-BR");

// Apresentacional de proposito: recebe a lista e a permissao prontas, sem
// chamar hooks. Assim o corte por role pode ser testado sem simular sessao.
interface StockTableProps {
  products: Product[];
  canManage: boolean;
  onUpdateStock: (product: Product) => void;
}

type SortColumn = "name" | "categoryName" | "stockQuantity";

export function StockTable({ products, canManage, onUpdateStock }: StockTableProps) {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [onlyLow, setOnlyLow] = useState(false);
  // Menor estoque primeiro por padrão: a tela existe para repor, então o que
  // está acabando precisa abrir a lista.
  const [sort, setSort] = useState<{ column: SortColumn; descending: boolean }>({ column: "stockQuantity", descending: false });

  // Ordenar aqui é seguro porque a página carrega a lista inteira, sem
  // paginação — diferente de Produtos, onde a ordenação precisa ir até o banco
  // para não ordenar apenas a página exibida.
  function changeSort(column: SortColumn) {
    setSort(current => ({ column, descending: current.column === column ? !current.descending : false }));
  }

  const categories = Array.from(
    new Map(products.map(product => [product.categoryId, product.categoryName ?? "Sem categoria"])).entries(),
  )
    .map(([id, name]) => ({ value: id, label: name }))
    .sort((a, b) => collator.compare(a.label, b.label));

  const query = normalize(search.trim());
  const visible = products
    .filter(product => (categoryId === "all" || product.categoryId === categoryId))
    .filter(product => (!onlyLow || product.isLowStock))
    .filter(product => normalize(product.name).includes(query))
    .sort((a, b) => {
      const comparison = sort.column === "stockQuantity"
        ? a.stockQuantity - b.stockQuantity
        : collator.compare(a[sort.column] ?? "", b[sort.column] ?? "");
      // Desempate estável por nome: sem ele, itens de mesma quantidade trocam
      // de lugar a cada re-render.
      return (comparison * (sort.descending ? -1 : 1)) || collator.compare(a.name, b.name);
    });

  const lowCount = products.filter(product => product.isLowStock).length;

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-3 p-5 sm:flex-row">
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
          <Input
            aria-label="Buscar produtos no estoque"
            placeholder="Buscar por nome..."
            value={search}
            onChange={event => setSearch(event.target.value)}
            className="bg-background pl-10"
          />
        </div>
        <div className="sm:w-56">
          <SearchableSelect
            value={categoryId}
            onValueChange={setCategoryId}
            ariaLabel="Filtrar estoque por categoria"
            searchPlaceholder="Buscar categoria..."
            emptyMessage="Nenhuma categoria encontrada."
            options={[{ value: "all", label: "Todas as categorias" }, ...categories]}
          />
        </div>
        <Button
          type="button"
          variant={onlyLow ? "default" : "outline"}
          aria-pressed={onlyLow}
          onClick={() => setOnlyLow(current => !current)}
          className="shrink-0"
        >
          <AlertTriangle aria-hidden="true" className="h-4 w-4" />
          Só estoque baixo
          <Badge variant={onlyLow ? "secondary" : "warning"} className="ml-1 font-medium">{lowCount}</Badge>
        </Button>
      </div>

      <p role="status" className="px-5 pb-3 text-xs text-muted-foreground">
        {visible.length} de {products.length} produtos · estoque baixo é abaixo de {LOW_STOCK_THRESHOLD} unidades
      </p>

      {visible.length === 0 ? (
        <DataState kind="empty" message="Nenhum produto encontrado com esses filtros." />
      ) : (
        <Table aria-label="Estoque dos produtos" className="min-w-[560px]">
          <TableHeader>
            <TableRow>
              <SortableHead column="name" label="Produto" activeColumn={sort.column} descending={sort.descending} onSort={changeSort} />
              <SortableHead column="categoryName" label="Categoria" activeColumn={sort.column} descending={sort.descending} onSort={changeSort} className="hidden sm:table-cell" />
              <SortableHead column="stockQuantity" label="Estoque" activeColumn={sort.column} descending={sort.descending} onSort={changeSort} className="text-right" />
              {/* Situação deriva da quantidade, então ordenar por ela seria o
                  mesmo que ordenar por estoque — um controle a mais para o
                  mesmo resultado. */}
              <TableHead>Situação</TableHead>
              {canManage && <TableHead className="text-right">Ações</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map(product => {
              const severity = stockSeverity(product.stockQuantity, product.isLowStock);
              return (
                <TableRow key={product.id}>
                  <TableCell className="font-medium">
                    <span className="flex items-center gap-3">
                      <span aria-hidden="true" className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground sm:flex"><Package className="h-4 w-4" /></span>
                      <span className="min-w-0 break-words">
                        {product.name}
                        <span className="mt-1 block text-xs font-normal text-muted-foreground sm:hidden">{product.categoryName ?? "Sem categoria"}</span>
                      </span>
                    </span>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-0.5 text-xs font-medium", categoryColorClasses(product.categoryColor).badge)}>
                      <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-full", categoryColorClasses(product.categoryColor).dot)} />
                      {product.categoryName ?? "—"}
                    </span>
                  </TableCell>
                  <TableCell className={cn("text-right tabular-nums", severity === "critical" && "font-semibold")}>{product.stockQuantity}</TableCell>
                  <TableCell>
                    <Badge variant={severity} className="whitespace-nowrap font-medium">{stockLabel(product.stockQuantity, product.isLowStock)}</Badge>
                  </TableCell>
                  {/* A coluna inteira some para quem não pode editar. Espelha o
                      [Authorize(Roles = ManagerOrAdmin)] do PATCH /{id}/stock —
                      é só UX; quem recusa de verdade é a API. */}
                  {canManage && (
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Atualizar estoque de ${product.name}`}
                        onClick={() => onUpdateStock(product)}
                      >
                        <Pencil aria-hidden="true" className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
