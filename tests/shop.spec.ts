import { test, expect } from "@playwright/test";

// The before/after slider on /skills/lights-on. The screenshots are
// left-to-right pages, so old sits left of new in every locale; a label that
// resolves its logical inset against its own (Farsi) direction swaps sides.
const LABELS = {
  en: ["Old site", "New site"],
  fa: ["سایت قدیمی", "سایت تازه"],
} as const;

for (const [locale, [old, fresh]] of Object.entries(LABELS)) {
  test(`${locale}: old site left of new, and the line follows the keys`, async ({ page }) => {
    await page.goto(`/${locale}/skills/lights-on`);
    const frame = page.locator("figure").first();

    const oldBox = await frame.getByText(old, { exact: true }).boundingBox();
    const newBox = await frame.getByText(fresh, { exact: true }).boundingBox();
    expect(oldBox!.x).toBeLessThan(newBox!.x);

    const knob = frame.locator(".bg-signal-fill");
    const start = (await knob.boundingBox())!.x;
    await frame.getByRole("slider").focus();
    for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowRight");
    expect((await knob.boundingBox())!.x).toBeGreaterThan(start + 10);
  });
}

// /skills/trail-reel: three phone videos per look, and the look switch (two
// native radios, CSS :has()) swaps the whole row. The hidden row is
// display:none, so only one look's videos are ever visible.
const TRAIL = {
  en: { ink: "Ink", checkout: "Show payment details" },
  fa: { ink: "جوهر", checkout: "نمایش جزئیات پرداخت" },
} as const;

for (const [locale, { ink, checkout }] of Object.entries(TRAIL)) {
  test(`${locale}: trail reel shows one look's three videos, the switch swaps them`, async ({ page }) => {
    await page.goto(`/${locale}/skills/trail-reel`);
    const videos = page.locator("main video:visible");

    await expect(videos).toHaveCount(3);
    for (const video of await videos.all()) await expect(video).toHaveAttribute("src", /-atlas\.mp4$/);

    // The radio itself is sr-only; a reader clicks its label.
    await page.locator("label", { hasText: ink }).click();
    await expect(page.getByRole("radio", { name: ink })).toBeChecked();
    await expect(videos).toHaveCount(3);
    for (const video of await videos.all()) await expect(video).toHaveAttribute("src", /-ink\.mp4$/);

    await expect(page.locator("#buy").getByRole("button", { name: checkout })).toBeVisible();
  });
}

// /skills/one-folder-studio: the test run's reel and the promo reel, and the checkout.
for (const [locale, { checkout }] of Object.entries(TRAIL)) {
  test(`${locale}: one folder studio shows its two reels and the checkout`, async ({ page }) => {
    await page.goto(`/${locale}/skills/one-folder-studio`);
    const videos = page.locator("main video:visible");
    await expect(videos).toHaveCount(2);
    await expect(videos.first()).toHaveAttribute("src", /\/one-folder-studio\/coffee\.mp4$/);
    await expect(page.locator("#buy").getByRole("button", { name: checkout })).toBeVisible();
  });
}

// /skills/first-skim: the reel, the before/after slider over the real run's pages, plain AI's five lines, the checkout.
for (const [locale, { checkout }] of Object.entries(TRAIL)) {
  test(`${locale}: first skim shows its reel, the before/after and the checkout`, async ({ page }) => {
    await page.goto(`/${locale}/skills/first-skim`);
    await expect(page.locator("main video:visible")).toHaveAttribute("src", /\/first-skim\/reel\.mp4$/);
    await expect(page.locator("main").getByRole("slider")).toBeVisible();
    await expect(page.locator("#plain tbody tr")).toHaveCount(5);
    await expect(page.locator("#buy").getByRole("button", { name: checkout })).toBeVisible();
  });
}

// /skills/motion-tips: the first free product. The PDF comes by email only: an
// email form at the top and the bottom, the notice beside each button links the
// privacy page, no download link, no public copy of the file, no checkout.
const FREE = {
  en: { email: "Your email", send: "Email me the PDF", privacy: "privacy policy" },
  fa: { email: "ایمیل شما", send: "PDF را برایم ایمیل کن", privacy: "سیاست حریم خصوصی" },
} as const;

for (const [locale, { email, send, privacy }] of Object.entries(FREE)) {
  test(`${locale}: motion tips asks for an email, with no download link and no checkout`, async ({ page, request }) => {
    await page.goto(`/${locale}/skills/motion-tips`);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      // The notice is the button's description, so a screen reader hears it on the button.
      await expect(form.getByRole("button", { name: send })).toHaveAccessibleDescription(new RegExp(privacy));
      await expect(form.getByRole("link", { name: privacy })).toHaveAttribute("href", `/${locale}/privacy`);
    }
    await expect(page.locator('main a[download], main a[href$=".pdf"]')).toHaveCount(0);
    await expect(page.locator("main img")).toHaveCount(3);
    // No checkout: its network and token pickers are radio inputs.
    await expect(page.locator("#buy")).toHaveCount(0);
    await expect(page.locator("main input[type=radio]")).toHaveCount(0);

    expect((await request.get("/shop/motion-tips/4-motion-tips.pdf")).status()).toBe(404);
  });
}

// The form's states, on a mocked route (no database, no email): a bad address
// never leaves the page, a server error keeps the address for a retry, and a
// sent request replaces the form with a confirmation that takes focus.
test("motion tips form: invalid, error and sent, by keyboard, with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const bodies: unknown[] = [];
  const answers = [{ status: 503, body: { error: "server" } }, { status: 200, body: { ok: true } }];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    const answer = answers.shift()!;
    await route.fulfill({ status: answer.status, json: answer.body });
  });
  await page.goto("/en/skills/motion-tips");
  const form = page.locator("main form").first();
  const input = form.getByRole("textbox", { name: "Your email" });

  await input.fill("not-an-email");
  await input.press("Enter");
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(form.getByRole("alert")).toHaveText("Enter a valid email address, like name@example.com.");
  expect(bodies).toHaveLength(0);

  // (A type=email input already drops surrounding spaces itself; the route's
  // trim is covered in tests/unit/shop-lead.test.ts.)
  await input.fill("Ada@Example.COM");
  await input.press("Enter");
  await expect(form.getByRole("alert")).toHaveText("Something went wrong and the email did not go out. Try again in a minute.");
  await expect(input).not.toHaveAttribute("aria-invalid");
  await expect(input).toHaveValue("Ada@Example.COM");
  // Sent as typed; the route lowercases (tests/unit/shop-lead.test.ts).
  expect(bodies).toEqual([{ productId: "motion-tips", email: "Ada@Example.COM", locale: "en", formRenderedAt: expect.any(Number) }]);

  await form.getByRole("button", { name: "Email me the PDF" }).press("Enter");
  const sent = page.getByRole("status").filter({ hasText: "The PDF is on its way to your inbox." });
  await expect(sent).toBeVisible();
  await expect(sent).toBeFocused();
  // The hint is inside the focused status, so a screen reader hears it with the confirmation.
  await expect(sent).toContainText("Not in your inbox? Check Promotions or Spam.");
  await expect(page.locator("main form")).toHaveCount(1);
  expect(bodies).toHaveLength(2);
});

// The form's bot fences: a hidden field no person reaches (out of sight, out
// of the accessibility tree, out of the tab order, never autofilled) and the
// time the form was drawn, sent with the request for the route's
// minimum-time check. An empty hidden field is not sent at all.
test("free PDF form: the honeypot is out of reach and the render time goes with the request", async ({ page }) => {
  const bodies: Record<string, unknown>[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/bold-styles");
  const form = page.locator("main form").first();
  const honeypot = form.locator('input[name="website"]');
  await expect(honeypot).toHaveAttribute("tabindex", "-1");
  await expect(honeypot).toHaveAttribute("autocomplete", "off");
  await expect(form.locator('[aria-hidden="true"]').locator('input[name="website"]')).toHaveCount(1);
  await expect(form.getByRole("textbox")).toHaveCount(1);

  const email = form.getByRole("textbox", { name: "Your email" });
  await email.fill("ada@example.com");
  // Tab goes from the address straight to the button, past the honeypot.
  await email.press("Tab");
  await expect(form.getByRole("button", { name: "Email me the PDF" })).toBeFocused();
  const before = Date.now();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");

  expect(bodies).toHaveLength(1);
  expect(bodies[0]).not.toHaveProperty("website");
  expect(bodies[0].formRenderedAt).toBeLessThanOrEqual(before);
  expect(bodies[0].formRenderedAt).toBeGreaterThan(before - 60_000);
});

test("free PDF form: a bot that fills the honeypot sends it along", async ({ page }) => {
  const bodies: Record<string, unknown>[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/bold-styles");
  const form = page.locator("main form").first();
  await form.locator('input[name="website"]').fill("https://spam.example", { force: true });
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toBeVisible();
  expect(bodies[0]).toMatchObject({ website: "https://spam.example" });
});

// The real routes, no mock: a bot-shaped post gets the same `{ ok: true }` a
// person gets, and is dropped before the database is touched (the test
// server has none, so anything that reached it would answer 503). Only
// bot-shaped posts here: a real-looking one could send a real email from a
// machine whose .env.local holds a Resend key and a running database.
test("lead and contact routes answer a honeypot or a too-fast post with ok and do nothing", async ({ request }) => {
  const lead = { productId: "bold-styles", email: "ada@example.com", locale: "en" };
  for (const data of [
    { ...lead, website: "https://spam.example", formRenderedAt: Date.now() - 60_000 },
    { ...lead, formRenderedAt: Date.now() },
    lead,
  ]) {
    const res = await request.post("/api/shop/lead", { data });
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  }

  const message = { name: "Ada Lovelace", email: "ada@example.com", message: "Long enough to pass the twenty character floor.", locale: "en" };
  for (const data of [{ ...message, company: "bots-r-us", formRenderedAt: Date.now() - 60_000 }, { ...message, formRenderedAt: Date.now() }, message]) {
    const res = await request.post("/api/contact", { data });
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  }
});

// Where the unsubscribe link lands: a plain confirmation, kept out of search.
test("unsubscribed page confirms in the visitor's language and is not indexed", async ({ page }) => {
  await page.goto("/de/unsubscribed");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Abgemeldet");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

// /skills/ai-video-editor: the second free product, on the same email form.
// The reel's cover, the PDF's contents with each tool's licence as its project
// states it, no download link, no public copy of the file, no checkout.
const EDITOR = {
  en: { email: "Your email", send: "Email me the PDF" },
  fa: { email: "ایمیل شما", send: "PDF را برایم ایمیل کن" },
} as const;

for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: ai video editor asks for an email and lists what is in the PDF`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/ai-video-editor`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("#tools li")).toHaveCount(5);
    for (const licence of ["PolyForm Small Business 1.0.0", "LGPL/GPL", "MIT", "Unlicense"]) {
      await expect(page.locator("#tools")).toContainText(licence);
    }
    await expect(page.locator("#prompts li")).toHaveCount(3);
    await expect(page.locator('main a[download], main a[href$=".pdf"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const path of ["/shop/ai-video-editor/3-ai-video-editor.pdf", "/shop/3-ai-video-editor.pdf"]) {
      expect((await request.get(path)).status()).toBe(404);
    }
  });
}

test("ai video editor form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/ai-video-editor");
  const form = page.locator("main form").first();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "ai-video-editor", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the ai video editor page in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/ai-video-editor</loc>`);
  }
});

// /skills/showreel-prompts: the third free product, on the same email form.
// The reel's cover is the only image (Prompt Motion is named in plain text,
// never its logo), the five changes their prompt makes, no download link, no
// public copy of the file, no checkout.
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: showreel prompts asks for an email and lists what is in the PDF`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/showreel-prompts`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /showreel-prompts%2Fcover\.webp/);
    await expect(page.locator("#changes li")).toHaveCount(5);
    await expect(page.locator("main")).toContainText("Prompt Motion");
    await expect(page.locator('main a[download], main a[href$=".pdf"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const path of ["/shop/showreel-prompts/5-showreel-prompts.pdf", "/shop/5-showreel-prompts.pdf"]) {
      expect((await request.get(path)).status()).toBe(404);
    }
  });
}

test("showreel prompts form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/showreel-prompts");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "showreel-prompts", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the showreel prompts page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/showreel-prompts</loc>`);
    expect((await request.get(`/${locale}/skills/showreel-prompts`)).status()).toBe(200);
  }
});

// /skills/video-styles: the fourth free product, on the same email form. The
// reel's cover is the only image, the four styles and the three other things
// in the PDF, no download link, no public copy of the file, no checkout. The
// skills, their repos and their authors are named only inside the PDF.
const SKILL_NAMES =
  /isometric-animation|papercraft|chart-animation|threejs-scene|exploded-view|explainer-video-skills|data-animation-skills|open-3d-skills|iart\.ai|iart-ai|xikhar|shikhar|explorax|moh4696/i;

for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: video styles asks for an email and lists what is in the PDF`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/video-styles`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /video-styles%2Fcover\.webp/);
    await expect(page.locator("#styles li")).toHaveCount(4);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator('main a[download], main a[href$=".pdf"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    await expect(page.locator("main")).not.toContainText(SKILL_NAMES);
    expect(await page.title()).not.toMatch(SKILL_NAMES);
    expect(await page.locator('meta[name="description"]').getAttribute("content")).not.toMatch(SKILL_NAMES);

    for (const path of ["/shop/video-styles/4-claude-video-styles.pdf", "/shop/4-claude-video-styles.pdf"]) {
      expect((await request.get(path)).status()).toBe(404);
    }
  });
}

test("video styles form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/video-styles");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "video-styles", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the video styles page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/video-styles</loc>`);
    expect((await request.get(`/${locale}/skills/video-styles`)).status()).toBe(200);
  }
});

// /skills/bold-styles: the fifth free product, built like video-styles. The
// skills, their repos and their authors are named only inside the PDF.
const BOLD_SKILL_NAMES =
  /threejs-postprocessing|threejs-scene|threejs-physics|threejs-skills|pixel-art|skills-for-antigravity|open-3d-skills|cloudai|moh4696|explorax|cesartevisual|omer-metin/i;

for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: bold styles asks for an email and lists what is in the PDF`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/bold-styles`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /bold-styles%2Fcover\.webp/);
    await expect(page.locator("#styles li")).toHaveCount(4);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator('main a[download], main a[href$=".pdf"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    await expect(page.locator("main")).not.toContainText(BOLD_SKILL_NAMES);
    expect(await page.title()).not.toMatch(BOLD_SKILL_NAMES);
    expect(await page.locator('meta[name="description"]').getAttribute("content")).not.toMatch(BOLD_SKILL_NAMES);
    expect(await page.locator("main img").getAttribute("alt")).not.toMatch(BOLD_SKILL_NAMES);

    for (const path of ["/shop/bold-styles/4-bold-claude-video-styles.pdf", "/shop/4-bold-claude-video-styles.pdf"]) {
      expect((await request.get(path)).status()).toBe(404);
    }
  });
}

test("bold styles form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/bold-styles");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "bold-styles", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the bold styles page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/bold-styles</loc>`);
    expect((await request.get(`/${locale}/skills/bold-styles`)).status()).toBe(200);
  }
});

// /skills/self-fix: the sixth free product, built like bold-styles. Harness²
// is named on the page and credited to its authors, never as a Google product.
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: self fix asks for an email and lists what is in the PDF`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/self-fix`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /self-fix%2Fcover\.webp/);
    await expect(page.locator("#steps li")).toHaveCount(4);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator("#credit")).toContainText(/Harness².*Google Cloud AI Research.*Northwestern University.*Apache-2\.0/);
    await expect(page.locator("main")).not.toContainText(/official/i);
    await expect(page.locator('main a[download], main a[href$=".pdf"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const path of ["/shop/self-fix/ai-that-fixes-its-own-setup.pdf", "/shop/ai-that-fixes-its-own-setup.pdf"]) {
      expect((await request.get(path)).status()).toBe(404);
    }
  });
}

test("self fix form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/self-fix");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "self-fix", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the self fix page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/self-fix</loc>`);
    expect((await request.get(`/${locale}/skills/self-fix`)).status()).toBe(200);
  }
});

// /skills/claude-limits: the seventh free product, built like self-fix. Cache
// Keeper is Mohammad's own mod, linked once; nothing on the page is official.
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: claude limits asks for an email and lists what is in the PDF`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/claude-limits`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /claude-limits%2Fcover\.webp/);
    await expect(page.locator("#split li")).toHaveCount(4);
    await expect(page.locator("#inside li")).toHaveCount(3);
    const mod = page.locator("#mod a");
    await expect(mod).toHaveCount(1);
    await expect(mod).toHaveText("Cache Keeper");
    await expect(mod).toHaveAttribute("href", "https://github.com/fadaeixlii/cache-keeper");
    await expect(page.locator("main")).not.toContainText(/official|anthropic|—/i);
    await expect(page.locator('main a[download], main a[href$=".pdf"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const path of ["/shop/claude-limits/claude-limits-token-guide.pdf", "/shop/claude-limits-token-guide.pdf"]) {
      expect((await request.get(path)).status()).toBe(404);
    }
  });
}

test("claude limits form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/claude-limits");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "claude-limits", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the claude limits page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/claude-limits</loc>`);
    expect((await request.get(`/${locale}/skills/claude-limits`)).status()).toBe(200);
  }
});

// /skills/real-job-styles: the eighth free product, built like bold-styles.
// The style credits are inside the PDF only.
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: real job styles asks for an email and lists what is in the PDF`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/real-job-styles`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /real-job-styles%2Fcover\.webp/);
    await expect(page.locator("#styles li")).toHaveCount(4);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator("main")).not.toContainText(/official|—|@\w/i);
    await expect(page.locator('main a[download], main a[href$=".pdf"], main a[href*="drive.google"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const path of ["/shop/real-job-styles/4-claude-video-styles-for-real-jobs.pdf", "/shop/4-claude-video-styles-for-real-jobs.pdf"]) {
      expect((await request.get(path)).status()).toBe(404);
    }
  });
}

test("real job styles form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/real-job-styles");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "real-job-styles", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the real job styles page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/real-job-styles</loc>`);
    expect((await request.get(`/${locale}/skills/real-job-styles`)).status()).toBe(200);
  }
});

// /skills/living-3d-worlds: the ninth free product, built like real-job-styles.
// The PDF goes by email and the skill zip is a link in it, neither public.
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: living 3D worlds asks for an email and lists what is in the PDF`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/living-3d-worlds`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /living-3d-worlds%2Fcover\.webp/);
    await expect(page.locator("#worlds li")).toHaveCount(4);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator("main")).not.toContainText(/official|—|@\w/i);
    await expect(page.locator('main a[download], main a[href$=".pdf"], main a[href$=".zip"], main a[href*="drive.google"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const file of ["living-3d-worlds.pdf", "living-3d-worlds.zip"]) {
      for (const path of [`/shop/living-3d-worlds/${file}`, `/shop/${file}`]) {
        expect((await request.get(path)).status(), path).toBe(404);
      }
    }
  });
}

test("living 3D worlds form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/living-3d-worlds");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "living-3d-worlds", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the living 3D worlds page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/living-3d-worlds</loc>`);
    expect((await request.get(`/${locale}/skills/living-3d-worlds`)).status()).toBe(200);
  }
});

// /skills/website-setup: the next free product, built like living-3d-worlds.
// The PDF goes by email and the skill zip is a link in it, neither public.
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: website setup asks for an email and lists what is in the PDF`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/website-setup`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /website-setup%2Fcover\.webp/);
    await expect(page.locator("#steps li")).toHaveCount(4);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator("main")).not.toContainText(/official|—|@\w/i);
    await expect(page.locator('main a[download], main a[href$=".pdf"], main a[href$=".zip"], main a[href*="drive.google"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const file of ["claude-website-setup.pdf", "claude-website-setup.zip"]) {
      for (const path of [`/shop/website-setup/${file}`, `/shop/${file}`]) {
        expect((await request.get(path)).status(), path).toBe(404);
      }
    }
  });
}

test("website setup form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/website-setup");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "website-setup", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the website setup page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/website-setup</loc>`);
    expect((await request.get(`/${locale}/skills/website-setup`)).status()).toBe(200);
  }
});

// /skills/3d-game-setup: a free product built like website-setup.
// The PDF goes by email and the skill zip is a link in it, neither public.
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: 3D game setup asks for an email and lists what is in the PDF`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/3d-game-setup`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /3d-game-setup%2Fcover\.webp/);
    await expect(page.locator("#steps li")).toHaveCount(4);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator("main")).not.toContainText(/official|—|@\w/i);
    await expect(page.locator('main a[download], main a[href$=".pdf"], main a[href$=".zip"], main a[href*="drive.google"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const file of ["3d-game-setup.pdf", "3d-game-setup.zip"]) {
      for (const path of [`/shop/3d-game-setup/${file}`, `/shop/${file}`]) {
        expect((await request.get(path)).status(), path).toBe(404);
      }
    }
  });
}

test("3D game setup form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/3d-game-setup");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "3d-game-setup", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the 3D game setup page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/3d-game-setup</loc>`);
    expect((await request.get(`/${locale}/skills/3d-game-setup`)).status()).toBe(200);
  }
});

// /skills/local-pdf-reader: a free product built like 3d-game-setup.
// The PDF goes by email and the setup zip is a link in it, neither public.
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: local PDF reader asks for an email and lists what is in the PDF`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/local-pdf-reader`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /local-pdf-reader%2Fcover\.webp/);
    await expect(page.locator("#steps li")).toHaveCount(4);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator("#catch")).toContainText("28 out of 100");
    await expect(page.locator("main")).not.toContainText(/official|—|@\w/i);
    await expect(page.locator('main a[download], main a[href$=".pdf"], main a[href$=".zip"], main a[href*="drive.google"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const file of ["local-pdf-reader.pdf", "local-pdf-reader.zip"]) {
      for (const path of [`/shop/local-pdf-reader/${file}`, `/shop/${file}`]) {
        expect((await request.get(path)).status(), path).toBe(404);
      }
    }
  });
}

test("local PDF reader form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/local-pdf-reader");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "local-pdf-reader", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the local PDF reader page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/local-pdf-reader</loc>`);
    expect((await request.get(`/${locale}/skills/local-pdf-reader`)).status()).toBe(200);
  }
});

// /skills/same-answer-twice: a free product built like local-pdf-reader.
// Only the PDF, by email: no zip, and the PDF is never public.
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: same answer twice asks for an email and lists the five tips`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/same-answer-twice`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /same-answer-twice%2Fcover\.webp/);
    await expect(page.locator("#steps li")).toHaveCount(5);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator("#what")).toContainText("80");
    await expect(page.locator("#credit")).toContainText("Horace He");
    await expect(page.locator("main")).not.toContainText(/official|—|@\w/i);
    await expect(page.locator('main a[download], main a[href$=".pdf"], main a[href$=".zip"], main a[href*="drive.google"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const path of ["/shop/same-answer-twice/same-answer-twice.pdf", "/shop/same-answer-twice.pdf"]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
  });
}

test("same answer twice form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/same-answer-twice");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "same-answer-twice", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the same answer twice page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/same-answer-twice</loc>`);
    expect((await request.get(`/${locale}/skills/same-answer-twice`)).status()).toBe(200);
  }
});

// /skills/catalog-house: a free product built like same-answer-twice.
// Only the PDF, by email: no zip, and the PDF is never public.
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: catalog house asks for an email and lists the five setup steps`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/catalog-house`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /catalog-house%2Fcover\.webp/);
    await expect(page.locator("#steps li")).toHaveCount(5);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator("#what")).toContainText("1921");
    await expect(page.locator("#credit")).toContainText("Siddharth Ahuja");
    await expect(page.locator("main")).not.toContainText(/official|—|@\w/i);
    await expect(page.locator('main a[download], main a[href$=".pdf"], main a[href$=".zip"], main a[href*="drive.google"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const path of ["/shop/catalog-house/catalog-house.pdf", "/shop/catalog-house.pdf"]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
  });
}

test("catalog house form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/catalog-house");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "catalog-house", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the catalog house page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/catalog-house</loc>`);
    expect((await request.get(`/${locale}/skills/catalog-house`)).status()).toBe(200);
  }
});

// /skills/one-chef-six-looks: a free product built like catalog-house, plus the
// project zip as a link in the email. Neither file is ever public.
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: one chef six looks asks for an email and lists the four setup steps`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/one-chef-six-looks`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /one-chef-six-looks%2Fcover\.webp/);
    await expect(page.locator("#steps li")).toHaveCount(4);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator("#steps")).toContainText("0xS4N4TG/kinetograph");
    await expect(page.locator("#credit")).toContainText("Apache-2.0");
    await expect(page.locator("main")).not.toContainText(/official|—|@\w/i);
    await expect(page.locator('main a[download], main a[href$=".pdf"], main a[href$=".zip"], main a[href*="drive.google"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const file of ["one-chef-six-looks.pdf", "one-chef-six-looks.zip"]) {
      for (const path of [`/shop/one-chef-six-looks/${file}`, `/shop/${file}`]) {
        expect((await request.get(path)).status(), path).toBe(404);
      }
    }
  });
}

test("one chef six looks form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/one-chef-six-looks");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "one-chef-six-looks", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the one chef six looks page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/one-chef-six-looks</loc>`);
    expect((await request.get(`/${locale}/skills/one-chef-six-looks`)).status()).toBe(200);
  }
});

// /skills/more-claude-styles: a free product like one-chef-six-looks, the
// skills zip as a link in the email. Neither file is ever public.
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: more claude styles asks for an email and lists the setup and the credits`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/more-claude-styles`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /more-claude-styles%2Fcover\.webp/);
    await expect(page.locator("#steps li")).toHaveCount(4);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator("#steps")).toContainText("doorlessai/explainer-video");
    await expect(page.locator("#credit")).toContainText("mengto/skills");
    await expect(page.locator("#credit")).toContainText("MIT");
    await expect(page.locator("main")).not.toContainText(/official|—|@\w/i);
    await expect(page.locator('main a[download], main a[href$=".pdf"], main a[href$=".zip"], main a[href*="drive.google"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const file of ["more-claude-styles.pdf", "more-claude-styles.zip"]) {
      for (const path of [`/shop/more-claude-styles/${file}`, `/shop/${file}`]) {
        expect((await request.get(path)).status(), path).toBe(404);
      }
    }
  });
}

test("more claude styles form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/more-claude-styles");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "more-claude-styles", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the more claude styles page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/more-claude-styles</loc>`);
    expect((await request.get(`/${locale}/skills/more-claude-styles`)).status()).toBe(200);
  }
});

// /skills/one-sentence-3d: a free product like catalog-house, the PDF only.
// The file is never public.
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: one sentence 3d asks for an email and lists the setup and the credits`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/one-sentence-3d`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /one-sentence-3d%2Fcover\.webp/);
    await expect(page.locator("#steps li")).toHaveCount(4);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator("#steps")).toContainText("Claude Code");
    await expect(page.locator("#credit")).toContainText("AirsupHQ/machine-skill");
    await expect(page.locator("#credit")).toContainText("MIT");
    await expect(page.locator("main")).not.toContainText(/\bofficial|—|@\w/i);
    await expect(page.locator('main a[download], main a[href$=".pdf"], main a[href$=".zip"], main a[href*="drive.google"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const file of ["one-sentence-3d.pdf"]) {
      for (const path of [`/shop/one-sentence-3d/${file}`, `/shop/${file}`]) {
        expect((await request.get(path)).status(), path).toBe(404);
      }
    }
  });
}

test("one sentence 3d form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/one-sentence-3d");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "one-sentence-3d", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the one sentence 3d page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/one-sentence-3d</loc>`);
    expect((await request.get(`/${locale}/skills/one-sentence-3d`)).status()).toBe(200);
  }
});

// /skills/same-prompt-new-claude: a free product like catalog-house, the PDF only.
// The file is never public.
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: same prompt new claude asks for an email and lists the setup and the test note`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/same-prompt-new-claude`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /same-prompt-new-claude%2Fcover\.webp/);
    await expect(page.locator("#steps li")).toHaveCount(4);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator("#steps")).toContainText("Claude Code");
    await expect(page.locator("#credit")).toContainText("Anthropic");
    await expect(page.locator("#steps")).toContainText("/effort high");
    await expect(page.locator("main")).not.toContainText(/\bofficial|—|@\w/i);
    await expect(page.locator('main a[download], main a[href$=".pdf"], main a[href$=".zip"], main a[href*="drive.google"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const file of ["same-prompt-new-claude.pdf"]) {
      for (const path of [`/shop/same-prompt-new-claude/${file}`, `/shop/${file}`]) {
        expect((await request.get(path)).status(), path).toBe(404);
      }
    }
  });
}

test("same prompt new claude form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/same-prompt-new-claude");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "same-prompt-new-claude", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the same prompt new claude page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/same-prompt-new-claude</loc>`);
    expect((await request.get(`/${locale}/skills/same-prompt-new-claude`)).status()).toBe(200);
  }
});

// /skills/words-behind: a free product like catalog-house, the PDF and a zip link.
// The file is never public.
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: words behind asks for an email and lists the setup and the licences`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/words-behind`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /words-behind%2Fcover\.webp/);
    await expect(page.locator("#steps li")).toHaveCount(4);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator("#steps")).toContainText("Claude Code");
    await expect(page.locator("#credit")).toContainText("MIT");
    await expect(page.locator("#steps")).toContainText("npm install");
    await expect(page.locator("main")).not.toContainText(/\bofficial|—|@\w/i);
    await expect(page.locator('main a[download], main a[href$=".pdf"], main a[href$=".zip"], main a[href*="drive.google"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const file of ["words-behind-guide.pdf", "words-behind.zip"]) {
      for (const path of [`/shop/words-behind/${file}`, `/shop/${file}`]) {
        expect((await request.get(path)).status(), path).toBe(404);
      }
    }
  });
}

test("words behind form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/words-behind");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "words-behind", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the words behind page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/words-behind</loc>`);
    expect((await request.get(`/${locale}/skills/words-behind`)).status()).toBe(200);
  }
});

// /skills/year-wrapped: a free product like catalog-house, the PDF and a zip link.
// The file is never public.
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: year wrapped asks for an email and lists the setup and the licences`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/year-wrapped`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /year-wrapped%2Fcover\.webp/);
    await expect(page.locator("#steps li")).toHaveCount(4);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator("#steps")).toContainText("Claude Code");
    await expect(page.locator("#credit")).toContainText("MIT");
    await expect(page.locator("#steps")).toContainText("npm install");
    await expect(page.locator("main")).not.toContainText(/\bofficial|—|@\w/i);
    await expect(page.locator('main a[download], main a[href$=".pdf"], main a[href$=".zip"], main a[href*="drive.google"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const file of ["year-wrapped-guide.pdf", "year-wrapped.zip"]) {
      for (const path of [`/shop/year-wrapped/${file}`, `/shop/${file}`]) {
        expect((await request.get(path)).status(), path).toBe(404);
      }
    }
  });
}

test("year wrapped form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/year-wrapped");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "year-wrapped", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the year wrapped page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/year-wrapped</loc>`);
    expect((await request.get(`/${locale}/skills/year-wrapped`)).status()).toBe(200);
  }
});

// /skills/designed-slides: a free product like catalog-house, the PDF and a zip link.
// The file is never public.
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: designed slides asks for an email and lists the setup and the licences`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/designed-slides`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /designed-slides%2Fcover\.webp/);
    await expect(page.locator("#steps li")).toHaveCount(4);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator("#steps")).toContainText("Claude Code");
    await expect(page.locator("#credit")).toContainText("NASA");
    await expect(page.locator("#steps")).toContainText("deck.html");
    await expect(page.locator("main")).not.toContainText(/\bofficial|—|@\w/i);
    await expect(page.locator('main a[download], main a[href$=".pdf"], main a[href$=".zip"], main a[href*="drive.google"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const file of ["designed-slides-prompts.pdf", "designed-slides.zip"]) {
      for (const path of [`/shop/designed-slides/${file}`, `/shop/${file}`]) {
        expect((await request.get(path)).status(), path).toBe(404);
      }
    }
  });
}

test("designed slides form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/designed-slides");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "designed-slides", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the designed slides page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/designed-slides</loc>`);
    expect((await request.get(`/${locale}/skills/designed-slides`)).status()).toBe(200);
  }
});

// /skills/interview-prep: a free product like catalog-house, the PDF and a zip link.
// The file is never public.
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: interview prep asks for an email and lists the setup and the licences`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/interview-prep`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(1);
    await expect(page.locator("main img")).toHaveAttribute("src", /interview-prep%2Fcover\.webp/);
    await expect(page.locator("#steps li")).toHaveCount(4);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator("#steps")).toContainText("Claude Code");
    await expect(page.locator("#credit")).toContainText("MIT");
    await expect(page.locator("#steps")).toContainText(".claude/skills/");
    await expect(page.locator("main")).not.toContainText(/\bofficial|—|@\w/i);
    await expect(page.locator('main a[download], main a[href$=".pdf"], main a[href$=".zip"], main a[href*="drive.google"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const file of ["interview-prep-guide.pdf", "interview-prep.zip"]) {
      for (const path of [`/shop/interview-prep/${file}`, `/shop/${file}`]) {
        expect((await request.get(path)).status(), path).toBe(404);
      }
    }
  });
}

test("interview prep form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/interview-prep");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "interview-prep", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the interview prep page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/interview-prep</loc>`);
    expect((await request.get(`/${locale}/skills/interview-prep`)).status()).toBe(200);
  }
});

// /skills/launch-films: a free product like interview-prep, the PDF and a zip link.
// The files are never public.
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: launch films asks for an email and lists the setup and the licences`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/launch-films`))?.status()).toBe(200);
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    const films = page.locator("#examples video");
    await expect(films).toHaveCount(3);
    for (const [i, name] of ["claude-code", "telegram", "openrouter"].entries()) {
      await expect(films.nth(i)).toHaveAttribute("src", `/shop/launch-films/${name}.mp4`);
      for (const ext of ["mp4", "jpg"]) {
        expect((await request.get(`/shop/launch-films/${name}.${ext}`)).status()).toBe(200);
      }
    }
    await expect(page.locator("#steps li")).toHaveCount(4);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator("#steps")).toContainText("Claude Code");
    await expect(page.locator("#credit")).toContainText("MIT");
    await expect(page.locator("main")).not.toContainText(/\bofficial|—|@\w/i);
    await expect(page.locator('main a[download], main a[href$=".pdf"], main a[href$=".zip"], main a[href*="drive.google"]')).toHaveCount(0);
    await expect(page.locator("#buy")).toHaveCount(0);

    for (const file of ["launch-films-guide.pdf", "launch-films.zip"]) {
      for (const path of [`/shop/launch-films/${file}`, `/shop/${file}`]) {
        expect((await request.get(path)).status(), path).toBe(404);
      }
    }
  });
}

test("launch films form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/launch-films");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "launch-films", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the launch films page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/launch-films</loc>`);
    expect((await request.get(`/${locale}/skills/launch-films`)).status()).toBe(200);
  }
});

// /skills/boss-fight: a free product like launch-films, plus the game itself,
// streamed by /play from a folder only the server has (tests/unit/play-route.test.ts
// covers the route; here the folder is missing, so the page must not depend on it).
for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: boss fight links the game, asks for an email and names the artists`, async ({ page, request }) => {
    expect((await page.goto(`/${locale}/skills/boss-fight`))?.status()).toBe(200);
    await expect(page.locator("#play a")).toHaveAttribute("href", "/play/boss-fight/index.html");
    await expect(page.locator("#play")).toContainText("70 MB");
    const forms = page.locator("main form");
    await expect(forms).toHaveCount(2);
    for (const form of await forms.all()) {
      await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: send })).toBeVisible();
    }
    const clips = page.locator("#examples video");
    await expect(clips).toHaveCount(3);
    for (const [i, name] of ["plain", "realistic", "final"].entries()) {
      await expect(clips.nth(i)).toHaveAttribute("src", `/shop/boss-fight/${name}.mp4`);
      for (const ext of ["mp4", "jpg"]) {
        expect((await request.get(`/shop/boss-fight/${name}.${ext}`)).status()).toBe(200);
      }
    }
    await expect(page.locator("#steps li")).toHaveCount(9);
    await expect(page.locator("#inside li")).toHaveCount(3);
    await expect(page.locator("#credit")).toContainText(/simonemaccari.*bumstrum.*CC BY 4\.0/);
    await expect(page.locator("#credit a")).toHaveAttribute("href", "/play/boss-fight/CREDITS.md");
    await expect(page.locator("main")).not.toContainText(/\bofficial|—|@\w/i);
    await expect(page.locator('main a[download], main a[href$=".pdf"], main a[href$=".zip"], main a[href*="drive.google"]')).toHaveCount(0);

    for (const file of ["boss-fight-guide.pdf", "boss-fight.zip"]) {
      for (const path of [`/shop/boss-fight/${file}`, `/shop/${file}`, `/play/${file}`, `/play/..%2F${file}`]) {
        expect((await request.get(path)).status(), path).toBe(404);
      }
    }
  });
}

test("boss fight form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/en/skills/boss-fight");
  const form = page.locator("main form").last();
  await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
  await form.getByRole("button", { name: "Email me the PDF" }).click();
  await expect(page.getByRole("status")).toContainText("The PDF is on its way to your inbox.");
  expect(bodies).toEqual([{ productId: "boss-fight", email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) }]);
});

test("sitemap lists the boss fight page and it answers in every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    expect(xml).toContain(`/${locale}/skills/boss-fight</loc>`);
    expect((await request.get(`/${locale}/skills/boss-fight`)).status()).toBe(200);
  }
});

// The five small free products from the trial reels (2026-12-07): one shared
// page each, the PDF by email, the files never public (the zips are a link in
// the email, served by /api/shop/file).
const SMALL_FREE = {
  tictactoe: ["tictactoe-trick.pdf"],
  "jelly-bean-jar": ["jelly-bean-jar-test.pdf", "jelly-bean-jar.png"],
  "jdm-site": ["jdm-garage-site-guide.pdf", "jdm-garage-site.zip"],
  "line-art-landing": ["line-art-landing-page-guide.pdf", "line-art-landing-page.zip"],
  "cache-leak-test": ["ai-cache-leak-test.pdf"],
} as const;

for (const [locale, { email, send }] of Object.entries(EDITOR)) {
  test(`${locale}: the five small free pages ask for an email and keep their files private`, async ({ page, request }) => {
    for (const [id, files] of Object.entries(SMALL_FREE)) {
      expect((await page.goto(`/${locale}/skills/${id}`))?.status(), id).toBe(200);
      const forms = page.locator("main form");
      await expect(forms).toHaveCount(2);
      for (const form of await forms.all()) {
        await expect(form.getByRole("textbox", { name: email })).toHaveAttribute("type", "email");
        await expect(form.getByRole("button", { name: send })).toBeVisible();
      }
      await expect(page.locator("main img")).toHaveCount(1);
      await expect(page.locator("main img")).toHaveAttribute("src", new RegExp(`${id}%2Fcover\\.webp`));
      await expect(page.locator("#inside li")).toHaveCount(3);
      await expect(page.locator("main")).not.toContainText("—");
      await expect(page.locator('main a[download], main a[href$=".pdf"], main a[href$=".zip"]')).toHaveCount(0);
      await expect(page.locator("#buy")).toHaveCount(0);
      for (const file of files) {
        for (const path of [`/shop/${id}/${file}`, `/shop/${file}`]) {
          expect((await request.get(path)).status(), path).toBe(404);
        }
      }
    }
  });
}

test("the tic-tac-toe page holds the playable board", async ({ page, request }) => {
  await page.goto("/en/skills/tictactoe");
  const frame = page.locator("#board iframe");
  await expect(frame).toHaveAttribute("src", "/shop/tictactoe/board.html");
  await expect(frame).toHaveAttribute("title", "Tic-tac-toe board with 8 live line scores");
  expect((await request.get("/shop/tictactoe/board.html")).status()).toBe(200);
  const board = page.frameLocator("#board iframe");
  await board.getByRole("button", { name: "row 1, column 1, empty" }).click();
  await expect(board.getByRole("button", { name: "row 1, column 1, X" })).toBeVisible();
  await expect(board.getByRole("status")).toContainText("O to play");
});

test("each small free page's form asks for its own product", async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route("**/api/shop/lead", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  for (const id of Object.keys(SMALL_FREE)) {
    await page.goto(`/en/skills/${id}`);
    const form = page.locator("main form").last();
    await form.getByRole("textbox", { name: "Your email" }).fill("ada@example.com");
    await form.getByRole("button", { name: "Email me the PDF" }).click();
    await expect(page.getByRole("status").last()).toContainText("The PDF is on its way to your inbox.");
  }
  expect(bodies).toEqual(
    Object.keys(SMALL_FREE).map((productId) => ({ productId, email: "ada@example.com", locale: "en", formRenderedAt: expect.any(Number) })),
  );
});

test("sitemap lists the five small free pages", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["en", "de", "nl", "fa", "el"]) {
    for (const id of Object.keys(SMALL_FREE)) expect(xml).toContain(`/${locale}/skills/${id}</loc>`);
  }
});

test("a free file link without a real token is a 404", async ({ request }) => {
  expect((await request.get("/api/shop/file/not-a-token")).status()).toBe(404);
});

// /skills: every product, paid and free, newest first, six a page. The nav
// links to it and stays marked on later pages; page 6 holds the oldest.
test("skills list pages through every product, paid and free", async ({ page, request }) => {
  await page.goto("/en/skills");
  const cards = page.locator("main a").filter({ has: page.locator("h2") });
  const pages = [
    ["boss-fight", "launch-films", "interview-prep", "designed-slides", "year-wrapped", "words-behind"],
    ["same-prompt-new-claude", "one-sentence-3d", "more-claude-styles", "one-chef-six-looks", "catalog-house", "same-answer-twice"],
    ["local-pdf-reader", "3d-game-setup", "website-setup", "living-3d-worlds", "real-job-styles", "claude-limits"],
    ["self-fix", "bold-styles", "video-styles", "showreel-prompts", "ai-video-editor", "motion-tips"],
    ["first-skim", "one-folder-studio", "trail-reel", "lights-on", "paper-trail", "ink-motion"],
    ["tictactoe", "jelly-bean-jar", "jdm-site", "line-art-landing", "cache-leak-test"],
  ];
  const pager = page.getByRole("navigation", { name: "Pages" });
  for (const [n, ids] of pages.entries()) {
    if (n > 0) {
      await pager.getByRole("link", { name: "Next" }).click();
      await expect(page).toHaveURL(new RegExp(`/en/skills/page/${n + 1}$`));
    }
    await expect(cards).toHaveCount(ids.length);
    for (const [i, id] of ids.entries()) await expect(cards.nth(i)).toHaveAttribute("href", `/en/skills/${id}`);
    // The card's words come from the namespace named after the id.
    if (n === 0) await expect(cards.first()).toContainText("Boss Fight");
    if (n === 4) await expect(cards.first()).toContainText("€5");
    if (n === 5) {
      await expect(cards.first()).toContainText("Free");
      await expect(cards.first().locator("img")).toHaveAttribute("src", /tictactoe%2Fcover\.webp/);
    }
  }
  await expect(pager.getByRole("link", { name: "Next" })).toHaveCount(0);
  await expect(pager.getByRole("link", { name: "Previous" })).toHaveAttribute("href", "/en/skills/page/5");

  const navLink = page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Skills" });
  await expect(navLink).toHaveAttribute("aria-current", "page");

  expect((await request.get("/en/skills/page/1")).status()).toBe(404);
  expect((await request.get("/en/skills/page/7")).status()).toBe(404);
});

// Each card reads its words from the namespace named after the product id
// ("living-3d-worlds" -> "living3dWorlds"). A wrong name renders next-intl's
// fallback, the raw "namespace.key", so no card may show one.
test("every /skills card shows words, never a raw message key", async ({ page }) => {
  const key = /^\s*[\w-]+(\.[\w-]+)+\s*$/;
  let seen = 0;
  for (let n = 1; ; n++) {
    const res = await page.goto(n === 1 ? "/en/skills" : `/en/skills/page/${n}`);
    if (res?.status() === 404) break;
    const cards = page.locator("main a").filter({ has: page.locator("h2") });
    for (const card of await cards.all()) {
      for (const text of [card.locator("h2"), card.locator("p")]) {
        await expect(text).toHaveText(/[A-Za-z]{2,}/);
        await expect(text).not.toHaveText(key);
      }
      seen++;
    }
  }
  expect(seen).toBeGreaterThan(6); // it really paged past page 1
});
