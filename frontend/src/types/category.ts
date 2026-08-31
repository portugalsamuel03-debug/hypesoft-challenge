import type { CategoryColor } from "@/lib/category-colors";

export interface Category {
  id: string;
  name: string;
  description: string | null;
  color: CategoryColor;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryInput {
  name: string;
  description?: string;
  color: CategoryColor;
}
