import { expect, test, type Page } from "@playwright/test";

// Runs in the `chromium-camera` project: Chromium's fake camera shows a test pattern with no
// face, so a captured frame must reach on-device analysis and come back as "no face".

async function openTips(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Dùng ảnh selfie" }).click();
  await page.getByRole("button", { name: "Đồng ý và tiếp tục" }).click();
  await expect(
    page.getByRole("heading", { name: "Mẹo chụp ảnh" }),
  ).toBeVisible();
}

test("Take a photo opens a live camera, and the shot is analyzed on the device", async ({
  page,
}) => {
  const posts: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().endsWith("/api/profiles/selfie"))
      posts.push(r.url());
  });
  await openTips(page);

  await page.getByTestId("selfie-camera").click();
  const preview = page.getByTestId("selfie-preview");
  await expect(preview).toBeVisible();
  await expect
    .poll(() => preview.evaluate((v: HTMLVideoElement) => v.videoWidth))
    .toBeGreaterThan(0);

  await page.getByTestId("selfie-shutter").click();

  await expect(page.getByTestId("selfie-reject")).toContainText(
    "Không thấy khuôn mặt",
  );
  expect(posts).toEqual([]);
  // The camera is released once the shot is taken.
  await expect(preview).toHaveCount(0);
});

test("a blocked camera falls back to the gallery with a reason", async ({
  page,
}) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException("denied", "NotAllowedError"));
  });
  await openTips(page);

  await page.getByTestId("selfie-camera").click();

  await expect(page.getByTestId("selfie-camera-blocked")).toBeVisible();
  await expect(page.getByTestId("selfie-upload")).toBeAttached();
  // "Take a photo" now opens the phone's own camera app through the file input.
  await expect(page.getByTestId("selfie-camera")).toHaveAttribute(
    "capture",
    "user",
  );
});
