import { z } from "zod";

export const projectSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string(),
  /** One line an eight-year-old could follow. Hard cap keeps the grid honest. */
  summary: z.string().max(140),
  domain: z.string(),
  year: z.number().int().min(2018).max(2030),
  role: z.string(),
  stack: z.array(z.string()).min(1).max(8),
  href: z.string().url().optional(),
  /**
   * Extra places the thing actually ships — app stores, a company page.
   * Separate from `href` so the primary link stays unambiguous and a project
   * with no live site can still carry its store listings.
   */
  links: z
    .array(z.object({ label: z.string(), href: z.string().url() }))
    .max(4)
    .default([]),
  featured: z.boolean().default(false),
});

export const experienceSchema = z.object({
  company: z.string(),
  role: z.string(),
  startYear: z.number().int(),
  period: z.string(),
  location: z.string(),
  /** Two sentences maximum. The timeline is scanned, not read. */
  summary: z.string().max(260),
  products: z.array(z.string()).default([]),
  stack: z.array(z.string()).min(1).max(10),
});

export const stackGroupSchema = z.object({
  name: z.string(),
  items: z.array(z.string()).min(1),
});

/** A short heading and one or two sentences under it. */
const pointSchema = z.object({ title: z.string().max(60), text: z.string().max(320) });

export const caseStudySchema = z.object({
  slug: z.string(),
  problem: z.string(),
  approach: z.array(z.string()).min(2).max(6),
  /** The running system, step by step: what happens to one request, order or job. */
  how: z.array(pointSchema).max(6).default([]),
  /** A choice that had a real alternative, and the reason for it. */
  decisions: z.array(pointSchema).max(4).default([]),
  /** A measured comparison. Every row comes from the same test. */
  results: z
    .object({
      metric: z.string(),
      rows: z
        .array(z.object({ label: z.string(), value: z.string(), picked: z.boolean().default(false) }))
        .min(2)
        .max(8),
      note: z.string(),
      link: z.object({ label: z.string(), href: z.string().url() }).optional(),
    })
    .optional(),
  outcome: z.string(),
  /** What it does not do, or what the numbers do not prove. */
  limits: z.array(z.string()).max(3).default([]),
  /** Only numbers with a source. Empty is acceptable and often correct. */
  figures: z
    .array(z.object({ value: z.string(), label: z.string() }))
    .max(3)
    .default([]),
});

export type Project = z.infer<typeof projectSchema>;
export type ExperienceEntry = z.infer<typeof experienceSchema>;
export type StackGroup = z.infer<typeof stackGroupSchema>;
export type CaseStudy = z.infer<typeof caseStudySchema>;
