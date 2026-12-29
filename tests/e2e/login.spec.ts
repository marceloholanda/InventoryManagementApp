import { expect, test } from "@playwright/test";

test("protege o inventário e permite conferir a senha", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Inventário BNB" }),
  ).toBeVisible();
  await expect(page.getByLabel("E-mail")).toBeVisible();
  const senha = page.getByLabel("Senha", { exact: true });
  await expect(senha).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Mostrar senha" }).click();
  await expect(senha).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Ocultar senha" }).click();
  await expect(senha).toHaveAttribute("type", "password");
  await expect(
    page.getByRole("heading", { name: "Visão geral do estoque" }),
  ).toHaveCount(0);
});

test("exige a senha atual e a confirmação antes da troca", async ({ page }) => {
  const requisicoes: string[] = [];
  await page.route("https://*.supabase.co/**", (rota) => {
    requisicoes.push(new URL(rota.request().url()).pathname);
    return rota.fulfill({
      status: 400,
      json: {
        code: 400,
        error_code: "invalid_credentials",
        msg: "Invalid login credentials",
      },
    });
  });
  await page.goto("/#alterar-senha");
  await expect(
    page.getByRole("button", { name: "Entrar", exact: true }),
  ).toBeAttached();
  test.skip(
    await page
      .getByRole("button", { name: "Entrar", exact: true })
      .isDisabled(),
    "Requer a configuração pública do Supabase.",
  );
  const dialogo = page.getByRole("dialog", { name: "Alterar senha" });
  const salvar = dialogo.getByRole("button", { name: "Salvar senha" });
  const atual = dialogo.getByLabel("Senha atual", { exact: true });
  const nova = dialogo.getByLabel("Nova senha", { exact: true });
  const confirmar = dialogo.getByLabel("Confirmar nova senha", { exact: true });
  await dialogo.getByLabel("E-mail").fill("teste@example.invalid");
  await expect(atual).toHaveAttribute("autocomplete", "current-password");
  await expect(nova).toHaveAttribute("autocomplete", "new-password");
  await expect(confirmar).toHaveAttribute("type", "password");
  await atual.fill("exemplo-atual");
  await nova.fill("curta");
  await confirmar.fill("curta");
  await salvar.click();
  await expect(dialogo.getByRole("alert")).toContainText("8 caracteres");
  await nova.fill("exemplo-atual");
  await salvar.click();
  await expect(dialogo.getByRole("alert")).toContainText("não coincidem");
  await confirmar.fill("exemplo-atual");
  await salvar.click();
  await expect(dialogo.getByRole("alert")).toContainText("diferente");
  expect(requisicoes).toEqual([]);
  await nova.fill("exemplo-nova");
  await confirmar.fill("exemplo-nova");
  await salvar.click();
  await expect(dialogo.getByRole("alert")).toContainText("incorretos");
  expect(requisicoes).toEqual(["/auth/v1/token"]);
  await dialogo.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialogo).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("button", { name: "Alterar senha" }).click();
  await expect(atual).toHaveValue("");
  await expect(nova).toHaveValue("");
});
