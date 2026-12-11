import {expect, test} from "@playwright/test";

test("catalog contains products with working images", async ({page}) => {
  const response = await page.goto("/en/catalog");

  expect(response?.status()).toBe(200);

  const card = page.getByTestId("catalog-card").first();

  await expect(card).toBeVisible();
  await expect(card.locator("h2")).toHaveText(/\S/);

  const image = card.locator("img").first();

  await image.scrollIntoViewIfNeeded();

  await expect.poll(() =>
    image.evaluate(node => {
      const img = node as HTMLImageElement;
      return img.complete &&
        img.naturalWidth > 0 &&
        img.naturalHeight > 0;
    })
  ).toBe(true);

  await expect(
    card.getByTestId("catalog-product-link")
  ).toBeVisible();
});

test("catalog product link opens product details", async ({page}) => {
  await page.goto("/en/catalog");

  const card = page.getByTestId("catalog-card").first();

  await expect(card).toBeVisible();

  const title = (await card.locator("h2").innerText()).trim();

  const link = card.getByTestId("catalog-product-link");

  const href = await link.getAttribute("href");

  expect(href).toMatch(/^\/en\/catalog\/[^/]+$/);

  await link.click();

  await expect.poll(() =>
    new URL(page.url()).pathname
  ).toBe(href);

  await expect(page.locator("main h1")).toHaveText(title);
});

test("catalog rejects an inverted price range", async ({page}) => {
  await page.goto("/en/catalog");

  await page.getByTestId("catalog-filter").click();

  const dialog = page.getByRole("dialog");

  await expect(dialog).toBeVisible();

  await dialog.getByTestId("catalog-price-from").fill("200");
  await dialog.getByTestId("catalog-price-to").fill("100");

  await dialog.getByTestId("catalog-filter-apply").click();

  const error = dialog.getByTestId("catalog-price-error");

  await expect(error).toBeVisible();
  await expect(error).toHaveText(/\S/);
  await expect(error).toHaveAttribute("role", "alert");

  await expect(
    dialog.getByTestId("catalog-price-from")
  ).toHaveAttribute("aria-invalid", "true");

  await expect(
    dialog.getByTestId("catalog-price-to")
  ).toHaveAttribute("aria-invalid", "true");

  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/\/en\/catalog$/);
});
