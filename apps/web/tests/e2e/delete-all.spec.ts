import path from "node:path";
import { expect, test } from "@playwright/test";
import { SOFT_AUTUMN_ANSWERS, takeQuiz } from "./helpers";

test("delete all my data: back to a first-time visitor who must consent again", async ({
  page,
}) => {
  await takeQuiz(page, SOFT_AUTUMN_ANSWERS);
  await expect(page).toHaveURL(/\/season$/);

  // Selfie with consent.
  await page.goto("/selfie");
  await page.getByRole("button", { name: "Đồng ý và tiếp tục" }).click();
  await page
    .getByTestId("selfie-upload")
    .setInputFiles(path.join(__dirname, "fixtures", "face-good.png"));
  await expect(page).toHaveURL(/\/season$/);

  // Settings is reachable from the result page; deleting needs a confirm step.
  await page.getByRole("link", { name: "Cài đặt" }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await page.getByTestId("delete-all").click();
  await page.getByRole("button", { name: "Hủy" }).click();
  await expect(page.getByTestId("delete-all")).toBeVisible();
  await page.getByTestId("delete-all").click();
  await page.getByTestId("delete-all-confirm").click();

  // Start screen, no redirect to a result.
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("button", { name: "Dùng ảnh selfie" }),
  ).toBeVisible();
  await page.goto("/season");
  await expect(page.getByTestId("season-name")).toHaveCount(0);

  // The selfie asks for consent again.
  await page.goto("/");
  await page.getByRole("button", { name: "Dùng ảnh selfie" }).click();
  await expect(page.getByTestId("selfie-consent")).toBeVisible();
  await expect(page.getByTestId("selfie-upload")).toHaveCount(0);
});

test("Settings is reachable from the start screen", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Cài đặt" }).click();
  await expect(page).toHaveURL(/\/settings$/);
});
