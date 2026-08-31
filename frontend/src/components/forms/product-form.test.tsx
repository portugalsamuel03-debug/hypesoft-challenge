import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ProductForm } from "./product-form";
import { Category } from "@/types/category";

const categories: Category[] = [
  { id: "cat-1", name: "Eletrônicos", description: null, color: "Blue", createdAt: "", updatedAt: "" },
];

describe("ProductForm", () => {
  it("shows validation errors and does not submit when required fields are missing", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<ProductForm mode="create" categories={categories} onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: /salvar/i }));

    expect(await screen.findByText(/nome é obrigatório/i)).toBeInTheDocument();
    // A mensagem de erro e o placeholder do Select têm o mesmo texto
    // ("Selecione uma categoria") — filtra pelo <p> de erro, não pelo span.
    expect(await screen.findByText(/selecione uma categoria/i, { selector: "p" })).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("rejects a negative price", async () => {
    const user = userEvent.setup();
    render(<ProductForm mode="create" categories={categories} onSubmit={vi.fn()} />);

    await user.type(screen.getByLabelText(/nome/i), "Produto");
    // fireEvent.change (não user.type) pro campo de preço: userEvent digita
    // tecla por tecla, e inputs type="number" em jsdom rejeitam estados
    // intermediários como "-" sozinho antes do dígito, perdendo o sinal.
    fireEvent.change(screen.getByLabelText(/preço/i), { target: { value: "-10" } });
    await user.click(screen.getByRole("button", { name: /salvar/i }));

    expect(await screen.findByText(/não pode ser negativo/i)).toBeInTheDocument();
  });

  it("only shows the initial stock field in create mode", () => {
    const { rerender } = render(<ProductForm mode="create" categories={categories} onSubmit={vi.fn()} />);
    expect(screen.getByLabelText(/estoque inicial/i)).toBeInTheDocument();

    rerender(<ProductForm mode="edit" categories={categories} onSubmit={vi.fn()} />);
    expect(screen.queryByLabelText(/estoque inicial/i)).not.toBeInTheDocument();
  });

  it("pre-fills fields from defaultValues (edit mode)", () => {
    render(
      <ProductForm
        mode="edit"
        categories={categories}
        onSubmit={vi.fn()}
        defaultValues={{ name: "Mouse", description: "Sem fio", price: 89.9, categoryId: "cat-1" }}
      />,
    );

    expect(screen.getByLabelText(/nome/i)).toHaveValue("Mouse");
    expect(screen.getByLabelText(/preço/i)).toHaveValue(89.9);
  });
});
