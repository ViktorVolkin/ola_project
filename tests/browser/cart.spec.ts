import {expect, test} from "@playwright/test";

test("empty cart opens and closes", async ({page}) => {
  await page.goto("/en");

  const trigger = page.getByTestId("cart-trigger");

  await expect(page.getByTestId("cart-count")).toHaveText("0");

  await trigger.click();

  const dialog = page.getByRole("dialog");

  await expect(dialog).toBeVisible();
  await expect(dialog.getByTestId("cart-item")).toHaveCount(0);

  await page.keyboard.press("Escape");

  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("cart supports addition and persistence", async ({page}) => {
  await page.goto("/en/catalog");

  const card = page.getByTestId("catalog-card").first();

  await expect(card).toBeVisible();

  const title = (await card.locator("h2").innerText()).trim();

  const add = card.getByTestId("cart-add");

  await expect(add).toBeEnabled();
  await add.click();

  const count = page.getByTestId("cart-count");

  await expect(count).toHaveText("1");

  await add.click();

  await expect(count).toHaveText("2");

  await page.reload();

  await expect(count).toHaveText("2");

  await page.getByTestId("cart-trigger").click();

  const dialog = page.getByRole("dialog");

  await expect(dialog).toBeVisible();

  const item = dialog.getByTestId("cart-item");

  await expect(item).toHaveCount(1);
  await expect(item).toContainText(title);
});
