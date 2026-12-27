import { expect, test } from "@playwright/test";
import { SOFT_AUTUMN_ANSWERS, takeQuiz } from "./helpers";

// Reduced motion shows the final card at once, so the test does not wait on the reel.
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
  await expect(reveal.getByTestId("reveal-active")).toHaveText(/active/i);

  await reveal.getByRole("button", { name: "Skip" }).click();

  await expect(reveal).toHaveCount(0);
  await expect(resultName).toHaveText("Soft Autumn");
});
