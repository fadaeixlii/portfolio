import "server-only";
import { sql } from "@/lib/db";
import { escapeHtml, sendResendEmail } from "@/lib/email/resend";
import { fromEmail, ownerEmail } from "@/lib/email/shop";
import { SITE_URL } from "@/lib/seo/metadata";
import { SHOP_PRODUCTS, type ProductId } from "@/content/shop";

/**
 * The owner's daily summary: shop visits, WhatsApp taps, free-PDF requests,
 * orders and sales per product, plus how many contact messages and calls
 * came in, since the last summary. One email a day at DIGEST_HOUR in
 * DIGEST_TIMEZONE, started by src/instrumentation.ts.
 *
 * Once a day, even with restarts or two containers: each local day is
 * claimed with one insert into digest_runs, and only the request that
 * inserted the row sends. A failed send deletes the claim so the next check
 * retries; after a send the claim is never released, so a hiccup can skip
 * at most a day (the next summary then covers both), never send twice.
 */

type Env = Record<string, string | undefined>;

const DEFAULT_TIME_ZONE = "Asia/Tehran";
const DEFAULT_HOUR = 9;
export const DIGEST_CHECK_MS = 5 * 60_000;

/** On in production with a Resend key, or with DIGEST_ENABLED=1 (and the
 *  key); DIGEST_ENABLED=0 turns it off anywhere, which the Playwright server
 *  sets. `next build` never calls register(), so a build never starts it. */
export function digestEnabled(env: Env): boolean {
  if (!env.RESEND_API_KEY || env.DIGEST_ENABLED === "0") return false;
  return env.NODE_ENV === "production" || env.DIGEST_ENABLED === "1";
}

/** DIGEST_TIMEZONE and DIGEST_HOUR, each falling back to its default when
 *  unset or invalid (an unknown zone, an hour outside 0-23). */
export function digestConfig(env: Env): { timeZone: string; hour: number } {
  let timeZone = env.DIGEST_TIMEZONE || DEFAULT_TIME_ZONE;
  try {
    new Intl.DateTimeFormat("en", { timeZone });
  } catch {
    timeZone = DEFAULT_TIME_ZONE;
  }
  const hour = Number(env.DIGEST_HOUR || DEFAULT_HOUR);
  return { timeZone, hour: Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : DEFAULT_HOUR };
}

/** The wall-clock day ("2026-12-02") and hour (0-23) in `timeZone` at `now`. */
export function localDayHour(now: Date, timeZone: string): { day: string; hour: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return { day: `${part("year")}-${part("month")}-${part("day")}`, hour: Number(part("hour")) };
}

/** The local day whose summary is due at `now`: today once the wall clock
 *  has reached `hour`, null before it. Whether it was already sent is the
 *  database's call (the claim), not this function's. */
export function dueDigestDay(now: Date, timeZone: string, hour: number): string | null {
  const local = localDayHour(now, timeZone);
  return local.hour >= hour ? local.day : null;
}

export type ProductDigest = {
  productId: string;
  visitors: number;
  whatsapp: number;
  /** Free-PDF requests that passed the form's bot checks and caps. */
  requests: number;
  orders: number;
  sales: number;
  /** What the sales brought, per token, in token units. */
  amounts: Record<string, number>;
};

export type DigestStats = {
  /** Only products that had something happen. */
  products: ProductDigest[];
  /** Distinct visitors across every shop page (one person on two pages is one). */
  visitors: number;
  messages: number;
  calls: number;
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function salesText(sales: number, amounts: Record<string, number>): string {
  const paid = Object.entries(amounts).map(([token, amount]) => `${amount} ${token}`);
  return paid.length ? `${sales} (${paid.join(", ")})` : String(sales);
}

function list(row: Omit<ProductDigest, "productId">, visitors: number): string {
  return (
    "<ul>" +
    `<li>Visitors: ${visitors}</li>` +
    `<li>WhatsApp taps: ${row.whatsapp}</li>` +
    `<li>Free-PDF requests: ${row.requests}</li>` +
    `<li>Crypto orders started: ${row.orders}</li>` +
    `<li>Sales: ${escapeHtml(salesText(row.sales, row.amounts))}</li>` +
    "</ul>"
  );
}

/** The summary's subject and plain HTML. Everything that is not a number is
 *  escaped. */
export function buildDigest(
  stats: DigestStats,
  window: { from: Date; to: Date },
  timeZone: string,
  adminUrl: string,
): { subject: string; html: string } {
  const day = new Intl.DateTimeFormat("en-GB", { timeZone, day: "numeric", month: "short" }).format(window.to);
  const since = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(window.from);

  const total: Omit<ProductDigest, "productId"> = { visitors: 0, whatsapp: 0, requests: 0, orders: 0, sales: 0, amounts: {} };
  for (const p of stats.products) {
    total.whatsapp += p.whatsapp;
    total.requests += p.requests;
    total.orders += p.orders;
    total.sales += p.sales;
    for (const [token, amount] of Object.entries(p.amounts)) {
      total.amounts[token] = (total.amounts[token] ?? 0) + amount;
    }
  }

  const subject = `Daily summary: ${day} (${plural(total.sales, "sale")}, ${plural(stats.visitors, "visitor")})`;
  const admin = `<a href="${escapeHtml(adminUrl)}">${escapeHtml(adminUrl)}</a>`;
  let html = `<p>Since ${escapeHtml(since)} (${escapeHtml(timeZone)}).</p>`;

  if (!stats.products.length && !stats.messages && !stats.calls) {
    return { subject, html: html + `<p>Nothing happened since the last summary.</p><p>${admin}</p>` };
  }

  for (const p of stats.products) {
    const name = SHOP_PRODUCTS[p.productId as ProductId]?.name ?? p.productId;
    html += `<p><strong>${escapeHtml(name)}</strong></p>` + list(p, p.visitors);
  }
  html += "<p><strong>All products</strong></p>" + list(total, stats.visitors);
  html += `<p>Contact messages: ${stats.messages}. Calls booked: ${stats.calls}. They are in ${admin}.</p>`;
  return { subject, html };
}

/** Everything the summary counts between `from` and `to`. */
async function collectDigestStats(from: string, to: string): Promise<DigestStats> {
  const [events, orders, sales, [other]] = await Promise.all([
    sql<{ product_id: string; visitors: number; whatsapp: number; requests: number }[]>`
      select product_id,
        (count(distinct visitor) filter (where kind = 'visit'))::int as visitors,
        (count(*) filter (where kind = 'whatsapp'))::int as whatsapp,
        (count(*) filter (where kind = 'signup'))::int as requests
      from shop_events
      where created_at >= ${from} and created_at < ${to}
      group by product_id
    `,
    sql<{ product_id: string; orders: number }[]>`
      select product_id, count(*)::int as orders from shop_orders
      where created_at >= ${from} and created_at < ${to}
      group by product_id
    `,
    // ponytail: every token sold is a 6-decimal stablecoin (SHOP_CHAINS);
    // group by chain too if one ever is not.
    sql<{ product_id: string; token: string; sales: number; amount: string }[]>`
      select product_id, token, count(*)::int as sales, sum(amount)::text as amount from shop_orders
      where status = 'paid' and paid_at >= ${from} and paid_at < ${to}
      group by product_id, token
    `,
    sql<{ visitors: number; messages: number; calls: number }[]>`
      select
        (select count(distinct visitor)::int from shop_events
          where kind = 'visit' and created_at >= ${from} and created_at < ${to}) as visitors,
        (select count(*)::int from contact_messages
          where created_at >= ${from} and created_at < ${to}) as messages,
        (select count(*)::int from bookings
          where status <> 'orphaned' and created_at >= ${from} and created_at < ${to}) as calls
    `,
  ]);

  const products = new Map<string, ProductDigest>();
  const row = (productId: string) => {
    let p = products.get(productId);
    if (!p) {
      p = { productId, visitors: 0, whatsapp: 0, requests: 0, orders: 0, sales: 0, amounts: {} };
      products.set(productId, p);
    }
    return p;
  };
  for (const e of events) Object.assign(row(e.product_id), { visitors: e.visitors, whatsapp: e.whatsapp, requests: e.requests });
  for (const o of orders) row(o.product_id).orders = o.orders;
  for (const s of sales) {
    const p = row(s.product_id);
    p.sales += s.sales;
    p.amounts[s.token] = Number(s.amount) / 1e6;
  }
  return { products: [...products.values()], visitors: other.visitors, messages: other.messages, calls: other.calls };
}

/**
 * One check: sends today's summary if it is due and nobody has claimed it.
 * Never throws (it runs on a timer); every failure is logged.
 */
export async function runDigestCheck(now: Date, timeZone: string, hour: number): Promise<void> {
  const day = dueDigestDay(now, timeZone, hour);
  const to = ownerEmail();
  if (!day || !to) return;

  try {
    const claimed = await sql`
      insert into digest_runs (day) values (${day})
      on conflict (day) do nothing
      returning day
    `;
    if (!claimed.length) return;
  } catch (error) {
    console.error("digest claim failed", day, error);
    return;
  }

  const end = now.toISOString();
  try {
    const [last] = await sql<{ sent_at: string | Date | null }[]>`
      select max(sent_at) as sent_at from digest_runs
    `;
    // The window runs from the last summary's end; the first one looks back a day.
    const from = last?.sent_at ? new Date(last.sent_at) : new Date(now.getTime() - 86_400_000);
    const stats = await collectDigestStats(from.toISOString(), end);
    const mail = buildDigest(stats, { from, to: now }, timeZone, `${SITE_URL}/admin`);
    await sendResendEmail({ from: fromEmail(), to, subject: mail.subject, html: mail.html });
  } catch (error) {
    console.error("digest failed, a later check retries", day, error);
    await sql`delete from digest_runs where day = ${day} and sent_at is null`.catch(() => {});
    return;
  }

  // `sent_at` is the window's end, so the next window starts exactly here.
  await sql`update digest_runs set sent_at = ${end} where day = ${day}`.catch((error) =>
    console.error("digest sent but not marked; the next summary repeats this window", day, error),
  );
}

/** Starts the five-minute check. Called once, from register(). */
export function startDigestSchedule(env: Env = process.env): void {
  if (!digestEnabled(env)) return;
  const { timeZone, hour } = digestConfig(env);
  console.log(`digest: daily at ${hour}:00 ${timeZone}, checked every 5 minutes`);
  // unref: the timer alone never keeps a process alive.
  setInterval(() => void runDigestCheck(new Date(), timeZone, hour), DIGEST_CHECK_MS).unref();
}
