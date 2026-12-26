import { expect, type Page } from "@playwright/test";

export type QuizAnswerSet = {
  vein: "blue_purple" | "green" | "mixed";
  jewelry: "silver" | "gold" | "both";
  sun: "burns" | "burns_then_tans" | "tans";
  depth: "light" | "medium" | "dark";
  contrast: "low" | "medium" | "high";
};

// Pinned on the API side (tests/profile/test_effective_profile.py): scores soft_autumn.
export const SOFT_AUTUMN_ANSWERS: QuizAnswerSet = {
  vein: "green",
  jewelry: "both",
  sun: "burns_then_tans",
  depth: "medium",
  contrast: "low",
};

// Pinned on the API side: bright_winter and light_summer are too close to call.
export const BRIGHT_WINTER_OR_LIGHT_SUMMER_ANSWERS: QuizAnswerSet = {
  vein: "blue_purple",
  jewelry: "silver",
  sun: "burns",
  depth: "light",
  contrast: "high",
};

/** Open the Quiz from the start screen. */
export async function startQuiz(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: "Trả lời 5 câu hỏi thay thế" }).click();
  await expect(page).toHaveURL(/\/quiz$/);
}

/** Pick one option per question. Radios carry `quiz-<question>-<answer>` test ids, so this
 * works in either language. */
export async function answerQuiz(page: Page, answers: QuizAnswerSet) {
  for (const [question, answer] of Object.entries(answers)) {
    await page.getByTestId(`quiz-${question}-${answer}`).check();
  }
}

/** Start the Quiz, answer it and submit. */
export async function takeQuiz(page: Page, answers: QuizAnswerSet) {
  await startQuiz(page);
  await answerQuiz(page, answers);
  await page.getByRole("button", { name: "Xem mùa màu của tôi" }).click();
}
