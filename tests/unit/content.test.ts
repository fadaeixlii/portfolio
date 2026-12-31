import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { getProjects, getExperience, getStack, getCaseStudies } from "@/content";

const BANNED = [
  "10,000", "10k+", "sub-second", "100% deployment", "five critical",
  "40%", "14 to 5", "10-15%", "+44", "Greece & Iran", "Athens & Mashhad",
  "seven years", "7+ years", "co-founder",
];

const LOCALES = ["en", "de", "nl", "fa", "el"] as const;
const messages = () =>
  LOCALES.map((locale) =>
    readFileSync(`src/messages/${locale}.json`, "utf8"),
  );

describe("content", () => {
  it("loads projects with required fields", () => {
    const projects = getProjects();
    expect(projects.length).toBeGreaterThan(0);
    for (const p of projects) {
      expect(p.slug).toMatch(/^[a-z0-9-]+$/);
      expect(p.summary.length).toBeLessThanOrEqual(140);
    }
  });

  it("carries no banned claim anywhere in the content tree", () => {
    const blob = JSON.stringify([
      getProjects(),
      getExperience(),
      getStack(),
      getCaseStudies(),
    ]);
    for (const phrase of BANNED) {
      expect(blob.toLowerCase()).not.toContain(phrase.toLowerCase());
    }
  });

  it("carries no banned claim in any locale's messages", () => {
    const blob = messages().join("\n");
    for (const phrase of BANNED) {
      expect(blob.toLowerCase()).not.toContain(phrase.toLowerCase());
    }
  });

  it("explains every project in detail", () => {
    for (const c of getCaseStudies()) {
      // No source to trace more than the summary to.
      if (c.slug === "3gaam") continue;
      expect(c.how.length, `${c.slug}: how`).toBeGreaterThanOrEqual(3);
      expect(c.decisions.length, `${c.slug}: decisions`).toBeGreaterThanOrEqual(2);
    }
  });

  it("lists results best first with one setup in use", () => {
    for (const { slug, results } of getCaseStudies()) {
      if (!results) continue;
      const values = results.rows.map((r) => Number(r.value));
      expect(values, slug).toEqual([...values].sort((a, b) => b - a));
      expect(results.rows.filter((r) => r.picked), slug).toHaveLength(1);
    }
  });

  it("orders experience newest first", () => {
    const years = getExperience().map((e) => e.startYear);
    expect([...years].sort((a, b) => b - a)).toEqual(years);
  });

  it("states the real page count under the CV download", () => {
    const pdf = readFileSync("public/cv/Mohammad-M-Khani-AI-Engineer.pdf", "latin1");
    expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(2);
    const notes = messages().map((raw) => JSON.parse(raw).home.about.cvNote);
    expect(notes).toEqual([
      "PDF, two pages",
      "PDF, zwei Seiten",
      "PDF, twee pagina's",
      "پی‌دی‌اف، دو صفحه",
      "PDF, δύο σελίδες",
    ]);
  });
});
