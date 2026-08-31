// Regras de leitura do estoque, em um lugar só.
//
// A ÚNICA regra de negócio é `Product.IsLowStock` — abaixo de 10 unidades —, que
// vive no Domain (backend/src/Hypesoft.Domain/Entities/Product.cs) e chega ao
// front como o campo `isLowStock`. O limite abaixo existe apenas para exibir o
// número no texto da interface; nunca para recalcular a regra.
//
// `CRITICAL_STOCK` é só apresentação: separa "está acabando" de "está baixo",
// porque 1 e 9 unidades pedem urgências diferentes de reposição. Não existe
// equivalente na API nem no domínio.
export const LOW_STOCK_THRESHOLD = 10;
export const CRITICAL_STOCK = 3;

export type StockSeverity = "critical" | "warning" | "success";

/** Severidade visual de um item. `isLowStock` vem da API; o corte crítico é local. */
export function stockSeverity(quantity: number, isLowStock: boolean): StockSeverity {
  if (quantity <= CRITICAL_STOCK) return "critical";
  return isLowStock ? "warning" : "success";
}

/** Rótulo curto do estado, para leitores de tela e para a coluna de status. */
export function stockLabel(quantity: number, isLowStock: boolean): string {
  if (quantity === 0) return "Esgotado";
  if (quantity <= CRITICAL_STOCK) return "Crítico";
  return isLowStock ? "Baixo" : "Regular";
}
