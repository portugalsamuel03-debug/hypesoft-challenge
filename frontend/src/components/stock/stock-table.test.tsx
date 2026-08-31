import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";

import type { Product } from "@/types/product";
import { StockTable } from "./stock-table";

const products: Product[] = [
  { id: "1", name: "Estante para livros", categoryId: "furniture", categoryName: "Móveis", stockQuantity: 2, isLowStock: true },
  { id: "2", name: "Fone Bluetooth", categoryId: "electronics", categoryName: "Eletrônicos", stockQuantity: 8, isLowStock: true },
  { id: "3", name: "Caderno universitário", categoryId: "paper", categoryName: "Papelaria", stockQuantity: 120, isLowStock: false },
  { id: "4", name: "Kit esgotado", categoryId: "paper", categoryName: "Papelaria", stockQuantity: 0, isLowStock: true },
].map(product => ({ ...product, description: null, price: 10, categoryColor: "Violet" as const, createdAt: "", updatedAt: "" }));

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

const rows = () => within(screen.getByRole("table")).getAllByRole("row").slice(1);

describe("StockTable", () => {
  // O ponto sensivel desta tela: a API recusa PATCH /{id}/stock para User
  // (Authorize(Roles = ManagerOrAdmin)), entao a UI nao pode oferecer a acao.
  it("hides every edit control when the role cannot manage stock", () => {
    render(<StockTable products={products} canManage={false} onUpdateStock={vi.fn()} />);

    expect(screen.queryByRole("columnheader", { name: "Ações" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Atualizar estoque de/ })).not.toBeInTheDocument();
  });

  it("offers one edit control per row when the role can manage stock", () => {
    render(<StockTable products={products} canManage onUpdateStock={vi.fn()} />);

    expect(screen.getByRole("columnheader", { name: "Ações" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Atualizar estoque de/ })).toHaveLength(products.length);
  });

  it("asks to update the product whose row was clicked", async () => {
    const user = userEvent.setup();
    const onUpdateStock = vi.fn();
    render(<StockTable products={products} canManage onUpdateStock={onUpdateStock} />);

    await user.click(screen.getByRole("button", { name: "Atualizar estoque de Fone Bluetooth" }));

    expect(onUpdateStock).toHaveBeenCalledWith(expect.objectContaining({ id: "2" }));
  });

  it("puts the lowest stock first, since this screen exists to restock", () => {
    render(<StockTable products={products} canManage={false} onUpdateStock={vi.fn()} />);

    const quantities = rows().map(row => Number(row.children[2].textContent));
    expect(quantities).toEqual([...quantities].sort((a, b) => a - b));
  });

  it("labels each row by severity", () => {
    render(<StockTable products={products} canManage={false} onUpdateStock={vi.fn()} />);

    const rowOf = (name: string) => rows().find(row => within(row).queryByText(name))!;
    expect(within(rowOf("Kit esgotado")).getByText("Esgotado")).toBeInTheDocument();
    expect(within(rowOf("Estante para livros")).getByText("Crítico")).toBeInTheDocument();
    expect(within(rowOf("Fone Bluetooth")).getByText("Baixo")).toBeInTheDocument();
    expect(within(rowOf("Caderno universitário")).getByText("Regular")).toBeInTheDocument();
  });

  it("narrows to low stock only when the toggle is pressed", async () => {
    const user = userEvent.setup();
    render(<StockTable products={products} canManage={false} onUpdateStock={vi.fn()} />);

    const toggle = screen.getByRole("button", { name: /Só estoque baixo/ });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(rows()).toHaveLength(3);
    expect(screen.queryByText("Caderno universitário")).not.toBeInTheDocument();
  });

  it("searches by name ignoring accents", async () => {
    const user = userEvent.setup();
    render(<StockTable products={products} canManage={false} onUpdateStock={vi.fn()} />);

    await user.type(screen.getByRole("textbox", { name: "Buscar produtos no estoque" }), "universitario");

    expect(rows()).toHaveLength(1);
    expect(screen.getByText("Caderno universitário")).toBeInTheDocument();
  });

  // Ordenar aqui e seguro porque a pagina carrega a lista inteira; em Produtos
  // a ordenacao precisa ir ao banco, senao ordenaria so a pagina exibida.
  it("sorts by column and toggles direction on the active one", async () => {
    const user = userEvent.setup();
    render(<StockTable products={products} canManage={false} onUpdateStock={vi.fn()} />);

    const names = () => rows().map(row => row.children[0].textContent);
    const quantities = () => rows().map(row => Number(row.children[2].textContent));

    // Padrao: menor estoque primeiro.
    expect(quantities()).toEqual([...quantities()].sort((a, b) => a - b));

    await user.click(screen.getByRole("button", { name: "Ordenar por estoque" }));
    expect(quantities()).toEqual([...quantities()].sort((a, b) => b - a));

    await user.click(screen.getByRole("button", { name: "Ordenar por produto" }));
    const ascending = names();
    expect(ascending).toEqual([...ascending].sort((a, b) => a!.localeCompare(b!, "pt-BR")));
  });

  it("announces the sorted column to assistive technology", async () => {
    const user = userEvent.setup();
    render(<StockTable products={products} canManage={false} onUpdateStock={vi.fn()} />);

    // Ancora no botão e sobe até o <th>: o nome acessível do columnheader é
    // computado de formas diferentes no jsdom e no navegador, então buscá-lo
    // por nome deixaria o teste preso a esse detalhe.
    const header = (label: string) => screen.getByRole("button", { name: `Ordenar por ${label}` }).closest("th");

    expect(header("estoque")).toHaveAttribute("aria-sort", "ascending");
    expect(header("produto")).toHaveAttribute("aria-sort", "none");

    await user.click(screen.getByRole("button", { name: "Ordenar por estoque" }));
    expect(header("estoque")).toHaveAttribute("aria-sort", "descending");
  });
});
