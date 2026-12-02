import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// POST /api/shop/event on a mocked database: a visit or a WhatsApp tap is
// recorded for the owner's daily summary, under the per-visitor cap, and no
// longer emails anyone. Resend itself is mocked, so any email path shows up.

const afterFns: (() => unknown)[] = [];
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (fn: () => unknown) => afterFns.push(fn),
}));

const sendResendEmail = vi.fn();
vi.mock("@/lib/email/resend", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/email/resend")>()),
  sendResendEmail: (...args: unknown[]) => sendResendEmail(...args),
}));

const queries: { text: string; values: unknown[] }[] = [];
let results: unknown[] = [];
vi.mock("@/lib/db", () => {
  const sql = (strings: TemplateStringsArray | Record<string, unknown>, ...values: unknown[]) => {
    if (!Array.isArray((strings as TemplateStringsArray).raw)) return { __columns: strings };
    queries.push({ text: (strings as TemplateStringsArray).join("?").replace(/\s+/g, " ").trim(), values });
    return Promise.resolve(results.shift() ?? []);
  };
  return { sql };
});

const beacon = (body: Record<string, unknown>) =>
  new Request("http://localhost/api/shop/event", {
    method: "POST",
    headers: { "user-agent": "Mozilla/5.0 (iPhone)", "x-forwarded-for": "203.0.113.5" },
    body: JSON.stringify(body),
  });

beforeEach(() => {
  queries.length = 0;
  results = [];
  afterFns.length = 0;
  sendResendEmail.mockReset();
  // An owner inbox, so an alert path would get as far as Resend.
  vi.stubEnv("SHOP_NOTIFY_EMAIL", "owner@example.com");
});
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/shop/event", () => {
  it("records a visit and a WhatsApp tap and emails nobody", async () => {
    const { POST } = await import("@/app/api/shop/event/route");
    for (const body of [
      { kind: "visit", productId: "ink-motion", referrer: "instagram.com", locale: "en" },
      { kind: "whatsapp", productId: "ink-motion" },
    ]) {
      expect((await POST(beacon(body))).status).toBe(204);
    }
    // Each beacon's work runs after its response: a count, then the insert.
    results = [[{ rows: 0 }], [], [{ rows: 1 }], []];
    for (const fn of afterFns) await fn();

    const inserts = queries.filter((q) => q.text.startsWith("insert into shop_events"));
    expect(inserts.map((q) => (q.values[0] as { __columns: Record<string, unknown> }).__columns)).toEqual([
      { kind: "visit", product_id: "ink-motion", visitor: expect.any(String), referrer: "instagram.com", locale: "en" },
      { kind: "whatsapp", product_id: "ink-motion", visitor: expect.any(String), referrer: null, locale: null },
    ]);
    expect(sendResendEmail).not.toHaveBeenCalled();
  });

  it("stops recording one visitor at the daily cap", async () => {
    const { POST } = await import("@/app/api/shop/event/route");
    results = [[{ rows: 20 }]];
    await POST(beacon({ kind: "visit", productId: "ink-motion" }));
    for (const fn of afterFns) await fn();
    expect(queries.some((q) => q.text.startsWith("insert into"))).toBe(false);
  });
});
