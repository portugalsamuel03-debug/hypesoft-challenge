import { expect, type Page } from "@playwright/test";

type Role = "Admin" | "Manager" | "User";

export async function login(page: Page, role: Role) {
  await page.goto("/");
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByRole("textbox", { name: "Username or email" }).fill(
    process.env[`E2E_${role.toUpperCase()}_EMAIL`] ?? `${role.toLowerCase()}@hypesoft.com`,
  );
  await page.getByRole("textbox", { name: "Password", exact: true }).fill(
    process.env[`E2E_${role.toUpperCase()}_PASSWORD`] ?? `${role}@123`,
  );
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Dashboard", exact: true })).toBeVisible();
  await expectRoleIsSurfaced(page, role);
}

// A role da sessão aparece em lugares diferentes conforme o layout: no cabeçalho
// do desktop e dentro do drawer no mobile, onde o cabeçalho tem uma linha só e
// exibe apenas o avatar. Verificamos no lugar certo de cada um em vez de afrouxar
// a asserção — no mobile isso ainda exercita abrir e fechar o menu.
async function expectRoleIsSurfaced(page: Page, role: Role) {
  const trigger = page.getByRole("button", { name: "Abrir menu" });
  if (!(await trigger.isVisible())) {
    await expect(page.getByText(role, { exact: true })).toBeVisible();
    return;
  }
  await trigger.click();
  const menu = page.getByRole("dialog", { name: "Menu de navegação" });
  await expect(menu.getByText(role, { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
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
