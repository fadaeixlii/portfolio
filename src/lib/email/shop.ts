import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createTranslator } from "next-intl";
import { sql } from "@/lib/db";
import { sendResendEmail, escapeHtml } from "@/lib/email/resend";
import { isRtl, type Locale } from "@/lib/i18n/routing";
import { SITE_URL } from "@/lib/seo/metadata";
import { SHOP_PRODUCTS, type FreeProductId, type ProductId } from "@/content/shop";
import en from "@/messages/en.json";
import de from "@/messages/de.json";
import nl from "@/messages/nl.json";
import fa from "@/messages/fa.json";
import el from "@/messages/el.json";

export type ShopSaleEmailInput = {
  orderId: string;
  productId: string;
  chain: "eth" | "tron";
  token: string;
  /** Human units, as received on chain. */
  amount: string;
  txHash: string;
};

/** The one shop event that still emails the owner at once. Visits, WhatsApp
 *  taps and free-PDF requests are counted in the daily summary instead
 *  (src/lib/email/digest.ts). */
export type ShopAlert = { kind: "order"; productId: ProductId; chain: "eth" | "tron"; token: string; amount: string };

const EXPLORER = {
  eth: "https://etherscan.io/tx/",
  tron: "https://tronscan.org/#/transaction/",
};

const CHAIN_NAME = { eth: "Ethereum", tron: "Tron" };

/** Shop alerts and the daily summary may go to their own inbox; otherwise
 *  the contact inbox. */
export function ownerEmail(): string | undefined {
  return process.env.SHOP_NOTIFY_EMAIL || process.env.CONTACT_TO_EMAIL;
}

export function fromEmail(): string {
  return process.env.CONTACT_FROM_EMAIL ?? "Portfolio <onboarding@resend.dev>";
}

/** The free-PDF email comes from a person, on the same address: "Name
 *  <addr>" in CONTACT_FROM_EMAIL gives its addr, a bare value is the addr. */
function freePdfFrom(): string {
  const value = fromEmail();
  const address = value.match(/<([^>]+)>/)?.[1] ?? value;
  return `Mohammad from Fadaei XLII <${address.trim()}>`;
}

function productName(productId: string): string {
  return SHOP_PRODUCTS[productId as ProductId]?.name ?? productId;
}

/** The last 24 hours on one product, for the footer of every shop email. */
async function last24h(productId: string): Promise<string> {
  try {
    const [row] = await sql<{ visitors: number; whatsapp: number; leads: number; orders: number; paid: number }[]>`
      select
        (select count(distinct visitor)::int from shop_events
          where kind = 'visit' and product_id = ${productId}
            and created_at > now() - interval '24 hours') as visitors,
        (select count(*)::int from shop_events
          where kind = 'whatsapp' and product_id = ${productId}
            and created_at > now() - interval '24 hours') as whatsapp,
        (select count(*)::int from shop_leads
          where product_id = ${productId}
            and created_at > now() - interval '24 hours') as leads,
        (select count(*)::int from shop_orders
          where product_id = ${productId}
            and created_at > now() - interval '24 hours') as orders,
        (select count(*)::int from shop_orders
          where product_id = ${productId} and status = 'paid'
            and paid_at > now() - interval '24 hours') as paid
    `;
    return (
      `<p>Last 24 hours on ${escapeHtml(productName(productId))}:</p><ul>` +
      `<li>Visitors: ${row.visitors}</li>` +
      `<li>WhatsApp taps: ${row.whatsapp}</li>` +
      `<li>New emails for the free PDF: ${row.leads}</li>` +
      `<li>Crypto orders started: ${row.orders}</li>` +
      `<li>Paid: ${row.paid}</li></ul>`
    );
  } catch (error) {
    console.error("shop totals failed", error);
    return "";
  }
}

/**
 * Tells the owner someone started a crypto order. Never throws: it runs
 * after the response, and a lost alert must not break the checkout.
 */
export async function sendShopAlertEmail(alert: ShopAlert): Promise<void> {
  try {
    const to = ownerEmail();
    if (!to) return;

    const name = productName(alert.productId);
    await sendResendEmail({
      from: fromEmail(),
      to,
      subject: escapeHtml(
        `${name}: crypto order started (${alert.amount} ${alert.token} on ${CHAIN_NAME[alert.chain]})`,
      ),
      html:
        "<p>They have the wallet address now. Another email comes if the payment is verified.</p>" +
        (await last24h(alert.productId)),
    });
  } catch (error) {
    console.error("shop alert email failed", alert.kind, error);
  }
}

/**
 * Tells the owner a sale went through. Never throws: the order is already
 * marked paid and the buyer already has the link, so a Resend failure is
 * logged, not surfaced.
 */
export async function sendShopSaleEmail(input: ShopSaleEmailInput): Promise<void> {
  try {
    const to = ownerEmail();
    if (!to) return;

    const rows = [
      ["Product", productName(input.productId)],
      ["Chain", CHAIN_NAME[input.chain]],
      ["Token", input.token],
      ["Amount", input.amount],
      ["Tx hash", input.txHash],
      ["Order", input.orderId],
    ]
      .map(([label, value]) => `<li>${label}: ${escapeHtml(value)}</li>`)
      .join("");
    const link = escapeHtml(`${EXPLORER[input.chain]}${input.txHash}`);

    await sendResendEmail({
      from: fromEmail(),
      to,
      subject: `Sold: ${escapeHtml(productName(input.productId))} (${input.amount} ${escapeHtml(input.token)})`,
      html: `<ul>${rows}</ul><p><a href="${link}">${link}</a></p>` + (await last24h(input.productId)),
    });
  } catch (error) {
    console.error("shop sale email failed", input.orderId, error);
  }
}

const MESSAGES = { en, de, nl, fa, el };

/** The link in every email to the list. Also in the owner's CSV, for later
 *  emails to the list, which need one per address. */
export function unsubscribeUrl(token: string): string {
  return `${SITE_URL}/api/shop/unsubscribe/${token}`;
}

/** A free product's zip, for the address that asked (the same per-address
 *  token as the unsubscribe link: all it can do is fetch this one zip, or
 *  take the address off the list). */
export function freeFileUrl(token: string): string {
  return `${SITE_URL}/api/shop/file/${token}`;
}

/**
 * A free product's PDF, attached, to the address the form gave, in the
 * visitor's language. Throws (missing file, Resend failure): the route then
 * answers an error so the visitor can try again. The address only goes in
 * `to`; nothing the visitor typed reaches the body.
 *
 * Kept like a one-to-one email so Gmail files it in Primary: a person as the
 * sender, no "free" in the subject, short and plain (no images, buttons or
 * extra links), no List-Unsubscribe header (that header marks bulk mail).
 * The unsubscribe link stays in the body, where the privacy page promises it.
 */
export async function sendFreePdfEmail(input: {
  to: string;
  productId: FreeProductId;
  locale: Locale;
  unsubscribeToken: string;
}): Promise<void> {
  const product = SHOP_PRODUCTS[input.productId];
  // Outside public/ on purpose: this email is the only way to the file.
  const dir = join(process.cwd(), "private", "shop");
  const files = [product.pdf, ...("attach" in product ? product.attach : [])];
  const contents = await Promise.all(files.map((file) => readFile(join(dir, file))));
  const zip = "zip" in product ? freeFileUrl(input.unsubscribeToken) : null;
  const t = createTranslator({ locale: input.locale, messages: MESSAGES[input.locale], namespace: "freePdf.email" });
  const url = unsubscribeUrl(input.unsubscribeToken);
  const name = product.name;
  const p = (text: string) => `<p>${escapeHtml(text)}</p>`;

  await sendResendEmail({
    from: freePdfFrom(),
    to: input.to,
    subject: t("subject", { name }),
    text: [t("body", { name }), ...(zip ? [`${t("download")} ${zip}`] : []), `${t("list")} ${t("unsubscribe")}: ${url}`, t("signoff")].join("\n\n"),
    html:
      `<div dir="${isRtl(input.locale) ? "rtl" : "ltr"}">` +
      p(t("body", { name })) +
      (zip ? `<p>${escapeHtml(t("download"))} <a href="${escapeHtml(zip)}">${escapeHtml(zip)}</a></p>` : "") +
      `<p>${escapeHtml(t("list"))} <a href="${escapeHtml(url)}">${escapeHtml(t("unsubscribe"))}</a></p>` +
      p(t("signoff")) +
      "</div>",
    attachments: files.map((filename, i) => ({ filename, content: contents[i].toString("base64") })),
  });
}
