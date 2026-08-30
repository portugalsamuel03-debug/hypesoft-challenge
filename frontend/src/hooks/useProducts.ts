import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { ProductsQuery, productsService } from "@/services/products";
import { CreateProductInput, UpdateProductInput, UpdateStockInput } from "@/types/product";

const productsKey = (query: ProductsQuery) => ["products", query] as const;

export function useProducts(query: ProductsQuery) {
  return useQuery({
    queryKey: productsKey(query),
    queryFn: () => productsService.list(query),
    placeholderData: (previous) => previous,
  });
}

export function useLowStockProducts() {
  return useQuery({
    queryKey: ["products", "low-stock"],
    queryFn: () => productsService.lowStock(),
  });
}

// Invalida "products" (todas as páginas/filtros) e "dashboard" juntos: criar,
// editar, ajustar estoque ou excluir um produto muda os dois.
function useInvalidateProducts() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["products"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  };
}

export function useCreateProduct() {
  const invalidate = useInvalidateProducts();
  return useMutation({
    mutationFn: (input: CreateProductInput) => productsService.create(input),
    onSuccess: invalidate,
  });
}

export function useUpdateProduct() {
  const invalidate = useInvalidateProducts();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateProductInput }) => productsService.update(id, input),
    onSuccess: invalidate,
  });
}

export function useUpdateProductStock() {
  const invalidate = useInvalidateProducts();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateStockInput }) => productsService.updateStock(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteProduct() {
  const invalidate = useInvalidateProducts();
  return useMutation({
    mutationFn: (id: string) => productsService.remove(id),
    onSuccess: invalidate,
  });
}
