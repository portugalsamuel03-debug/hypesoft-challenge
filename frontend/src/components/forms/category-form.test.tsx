import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { CategoryForm } from "./category-form";

describe("CategoryForm", () => {
  it("shows a validation error and does not submit when name is empty", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<CategoryForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: /salvar/i }));

    expect(await screen.findByText(/nome é obrigatório/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("calls onSubmit with the entered values when valid", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<CategoryForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/nome/i), "Eletrônicos");
    await user.type(screen.getByLabelText(/descrição/i), "Categoria de teste");
    await user.click(screen.getByRole("button", { name: /salvar/i }));

    // RHF's handleSubmit chama onSubmit com (valores, evento) — o segundo
    // argumento (evento) é esperado, não um bug.
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Eletrônicos", description: "Categoria de teste" }),
        expect.anything(),
      ),
    );
  });

  it("pre-fills fields from defaultValues (edit mode)", () => {
    render(<CategoryForm onSubmit={vi.fn()} defaultValues={{ name: "Móveis", description: "Casa" }} />);

    expect(screen.getByLabelText(/nome/i)).toHaveValue("Móveis");
    expect(screen.getByLabelText(/descrição/i)).toHaveValue("Casa");
  });

  it("shows the submit error message when provided", () => {
    render(<CategoryForm onSubmit={vi.fn()} submitError="Já existe uma categoria com esse nome." />);

    expect(screen.getByText("Já existe uma categoria com esse nome.")).toBeInTheDocument();
  });
});
