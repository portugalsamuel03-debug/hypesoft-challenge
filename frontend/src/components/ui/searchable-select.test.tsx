import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { useState } from "react";

import { SearchableSelect } from "./searchable-select";

const OPTIONS = [
  { value: "all", label: "Todas as categorias" },
  { value: "1", label: "Eletrônicos" },
  { value: "2", label: "Informática" },
  { value: "3", label: "Papelaria" },
];

beforeAll(() => {
  // jsdom nao implementa layout/scroll; o componente usa scrollIntoView para
  // manter a opcao ativa visivel durante a navegacao por teclado.
  Element.prototype.scrollIntoView = vi.fn();
});

function Harness({ onChange }: { onChange?: (value: string) => void } = {}) {
  const [value, setValue] = useState("all");
  return (
    <SearchableSelect
      value={value}
      options={OPTIONS}
      onValueChange={next => { setValue(next); onChange?.(next); }}
      ariaLabel="Filtrar por categoria"
      searchPlaceholder="Buscar categoria..."
      emptyMessage="Nenhuma categoria encontrada."
    />
  );
}

const openMenu = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole("combobox", { name: "Filtrar por categoria" }));
  return screen.getByRole("listbox", { name: "Filtrar por categoria" });
};

describe("SearchableSelect", () => {
  it("opens showing every option and marks the selected one", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const list = await openMenu(user);

    expect(within(list).getAllByRole("option")).toHaveLength(OPTIONS.length);
    expect(within(list).getByRole("option", { name: /Todas as categorias/ })).toHaveAttribute("aria-selected", "true");
    expect(within(list).getByRole("option", { name: /Papelaria/ })).toHaveAttribute("aria-selected", "false");
  });

  // O motivo do componente existir: o Radix Select nao aceita campo de busca.
  it("filters as the user types, ignoring accents and case", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await openMenu(user);

    await user.type(screen.getByRole("textbox", { name: "Buscar categoria..." }), "eletronicos");

    const list = screen.getByRole("listbox", { name: "Filtrar por categoria" });
    const visible = within(list).getAllByRole("option").map(option => option.textContent);
    expect(visible).toEqual(["Eletrônicos"]);
  });

  it("shows the empty message when nothing matches", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await openMenu(user);

    await user.type(screen.getByRole("textbox", { name: "Buscar categoria..." }), "zzz");

    expect(screen.getByText("Nenhuma categoria encontrada.")).toBeInTheDocument();
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });

  it("selects with the keyboard and closes", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await openMenu(user);

    await user.type(screen.getByRole("textbox", { name: "Buscar categoria..." }), "info");
    await user.keyboard("{Enter}");

    expect(onChange).toHaveBeenCalledWith("2");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Filtrar por categoria" })).toHaveTextContent("Informática");
  });

  it("selects with a click", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const list = await openMenu(user);

    await user.click(within(list).getByRole("option", { name: /Papelaria/ }));

    expect(onChange).toHaveBeenCalledWith("3");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("closes with Escape and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const trigger = screen.getByRole("combobox", { name: "Filtrar por categoria" });
    await openMenu(user);

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
