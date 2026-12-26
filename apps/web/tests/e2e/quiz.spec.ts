import { expect, test } from "@playwright/test";
import {
  BRIGHT_WINTER_OR_LIGHT_SUMMER_ANSWERS,
  SOFT_AUTUMN_ANSWERS,
  startQuiz,
  takeQuiz,
} from "./helpers";

test("the start screen offers the Quiz and a disabled selfie", async ({
  page,
}) => {
  await page.goto("/");

  await expect(
    page.getByRole("link", { name: "Trả lời 5 câu hỏi thay thế" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Dùng ảnh selfie/ }),
  ).toBeDisabled();
});

test("quiz to result, and the same Season shows after a reload", async ({
  page,
}) => {
  await takeQuiz(page, SOFT_AUTUMN_ANSWERS);

  await expect(page).toHaveURL(/\/season$/);
  await expect(page.getByTestId("season-name")).toHaveText(
    "Soft Autumn (Thu Dịu)",
  );
  await expect(
    page.getByRole("heading", { name: "Bảng màu hợp với bạn" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Màu nên tránh" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Mua sắm theo màu của bạn/ }),
  ).toBeDisabled();

  await page.reload();
  await expect(page.getByTestId("season-name")).toHaveText(
    "Soft Autumn (Thu Dịu)",
  );

  // A returning visitor lands on their Active Profile.
  await page.goto("/");
  await expect(page).toHaveURL(/\/season$/);
  await expect(page.getByTestId("season-name")).toHaveText(
    "Soft Autumn (Thu Dịu)",
  );
});

test("the result page switches to English", async ({ page }) => {
  await takeQuiz(page, SOFT_AUTUMN_ANSWERS);
  await page.getByRole("button", { name: "English" }).click();

  await expect(page.getByTestId("season-name")).toHaveText("Soft Autumn");
  await expect(
    page.getByRole("heading", { name: "Your Palette" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Colors to avoid" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Shop your colors/ }),
  ).toBeDisabled();
});

test("the questions switch to English", async ({ page }) => {
  await startQuiz(page);
  await page.getByRole("button", { name: "English" }).click();

  await expect(
    page.getByText("What color are the veins on your wrist in daylight?"),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Show my season" }),
  ).toBeVisible();
});

test("a tie asks the user to pick, and the pick becomes the result", async ({
  page,
}) => {
  await takeQuiz(page, BRIGHT_WINTER_OR_LIGHT_SUMMER_ANSWERS);

  await expect(
    page.getByRole("heading", { name: "Hai mùa rất gần nhau" }),
  ).toBeVisible();
  await expect(page.getByTestId("pick-bright_winter")).toHaveText(
    "Bright Winter (Đông Rực Rỡ)",
  );

  // Nothing was saved: the start screen still shows.
  await page.goto("/");
  await expect(
    page.getByRole("link", { name: "Trả lời 5 câu hỏi thay thế" }),
  ).toBeVisible();

  await takeQuiz(page, BRIGHT_WINTER_OR_LIGHT_SUMMER_ANSWERS);
  await page.getByTestId("pick-light_summer").click();

  await expect(page).toHaveURL(/\/season$/);
  await expect(page.getByTestId("season-name")).toHaveText(/^Light Summer/);
});
