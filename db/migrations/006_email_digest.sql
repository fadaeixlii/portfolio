-- The owner's daily summary email (src/lib/email/digest.ts) and the log the
-- free-PDF form's caps count (src/app/api/shop/lead).
--
-- Visits, WhatsApp taps and free-PDF requests no longer email the owner one
-- by one; they are in the summary. shop_events.emailed stays, unused: the
-- previous image (the deploy's rollback) still writes it, and new rows take
-- its default.

-- One row per local day. The scheduler claims a day with
-- `insert ... on conflict do nothing returning`, so a restart or a second
-- container can never send the same day twice. A failed send deletes its
-- claim so a later check retries. The newest `sent_at` is where the next
-- summary's window starts.
create table if not exists digest_runs (
  day date primary key,
  claimed_at timestamptz not null default now(),
  sent_at timestamptz
);

-- One row per free-PDF email that actually went out, for the per-address and
-- whole-site daily caps. Counted here, not guessed from
-- shop_leads.last_sent_at, which only remembers the latest send per product.
-- ponytail: never pruned, like shop_events. Rows are tiny.
create table if not exists shop_pdf_emails (
  id bigint generated always as identity primary key,
  lead_id uuid not null references shop_leads (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists shop_pdf_emails_created_idx
  on shop_pdf_emails (created_at desc);

create index if not exists shop_pdf_emails_lead_created_idx
  on shop_pdf_emails (lead_id, created_at desc);
