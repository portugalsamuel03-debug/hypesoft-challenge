"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Package, Search, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataState } from "@/components/ui/data-state";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/product";

type SortKey = "name" | "categoryName" | "stockQuantity";
type SortOrder = `${SortKey}:${"asc" | "desc"}`;
const sortOptions: Record<SortOrder, string> = {
  "stockQuantity:asc": "Estoque: menor primeiro",
  "stockQuantity:desc": "Estoque: maior primeiro",
  "name:asc": "Produto: A–Z",
  "name:desc": "Produto: Z–A",
  "categoryName:asc": "Categoria: A–Z",
  "categoryName:desc": "Categoria: Z–A",
};
const collator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });
const normalizeSearch = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");

// A regra de negócio continua sendo uma só: estoque baixo é abaixo de 10
// unidades (Product.IsLowStock no Domain). Este corte é apenas de LEITURA —
// serve para diferenciar visualmente o que está prestes a acabar do que só está
// baixo, já que 1 e 9 unidades exigem urgências bem diferentes de reposição.
// Não existe threshold novo na API nem no domínio.
const CRITICAL_STOCK = 3;

function StockBadge({ quantity }: { quantity: number }) {
  if (quantity === 0) {
    return <Badge variant="critical" className="whitespace-nowrap font-semibold">Esgotado</Badge>;
  }
  const critical = quantity <= CRITICAL_STOCK;
  return (
    <Badge variant={critical ? "critical" : "warning"} className={`whitespace-nowrap tabular-nums ${critical ? "font-semibold" : "font-medium"}`}>
      {quantity} un.
    </Badge>
  );
}

function SortableHead({ column, label, sortOrder, onSort, className }: {
  column: SortKey;
  label: string;
  sortOrder: SortOrder;
  onSort: (order: SortOrder) => void;
  className?: string;
}) {
  const active = sortOrder.startsWith(`${column}:`);
  const ascending = sortOrder.endsWith(":asc");
  const Icon = active ? (ascending ? ArrowUp : ArrowDown) : ArrowUpDown;

  return (
    <TableHead scope="col" aria-sort={active ? (ascending ? "ascending" : "descending") : "none"} className={className}>
      <button
        type="button"
        className={cn("inline-flex min-h-11 items-center gap-1.5 rounded-sm text-xs font-medium hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", active && "text-primary")}
        aria-label={`Ordenar por ${label.toLocaleLowerCase("pt-BR")}`}
        title={`Ordenar ${active && ascending ? "decrescente" : "crescente"}`}
        onClick={() => onSort(`${column}:${active && ascending ? "desc" : "asc"}`)}
      >
        {label}<Icon aria-hidden="true" className="h-3.5 w-3.5" />
      </button>
    </TableHead>
  );
}

export function LowStockTable({ products }: { products: Product[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<{ id: string; name: string } | null>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>("stockQuantity:asc");
  const categoriesById = new Map(products.map(product => [product.categoryId, { id: product.categoryId, name: product.categoryName ?? "Sem categoria" }]));
  // Se a última reposição remover uma categoria da lista, mantém o filtro visível e limpável.
  if (category && !categoriesById.has(category.id)) categoriesById.set(category.id, category);
  const categories = Array.from(categoriesById.values()).sort((a, b) => collator.compare(a.name, b.name));
  const query = normalizeSearch(search.trim());
  const hasFilters = search !== "" || category !== null;
  const [sortKey, direction] = sortOrder.split(":") as [SortKey, "asc" | "desc"];
  // A resposta do dashboard contém a lista completa; filter cria uma cópia sem alterar o cache do TanStack.
  const filteredProducts = products.filter(product =>
    (!category || product.categoryId === category.id) && normalizeSearch(product.name).includes(query),
  ).sort((a, b) => {
    const comparison = sortKey === "stockQuantity"
      ? a.stockQuantity - b.stockQuantity
      : collator.compare(a[sortKey] ?? "", b[sortKey] ?? "");
    return comparison * (direction === "asc" ? 1 : -1) || collator.compare(a.name, b.name) || collator.compare(a.id, b.id);
  });

  function clearFilters() {
    setSearch("");
    setCategory(null);
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-sm font-semibold text-foreground"><span className="h-2 w-2 rounded-full bg-warning" />Atenção ao estoque</CardTitle>
          <p className="mt-1.5 text-xs text-muted-foreground">Produtos que precisam de reposição</p>
        </div>
        <Badge variant="warning" className="font-medium">{products.length} em estoque baixo</Badge>
      </CardHeader>
      <CardContent className="p-0">
        {(products.length > 0 || hasFilters) && (
          <div className="space-y-3 px-5 pb-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
                <Input aria-label="Buscar produtos com estoque baixo" placeholder="Buscar produto..." value={search} onChange={event => setSearch(event.target.value)} className="pl-9" />
              </div>
              <div className="sm:w-56">
                <Select value={category?.id ?? "all"} onValueChange={id => setCategory(categoriesById.get(id) ?? null)}>
                  <SelectTrigger aria-label="Filtrar estoque baixo por categoria"><SelectValue placeholder="Todas as categorias" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as categorias</SelectItem>
                    {categories.map(item => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {hasFilters && <Button variant="ghost" onClick={clearFilters}><X aria-hidden="true" className="h-4 w-4" />Limpar filtros</Button>}
            </div>
            <div className="sm:hidden">
              <Select value={sortOrder} onValueChange={value => setSortOrder(value as SortOrder)}>
                <SelectTrigger aria-label="Ordenar estoque baixo"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.entries(sortOptions) as [SortOrder, string][]).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <p role="status" className="text-xs text-muted-foreground">{filteredProducts.length} de {products.length} produtos</p>
          </div>
        )}
        {filteredProducts.length === 0 ? (
          <DataState kind="empty" message={hasFilters ? "Nenhum produto encontrado com esses filtros." : "Nenhum produto com estoque baixo."} />
        ) : (
          <Table aria-label="Produtos com estoque baixo">
            <TableHeader>
              <TableRow>
                <SortableHead column="name" label="Produto" sortOrder={sortOrder} onSort={setSortOrder} />
                <SortableHead column="categoryName" label="Categoria" sortOrder={sortOrder} onSort={setSortOrder} className="hidden sm:table-cell" />
                <SortableHead column="stockQuantity" label="Estoque" sortOrder={sortOrder} onSort={setSortOrder} className="text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProducts.map(product => (
                <TableRow key={product.id}>
                  <TableCell className="font-medium">
                    <span className="flex items-center gap-3">
                      <span aria-hidden="true" className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground sm:flex"><Package className="h-4 w-4" /></span>
                      <span className="min-w-0 break-words">{product.name}<span className="mt-1 block text-xs font-normal text-muted-foreground sm:hidden">{product.categoryName ?? "Sem categoria"}</span></span>
                    </span>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">{product.categoryName ?? "—"}</TableCell>
                  <TableCell className="text-right"><StockBadge quantity={product.stockQuantity} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
