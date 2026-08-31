import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { expectNoPageOverflow, login, navigate } from "./helpers";

test("rotas privadas redirecionam usuários sem sessão", async ({ page }) => {
  await page.goto("/products");
  await expect(page).toHaveURL(/\/login(?:\?|$)/);
  await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Produtos", exact: true })).toHaveCount(0);
});

for (const role of ["Manager", "User"] as const) {
  test(`${role}: login real e ações conforme permissão`, async ({ page }) => {
    await login(page, role);

    // O atalho do dashboard leva ao catálogo, que qualquer autenticado pode ler,
    // mas o rótulo precisa acompanhar a permissão: "Gerenciar" prometia a um
    // User uma ação que a API recusa.
    await expect(page.getByRole("link", { name: role === "Manager" ? "Gerenciar produtos" : "Ver produtos" })).toBeVisible();

    await navigate(page, "Produtos");
    await expect(page.getByRole("cell", { name: "Carregando...", exact: true })).toHaveCount(0);
    await expect(page.getByRole("row").nth(1)).toBeVisible();
    await expect(page.getByRole("button", { name: "Novo produto", exact: true })).toHaveCount(role === "Manager" ? 1 : 0);
    await expect(page.getByRole("button", { name: "Excluir", exact: true })).toHaveCount(0);
    await navigate(page, "Categorias");
    await expect(page.getByRole("button", { name: "Nova categoria", exact: true })).toHaveCount(role === "Manager" ? 1 : 0);
    await expect(page.getByRole("button", { name: "Excluir", exact: true })).toHaveCount(0);

    // Página de Estoque: a edição é ManagerOrAdmin no PATCH /{id}/stock, então
    // a coluna de ações só existe para quem pode. Esconder o botão é UX; abaixo
    // conferimos que a API recusa de verdade, que é o que garante a regra.
    await navigate(page, "Estoque");
    // Espera a tabela ter dados ANTES de contar os botões. Sem isto, o ramo do
    // Manager media a tela ainda vazia (count() não re-tenta) e o do User
    // passaria à toa, achando ausência onde só havia carregamento.
    await expect(page.getByRole("table", { name: "Estoque dos produtos" }).locator("tbody tr").first()).toBeVisible();
    const edits = page.getByRole("button", { name: /^Atualizar estoque de/ });
    if (role === "Manager") {
      await expect(edits.first()).toBeVisible();
    } else {
      await expect(edits).toHaveCount(0);
    }

    const forbidden = await page.evaluate(async () => {
      const session = await fetch("/api/auth/session").then(response => response.json());
      const list = await fetch("http://localhost:5000/api/products?pageSize=1", {
        headers: { Authorization: `Bearer ${session.accessToken}` },
      }).then(response => response.json());
      // Só o status é devolvido ao teste: o token nunca sai desta função, para
      // não vazar em relatório de falha.
      // Reenvia a quantidade ATUAL: prova a autorização sem alterar dado algum.
      // Com um valor diferente, este teste mudaria o estoque semeado e quebraria
      // os cenários seguintes, que contam produtos com estoque baixo.
      const product = list.items[0];
      const patch = await fetch(`http://localhost:5000/api/products/${product.id}/stock`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${session.accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: product.stockQuantity }),
      });
      return patch.status;
    });
    expect(forbidden).toBe(role === "Manager" ? 200 : 403);
  });
}

test("produtos: ordenação acontece no servidor, não só na página exibida", async ({ page }) => {
  await login(page, "User");
  await navigate(page, "Produtos");
  const rows = page.getByRole("table").locator("tbody tr");
  await expect(rows.first()).toBeVisible();

  // "R$ 4.599,00" -> 4599.00. O filtro por número de células é necessário: entre
  // uma ordenação e outra a tabela mostra uma linha única de "Carregando..."
  // com colSpan, que não tem coluna de preço.
  const prices = () => rows.evaluateAll(items => items
    .filter(row => row.children.length >= 4)
    .map(row => Number(row.children[2].textContent!.replace(/[^\d,]/g, "").replace(",", "."))));

  // O TanStack Query mantém as linhas anteriores na tela enquanto a nova página
  // carrega (placeholderData), então o aria-sort muda antes dos dados. Ler os
  // preços logo após o clique pegava a lista velha: por isso esperamos a ordem
  // aparecer de fato, em vez de conferir uma única vez.
  const isSorted = async (direction: "asc" | "desc") => {
    const values = await prices();
    // Lista vazia = ainda carregando; segue tentando em vez de aprovar à toa.
    if (values.length < 2) return false;
    const expected = [...values].sort((a, b) => (direction === "asc" ? a - b : b - a));
    return JSON.stringify(values) === JSON.stringify(expected);
  };

  const priceHeader = page.getByRole("button", { name: "Ordenar por preço" });
  await priceHeader.click();
  await expect(page.getByRole("columnheader", { name: "Ordenar por preço" })).toHaveAttribute("aria-sort", "ascending");
  await expect.poll(() => isSorted("asc")).toBe(true);
  const ascending = await prices();

  await priceHeader.click();
  await expect(page.getByRole("columnheader", { name: "Ordenar por preço" })).toHaveAttribute("aria-sort", "descending");
  await expect.poll(() => isSorted("desc")).toBe(true);
  const descending = await prices();

  // A prova de que a ordenação é do catálogo inteiro, e não das 10 linhas já
  // recebidas: o mais caro de todos não aparece na primeira página crescente.
  expect(descending[0]).toBeGreaterThan(ascending[ascending.length - 1]);
});

test("sessão expirada leva ao login com aviso, em vez de erro genérico", async ({ page }) => {
  await login(page, "User");

  // Simula o token vencido interceptando a API com 401. O access token dura 2h
  // e não há refresh (ADR 0007): antes desta correção, toda a tela mostrava
  // "não foi possível carregar", como se a API estivesse fora do ar.
  await page.route("http://localhost:5000/api/**", route => route.fulfill({
    status: 401,
    contentType: "application/json",
    body: JSON.stringify({ message: "Unauthorized" }),
  }));

  await page.goto("/products");
  await expect(page).toHaveURL(/\/login\?expired=1/);
  await expect(page.getByText("Sua sessão expirou. Entre novamente para continuar.")).toBeVisible();

  // A sessão local também precisa ter sido limpa: voltar a uma rota privada
  // não pode reabrir a tela com a sessão morta.
  await page.unroute("http://localhost:5000/api/**");
  const session = await page.request.get("/api/auth/session");
  expect((await session.json()) === null).toBe(true);
});

test("sair remove a sessão e volta a proteger as rotas", async ({ page }) => {
  await login(page, "User");
  // Leituras autenticadas não devem reemitir cookies: isso restaurava a sessão
  // quando um getSession/prefetch terminava durante o logout (ADR 0007).
  for (const path of ["/api/auth/session", "/categories"]) {
    const read = await page.request.get(path);
    expect(read.status()).toBe(200);
    expect(Boolean(read.headers()["set-cookie"])).toBe(false);
  }
  await page.getByRole("button", { name: "Sair", exact: true }).click();
  await expect(page).toHaveURL(/\/login(?:\?|$)/);
  const session = await page.request.get("/api/auth/session");
  // Booleano evita imprimir dados/tokens de sessão se houver uma regressão.
  expect((await session.json()) === null).toBe(true);
  await page.goto("/categories");
  await expect(page).toHaveURL(/\/login(?:\?|$)/);

  // A sessão SSO do Keycloak também precisa ter acabado. Antes do logout
  // integrado, o "Sair" limpava só a sessão do app: clicar em Entrar de novo
  // recebia um código na hora e voltava ao dashboard sem pedir credenciais.
  // Agora o Keycloak precisa apresentar o formulário de login.
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("textbox", { name: "Username or email" })).toBeVisible();
});

test("dashboard: filtros combinados e ordenação no desktop e mobile", async ({ page }) => {
  await login(page, "User");
  const table = page.getByRole("table", { name: "Produtos com estoque baixo" });
  const rows = table.locator("tbody tr");
  await expect(rows.first()).toBeVisible();
  const total = await rows.count();
  const stocks = () => rows.evaluateAll(items => items.map(row => Number.parseInt(row.lastElementChild!.textContent!, 10)));
  const initialStocks = await stocks();
  expect(initialStocks).toEqual([...initialStocks].sort((a, b) => a - b));
  await table.getByRole("button", { name: "Ordenar por estoque" }).click();
  expect(await stocks()).toEqual([...initialStocks].sort((a, b) => b - a));

  const firstCells = rows.first().getByRole("cell");
  const name = (await firstCells.nth(0).innerText()).trim();
  const category = (await firstCells.nth(1).innerText()).trim();
  await page.getByRole("combobox", { name: "Filtrar estoque baixo por categoria" }).click();
  await page.getByRole("option", { name: category, exact: true }).click();
  const search = page.getByRole("textbox", { name: "Buscar produtos com estoque baixo" });
  await search.fill(name);
  await expect(rows).toHaveCount(1);
  await expect(rows.first().getByRole("cell").nth(1)).toHaveText(category);
  await search.fill(`${name} inexistente`);
  await expect(page.getByText("Nenhum produto encontrado com esses filtros.")).toBeVisible();
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await expect(rows).toHaveCount(total);
  expect(await stocks()).toEqual([...initialStocks].sort((a, b) => b - a));

  // O seletor de ordenação exclusivo do mobile foi removido: era um segundo
  // controle para o que os cabeçalhos já faziam, numa lista curta por definição.
  // A ordenação continua disponível em 320px pelo próprio cabeçalho.
  await page.setViewportSize({ width: 320, height: 844 });
  await expect(page.getByRole("combobox", { name: "Ordenar estoque baixo" })).toHaveCount(0);
  await table.getByRole("button", { name: "Ordenar por estoque" }).click();
  expect(await stocks()).toEqual([...initialStocks].sort((a, b) => a - b));
  await expectNoPageOverflow(page);
});

test("Admin: CRUD, busca, estoque e dashboard refletem as alterações", async ({ page }) => {
  const suffix = randomUUID().slice(0, 8);
  const categoryName = `E2E categoria ${suffix}`;
  const productName = `E2E produto ${suffix}`;
  const renamedProduct = `${productName} editado`;
  const renamedCategory = `${categoryName} editada`;
  const apiURL = process.env.E2E_API_URL ?? "http://localhost:5000";
  let categoryId: string | undefined;
  let productId: string | undefined;

  await login(page, "Admin");
  // O endpoint público da sessão é o mesmo que o api-client usa. O token fica
  // somente em memória para limpar os IDs criados, inclusive se uma asserção falhar.
  const session = await (await page.request.get("/api/auth/session")).json();
  const headers = { Authorization: `Bearer ${session.accessToken}` };

  const saveResponse = (path: string, method: string) => page.waitForResponse(
    response => new URL(response.url()).pathname === path && response.request().method() === method,
  );
  const searchProduct = async () => {
    await page.getByRole("textbox", { name: "Buscar produtos por nome" }).fill(productName);
    await expect(page.getByRole("row").filter({ hasText: productName })).toHaveCount(1);
  };
  const confirmDelete = (name: string) => page.once("dialog", async dialog => {
    expect(dialog.type()).toBe("confirm");
    expect(dialog.message()).toContain(name);
    await dialog.accept();
  });

  try {
    await navigate(page, "Categorias");
    await page.getByRole("button", { name: "Nova categoria", exact: true }).click();
    let dialog = page.getByRole("dialog", { name: "Nova categoria", exact: true });
    await dialog.getByRole("textbox", { name: "Nome", exact: true }).fill(categoryName);
    await dialog.getByRole("textbox", { name: "Descrição" }).fill("Criada automaticamente pelo E2E");
    const categoryCreated = saveResponse("/api/categories", "POST");
    await dialog.getByRole("button", { name: "Salvar", exact: true }).click();
    const categoryResponse = await categoryCreated;
    expect(categoryResponse.status()).toBe(201);
    categoryId = (await categoryResponse.json()).id;
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("row").filter({ hasText: categoryName })).toHaveCount(1);

    await navigate(page, "Produtos");
    await page.getByRole("textbox", { name: "Buscar produtos por nome" }).fill(productName);
    await expect(page.getByText("Nenhum produto encontrado.", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Novo produto", exact: true }).click();
    dialog = page.getByRole("dialog", { name: "Novo produto", exact: true });
    await dialog.getByRole("textbox", { name: "Nome", exact: true }).fill(productName);
    await dialog.getByRole("spinbutton", { name: "Preço (R$)" }).fill("12.50");
    await dialog.getByRole("spinbutton", { name: "Estoque inicial" }).fill("2");
    await dialog.getByRole("combobox", { name: "Categoria", exact: true }).click();
    await page.getByRole("option", { name: categoryName, exact: true }).click();
    const productCreated = saveResponse("/api/products", "POST");
    await dialog.getByRole("button", { name: "Salvar", exact: true }).click();
    const productResponse = await productCreated;
    expect(productResponse.status()).toBe(201);
    productId = (await productResponse.json()).id;
    await expect(dialog).toHaveCount(0);
    await searchProduct();

    await navigate(page, "Dashboard");
    await expect(page.getByRole("row").filter({ hasText: productName })).toBeVisible();
    // A reposição saiu de Produtos e agora vive só na página de Estoque: lá o
    // trabalho é varrer o que está acabando, aqui é o catálogo. Manter os dois
    // caminhos dividia a responsabilidade e preservava a afordância escondida.
    await navigate(page, "Estoque");
    await page.getByRole("textbox", { name: "Buscar produtos no estoque" }).fill(productName);
    const stockRow = page.getByRole("row").filter({ hasText: productName });
    await expect(stockRow).toHaveCount(1);
    await stockRow.getByRole("button", { name: `Atualizar estoque de ${productName}` }).click();
    dialog = page.getByRole("dialog", { name: `Atualizar estoque — ${productName}` });
    await dialog.getByRole("spinbutton", { name: "Quantidade em estoque" }).fill("11");
    await dialog.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(stockRow.getByText("Regular", { exact: true })).toBeVisible();

    await navigate(page, "Dashboard");
    await expect(page.getByRole("row").filter({ hasText: productName })).toHaveCount(0);

    await navigate(page, "Produtos");
    await searchProduct();
    let row = page.getByRole("row").filter({ hasText: productName });
    await row.getByRole("button", { name: "Editar", exact: true }).click();
    dialog = page.getByRole("dialog", { name: "Editar produto", exact: true });
    await dialog.getByRole("textbox", { name: "Nome", exact: true }).fill(renamedProduct);
    await dialog.getByRole("spinbutton", { name: "Preço (R$)" }).fill("20");
    await dialog.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("cell", { name: renamedProduct, exact: true })).toBeVisible();

    await navigate(page, "Categorias");
    await page.getByRole("row").filter({ hasText: categoryName }).getByRole("button", { name: "Editar", exact: true }).click();
    dialog = page.getByRole("dialog", { name: "Editar categoria", exact: true });
    await dialog.getByRole("textbox", { name: "Nome", exact: true }).fill(renamedCategory);
    await dialog.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await navigate(page, "Produtos");
    await searchProduct();
    row = page.getByRole("row").filter({ hasText: renamedProduct });
    await expect(row.getByRole("cell", { name: renamedCategory, exact: true })).toBeVisible();

    confirmDelete(renamedProduct);
    await row.getByRole("button", { name: "Excluir", exact: true }).click();
    await expect(row).toHaveCount(0);
    await navigate(page, "Categorias");
    row = page.getByRole("row").filter({ hasText: renamedCategory });
    confirmDelete(renamedCategory);
    await row.getByRole("button", { name: "Excluir", exact: true }).click();
    await expect(row).toHaveCount(0);
  } finally {
    // Não apaga seed nem usa busca por nome: somente os IDs desta execução.
    for (const [resource, id] of [["products", productId], ["categories", categoryId]]) {
      if (id) {
        const response = await page.request.delete(`${apiURL}/api/${resource}/${id}`, { headers });
        expect([204, 404], `Limpeza de ${resource}/${id}`).toContain(response.status());
      }
    }
  }
});
