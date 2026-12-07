import { describe, it, expect, vi, beforeEach } from "vitest";

// The email a free-PDF request sends, built from the product entry and the
// visitor's language: the PDF attached from private/shop, an unsubscribe link
// in the body and in List-Unsubscribe. Resend and the file system are mocked.

const sent: Record<string, unknown>[] = [];
vi.mock("@/lib/email/resend", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/email/resend")>()),
  sendResendEmail: async (payload: Record<string, unknown>) => {
    sent.push(payload);
  },
}));

const readFile = vi.fn();
vi.mock("node:fs/promises", () => ({ readFile: (...args: unknown[]) => readFile(...args) }));

vi.mock("@/lib/db", () => ({
  sql: () => Promise.resolve([{ visitors: 0, whatsapp: 0, leads: 1, orders: 0, paid: 0 }]),
}));

const TOKEN = "ab".repeat(32);
const PDF = Buffer.from("%PDF-1.7 fake");

beforeEach(() => {
  sent.length = 0;
  readFile.mockReset();
  readFile.mockResolvedValue(PDF);
  // The production value since 2026-11-28.
  process.env.CONTACT_FROM_EMAIL = "Fadaei XLII <hello@fadaeixlii.dev>";
  process.env.SHOP_NOTIFY_EMAIL = "owner@example.com";
});

const UNSUBSCRIBE = `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://fadaeixlii.dev"}/api/shop/unsubscribe/${TOKEN}`;

describe("sendFreePdfEmail", () => {
  const send = async (locale: "en" | "de" | "nl" | "fa" | "el" = "en", productId: "motion-tips" | "ai-video-editor" = "motion-tips") => {
    const { sendFreePdfEmail } = await import("@/lib/email/shop");
    await sendFreePdfEmail({ to: "ada@example.com", productId, locale, unsubscribeToken: TOKEN });
    return sent[sent.length - 1];
  };

  it("attaches the private PDF, in the visitor's language", async () => {
    const mail = await send("de");
    const path = String(readFile.mock.calls[0][0]).replace(/\\/g, "/");
    expect(path).toMatch(/\/private\/shop\/4-motion-tips\.pdf$/);
    expect(mail).toMatchObject({
      to: "ada@example.com",
      attachments: [{ filename: "4-motion-tips.pdf", content: PDF.toString("base64") }],
    });
    expect(mail.html).toContain('dir="ltr"');
  });

  it("keeps the unsubscribe link in the text and the HTML body", async () => {
    const mail = await send();
    expect(mail.html).toContain(`href="${UNSUBSCRIBE}"`);
    expect(mail.text).toContain(UNSUBSCRIBE);
  });

  it("sends no List-Unsubscribe header, so it reads as one person's email, not a list", async () => {
    const mail = await send();
    expect(JSON.stringify(mail)).not.toMatch(/list-unsubscribe/i);
  });

  it("sends as Mohammad from Fadaei XLII, on the address in CONTACT_FROM_EMAIL", async () => {
    expect((await send()).from).toBe("Mohammad from Fadaei XLII <hello@fadaeixlii.dev>");
  });

  it("takes a bare CONTACT_FROM_EMAIL as the address", async () => {
    process.env.CONTACT_FROM_EMAIL = " hello@fadaeixlii.dev ";
    expect((await send()).from).toBe("Mohammad from Fadaei XLII <hello@fadaeixlii.dev>");
  });

  it("names the product in the subject and never says free, in every language", async () => {
    expect((await send("en", "ai-video-editor")).subject).toBe("Here's the AI Video Editor Setup you asked for");
    for (const locale of ["en", "de", "nl", "fa", "el"] as const) {
      const { subject } = await send(locale);
      expect(subject, locale).toContain("4 Motion Tips for Claude Videos");
      expect(subject, locale).not.toMatch(/free|kostenlos|gratis|رایگان|δωρεάν/i);
    }
  });

  it("sends the AI video editor PDF from private/shop under its own name", async () => {
    const mail = await send("en", "ai-video-editor");
    const path = String(readFile.mock.calls[0][0]).replace(/\\/g, "/");
    expect(path).toMatch(/\/private\/shop\/3-ai-video-editor\.pdf$/);
    expect(mail).toMatchObject({
      attachments: [{ filename: "3-ai-video-editor.pdf", content: PDF.toString("base64") }],
    });
  });

  it("attaches a product's extra files after its PDF", async () => {
    const { sendFreePdfEmail } = await import("@/lib/email/shop");
    await sendFreePdfEmail({ to: "ada@example.com", productId: "jelly-bean-jar", locale: "en", unsubscribeToken: TOKEN });
    const paths = readFile.mock.calls.map((c) => String(c[0]).replace(/\\/g, "/"));
    expect(paths).toEqual([
      expect.stringMatching(/\/private\/shop\/jelly-bean-jar-test\.pdf$/),
      expect.stringMatching(/\/private\/shop\/jelly-bean-jar\.png$/),
    ]);
    expect(sent[0].attachments).toEqual([
      { filename: "jelly-bean-jar-test.pdf", content: PDF.toString("base64") },
      { filename: "jelly-bean-jar.png", content: PDF.toString("base64") },
    ]);
  });

  it("links a product's zip instead of attaching it, and only for products with one", async () => {
    const FILE = UNSUBSCRIBE.replace("/unsubscribe/", "/file/");
    const { sendFreePdfEmail } = await import("@/lib/email/shop");
    await sendFreePdfEmail({ to: "ada@example.com", productId: "jdm-site", locale: "en", unsubscribeToken: TOKEN });
    expect(sent[0].attachments).toEqual([{ filename: "jdm-garage-site-guide.pdf", content: PDF.toString("base64") }]);
    expect(sent[0].html).toContain(`href="${FILE}"`);
    expect(sent[0].text).toContain(`Download the files (the link works for 14 days): ${FILE}`);
    const plain = await send();
    expect(JSON.stringify(plain)).not.toContain("/api/shop/file/");
  });

  it("writes Farsi right to left", async () => {
    const { sendFreePdfEmail } = await import("@/lib/email/shop");
    await sendFreePdfEmail({ to: "ada@example.com", productId: "motion-tips", locale: "fa", unsubscribeToken: TOKEN });
    expect(sent[0].html).toContain('dir="rtl"');
  });

  it("throws when the PDF is missing, so the route can say so", async () => {
    readFile.mockRejectedValueOnce(Object.assign(new Error("ENOENT"), { code: "ENOENT" }));
    const { sendFreePdfEmail } = await import("@/lib/email/shop");
    await expect(
      sendFreePdfEmail({ to: "ada@example.com", productId: "motion-tips", locale: "en", unsubscribeToken: TOKEN }),
    ).rejects.toThrow("ENOENT");
    expect(sent).toHaveLength(0);
  });
});

describe("sendShopAlertEmail", () => {
  it("still tells the owner at once when a crypto order starts, from CONTACT_FROM_EMAIL", async () => {
    const { sendShopAlertEmail } = await import("@/lib/email/shop");
    await sendShopAlertEmail({ kind: "order", productId: "ink-motion", chain: "tron", token: "USDT", amount: "6" });
    const [mail] = sent;
    expect(mail.to).toBe("owner@example.com");
    expect(mail.from).toBe("Fadaei XLII <hello@fadaeixlii.dev>");
    expect(JSON.stringify(mail)).not.toMatch(/list-unsubscribe/i);
    expect(mail.subject).toBe("Ink Motion: crypto order started (6 USDT on Tron)");
    expect(mail.html).toContain("New emails for the free PDF: 1");
  });
});
