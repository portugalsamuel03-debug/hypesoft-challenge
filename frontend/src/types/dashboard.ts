import { Product } from "./product";

export interface ProductsByCategory {
  categoryId: string;
  categoryName: string;
  productCount: number;
}

export interface DashboardSummary {
  totalProducts: number;
  totalStockValue: number;
  lowStockProducts: Product[];
  productsByCategory: ProductsByCategory[];
}
