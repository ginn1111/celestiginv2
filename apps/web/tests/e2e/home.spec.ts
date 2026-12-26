import { expect, test } from "@playwright/test";

test("home page renders in Vietnamese by default", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Celestigin");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Celestigin",
  );
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(
    page.getByText("Gợi ý trang phục hợp với mùa màu cá nhân của bạn"),
  ).toBeVisible();
});

test("switching to English persists across reloads", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "English" }).click();

  const tagline = page.getByText("Outfit ideas for your personal color season");
  await expect(tagline).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");

  await page.reload();
  await expect(tagline).toBeVisible();
});
