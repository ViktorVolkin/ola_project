import {expect, test} from "@playwright/test";

test("navigation opens the requested page", async ({page}, info) => {
  await page.goto("/en");

  if (info.project.name === "mobile") {
    await page.getByRole("button", {
      name: "Open navigation",
      exact: true,
    }).click();

    const dialog = page.getByRole("dialog", {
      name: "Main navigation",
    });

    await expect(dialog).toBeVisible();

    await dialog.getByRole("link", {
      name: "About",
      exact: true,
    }).click();

    await expect(dialog).toBeHidden();
  } else {
    await page.getByRole("navigation", {
      name: "Main navigation",
    }).getByRole("link", {
      name: "About",
      exact: true,
    }).click();
  }

  await expect(page).toHaveURL(/\/en\/about$/);
  await expect(page.locator("main h1")).toBeVisible();
});

test("language switch preserves the current route", async ({page}, info) => {
  await page.goto("/en/about");

  let container = page.getByRole("banner");

  if (info.project.name === "mobile") {
    await page.getByRole("button", {
      name: "Open navigation",
      exact: true,
    }).click();

    container = page.getByRole("dialog", {
      name: "Main navigation",
    });
  }

  await container.getByRole("button", {
    name: /^Language/,
  }).click();

  await container.getByRole("link", {
    name: "Srpski",
    exact: true,
  }).click();

  await expect(page).toHaveURL(/\/sr\/about$/);
  await expect(page.locator("html")).toHaveAttribute(
    "lang",
    "sr-Latn",
  );
});
