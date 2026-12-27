import { expect, test } from "@playwright/test";
import { SOFT_AUTUMN_ANSWERS, takeQuiz } from "./helpers";

// Reduced motion shows the gauges and result immediately.
test.use({ reducedMotion: "reduce" });

test("Looks right plays the Season reveal, then returns to the same Active Profile", async ({
  page,
}) => {
  await takeQuiz(page, SOFT_AUTUMN_ANSWERS);
  await expect(page.getByTestId("season-name")).toBeVisible();
  // The helpers drive the Vietnamese UI; switch to English for the assertions below.
  await page.evaluate(() => localStorage.setItem("language", "en"));
  await page.reload();

  const resultName = page.getByTestId("season-name");
  await expect(resultName).toHaveText("Soft Autumn");
  // Nothing plays on page load.
  await expect(page.getByTestId("season-reveal")).toHaveCount(0);

  await page.getByRole("button", { name: "Looks right" }).click();

  const reveal = page.getByTestId("season-reveal");
  await expect(reveal.getByTestId("reveal-name")).toHaveText("Soft Autumn");
  await expect(reveal.getByText("Season identified")).toBeVisible();
  await expect(reveal.getByRole("listitem")).toHaveCount(3);
  for (const trait of ["Undertone", "Value", "Chroma"]) {
    await expect(reveal.getByText(trait, { exact: true })).toBeVisible();
  }
  await expect(reveal.locator("canvas")).toHaveCount(0);

  await reveal.getByRole("button", { name: "Skip" }).click();

  await expect(reveal).toHaveCount(0);
  await expect(resultName).toHaveText("Soft Autumn");
});
