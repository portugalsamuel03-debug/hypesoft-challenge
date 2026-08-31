"use client";

import { useState } from "react";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { DataState } from "@/components/ui/data-state";
import { PageHeading } from "@/components/layout/page-heading";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CategoryForm } from "@/components/forms/category-form";
import { useCategories, useCreateCategory, useDeleteCategory, useUpdateCategory } from "@/hooks/useCategories";
import { useRoles } from "@/hooks/useRoles";
import { ApiError } from "@/lib/api-client";
import { categoryColorClasses } from "@/lib/category-colors";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/utils";
import { Category, CategoryInput } from "@/types/category";

export default function CategoriesPage() {
  const { data: categories, isLoading, isError, refetch } = useCategories();
  const { canManage, isAdmin } = useRoles();

  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  function openCreate() {
    setEditing(null);
    setFormError(null);
    setDialogOpen(true);
  }

  function openEdit(category: Category) {
    setEditing(category);
    setFormError(null);
    setDialogOpen(true);
  }

  const activeMutation = editing ? updateCategory : createCategory;

  function onSubmit(values: CategoryInput) {
    const onError = (error: unknown) => {
      setFormError(error instanceof ApiError ? [error.message, ...error.errors].join(" ") : "Erro ao salvar categoria.");
    };
    const onSuccess = () => setDialogOpen(false);

    if (editing) {
      updateCategory.mutate({ id: editing.id, input: values }, { onSuccess, onError });
    } else {
      createCategory.mutate(values, { onSuccess, onError });
    }
  }

  function handleDelete(category: Category) {
    if (!confirm(`Excluir a categoria "${category.name}"?`)) return;
    deleteCategory.mutate(category.id, {
      onError: (error) => {
        alert(error instanceof ApiError ? error.message : "Erro ao excluir categoria.");
      },
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeading eyebrow="Organização" title="Categorias" description="Um catálogo organizado começa pelas categorias." action={
        canManage && (
          <Button onClick={openCreate}>
            <Plus aria-hidden="true" className="h-4 w-4" /> Nova categoria
          </Button>
        )
      } />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div className="flex items-center gap-2.5"><h2 className="text-sm font-semibold">Todas as categorias</h2>{categories && <Badge variant="secondary" className="font-medium">{categories.length}</Badge>}</div>
          <p className="text-xs text-muted-foreground">Estruture e simplifique seu catálogo</p>
        </div>
        <CardContent className="p-0">
          <Table className="min-w-[600px]">
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Criada em</TableHead>
                {canManage && <TableHead className="text-right">Ações</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={canManage ? 4 : 3}>
                    <DataState kind="loading" message="Carregando..." />
                  </TableCell>
                </TableRow>
              ) : isError ? (
                <TableRow>
                  <TableCell colSpan={canManage ? 4 : 3}>
                    <DataState kind="error" message="Não foi possível carregar as categorias." onRetry={() => void refetch()} />
                  </TableCell>
                </TableRow>
              ) : categories?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={canManage ? 4 : 3}>
                    <DataState kind="empty" message="Nenhuma categoria cadastrada." />
                  </TableCell>
                </TableRow>
              ) : (
                categories?.map((category) => (
                  <TableRow key={category.id}>
                    {/* O ícone assume a cor da categoria e o nome vem com a
                        etiqueta ao lado: é aqui que a cor é escolhida, então é
                        aqui que ela precisa ficar mais evidente. */}
                    <TableCell className="font-medium">
                      <span className="flex items-center gap-3">
                        <span aria-hidden="true" className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", categoryColorClasses(category.color).badge)}><Tags className="h-[18px] w-[18px]" /></span>
                        <span className="min-w-[100px] max-w-xs break-words">{category.name}</span>
                      </span>
                    </TableCell>
                    <TableCell className="max-w-sm break-words text-muted-foreground">{category.description || "Sem descrição"}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground tabular-nums">{formatDate(category.createdAt)}</TableCell>
                    {canManage && (
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(category)} title="Editar" aria-label="Editar">
                            <Pencil aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
                          </Button>
                          {isAdmin && (
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(category)} title="Excluir" aria-label="Excluir">
                              <Trash2 aria-hidden="true" className="h-4 w-4 text-destructive" />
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Editar categoria" : "Nova categoria"}</DialogTitle>
            <DialogDescription>{editing ? "Atualize o nome e a descrição desta categoria." : "Crie uma categoria para organizar seus produtos."}</DialogDescription>
          </DialogHeader>
          <CategoryForm
            defaultValues={editing ? { name: editing.name, description: editing.description ?? "", color: editing.color } : undefined}
            onSubmit={onSubmit}
            isSubmitting={activeMutation.isPending}
            submitError={formError}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
