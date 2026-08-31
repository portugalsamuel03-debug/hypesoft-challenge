import { expect, test } from "@playwright/test";
import { expectNoPageOverflow, login, navigate } from "./helpers";

test("mobile: navegação, formulários e passagem para desktop", async ({ page }) => {
  await login(page, "Manager");
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const label of ["Dashboard", "Produtos", "Categorias"] as const) {
      await navigate(page, label);
      await expectNoPageOverflow(page);
    }
  }

  await navigate(page, "Produtos");
  await page.getByRole("button", { name: "Novo produto", exact: true }).click();
  const form = page.getByRole("dialog", { name: "Novo produto", exact: true });
  await expect(form).toBeVisible();
  await expectNoPageOverflow(page);
  await page.setViewportSize({ width: 650, height: 320 });
  await expect.poll(() => form.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return rect.top >= 0 && rect.bottom <= innerHeight && rect.left >= 0 && rect.right <= innerWidth;
  })).toBe(true);
  await form.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(form.getByText("Nome é obrigatório", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(form).toHaveCount(0);

  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Abrir menu" })).toBeFocused();
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.getByRole("dialog", { name: "Menu de navegação" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Abrir menu" })).toBeHidden();
  await expect(page.getByRole("navigation", { name: "Navegação principal" })).toBeVisible();
  await navigate(page, "Dashboard");
  await expectNoPageOverflow(page);
});
