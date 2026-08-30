import { apiClient } from "@/lib/api-client";
import { PagedResult } from "@/types/paged-result";
import { CreateProductInput, Product, UpdateProductInput, UpdateStockInput } from "@/types/product";

export interface ProductsQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  categoryId?: string;
}

function buildQueryString(query: ProductsQuery): string {
  const params = new URLSearchParams();
  if (query.page) params.set("page", String(query.page));
  if (query.pageSize) params.set("pageSize", String(query.pageSize));
  if (query.search) params.set("search", query.search);
  if (query.categoryId) params.set("categoryId", query.categoryId);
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
