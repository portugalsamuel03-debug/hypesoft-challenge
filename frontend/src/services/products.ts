import { apiClient } from "@/lib/api-client";
import { PagedResult } from "@/types/paged-result";
import { CreateProductInput, Product, UpdateProductInput, UpdateStockInput } from "@/types/product";

// Espelha os parametros aceitos por GET /api/products. sortBy usa os mesmos
// nomes do enum ProductSortField do backend: um valor fora do conjunto e
// recusado com 400 la, entao o tipo aqui evita a viagem inutil.
export type ProductSortField = "Name" | "Price" | "Stock";

export interface ProductsQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  categoryId?: string;
  sortBy?: ProductSortField;
  descending?: boolean;
}

function buildQueryString(query: ProductsQuery): string {
  const params = new URLSearchParams();
  if (query.page) params.set("page", String(query.page));
  if (query.pageSize) params.set("pageSize", String(query.pageSize));
  if (query.search) params.set("search", query.search);
  if (query.categoryId) params.set("categoryId", query.categoryId);
  if (query.sortBy) params.set("sortBy", query.sortBy);
  if (query.descending) params.set("descending", "true");
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export const productsService = {
  list: (query: ProductsQuery = {}) => apiClient.get<PagedResult<Product>>(`/api/products${buildQueryString(query)}`),
  lowStock: () => apiClient.get<Product[]>("/api/products/low-stock"),
  getById: (id: string) => apiClient.get<Product>(`/api/products/${id}`),
  create: (input: CreateProductInput) => apiClient.post<Product>("/api/products", input),
  update: (id: string, input: UpdateProductInput) => apiClient.put<Product>(`/api/products/${id}`, input),
  updateStock: (id: string, input: UpdateStockInput) => apiClient.patch<Product>(`/api/products/${id}/stock`, input),
  remove: (id: string) => apiClient.delete(`/api/products/${id}`),
};
