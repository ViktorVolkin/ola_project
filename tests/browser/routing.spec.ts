import {expect, test} from "@playwright/test";

test("root redirects to English", async ({request}) => {
  const response = await request.get("/", {maxRedirects: 0});

  expect(response.status()).toBe(308);
  expect(response.headers().location).toBe("/en");
});

for (const locale of ["en", "ru", "sr"]) {
  test(`${locale}: unknown route has functional recovery`, async ({page}) => {
    const response = await page.goto(`/${locale}/missing-browser-check`);

    expect(response?.status()).toBe(404);

    await expect(page.locator("main h1")).toBeVisible();
    await expect(page.locator("main h1")).toHaveText(/\S/);
    await expect(page.locator("html")).toHaveAttribute(
      "lang",
      locale === "sr" ? "sr-Latn" : locale
    );

    const home = page.locator(`main a[href="/${locale}"]`);

    await expect(home).toBeVisible();
    await home.click();

    await expect(page).toHaveURL(new RegExp(`/${locale}$`));
  });
}

test("unsupported language returns 404", async ({request}) => {
  const response = await request.get("/xx/missing", {maxRedirects: 0});

  expect(response.status()).toBe(404);
});
