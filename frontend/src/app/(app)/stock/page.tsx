"use client";

import { useState } from "react";

import { StockTable } from "@/components/stock/stock-table";
import { PageHeading } from "@/components/layout/page-heading";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DataState } from "@/components/ui/data-state";
import { Input } from "@/components/ui/input";
import { useProducts, useUpdateProductStock } from "@/hooks/useProducts";
import { useRoles } from "@/hooks/useRoles";
import { ApiError } from "@/lib/api-client";
import type { Product } from "@/types/product";

// Página dedicada ao "Controle de Estoque" do desafio. O catálogo (nome, preço,
// categoria) continua em /products; aqui o trabalho é outro — varrer o que está
// acabando e repor. Antes, atualizar estoque só era possível clicando na
// quantidade dentro de Produtos, uma afordância que só se descobria lendo o
// texto de ajuda.
//
// Busca a lista inteira de uma vez (sem paginação) porque a tela filtra e ordena
// no cliente, e reposição é um fluxo de varredura: paginar atrapalharia.
const STOCK_PAGE_SIZE = 200;

export default function StockPage() {
  const { canManage } = useRoles();
  const { data, isLoading, isError, refetch } = useProducts({ page: 1, pageSize: STOCK_PAGE_SIZE });
  const updateStock = useUpdateProductStock();

  const [editing, setEditing] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState("0");
  const [error, setError] = useState<string | null>(null);

  function open(product: Product) {
    setEditing(product);
    setQuantity(String(product.stockQuantity));
    setError(null);
  }

  function submit() {
    if (!editing) return;
    const value = Number(quantity);
    if (!Number.isInteger(value) || value < 0) {
      setError("Informe uma quantidade válida (número inteiro, maior ou igual a zero).");
      return;
    }
    updateStock.mutate(
      { id: editing.id, input: { quantity: value } },
      {
        onSuccess: () => setEditing(null),
        onError: err => setError(err instanceof ApiError ? err.message : "Erro ao atualizar estoque."),
      },
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        eyebrow="Operação"
        title="Estoque"
        description={canManage ? "Acompanhe as quantidades e reponha o que está acabando." : "Acompanhe as quantidades disponíveis do catálogo."}
      />

      <Card className="overflow-hidden">
        {isLoading ? (
          <DataState kind="loading" message="Carregando estoque..." />
        ) : isError || !data ? (
          <DataState kind="error" message="Não foi possível carregar o estoque." onRetry={() => void refetch()} />
        ) : (
          <CardContent className="p-0">
            <StockTable products={data.items} canManage={canManage} onUpdateStock={open} />
          </CardContent>
        )}
      </Card>

      <Dialog open={!!editing} onOpenChange={isOpen => !isOpen && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Atualizar estoque — {editing?.name}</DialogTitle>
            <DialogDescription>Informe a quantidade atual disponível deste produto.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <label htmlFor="stock-quantity" className="text-sm font-medium">Quantidade em estoque</label>
            <Input id="stock-quantity" type="number" min="0" value={quantity} onChange={event => setQuantity(event.target.value)} />
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button onClick={submit} disabled={updateStock.isPending}>
              {updateStock.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
