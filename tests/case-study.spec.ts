import { test, expect } from "@playwright/test";

const PAGE = "work/youtube-script-engine";

test("a case study shows how it works, the decisions, the results and the limits", async ({ page }) => {
  await page.goto(`/en/${PAGE}`);
  for (const name of ["How it works", "Key decisions", "Results", "Limits"]) {
    await expect(page.getByRole("heading", { level: 2, name, exact: true })).toBeVisible();
  }
  // One setup is marked as the one in use, and it is the best-scoring row.
  const rows = page.getByRole("table").locator("tbody tr");
  await expect(rows.filter({ hasText: "In use" })).toHaveCount(1);
  await expect(rows.first()).toContainText("In use");
});

test("the section labels are translated", async ({ page }) => {
  await page.goto(`/fa/${PAGE}`);
  await expect(page.getByRole("heading", { level: 2, name: "نحوهٔ کار" })).toBeVisible();
});

for (const width of [320, 375, 414, 768]) {
  test(`no horizontal scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`/en/${PAGE}`);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
