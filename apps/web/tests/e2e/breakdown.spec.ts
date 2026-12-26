import { expect, test } from "@playwright/test";
import { SOFT_AUTUMN_ANSWERS, takeQuiz } from "./helpers";

// SOFT_AUTUMN_ANSWERS puts Value exactly on the cool/warm-style cut-off (0), so it is a close
// call; Undertone and Chroma are not (pinned on the API side in test_profiles_http.py).

test("the Breakdown shows three sliders, a close call and a '?' drawing", async ({
  page,
}) => {
  await takeQuiz(page, SOFT_AUTUMN_ANSWERS);

  for (const axis of ["undertone", "value", "chroma"]) {
    const slider = page.getByTestId(`slider-${axis}`);
    await expect(slider).toBeVisible();
    await expect(page.getByTestId(`reading-${axis}`)).not.toBeEmpty();
  }

  // The answers that moved Undertone.
  await expect(
    page.getByTestId("slider-undertone").getByRole("listitem"),
  ).toHaveCount(1);

  // Only Value is a close call, and it names the neighboring Season.
  await expect(page.getByTestId("close-call-value")).toContainText(
    "True Spring",
  );
  await expect(page.getByTestId("close-call-undertone")).toHaveCount(0);
  await expect(page.getByTestId("close-call-chroma")).toHaveCount(0);

  // "?" opens the drawings for both ends of the slider.
  await expect(page.getByTestId("help-panel-chroma")).toHaveCount(0);
  await page.getByTestId("help-chroma").click();
  const panel = page.getByTestId("help-panel-chroma");
  await expect(panel.locator("svg")).toHaveCount(2);
  await expect(panel).toContainText("Dịu");
  await expect(panel).toContainText("Rực");
});

test("Looks right closes the Breakdown, and it stays closed after a reload", async ({
  page,
}) => {
  await takeQuiz(page, SOFT_AUTUMN_ANSWERS);

  await page.getByRole("button", { name: "Trông hợp rồi" }).click();

  await expect(page.getByTestId("slider-undertone")).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId("season-name")).toBeVisible();
  await expect(page.getByTestId("slider-undertone")).toHaveCount(0);

  await page.getByRole("button", { name: "Xem lại cách tính" }).click();
  await expect(page.getByTestId("slider-undertone")).toBeVisible();
});
