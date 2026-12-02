import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// The owner's daily summary: the pure parts (time zone maths, config, the
// once-a-day decision, the HTML) and one check end to end on a mocked
// database and a mocked Resend. No network.

const sendResendEmail = vi.fn();
vi.mock("@/lib/email/resend", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/email/resend")>()),
  sendResendEmail: (...args: unknown[]) => sendResendEmail(...args),
}));

const queries: { text: string; values: unknown[] }[] = [];
let results: unknown[] = [];
vi.mock("@/lib/db", () => {
  const sql = (strings: TemplateStringsArray, ...values: unknown[]) => {
    queries.push({ text: strings.join("?").replace(/\s+/g, " ").trim(), values });
    const next = results.shift();
    return next instanceof Error ? Promise.reject(next) : Promise.resolve(next ?? []);
  };
  return { sql };
});

const {
  buildDigest,
  digestConfig,
  digestEnabled,
  dueDigestDay,
  localDayHour,
  runDigestCheck,
} = await import("@/lib/email/digest");

const TEHRAN = "Asia/Tehran";
const at = (iso: string) => new Date(iso);

beforeEach(() => {
  queries.length = 0;
  results = [];
  sendResendEmail.mockReset();
  vi.stubEnv("SHOP_NOTIFY_EMAIL", "owner@example.com");
  vi.stubEnv("CONTACT_FROM_EMAIL", "Fadaei XLII <hello@fadaeixlii.dev>");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.unstubAllEnvs());

describe("localDayHour and dueDigestDay", () => {
  it("reads Tehran as UTC+03:30 in winter and in summer (no daylight saving since 2022)", () => {
    expect(localDayHour(at("2026-12-02T05:29:59Z"), TEHRAN)).toEqual({ day: "2026-12-02", hour: 8 });
    expect(localDayHour(at("2026-12-02T05:30:00Z"), TEHRAN)).toEqual({ day: "2026-12-02", hour: 9 });
    expect(localDayHour(at("2026-06-15T05:30:00Z"), TEHRAN)).toEqual({ day: "2026-06-15", hour: 9 });
  });

  it("is due from 09:00 local to midnight, and not before", () => {
    expect(dueDigestDay(at("2026-12-02T05:29:59Z"), TEHRAN, 9)).toBeNull();
    expect(dueDigestDay(at("2026-12-02T05:30:00Z"), TEHRAN, 9)).toBe("2026-12-02");
    expect(dueDigestDay(at("2026-06-15T05:29:59Z"), TEHRAN, 9)).toBeNull();
    expect(dueDigestDay(at("2026-06-15T05:30:00Z"), TEHRAN, 9)).toBe("2026-06-15");
  });

  it("turns over at local midnight, not UTC midnight", () => {
    // 23:59:59 on 1 Dec in Tehran: a server down at nine still sends that day.
    expect(localDayHour(at("2026-12-01T20:29:59Z"), TEHRAN)).toEqual({ day: "2026-12-01", hour: 23 });
    expect(dueDigestDay(at("2026-12-01T20:29:59Z"), TEHRAN, 9)).toBe("2026-12-01");
    // 00:00 on 2 Dec in Tehran while it is still 1 Dec in UTC: hour 0, not 24.
    expect(localDayHour(at("2026-12-01T20:30:00Z"), TEHRAN)).toEqual({ day: "2026-12-02", hour: 0 });
    expect(dueDigestDay(at("2026-12-01T20:30:00Z"), TEHRAN, 9)).toBeNull();
    expect(dueDigestDay(at("2026-12-01T20:30:00Z"), TEHRAN, 0)).toBe("2026-12-02");
  });

  it("follows daylight saving where a zone has it", () => {
    expect(dueDigestDay(at("2026-07-01T06:00:00Z"), "Europe/Athens", 9)).toBe("2026-07-01");
    expect(dueDigestDay(at("2026-12-01T06:00:00Z"), "Europe/Athens", 9)).toBeNull();
  });
});

describe("digestConfig", () => {
  it("defaults to 09:00 Asia/Tehran", () => {
    expect(digestConfig({})).toEqual({ timeZone: TEHRAN, hour: 9 });
  });

  it("takes a valid zone and hour, and falls back on anything else", () => {
    expect(digestConfig({ DIGEST_TIMEZONE: "Europe/Athens", DIGEST_HOUR: "0" })).toEqual({ timeZone: "Europe/Athens", hour: 0 });
    for (const DIGEST_HOUR of ["24", "-1", "8.5", "nine", ""]) {
      expect(digestConfig({ DIGEST_HOUR }).hour, DIGEST_HOUR).toBe(9);
    }
    expect(digestConfig({ DIGEST_TIMEZONE: "Mars/Olympus" }).timeZone).toBe(TEHRAN);
  });
});

describe("digestEnabled", () => {
  it("runs in production with a Resend key, or when forced on with one", () => {
    expect(digestEnabled({ NODE_ENV: "production", RESEND_API_KEY: "re_x" })).toBe(true);
    expect(digestEnabled({ NODE_ENV: "development", RESEND_API_KEY: "re_x", DIGEST_ENABLED: "1" })).toBe(true);
  });

  it("never runs without a key, in dev, in tests, or when forced off", () => {
    expect(digestEnabled({ NODE_ENV: "production" })).toBe(false);
    expect(digestEnabled({ NODE_ENV: "production", DIGEST_ENABLED: "1" })).toBe(false);
    expect(digestEnabled({ NODE_ENV: "development", RESEND_API_KEY: "re_x" })).toBe(false);
    expect(digestEnabled({ NODE_ENV: "test", RESEND_API_KEY: "re_x" })).toBe(false);
    expect(digestEnabled({ NODE_ENV: "production", RESEND_API_KEY: "re_x", DIGEST_ENABLED: "0" })).toBe(false);
  });
});

describe("buildDigest", () => {
  const window = { from: at("2026-12-01T05:30:00Z"), to: at("2026-12-02T05:30:00Z") };
  const quiet = { products: [], visitors: 0, messages: 0, calls: 0 };
  const zero = { visitors: 0, whatsapp: 0, requests: 0, orders: 0, sales: 0, amounts: {} };

  it("names the day, the sales and the visitors in the subject", () => {
    const { subject } = buildDigest(
      {
        products: [
          { ...zero, productId: "ink-motion", visitors: 30, orders: 4, sales: 2, amounts: { USDT: 12 } },
          { ...zero, productId: "lights-on", visitors: 12, sales: 1, amounts: { USDC: 6 } },
        ],
        visitors: 41,
        messages: 0,
        calls: 0,
      },
      window,
      TEHRAN,
      "https://fadaeixlii.dev/admin",
    );
    expect(subject).toBe("Daily summary: 2 Dec (3 sales, 41 visitors)");
  });

  it("says one sale and one visitor in the singular", () => {
    const { subject } = buildDigest(
      { products: [{ ...zero, productId: "ink-motion", visitors: 1, sales: 1, amounts: { USDT: 6 } }], visitors: 1, messages: 0, calls: 0 },
      window,
      TEHRAN,
      "https://fadaeixlii.dev/admin",
    );
    expect(subject).toBe("Daily summary: 2 Dec (1 sale, 1 visitor)");
  });

  it("lists each product, the totals by token, and the contact and booking counts", () => {
    const { html } = buildDigest(
      {
        products: [
          { ...zero, productId: "ink-motion", visitors: 3, whatsapp: 1, orders: 2, sales: 2, amounts: { USDT: 12 } },
          { ...zero, productId: "lights-on", visitors: 2, sales: 1, amounts: { USDC: 6 } },
          { ...zero, productId: "motion-tips", visitors: 4, requests: 5 },
        ],
        visitors: 8,
        messages: 2,
        calls: 1,
      },
      window,
      TEHRAN,
      "https://fadaeixlii.dev/admin",
    );
    expect(html).toContain("Since 1 Dec, 09:00 (Asia/Tehran)");
    expect(html).toContain("<strong>Ink Motion</strong></p><ul><li>Visitors: 3</li><li>WhatsApp taps: 1</li>");
    expect(html).toContain("<li>Sales: 2 (12 USDT)</li>");
    expect(html).toContain("<strong>4 Motion Tips for Claude Videos</strong></p><ul><li>Visitors: 4</li><li>WhatsApp taps: 0</li><li>Free-PDF requests: 5</li>");
    // Totals: visitors are distinct across pages (8, not 9); sales add up per token.
    expect(html).toContain(
      "<strong>All products</strong></p><ul><li>Visitors: 8</li><li>WhatsApp taps: 1</li><li>Free-PDF requests: 5</li><li>Crypto orders started: 2</li><li>Sales: 3 (12 USDT, 6 USDC)</li></ul>",
    );
    expect(html).toContain('Contact messages: 2. Calls booked: 1. They are in <a href="https://fadaeixlii.dev/admin">');
    expect(html).not.toContain("Nothing happened");
  });

  it("escapes everything that is not a number", () => {
    const { html } = buildDigest(
      { products: [{ ...zero, productId: '<img src=x onerror="alert(1)">', visitors: 1 }], visitors: 1, messages: 0, calls: 0 },
      window,
      TEHRAN,
      'https://x.example/"><script>',
    );
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(html).toContain('href="https://x.example/&quot;&gt;&lt;script&gt;"');
  });

  it("says nothing happened on a quiet day, and still sends", () => {
    const { subject, html } = buildDigest(quiet, window, TEHRAN, "https://fadaeixlii.dev/admin");
    expect(subject).toBe("Daily summary: 2 Dec (0 sales, 0 visitors)");
    expect(html).toContain("<p>Nothing happened since the last summary.</p>");
    expect(html).not.toContain("All products");
  });

  it("is not quiet when only a message or a booking came in", () => {
    const { html } = buildDigest({ ...quiet, messages: 1 }, window, TEHRAN, "https://fadaeixlii.dev/admin");
    expect(html).not.toContain("Nothing happened");
    expect(html).toContain("Contact messages: 1. Calls booked: 0.");
  });
});

describe("runDigestCheck", () => {
  const nineThirty = at("2026-12-02T06:00:00Z"); // 09:30 in Tehran
  /** The four stats queries, all empty: a quiet day. */
  const quietStats = [[], [], [], [{ visitors: 0, messages: 0, calls: 0 }]];

  it("does nothing before the hour", async () => {
    await runDigestCheck(at("2026-12-02T05:00:00Z"), TEHRAN, 9);
    expect(queries).toHaveLength(0);
    expect(sendResendEmail).not.toHaveBeenCalled();
  });

  it("does nothing without an owner inbox", async () => {
    vi.stubEnv("SHOP_NOTIFY_EMAIL", "");
    vi.stubEnv("CONTACT_TO_EMAIL", "");
    await runDigestCheck(nineThirty, TEHRAN, 9);
    expect(queries).toHaveLength(0);
  });

  it("sends nothing when today is already claimed (a restart, or the other container)", async () => {
    results = [[]];
    await runDigestCheck(nineThirty, TEHRAN, 9);
    expect(queries).toHaveLength(1);
    expect(queries[0].text).toBe("insert into digest_runs (day) values (?) on conflict (day) do nothing returning day");
    expect(queries[0].values).toEqual(["2026-12-02"]);
    expect(sendResendEmail).not.toHaveBeenCalled();
  });

  it("claims the day, sends one summary of the last 24 hours on the first run, and marks it sent", async () => {
    results = [[{ day: "2026-12-02" }], [{ sent_at: null }], ...quietStats, []];
    await runDigestCheck(nineThirty, TEHRAN, 9);

    expect(sendResendEmail).toHaveBeenCalledOnce();
    expect(sendResendEmail.mock.calls[0][0]).toMatchObject({
      from: "Fadaei XLII <hello@fadaeixlii.dev>",
      to: "owner@example.com",
      subject: "Daily summary: 2 Dec (0 sales, 0 visitors)",
    });
    const events = queries.find((q) => q.text.includes("from shop_events where created_at >="))!;
    expect(events.values).toEqual(["2026-12-01T06:00:00.000Z", "2026-12-02T06:00:00.000Z"]);
    const mark = queries[queries.length - 1];
    expect(mark.text).toBe("update digest_runs set sent_at = ? where day = ?");
    expect(mark.values).toEqual(["2026-12-02T06:00:00.000Z", "2026-12-02"]);
  });

  it("starts the window where the last summary ended", async () => {
    results = [[{ day: "2026-12-02" }], [{ sent_at: new Date("2026-11-30T05:31:00Z") }], ...quietStats, []];
    await runDigestCheck(nineThirty, TEHRAN, 9);
    const events = queries.find((q) => q.text.includes("from shop_events where created_at >="))!;
    expect(events.values[0]).toBe("2026-11-30T05:31:00.000Z");
  });

  it("releases the claim when the send fails, so a later check retries", async () => {
    results = [[{ day: "2026-12-02" }], [{ sent_at: null }], ...quietStats, []];
    sendResendEmail.mockRejectedValueOnce(new Error("resend send failed: 429"));
    await runDigestCheck(nineThirty, TEHRAN, 9);

    const last = queries[queries.length - 1];
    expect(last.text).toBe("delete from digest_runs where day = ? and sent_at is null");
    expect(last.values).toEqual(["2026-12-02"]);
    expect(queries.some((q) => q.text.startsWith("update digest_runs"))).toBe(false);
  });
});
