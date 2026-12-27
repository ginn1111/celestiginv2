import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

// Synthetic faces drawn by fixtures/make_faces.py: no real person, no AI model.
const fixture = (name: string) => path.join(__dirname, "fixtures", name);

async function takeSelfie(page: Page, file: string) {
  await page.goto("/selfie");
  await page.getByRole("button", { name: "Đồng ý và tiếp tục" }).click();
  await page.getByTestId("selfie-upload").setInputFiles(fixture(file));
  // Skin alone can sit between two Seasons: the user picks one, as the app asks.
  const tied = page.locator('[data-testid^="pick-"]').first();
  await expect(tied.or(page.getByTestId("season-name"))).toBeVisible();
  if (await tied.isVisible()) await tied.click();
  await expect(page).toHaveURL(/\/season$/);
  await expect(page.getByTestId("selfie-extras")).toBeVisible();
}

test("right after a selfie: the photo with dots, the swatches and the gold/silver choice", async ({
  page,
}) => {
  await takeSelfie(page, "face-good.png");

  await expect(page.getByTestId("selfie-photo").locator("img")).toBeVisible();
  for (const feature of ["skin", "hair", "eyes"]) {
    await expect(page.getByTestId(`dot-${feature}`)).toBeVisible();
    await expect(page.getByTestId(`swatch-${feature}`)).toBeVisible();
  }
  await expect(page.getByTestId("skipped-hair")).toHaveCount(0);

  const name = await page.getByTestId("season-name").textContent();
  await page.getByTestId("metal-gold").click();
  await expect(page.getByTestId("metal-gold")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByTestId("metal-note")).toBeVisible();
  // The answer never changes the Season.
  await expect(page.getByTestId("season-name")).toHaveText(name ?? "");
});

test("a gold or silver answer against the detected Undertone adds a close-call line", async ({
  page,
}) => {
  await takeSelfie(page, "face-good.png");
  const closeCall = page.getByTestId("close-call-undertone");

  await page.getByTestId("metal-silver").click();
  await expect(page.getByTestId("metal-silver")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const silverDisagrees = await closeCall.isVisible();
  await page.getByTestId("metal-gold").click();
  await expect(page.getByTestId("metal-gold")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const goldDisagrees = await closeCall.isVisible();

  // The two answers are opposites, so one of them contradicts the detected Undertone.
  expect(silverDisagrees || goldDisagrees).toBe(true);
});

test("after a reload the photo is gone and the swatches and the answer remain", async ({
  page,
}) => {
  await takeSelfie(page, "face-good.png");
  await page.getByTestId("metal-silver").click();
  await expect(page.getByTestId("metal-silver")).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.reload();

  await expect(page.getByTestId("swatch-skin")).toBeVisible();
  await expect(page.getByTestId("swatch-hair")).toBeVisible();
  await expect(page.getByTestId("selfie-photo")).toHaveCount(0);
  await expect(page.getByTestId("metal-silver")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("dyed hair is skipped, and 'It's natural, use it' re-scores with it", async ({
  page,
}) => {
  await takeSelfie(page, "face-dyed-hair.png");

  await expect(page.getByTestId("skipped-hair")).toContainText(
    "Chúng tôi bỏ qua màu tóc vì có vẻ là tóc nhuộm.",
  );
  await expect(page.getByTestId("swatch-hair")).toHaveCount(0);
  await expect(page.getByTestId("swatch-skin")).toBeVisible();

  await page.getByTestId("include-hair").click();
  const tied = page.locator('[data-testid^="pick-"]').first();
  if (await tied.isVisible({ timeout: 2000 }).catch(() => false))
    await tied.click();

  await expect(page.getByTestId("skipped-hair")).toHaveCount(0);
  await expect(page.getByTestId("swatch-hair")).toBeVisible();

  // The choice survives a reload.
  await page.reload();
  await expect(page.getByTestId("swatch-hair")).toBeVisible();
  await expect(page.getByTestId("skipped-hair")).toHaveCount(0);
});

test("no image leaves the phone for the extras either", async ({ page }) => {
  const bodies: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname.startsWith("/api/") && r.postData())
      bodies.push(r.postData() ?? "");
  });
  await takeSelfie(page, "face-dyed-hair.png");
  await page.getByTestId("include-hair").click();
  await expect(page.getByTestId("swatch-hair")).toBeVisible();

  for (const body of bodies) {
    expect(body.length).toBeLessThan(500);
    expect(body).not.toMatch(/data:image|base64|blob:|PNG/);
  }
});
