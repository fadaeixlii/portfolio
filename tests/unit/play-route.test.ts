import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GET } from "@/app/play/[...path]/route";

// GET /play/<game>/...: a game's files from private/shop/play/, and nothing
// outside that folder. A real temporary folder, no mocks but the cwd.

const root = mkdtempSync(join(tmpdir(), "play-"));
const game = join(root, "private", "shop", "play", "demo");

beforeAll(() => {
  mkdirSync(join(game, "glb"), { recursive: true });
  writeFileSync(join(game, "index.html"), "<p>game</p>");
  writeFileSync(join(game, "game.js"), "1");
  writeFileSync(join(game, ".secret"), "no");
  writeFileSync(join(game, "glb", "demon.glb.bin"), "model");
  writeFileSync(join(root, "private", "shop", "paid.zip"), "paid");
  vi.spyOn(process, "cwd").mockReturnValue(root);
});
afterAll(() => {
  vi.restoreAllMocks();
  rmSync(root, { recursive: true, force: true });
});

const get = (...path: string[]) =>
  GET(new Request("http://localhost/play"), { params: Promise.resolve({ path }) });

describe("GET /play/[...path]", () => {
  it("serves the page fresh and the models cached", async () => {
    const page = await get("demo", "index.html");
    expect(page.status).toBe(200);
    expect(page.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(page.headers.get("cache-control")).toBe("no-cache");
    expect(await page.text()).toBe("<p>game</p>");

    const model = await get("demo", "glb", "demon.glb.bin");
    expect(model.headers.get("content-type")).toBe("application/octet-stream");
    expect(model.headers.get("content-length")).toBe("5");
    expect(model.headers.get("cache-control")).toBe("public, max-age=86400");
    expect(await model.text()).toBe("model");

    const code = await get("demo", "game.js");
    expect(code.headers.get("content-type")).toContain("text/javascript");
    expect(code.headers.get("cache-control")).toBe("public, max-age=300");
    await code.text();
  });

  it.each([
    [["..", "paid.zip"]],
    [["demo", "..", "..", "paid.zip"]],
    [["../paid.zip"]],
    [["..\\paid.zip"]],
    [["demo", ".secret"]],
    [["demo"]],
    [["demo", "nothing.js"]],
  ])("answers 404 for %j", async (path) => {
    expect((await get(...path)).status).toBe(404);
  });
});
