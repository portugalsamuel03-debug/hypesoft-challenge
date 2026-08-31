import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MobileNavigation } from "./mobile-navigation";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

let desktop: boolean;
let resizeListeners: Set<() => void>;

beforeEach(() => {
  desktop = false;
  resizeListeners = new Set();
  vi.stubGlobal("matchMedia", vi.fn(() => ({
    get matches() { return desktop; },
    addEventListener: (_event: string, listener: () => void) => resizeListeners.add(listener),
    removeEventListener: (_event: string, listener: () => void) => resizeListeners.delete(listener),
  })));
});

afterEach(() => vi.unstubAllGlobals());

describe("MobileNavigation", () => {
  it("exposes all routes, marks the active page, and closes even on the current route", async () => {
    const user = userEvent.setup();
    render(<MobileNavigation userName="Admin Hypesoft" roles={["Admin"]} />);
    await user.click(screen.getByRole("button", { name: "Abrir menu" }));
    const menu = screen.getByRole("dialog", { name: "Menu de navegação" });
    expect(within(menu).getByRole("link", { name: "Produtos" })).toHaveAttribute("href", "/products");
    expect(within(menu).getByRole("link", { name: "Categorias" })).toHaveAttribute("href", "/categories");
    const current = within(menu).getByRole("link", { name: "Dashboard" });
    expect(current).toHaveAttribute("aria-current", "page");
    await user.click(current);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes with Escape and returns keyboard focus to the trigger", async () => {
    const user = userEvent.setup();
    render(<MobileNavigation userName="Admin Hypesoft" roles={["Admin"]} />);
    const trigger = screen.getByRole("button", { name: "Abrir menu" });
    await user.click(trigger);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "Fechar menu" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("removes the modal and its focus trap when switching to desktop", async () => {
    const user = userEvent.setup();
    render(<MobileNavigation userName="Admin Hypesoft" roles={["Admin"]} />);
    await user.click(screen.getByRole("button", { name: "Abrir menu" }));
    act(() => {
      desktop = true;
      resizeListeners.forEach((listener) => listener());
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(resizeListeners.size).toBe(0);
  });

  // O cabecalho mobile virou uma linha so e passou a mostrar apenas o avatar;
  // nome e roles migraram pra ca. Este teste garante que a informacao nao se
  // perdeu no caminho — sem ele, some da UI mobile sem nada falhar.
  it("shows the signed-in user's name and roles inside the drawer", async () => {
    const user = userEvent.setup();
    render(<MobileNavigation userName="Admin Hypesoft" roles={["Admin", "Manager"]} />);
    await user.click(screen.getByRole("button", { name: "Abrir menu" }));
    const menu = screen.getByRole("dialog", { name: "Menu de navegação" });
    expect(within(menu).getByText("Admin Hypesoft")).toBeInTheDocument();
    expect(within(menu).getByText("Admin")).toBeInTheDocument();
    expect(within(menu).getByText("Manager")).toBeInTheDocument();
  });
});
