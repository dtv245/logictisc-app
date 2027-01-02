import { expect, test } from "@playwright/test";

for (const width of [320, 390, 768, 1440, 1920]) {
  test(`customer landing works offline at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    let runtimeRequests = 0;
    page.on("request", request => {
      const path = new URL(request.url()).pathname;
      if (path === "/runtime-config.json" || path.startsWith("/api/")) runtimeRequests += 1;
    });
    await page.route("http://127.0.0.1:4173/api/**", route => route.abort("connectionrefused"));
    await page.goto("/customer");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: /Container/i })).toBeVisible();
    expect(runtimeRequests).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await expect.poll(async () =>
      page.locator("img").evaluateAll(images =>
        images
          .filter(image => !(image as HTMLImageElement).complete || (image as HTMLImageElement).naturalWidth === 0)
          .map(image => image.getAttribute("src")),
      ),
    ).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath(`customer-${width}.png`), fullPage: true });
  });
}
