import { use } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { PageHead } from "@/components/layout/PageHead";
import { Reveal } from "@/components/primitives/Reveal";
import { FreePdfForm } from "@/components/shop/FreePdfForm";
import { TrackVisit } from "@/components/shop/Track";
import { SHOP_PRODUCTS } from "@/content/shop";
import { buildMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/cn";
import type { Locale } from "@/lib/i18n/routing";

const H2 = "font-display text-[length:var(--text-3xl)] font-extrabold leading-[var(--leading-tight)] text-text";
const H3 = "font-display text-[length:var(--text-xl)] font-bold text-text";
const SUB = "mt-[var(--space-3)] max-w-[var(--measure)] text-[length:var(--text-base)] text-dim";
const BODY = "mt-[var(--space-2)] text-[length:var(--text-base)] text-dim";
const LINK = "text-signal-text underline underline-offset-2";

/** Every claim comes from the PDF (Mohammad's own logs and the tests it
 *  cites). Cache Keeper is his own MIT mod; nothing here is official or
 *  made by Anthropic. */
const SPLIT = ["reread", "subagents", "answers", "breaks"] as const;
const INSIDE = ["leak", "caveman", "checklist"] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "claudeLimits" });
  return buildMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/skills/claude-limits",
    locale: locale as Locale,
  });
}

/** The seventh free product: a PDF by email, no price, no checkout. */
export default function ClaudeLimitsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);

  const t = useTranslations("claudeLimits");

  return (
    <main
      id="main"
      className="min-h-dvh px-[var(--space-6)] pt-[var(--shell-top)] pb-[var(--space-22)]"
    >
      <TrackVisit productId="claude-limits" />
      <div className="min-w-0">
        <PageHead line1={t("line1")} line2={t("line2")} sub={t("sub")} />
        <Reveal className="mt-[var(--space-8)] flex flex-col gap-[var(--space-4)]">
          <p dir="auto" className="text-[length:var(--text-base)] text-dim">{t("fileNote")}</p>
          <FreePdfForm productId="claude-limits" />
        </Reveal>
      </div>

      <Image
        src={SHOP_PRODUCTS["claude-limits"].poster}
        alt={t("coverAlt")}
        width={900}
        height={1600}
        sizes="20rem"
        preload
        className="skeleton mt-[var(--space-12)] block h-auto w-full max-w-[20rem] border border-hairline"
      />

      <section id="split" aria-labelledby="split-heading" className="mt-[var(--space-22)]">
        <h2 id="split-heading" className={H2}>{t("split.title")}</h2>
        <p dir="auto" className={SUB}>{t("split.sub")}</p>
        <ol className="mt-[var(--space-8)] grid gap-[var(--space-8)] md:grid-cols-2">
          {SPLIT.map((item, i) => (
            <li key={item} className="border-t-2 border-hairline pt-[var(--space-4)]">
              <span aria-hidden className="font-mono text-[length:var(--text-sm)] text-signal-text">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 dir="auto" className={cn(H3, "mt-[var(--space-2)]")}>{t(`split.${item}.title`)}</h3>
              <p dir="auto" className={BODY}>{t(`split.${item}.body`)}</p>
            </li>
          ))}
        </ol>
        <p id="mod" dir="auto" className={cn(SUB, "mt-[var(--space-8)]")}>
          {t.rich("mod", {
            link: (chunks) => <a href="https://github.com/fadaeixlii/cache-keeper" className={LINK}>{chunks}</a>,
          })}
        </p>
      </section>

      <section id="inside" aria-labelledby="inside-heading" className="mt-[var(--space-22)]">
        <h2 id="inside-heading" className={H2}>{t("inside.title")}</h2>
        <ul className="mt-[var(--space-8)] grid gap-[var(--space-8)] lg:grid-cols-3">
          {INSIDE.map((item) => (
            <li key={item} className="border-t-2 border-hairline pt-[var(--space-4)]">
              <h3 dir="auto" className={H3}>{t(`inside.${item}.title`)}</h3>
              <p dir="auto" className={BODY}>{t(`inside.${item}.body`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="get" className="mt-[var(--space-22)] border-t border-hairline pt-[var(--space-12)]">
        <h2 id="get" className={H2}>{t("get.heading")}</h2>
        <p dir="auto" className={SUB}>{t("get.sub")}</p>
        <div className="mt-[var(--space-6)]">
          <FreePdfForm productId="claude-limits" />
        </div>
      </section>
    </main>
  );
}
