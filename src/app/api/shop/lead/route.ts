import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { sendFreePdfEmail } from "@/lib/email/shop";
import { looksLikeBot } from "@/lib/http/form-bot";
import { dailyVisitor } from "@/lib/shop/visitor";
import { leadSchema } from "@/lib/validation/lead";
import { SHOP_RULES } from "@/content/shop";

export const dynamic = "force-dynamic";

type Lead = { id: string; unsubscribe_token: string; send: boolean };

/**
 * A free product's PDF by email, from the form on its page. Puts the address
 * on the list, emails the PDF at most once per address and product per
 * SHOP_RULES.leadResendMinutes, and answers the same `{ ok: true }` whether
 * the address was new, already listed, inside that window or past its daily
 * cap, so the form cannot be used to learn who is on the list.
 *
 * Every email it sends goes to an address a stranger typed, so it is fenced
 * in: a honeypot and a minimum time on the page (bots get `{ ok: true }` and
 * nothing else), per-visitor caps (429), a per-address cap (silent) and a
 * whole-site daily cap (503), all in SHOP_RULES. Requests are recorded for
 * the owner's daily summary; nothing here emails the owner.
 */
export async function POST(request: Request) {
  const json: unknown = await request.json().catch(() => null);
  const parsed = leadSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  const { email, productId, locale, website, formRenderedAt } = parsed.data;
  if (looksLikeBot(website, formRenderedAt, SHOP_RULES.minFormSeconds)) {
    // Same answer as a real request; nothing stored, nothing sent.
    return NextResponse.json({ ok: true });
  }
  const visitor = dailyVisitor(request);
  const windowStart = new Date(Date.now() - SHOP_RULES.leadResendMinutes * 60_000).toISOString();

  let lead: Lead | undefined;
  // Fails closed, like the order route: with no database there is no limit,
  // so nothing is sent and the form shows its error.
  try {
    const [seen] = await sql<{ day: number; hour: number; address: number; site: number }[]>`
      select
        (select count(*)::int from shop_events
          where visitor = ${visitor} and kind = 'signup'
            and created_at > now() - interval '24 hours') as day,
        (select count(*)::int from shop_events
          where visitor = ${visitor} and kind = 'signup'
            and created_at > now() - interval '1 hour') as hour,
        (select count(*)::int from shop_pdf_emails e join shop_leads l on l.id = e.lead_id
          where l.email = ${email} and e.created_at > now() - interval '24 hours') as address,
        (select count(*)::int from shop_pdf_emails
          where created_at > now() - interval '24 hours') as site
    `;
    if (seen.day >= SHOP_RULES.maxLeadsPerVisitorPerDay || seen.hour >= SHOP_RULES.maxLeadsPerVisitorPerHour) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    }
    // Resend's daily quota is shared with sales and bookings: past this the
    // form says "try later" to everyone alike, so it gives nothing away.
    if (seen.site >= SHOP_RULES.maxPdfEmailsPerDay) {
      return NextResponse.json({ error: "server" }, { status: 503 });
    }

    // Past its daily cap an address is left as it is: no send, no claim.
    if (seen.address < SHOP_RULES.maxPdfEmailsPerAddressPerDay) {
      // Asking again is joining again: an address is on the list or off it,
      // for every product at once.
      await sql`
        update shop_leads set unsubscribed_at = null
        where email = ${email} and unsubscribed_at is not null
      `;
      // The resend window is decided here, in one statement, so two requests
      // in the same second cannot both send. `now()` is fixed for the
      // statement: `last_sent_at = now()` means this request claimed the send.
      [lead] = await sql<Lead[]>`
        insert into shop_leads (email, product_id, locale, last_sent_at)
        values (${email}, ${productId}, ${locale}, now())
        on conflict (email, product_id) do update set
          locale = excluded.locale,
          last_sent_at = case
            when shop_leads.last_sent_at is null or shop_leads.last_sent_at < ${windowStart} then now()
            else shop_leads.last_sent_at
          end
        returning id, unsubscribe_token, last_sent_at = now() as send
      `;
    }
    // Every request that got this far counts, for the per-visitor caps and
    // the owner's daily summary.
    await sql`
      insert into shop_events ${sql({ kind: "signup", product_id: productId, visitor, locale })}
    `;
  } catch (error) {
    console.error("shop lead failed", error);
    return NextResponse.json({ error: "server" }, { status: 503 });
  }

  if (lead?.send) {
    const { id, unsubscribe_token } = lead;
    try {
      await sendFreePdfEmail({ to: email, productId, locale, unsubscribeToken: unsubscribe_token });
    } catch (error) {
      console.error("free pdf email failed", productId, error);
      // The email never left, so free the window: a retry may send at once.
      await sql`update shop_leads set last_sent_at = null where id = ${id}`.catch(() => {});
      return NextResponse.json({ error: "server" }, { status: 502 });
    }
    // The caps above count these rows. The email is already out, so a failed
    // insert is logged, not answered as an error.
    // ponytail: two requests in the same instant can both pass the caps and
    // overshoot by one each; a lock would close that, it has not been needed.
    await sql`insert into shop_pdf_emails ${sql({ lead_id: id })}`.catch((error) =>
      console.error("pdf email log failed", id, error),
    );
  }

  return NextResponse.json({ ok: true });
}
