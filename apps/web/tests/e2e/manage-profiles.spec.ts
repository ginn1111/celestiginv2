import { expect, test } from "@playwright/test";
import { SOFT_AUTUMN_ANSWERS, startQuiz, answerQuiz } from "./helpers";

const DEEP_WINTER_ANSWERS = {
  vein: "blue_purple",
  jewelry: "silver",
  sun: "tans",
  depth: "dark",
  contrast: "medium",
} as const;

test("switch, Override, nickname, delete the active profile, delete the last", async ({
  page,
}) => {
  const name = page.getByTestId("season-name");
  await startQuiz(page);
  await answerQuiz(page, SOFT_AUTUMN_ANSWERS);
  await page.getByRole("button", { name: "Xem mùa màu của tôi" }).click();
  await expect(name).toHaveText("Soft Autumn (Thu Dịu)");

  // A second quiz adds and activates a second profile.
  await page.getByRole("link", { name: "Làm lại 5 câu hỏi" }).click();
  await answerQuiz(page, DEEP_WINTER_ANSWERS);
  await page.getByRole("button", { name: "Xem mùa màu của tôi" }).click();
  await expect(name).toHaveText(/^Deep Winter/);

  // Switch back.
  await page.getByTestId("switch-soft_autumn").click();
  await expect(name).toHaveText("Soft Autumn (Thu Dịu)");

  // The result page offers both retakes.
  await expect(
    page.getByRole("link", { name: "Chụp lại ảnh selfie" }),
  ).toHaveAttribute("href", "/selfie");

  // The Override picker names Seasons like everywhere else (ADR 0002).
  await expect(
    page.getByTestId("override-select").locator("option", {
      hasText: "True Autumn (Thu Ấm)",
    }),
  ).toHaveCount(1);

  // Override to a Season without a profile: keeps the original Suggestion.
  await page.getByTestId("override-select").selectOption("true_autumn");
  await page.getByTestId("override-apply").click();
  await expect(name).toHaveText(/^True Autumn/);
  await expect(page.getByTestId("override-note")).toContainText(
    "Soft Autumn (Thu Dịu)",
  );

  // Override to an owned Season switches to it.
  await page.getByTestId("override-select").selectOption("deep_winter");
  await page.getByTestId("override-apply").click();
  await expect(name).toHaveText(/^Deep Winter/);

  // Nickname.
  await page.getByTestId("nickname-input").fill("Mẹ");
  await page.getByTestId("nickname-save").click();
  await expect(page.getByTestId("switch-deep_winter")).toContainText("Mẹ");

  // Delete the active profile: the other one takes over.
  await page.getByTestId("delete-profile").click();
  await page.getByTestId("delete-confirm").click();
  await expect(name).toHaveText(/^True Autumn/);

  // Delete the last one: back to the start screen.
  await page.getByTestId("delete-profile").click();
  await page.getByTestId("delete-confirm").click();
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("link", { name: "Trả lời 5 câu hỏi thay thế" }),
  ).toBeVisible();
});
