import {expect, test} from "@playwright/test";

for (const route of [
  "/en",
  "/en/about",
  "/en/bouquets",
  "/en/balloons",
  "/en/weddings-events",
]) {
  test(`${route}: visible content images load`, async ({page}) => {
    await page.goto(route);

    const images = page.locator("main img");
    const count = await images.count();

    expect(count).toBeGreaterThan(0);

    let checked = 0;

    for (let index = 0; index < count; index++) {
      const image = images.nth(index);

      if (!(await image.isVisible())) continue;

      await image.scrollIntoViewIfNeeded();

      await expect.poll(
        () => image.evaluate(node => {
          const img = node as HTMLImageElement;
          return img.complete &&
            img.naturalWidth > 0 &&
            img.naturalHeight > 0;
        }),
        {
          timeout: 10_000,
          message: `${route}: image ${index} failed to load`,
        },
      ).toBe(true);

      checked++;
    }

    expect(checked).toBeGreaterThan(0);
  });
}
