import { describe, it, expect, vi, beforeEach } from "vitest";
import { Readable } from "node:stream";

// GET /api/shop/file/[token]: a free product's zip, for the address whose
// email carried the link. Mocked database and file system; no network.

/** Every `sql`...`` call: its joined text and its interpolated values. */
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

const stat = vi.fn();
vi.mock("node:fs/promises", () => ({ stat: (...args: unknown[]) => stat(...args) }));
const opened: string[] = [];
vi.mock("node:fs", () => ({
  createReadStream: (path: string) => {
    opened.push(String(path).replace(/\\/g, "/"));
    return Readable.from([Buffer.from("PK zip")]);
  },
}));

const TOKEN = "ab".repeat(32);
const get = async (token: string) => {
  const { GET } = await import("@/app/api/shop/file/[token]/route");
  return GET(new Request(`http://localhost/api/shop/file/${token}`), { params: Promise.resolve({ token }) });
};

beforeEach(() => {
  queries.length = 0;
  results = [];
  opened.length = 0;
  stat.mockReset();
  stat.mockResolvedValue({ size: 6 });
});

describe("GET /api/shop/file/[token]", () => {
  it("streams the zip of the lead's own product", async () => {
    results = [[{ product_id: "jdm-site" }]];
    const res = await get(TOKEN);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    expect(res.headers.get("content-disposition")).toBe('attachment; filename="jdm-garage-site.zip"');
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(await res.text()).toBe("PK zip");
    expect(opened).toEqual([expect.stringMatching(/\/private\/shop\/jdm-garage-site\.zip$/)]);
  });

  it("looks the token up only among emails sent in the last 14 days", async () => {
    results = [[{ product_id: "line-art-landing" }]];
    await get(TOKEN);
    expect(queries[0].text).toContain("from shop_leads where unsubscribe_token = ? and last_sent_at >= ?");
    expect(queries[0].values[0]).toBe(TOKEN);
    const since = new Date(String(queries[0].values[1])).getTime();
    expect(Date.now() - since).toBeGreaterThan(13.9 * 86_400_000);
    expect(Date.now() - since).toBeLessThan(14.1 * 86_400_000);
  });

  it("answers 404 for a malformed token without asking the database", async () => {
    expect((await get("not-a-token")).status).toBe(404);
    expect((await get("AB".repeat(32))).status).toBe(404);
    expect(queries).toHaveLength(0);
  });

  it("answers 404 for an unknown or expired token", async () => {
    results = [[]];
    expect((await get(TOKEN)).status).toBe(404);
    expect(opened).toHaveLength(0);
  });

  it("answers 404 for a product with no zip, free or paid", async () => {
    for (const product_id of ["motion-tips", "tictactoe", "ink-motion"]) {
      results = [[{ product_id }]];
      expect((await get(TOKEN)).status, product_id).toBe(404);
    }
    expect(opened).toHaveLength(0);
  });

  it("answers 503 when the database is down and 500 when the file is missing", async () => {
    results = [new Error("connection refused")];
    expect((await get(TOKEN)).status).toBe(503);
    results = [[{ product_id: "jdm-site" }]];
    stat.mockRejectedValueOnce(Object.assign(new Error("ENOENT"), { code: "ENOENT" }));
    expect((await get(TOKEN)).status).toBe(500);
  });
});
