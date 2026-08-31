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
    render(<MobileNavigation />);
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
    render(<MobileNavigation />);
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
    render(<MobileNavigation />);
    await user.click(screen.getByRole("button", { name: "Abrir menu" }));
    act(() => {
      desktop = true;
      resizeListeners.forEach((listener) => listener());
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(resizeListeners.size).toBe(0);
  });
});
