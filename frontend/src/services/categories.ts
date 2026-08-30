import { apiClient } from "@/lib/api-client";
import { Category, CategoryInput } from "@/types/category";

export const categoriesService = {
  list: () => apiClient.get<Category[]>("/api/categories"),
  getById: (id: string) => apiClient.get<Category>(`/api/categories/${id}`),
  create: (input: CategoryInput) => apiClient.post<Category>("/api/categories", input),
  update: (id: string, input: CategoryInput) => apiClient.put<Category>(`/api/categories/${id}`, input),
  remove: (id: string) => apiClient.delete(`/api/categories/${id}`),
};
