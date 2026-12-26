import path from "node:path";
import { expect, test, type Page, type Request } from "@playwright/test";

// Synthetic faces drawn by fixtures/make_faces.py: no real person, no AI model.
const fixture = (name: string) => path.join(__dirname, "fixtures", name);

async function openSelfie(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Dùng ảnh selfie" }).click();
  await expect(page).toHaveURL(/\/selfie$/);
}

async function agree(page: Page) {
  await expect(page.getByTestId("selfie-consent")).toHaveText(
    "Chúng tôi chỉ lưu 3 chấm màu từ ảnh của bạn, không bao giờ lưu ảnh.",
  );
  await page.getByRole("button", { name: "Đồng ý và tiếp tục" }).click();
}

function trackApiRequests(page: Page): Request[] {
  const requests: Request[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname.startsWith("/api/")) requests.push(r);
  });
  return requests;
}

test("consent, selfie, result: only a Color Sample reaches the API", async ({
  page,
}) => {
  const requests = trackApiRequests(page);
  await openSelfie(page);
  await agree(page);
  await expect(
    page.getByRole("heading", { name: "Mẹo chụp ảnh" }),
  ).toBeVisible();

  const started = Date.now();
  await page
    .getByTestId("selfie-upload")
    .setInputFiles(fixture("face-good.png"));
  await expect(page).toHaveURL(/\/season$/);
  await expect(page.getByTestId("season-name")).toBeVisible();
  test.info().annotations.push({
    type: "desktop-time-to-result-ms",
    description: String(Date.now() - started),
  });

  // No image data in any /api request: every body is tiny JSON and every content type is JSON.
  for (const request of requests) {
    expect(request.headers()["content-type"] ?? "application/json").not.toMatch(
      /image|multipart|octet-stream/,
    );
    const body = request.postData();
    if (body === null) continue;
    expect(body.length).toBeLessThan(500);
    const json = JSON.parse(body) as Record<string, unknown>;
    expect(
      Object.keys(json).every((k) =>
        ["skin", "hair", "eyes", "include"].includes(k),
      ),
    ).toBe(true);
    expect(body).not.toMatch(/data:image|base64|PNG/);
  }
  const selfieCall = requests.find(
    (r) => r.method() === "POST" && r.url().endsWith("/api/profiles/selfie"),
  );
  expect(selfieCall).toBeDefined();
});

test("the face finder downloads compressed and stays under 5 MB", async ({
  page,
}) => {
  await openSelfie(page);
  await agree(page);
  await page
    .getByTestId("selfie-upload")
    .setInputFiles(fixture("face-good.png"));
  await expect(page).toHaveURL(/\/season$/);

  const files = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .filter((e) => new URL(e.name).pathname.startsWith("/face-finder/"))
      .map((e) => {
        const r = e as PerformanceResourceTiming;
        return {
          file: new URL(r.name).pathname,
          bytes: r.encodedBodySize,
          raw: r.decodedBodySize,
        };
      }),
  );
  const wasm = files.find((f) => f.file.endsWith(".wasm"));
  expect(wasm).toBeDefined();
  // The WASM must travel compressed (gzip from `next start`, gzip/brotli/zstd from Cloudflare).
  expect(wasm!.bytes).toBeLessThan(wasm!.raw / 2);
  const total = files.reduce((sum, f) => sum + f.bytes, 0);
  test.info().annotations.push({
    type: "face-finder-transfer-bytes",
    description: `${total} (${files.map((f) => `${f.file}: ${f.bytes}/${f.raw}`).join(", ")})`,
  });
  expect(total).toBeLessThan(5 * 1024 * 1024);
});

test("consent is remembered", async ({ page }) => {
  await openSelfie(page);
  await agree(page);
  await expect(page.getByTestId("selfie-upload")).toBeAttached();

  await page.goto("/selfie");

  await expect(page.getByTestId("selfie-upload")).toBeAttached();
  await expect(page.getByTestId("selfie-consent")).toHaveCount(0);
});

const REJECTS = [
  ["face-dark.png", "Ảnh quá tối"],
  ["face-cast.png", "Ảnh bị ám màu"],
  ["face-filtered.png", "bộ lọc làm đẹp"],
  ["no-face.png", "Không thấy khuôn mặt"],
  ["two-faces.png", "nhiều hơn một khuôn mặt"],
] as const;

for (const [file, tip] of REJECTS) {
  test(`${file} is rejected with a retake tip`, async ({ page }) => {
    const requests = trackApiRequests(page);
    await openSelfie(page);
    await agree(page);

    await page.getByTestId("selfie-upload").setInputFiles(fixture(file));

    await expect(page.getByTestId("selfie-reject")).toContainText(tip);
    await expect(page).toHaveURL(/\/selfie$/);
    expect(
      requests.some(
        (r) =>
          r.method() === "POST" && r.url().endsWith("/api/profiles/selfie"),
      ),
    ).toBe(false);
    // Retake offered.
    await expect(page.getByTestId("selfie-camera")).toBeAttached();
  });
}

test("a face finder that cannot load sends the user to the Quiz", async ({
  page,
}) => {
  await page.route("**/face-finder/*.wasm", (route) => route.abort());
  await openSelfie(page);

  await expect(page).toHaveURL(/\/quiz\?reason=selfie_unavailable$/);
  await expect(page.getByRole("note")).toContainText(
    "chưa hỗ trợ phân tích ảnh",
  );
  await expect(page.getByTestId("quiz-vein-green")).toBeVisible();
});

test("nothing of the face finder downloads before the selfie is tapped", async ({
  page,
}) => {
  const urls: string[] = [];
  page.on("request", (r) => urls.push(r.url()));
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Dùng ảnh selfie" }),
  ).toBeVisible();
  expect(urls.filter((u) => u.includes("face-finder"))).toEqual([]);

  await page.getByRole("button", { name: "Dùng ảnh selfie" }).click();
  await expect.poll(() => urls.some((u) => u.endsWith(".wasm"))).toBe(true);
});
