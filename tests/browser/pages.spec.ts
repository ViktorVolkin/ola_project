import {expect, test} from "@playwright/test";

const locales = [
  {locale: "en", lang: "en"},
  {locale: "ru", lang: "ru"},
  {locale: "sr", lang: "sr-Latn"},
] as const;

const routes = [
  "",
  "/about",
  "/bouquets",
  "/balloons",
  "/weddings-events",
  "/contact",
];

for (const {locale, lang} of locales) {
  for (const route of routes) {
    test(`${locale}${route || "/"} renders correctly`, async ({page}) => {
      const errors: string[] = [];

      page.on("pageerror", error => errors.push(error.message));

      const response = await page.goto(`/${locale}${route}`);

      expect(response?.status()).toBe(200);

      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.getByRole("banner")).toHaveCount(1);
      await expect(page.getByRole("main")).toHaveCount(1);
      await expect(page.getByRole("contentinfo")).toHaveCount(1);

      const heading = page.locator("main h1");

      await expect(heading).toHaveCount(1);
      await expect(heading).toBeVisible();
      await expect(heading).toHaveText(/\S/);

      await page.evaluate(() => document.fonts.ready);

      await expect.poll(() =>
        page.evaluate(() =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth + 1
        )
      ).toBe(true);

      expect(errors).toEqual([]);
    });
  }
}
