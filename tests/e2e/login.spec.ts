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
