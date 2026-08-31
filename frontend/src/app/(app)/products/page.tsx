"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ProductForm, ProductFormValues } from "@/components/forms/product-form";
import { useCategories } from "@/hooks/useCategories";
import { useCreateProduct, useDeleteProduct, useProducts, useUpdateProduct, useUpdateProductStock } from "@/hooks/useProducts";
import { useRoles } from "@/hooks/useRoles";
import { ApiError } from "@/lib/api-client";
import { cn, formatCurrency } from "@/lib/utils";
import { Product } from "@/types/product";

const PAGE_SIZE = 10;
const ALL_CATEGORIES = "all";

export default function ProductsPage() {
  const { canManage, isAdmin } = useRoles();

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<string>(ALL_CATEGORIES);

  // Debounce simples: espera 400ms sem digitar antes de buscar, pra não
  // disparar uma requisição por tecla.
  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 400);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  const { data: categories } = useCategories();
  const { data, isLoading } = useProducts({
    page,
    pageSize: PAGE_SIZE,
    search: search || undefined,
    categoryId: categoryId === ALL_CATEGORIES ? undefined : categoryId,
  });

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const updateStock = useUpdateProductStock();
  const deleteProduct = useDeleteProduct();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [stockDialogProduct, setStockDialogProduct] = useState<Product | null>(null);
  const [stockValue, setStockValue] = useState("0");
  const [stockError, setStockError] = useState<string | null>(null);

  function openCreate() {
    setEditing(null);
    setFormError(null);
    setDialogOpen(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setFormError(null);
    setDialogOpen(true);
  }

  function onSubmit(values: ProductFormValues) {
    const onError = (error: unknown) => {
      setFormError(error instanceof ApiError ? [error.message, ...error.errors].join(" ") : "Erro ao salvar produto.");
    };
    const onSuccess = () => setDialogOpen(false);

    if (editing) {
      updateProduct.mutate(
        { id: editing.id, input: { name: values.name, description: values.description, price: values.price, categoryId: values.categoryId } },
        { onSuccess, onError },
      );
    } else {
      createProduct.mutate(values, { onSuccess, onError });
    }
  }

  function openStockDialog(product: Product) {
    setStockDialogProduct(product);
    setStockValue(String(product.stockQuantity));
    setStockError(null);
  }

  function submitStock() {
    if (!stockDialogProduct) return;
    const quantity = Number(stockValue);
    if (!Number.isInteger(quantity) || quantity < 0) {
      setStockError("Informe uma quantidade válida (número inteiro, maior ou igual a zero).");
      return;
    }
    updateStock.mutate(
      { id: stockDialogProduct.id, input: { quantity } },
      {
        onSuccess: () => setStockDialogProduct(null),
        onError: (error) => setStockError(error instanceof ApiError ? error.message : "Erro ao atualizar estoque."),
      },
    );
  }

  function handleDelete(product: Product) {
    if (!confirm(`Excluir o produto "${product.name}"?`)) return;
    deleteProduct.mutate(product.id, {
      onError: (error) => alert(error instanceof ApiError ? error.message : "Erro ao excluir produto."),
    });
  }

  const activeMutation = editing ? updateProduct : createProduct;
  const totalPages = data?.totalPages ?? 1;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold">Produtos</h1>
          <p className="text-sm text-muted-foreground">Gerencie o catálogo e o estoque</p>
        </div>
        {canManage && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Novo produto
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          aria-label="Buscar produtos por nome"
          placeholder="Buscar por nome..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="sm:max-w-xs"
        />
        <Select
          value={categoryId}
          onValueChange={(value) => {
            setCategoryId(value);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Filtrar por categoria" className="sm:max-w-xs">
            <SelectValue placeholder="Todas as categorias" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_CATEGORIES}>Todas as categorias</SelectItem>
            {categories?.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table className="min-w-[600px]">
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead className="text-right">Preço</TableHead>
                <TableHead className="text-right">Estoque</TableHead>
                {canManage && <TableHead className="text-right">Ações</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
                    Carregando...
                  </TableCell>
                </TableRow>
              ) : data?.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
                    Nenhum produto encontrado.
                  </TableCell>
                </TableRow>
              ) : (
                data?.items.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell className="text-muted-foreground">{product.categoryName ?? "—"}</TableCell>
                    <TableCell className="text-right">{formatCurrency(product.price)}</TableCell>
                    <TableCell className="text-right">
                      <button
                        onClick={() => canManage && openStockDialog(product)}
                        disabled={!canManage}
                        className={cn("rounded", canManage && "cursor-pointer underline-offset-2 hover:underline")}
                        title={canManage ? "Atualizar estoque" : undefined}
                      >
                        <Badge variant={product.isLowStock ? "destructive" : "secondary"}>{product.stockQuantity}</Badge>
                      </button>
                    </TableCell>
                    {canManage && (
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(product)} title="Editar">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          {isAdmin && (
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(product)} title="Excluir">
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {data && data.totalCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <span>
            Página {data.page} de {totalPages} &middot; {data.totalCount} produto(s)
          </span>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" aria-label="Página anterior" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" aria-label="Próxima página" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Editar produto" : "Novo produto"}</DialogTitle>
          </DialogHeader>
          <ProductForm
            mode={editing ? "edit" : "create"}
            categories={categories ?? []}
            defaultValues={
              editing
                ? {
                    name: editing.name,
                    description: editing.description ?? "",
                    price: editing.price,
                    categoryId: editing.categoryId,
                  }
                : undefined
            }
            onSubmit={onSubmit}
            isSubmitting={activeMutation.isPending}
            submitError={formError}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={!!stockDialogProduct} onOpenChange={(open) => !open && setStockDialogProduct(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Atualizar estoque — {stockDialogProduct?.name}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <label htmlFor="stock-quantity" className="text-sm font-medium">Quantidade em estoque</label>
            <Input id="stock-quantity" type="number" min="0" value={stockValue} onChange={(e) => setStockValue(e.target.value)} />
            {stockError && <p className="text-sm text-destructive">{stockError}</p>}
            <Button onClick={submitStock} disabled={updateStock.isPending}>
              {updateStock.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
