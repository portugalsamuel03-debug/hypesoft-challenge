"use client";

import Link from "next/link";
import { AlertTriangle, ArrowUpRight, Banknote, Package, type LucideIcon } from "lucide-react";

import { ProductsByCategoryChart } from "@/components/charts/products-by-category-chart";
import { StockHealthChart } from "@/components/charts/stock-health-chart";
import { PageHeading } from "@/components/layout/page-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataState } from "@/components/ui/data-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDashboardSummary } from "@/hooks/useDashboard";
import { formatCurrency } from "@/lib/utils";

function MetricCard({ title, value, description, icon: Icon, warning }: { title: string; value: string | number; description: string; icon: LucideIcon; warning?: boolean }) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3 pb-4">
        <CardTitle className="text-xs">{title}</CardTitle>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${warning ? "bg-warning-muted text-warning" : "bg-accent text-primary"}`}><Icon aria-hidden="true" className="h-[18px] w-[18px]" /></span>
      </CardHeader>
      <CardContent>
        <p className="break-words text-[clamp(1.4rem,2.1vw,2rem)] font-semibold leading-tight tracking-tight tabular-nums">{value}</p>
        <p className="mt-3 text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { data, isLoading, isError, refetch } = useDashboardSummary();

  return (
    <div className="flex flex-col gap-6">
      <PageHeading eyebrow="Visão geral" title="Dashboard" description="Seu catálogo e estoque, em um só lugar." action={
        <Button variant="outline" asChild><Link href="/products">Gerenciar produtos <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link></Button>
      } />

      {isLoading ? (
        <Card><DataState kind="loading" message="Carregando dashboard..." /></Card>
      ) : isError || !data ? (
        <Card><DataState kind="error" message="Não foi possível carregar o dashboard." onRetry={() => void refetch()} /></Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <MetricCard title="Total de produtos" value={data.totalProducts} description="Produtos cadastrados no catálogo" icon={Package} />
            <MetricCard title="Valor total em estoque" value={formatCurrency(data.totalStockValue)} description="Soma do preço × quantidade de cada produto" icon={Banknote} />
            <MetricCard title="Estoque baixo" value={data.lowStockProducts.length} description="Produtos com menos de 10 unidades" icon={AlertTriangle} warning />
          </div>

          <div className="grid items-stretch gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader className="flex-row items-start justify-between gap-3">
                <div><CardTitle className="text-sm font-semibold text-foreground">Produtos por categoria</CardTitle><p className="mt-1.5 text-xs text-muted-foreground">Como seu catálogo está distribuído</p></div>
                <Badge variant="secondary" className="shrink-0 font-medium">{data.productsByCategory.length} categorias</Badge>
              </CardHeader>
              <CardContent><ProductsByCategoryChart data={data.productsByCategory} /></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm font-semibold text-foreground">Saúde do estoque</CardTitle><p className="text-xs text-muted-foreground">Disponibilidade dos produtos</p></CardHeader>
              <CardContent><StockHealthChart total={data.totalProducts} lowStock={data.lowStockProducts.length} /></CardContent>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
              <div><CardTitle className="flex items-center gap-2 text-sm font-semibold text-foreground"><span className="h-2 w-2 rounded-full bg-warning" />Atenção ao estoque</CardTitle><p className="mt-1.5 text-xs text-muted-foreground">Produtos que precisam de reposição</p></div>
              <Badge variant="warning" className="font-medium">{data.lowStockProducts.length} em estoque baixo</Badge>
            </CardHeader>
            <CardContent className="p-0">
              {data.lowStockProducts.length === 0 ? (
                <DataState kind="empty" message="Nenhum produto com estoque baixo." />
              ) : (
                <Table>
                  <TableHeader><TableRow><TableHead>Produto</TableHead><TableHead className="hidden sm:table-cell">Categoria</TableHead><TableHead className="text-right">Estoque</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {data.lowStockProducts.map((product) => (
                      <TableRow key={product.id}>
                        <TableCell className="font-medium"><span className="flex items-center gap-3"><span aria-hidden="true" className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground sm:flex"><Package className="h-4 w-4" /></span><span className="break-words">{product.name}</span></span></TableCell>
                        <TableCell className="hidden text-muted-foreground sm:table-cell">{product.categoryName ?? "—"}</TableCell>
                        <TableCell className="text-right"><Badge variant="warning" className="whitespace-nowrap font-medium tabular-nums">{product.stockQuantity} un.</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
