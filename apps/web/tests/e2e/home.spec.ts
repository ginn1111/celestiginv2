import { expect, test } from "@playwright/test";

test("home page renders", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Celestigin");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Celestigin",
  );
});
