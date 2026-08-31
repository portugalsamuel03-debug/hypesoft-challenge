import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";

import type { Product } from "@/types/product";
import { LowStockTable } from "./low-stock-table";

const products: Product[] = [
  { id: "1", name: "Áudio 10", categoryId: "electronics", categoryName: "Eletrônicos", stockQuantity: 8 },
  { id: "2", name: "Áudio 2", categoryId: "furniture", categoryName: "Móveis", stockQuantity: 0 },
  { id: "3", name: "Cabo USB", categoryId: "electronics", categoryName: "Eletrônicos", stockQuantity: 4 },
].map(product => ({ ...product, description: null, price: 10, isLowStock: true, createdAt: "", updatedAt: "" }));

beforeAll(() => {
  // Radix usa scrollIntoView para a opção focada; jsdom não implementa layout/scroll.
  Element.prototype.scrollIntoView = vi.fn();
});

function rowNames() {
  return within(screen.getByRole("table")).getAllByRole("row").slice(1).map(row =>
    products.find(product => within(row).queryByText(product.name, { exact: true }))?.name,
  );
}

describe("LowStockTable", () => {
  it("prioritizes the smallest stock, toggles direction and never reorders the source cache", async () => {
    const user = userEvent.setup();
    const source = [...products];
    Object.freeze(source);
    render(<LowStockTable products={source} />);
    expect(rowNames()).toEqual(["Áudio 2", "Cabo USB", "Áudio 10"]);
    const header = screen.getByRole("columnheader", { name: "Estoque" });
    expect(header).toHaveAttribute("aria-sort", "ascending");
    await user.click(within(header).getByRole("button"));
    expect(rowNames()).toEqual(["Áudio 10", "Cabo USB", "Áudio 2"]);
    expect(header).toHaveAttribute("aria-sort", "descending");
    expect(source.map(product => product.id)).toEqual(["1", "2", "3"]);
  });

  it("orders product names naturally and categories in both directions", async () => {
    const user = userEvent.setup();
    render(<LowStockTable products={products} />);
    await user.click(screen.getByRole("button", { name: "Ordenar por produto" }));
    expect(rowNames()).toEqual(["Áudio 2", "Áudio 10", "Cabo USB"]);
    await user.click(screen.getByRole("button", { name: "Ordenar por produto" }));
    expect(rowNames()).toEqual(["Cabo USB", "Áudio 10", "Áudio 2"]);
    await user.click(screen.getByRole("button", { name: "Ordenar por categoria" }));
    expect(rowNames()).toEqual(["Áudio 10", "Cabo USB", "Áudio 2"]);
    await user.click(screen.getByRole("button", { name: "Ordenar por categoria" }));
    expect(rowNames()).toEqual(["Áudio 2", "Áudio 10", "Cabo USB"]);
  });

  it("combines accent-insensitive search and category, then clears both without changing the sort", async () => {
    const user = userEvent.setup();
    render(<LowStockTable products={products} />);
    await user.type(screen.getByRole("textbox"), "  AUDIO  ");
    expect(rowNames()).toEqual(["Áudio 2", "Áudio 10"]);
    screen.getByRole("combobox", { name: "Filtrar estoque baixo por categoria" }).focus();
    await user.keyboard("{Enter}");
    await user.click(screen.getByRole("option", { name: "Eletrônicos" }));
    expect(rowNames()).toEqual(["Áudio 10"]);
    expect(screen.getByRole("status")).toHaveTextContent("1 de 3 produtos");
    await user.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(rowNames()).toEqual(["Áudio 2", "Cabo USB", "Áudio 10"]);
    expect(screen.getByRole("textbox")).toHaveValue("");
  });

  it("keeps an active category clearable when new dashboard data removes its last product", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<LowStockTable products={products} />);
    screen.getByRole("combobox", { name: "Filtrar estoque baixo por categoria" }).focus();
    await user.keyboard("{Enter}");
    await user.click(screen.getByRole("option", { name: "Móveis" }));
    rerender(<LowStockTable products={[products[0], products[2]]} />);
    expect(screen.getByText("Nenhum produto encontrado com esses filtros.")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Filtrar estoque baixo por categoria" })).toHaveTextContent("Móveis");
    await user.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(rowNames()).toEqual(["Cabo USB", "Áudio 10"]);
  });

  it("distinguishes no matching results from a healthy inventory", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<LowStockTable products={products} />);
    await user.type(screen.getByRole("textbox"), "inexistente");
    expect(screen.getByText("Nenhum produto encontrado com esses filtros.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Limpar filtros" }));
    rerender(<LowStockTable products={[]} />);
    expect(screen.getByText("Nenhum produto com estoque baixo.")).toBeInTheDocument();
  });
});
