"use client";

import Link from "next/link";
import { AlertTriangle, ArrowUpRight, Banknote, Package, type LucideIcon } from "lucide-react";

import { ProductsByCategoryChart } from "@/components/charts/products-by-category-chart";
import { StockHealthChart } from "@/components/charts/stock-health-chart";
import { LowStockTable } from "@/components/dashboard/low-stock-table";
import { PageHeading } from "@/components/layout/page-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataState } from "@/components/ui/data-state";
import { useDashboardSummary } from "@/hooks/useDashboard";
import { useRoles } from "@/hooks/useRoles";
import { formatCurrency } from "@/lib/utils";

// O ShopSense mostra um chip de variacao ("+6% from last month") em cada card.
// Nao temos serie historica no dominio (catalogo e estoque sao estado atual, nao
// eventos), entao inventar tendencia seria mentira. O chip aqui carrega uma
// proporcao real derivada dos mesmos dados do dashboard.
function MetricCard({ title, value, description, icon: Icon, warning, chip, href, hrefLabel }: { title: string; value: string | number; description: string; icon: LucideIcon; warning?: boolean; chip?: { label: string; variant: "secondary" | "warning" | "success" }; href?: string; hrefLabel?: string }) {
  const card = (
    <Card className={href ? "h-full transition-colors hover:border-primary/40" : undefined}>
      <CardHeader className="flex-row items-center justify-between gap-3 pb-4">
        <CardTitle className="text-xs">{title}</CardTitle>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${warning ? "bg-warning-muted text-warning" : "bg-accent text-primary"}`}><Icon aria-hidden="true" className="h-[18px] w-[18px]" /></span>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap items-center gap-2.5">
          <p className="break-words text-[clamp(1.4rem,2.1vw,2rem)] font-semibold leading-tight tracking-tight tabular-nums">{value}</p>
          {chip ? <Badge variant={chip.variant} className="shrink-0 px-2 py-0.5 text-[11px] font-semibold">{chip.label}</Badge> : null}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );

  // O card inteiro vira o link, não um "ver mais" solto: o alvo fica grande e a
  // métrica leva direto para a tela onde se age sobre ela. O rótulo acessível
  // descreve o destino, já que o conteúdo visível é um número.
  if (!href) return card;
  return (
    <Link
      href={href}
      aria-label={hrefLabel ?? title}
      className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      {card}
    </Link>
  );
}

export default function DashboardPage() {
  const { canManage } = useRoles();
  const { data, isLoading, isError, refetch } = useDashboardSummary();

  return (
    <div className="flex flex-col gap-6">
      {/* O destino é legítimo para todos — leitura do catálogo é liberada a
          qualquer autenticado, e a sidebar já leva lá. O que não podia era o
          verbo: "Gerenciar" prometia a um User uma ação que a API recusa. */}
      <PageHeading eyebrow="Visão geral" title="Dashboard" description="Seu catálogo e estoque, em um só lugar." action={
        <Button variant="outline" asChild><Link href="/products">{canManage ? "Gerenciar produtos" : "Ver produtos"} <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link></Button>
      } />

      {isLoading ? (
        <Card><DataState kind="loading" message="Carregando dashboard..." /></Card>
      ) : isError || !data ? (
        <Card><DataState kind="error" message="Não foi possível carregar o dashboard." onRetry={() => void refetch()} /></Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <MetricCard title="Total de produtos" value={data.totalProducts} description="Produtos cadastrados no catálogo" icon={Package}
              href="/products" hrefLabel={`Total de produtos: ${data.totalProducts}. Ir para o catálogo`}
              chip={data.productsByCategory.length > 0 ? { label: `${data.productsByCategory.length} categorias`, variant: "secondary" } : undefined} />
            <MetricCard title="Valor total em estoque" value={formatCurrency(data.totalStockValue)} description="Soma do preço × quantidade de cada produto" icon={Banknote}
              href="/stock" hrefLabel="Valor total em estoque. Ir para o estoque"
              chip={data.totalProducts > 0 ? { label: `${formatCurrency(data.totalStockValue / data.totalProducts)} por produto`, variant: "success" } : undefined} />
            <MetricCard title="Estoque baixo" value={data.lowStockProducts.length} description="Produtos com menos de 10 unidades" icon={AlertTriangle} warning
              href="/stock" hrefLabel={`Estoque baixo: ${data.lowStockProducts.length} produtos. Ir para o estoque`}
              chip={data.totalProducts > 0 ? { label: `${Math.round((data.lowStockProducts.length / data.totalProducts) * 100)}% do catálogo`, variant: "warning" } : undefined} />
          </div>

          <div className="grid items-stretch gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader className="flex-row items-start justify-between gap-3">
                <div><CardTitle className="text-sm font-semibold text-foreground">Produtos por categoria</CardTitle><p className="mt-1.5 text-xs text-muted-foreground">Como seu catálogo está distribuído</p></div>
              </CardHeader>
              <CardContent><ProductsByCategoryChart data={data.productsByCategory} /></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm font-semibold text-foreground">Saúde do estoque</CardTitle><p className="text-xs text-muted-foreground">Disponibilidade dos produtos</p></CardHeader>
              <CardContent><StockHealthChart total={data.totalProducts} lowStock={data.lowStockProducts.length} /></CardContent>
            </Card>
          </div>

          <LowStockTable products={data.lowStockProducts} />
        </>
      )}
    </div>
  );
}
