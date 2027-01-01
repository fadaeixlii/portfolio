import { test, expect } from "@playwright/test";

/**
 * What the server sends has to be readable before any script runs. The scroll
 * reveal used to ship every section at opacity 0 and wait for the animation
 * chunk, so on a slow line a visitor looked at an empty page.
 */
test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  for (const route of ["/skills", "/skills/launch-films", "/skills/boss-fight", "/skills/video-styles", "/work", "/stack", "/experience"]) {
    test(`${route} is all there`, async ({ page }) => {
      await page.goto(`/en${route}`);
      await expect(page.locator("main h1")).toBeVisible();
      expect(await page.locator("main [style*='opacity:0'], main [style*='opacity: 0']").count()).toBe(0);
    });
  }
});

test("a section below the fold still arrives with a fade, once", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await page.goto("/en/skills");
  await page.waitForLoadState("networkidle");
  const last = page.locator("main a[href^='/en/skills/']").filter({ has: page.locator("h2") }).last();
  const running = () => last.evaluate((el) => el.parentElement!.getAnimations().length);
  expect(await running()).toBe(0);
  await last.scrollIntoViewIfNeeded();
  await expect.poll(running, { intervals: [20] }).toBe(1);
  await expect.poll(running).toBe(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await last.scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  expect(await running()).toBe(0);
});

test("card images hold their place with a skeleton, first row first", async ({ page }) => {
  await page.goto("/en/skills");
  const covers = page.locator("main a h2").locator("xpath=ancestor::a//img");
  await expect(covers).toHaveCount(6);
  for (let i = 0; i < 6; i++) {
    await expect(covers.nth(i)).toHaveClass(/skeleton/);
    await expect(covers.nth(i)).toHaveAttribute("loading", i < 3 ? "eager" : "lazy");
  }
});
