import type { CategoryColor } from "@/lib/category-colors";

// Espelha Hypesoft.Application/DTOs/ProductDto.cs — o backend serializa em
// camelCase (System.Text.Json default), então os nomes batem 1:1.
export interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  categoryId: string;
  categoryName: string | null;
  categoryColor: CategoryColor | null;
  stockQuantity: number;
  isLowStock: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductInput {
  name: string;
  description?: string;
  price: number;
  categoryId: string;
  stockQuantity: number;
}

export interface UpdateProductInput {
  name: string;
  description?: string;
  price: number;
  categoryId: string;
}

export interface UpdateStockInput {
  quantity: number;
}
