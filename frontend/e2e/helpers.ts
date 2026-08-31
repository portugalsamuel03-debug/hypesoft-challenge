import { expect, type Page } from "@playwright/test";

type Role = "Admin" | "Manager" | "User";

export async function login(page: Page, role: Role) {
  await page.goto("/");
  await page.getByRole("button", { name: "Entrar com Keycloak" }).click();
  await page.getByRole("textbox", { name: "Username or email" }).fill(
    process.env[`E2E_${role.toUpperCase()}_EMAIL`] ?? `${role.toLowerCase()}@hypesoft.com`,
  );
  await page.getByRole("textbox", { name: "Password", exact: true }).fill(
    process.env[`E2E_${role.toUpperCase()}_PASSWORD`] ?? `${role}@123`,
  );
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Dashboard", exact: true })).toBeVisible();
  await expect(page.getByText(role, { exact: true })).toBeVisible();
}

export async function navigate(page: Page, label: "Dashboard" | "Produtos" | "Categorias") {
  const trigger = page.getByRole("button", { name: "Abrir menu" });
  if (await trigger.isVisible()) await trigger.click();
  await page.getByRole("navigation", { name: "Navegação principal" }).getByRole("link", { name: label, exact: true }).click();
  await expect(page.getByRole("heading", { name: label, exact: true })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Menu de navegação" })).toHaveCount(0);
}

export async function expectNoPageOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() =>
    document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  )).toBe(true);
}
