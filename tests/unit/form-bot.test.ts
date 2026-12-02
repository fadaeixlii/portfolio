import { describe, it, expect } from "vitest";
import { looksLikeBot } from "@/lib/http/form-bot";

// The free-PDF and contact forms' silent bot check: a filled honeypot, a
// post under the minimum time, or no render time at all.

const NOW = 1_800_000_000_000;

describe("looksLikeBot", () => {
  it("passes a person: empty honeypot, two seconds or more on the page", () => {
    expect(looksLikeBot(undefined, NOW - 2000, 2, NOW)).toBe(false);
    expect(looksLikeBot("", NOW - 60_000, 2, NOW)).toBe(false);
  });

  it("catches a filled honeypot, however slow", () => {
    expect(looksLikeBot("https://spam.example", NOW - 60_000, 2, NOW)).toBe(true);
  });

  it("catches a post under the minimum, or with no render time", () => {
    expect(looksLikeBot(undefined, NOW - 1999, 2, NOW)).toBe(true);
    expect(looksLikeBot(undefined, NOW, 2, NOW)).toBe(true);
    expect(looksLikeBot(undefined, undefined, 2, NOW)).toBe(true);
  });

  it("passes a render time in the future: the visitor's clock runs ahead", () => {
    expect(looksLikeBot(undefined, NOW + 30_000, 2, NOW)).toBe(false);
  });
});
