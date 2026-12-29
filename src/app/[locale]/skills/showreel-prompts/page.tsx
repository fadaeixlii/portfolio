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

/** What Prompt Motion's longer prompt changes. The prompt itself is theirs:
 *  the PDF links to their page, this one names them in plain text only. */
const CHANGES = ["idea", "beat", "banned", "blur", "check"] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "showreelPrompts" });
  return buildMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/skills/showreel-prompts",
    locale: locale as Locale,
  });
}

/** The third free product: a PDF by email, no price, no checkout. */
export default function ShowreelPromptsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);

  const t = useTranslations("showreelPrompts");

  return (
    <main
      id="main"
      className="min-h-dvh px-[var(--space-6)] pt-[var(--shell-top)] pb-[var(--space-22)]"
    >
      <TrackVisit productId="showreel-prompts" />
      <div className="min-w-0">
        <PageHead line1={t("line1")} line2={t("line2")} sub={t("sub")} />
        <Reveal className="mt-[var(--space-8)] flex flex-col gap-[var(--space-4)]">
          <p dir="auto" className="text-[length:var(--text-base)] text-dim">{t("fileNote")}</p>
          <FreePdfForm productId="showreel-prompts" />
        </Reveal>
      </div>

      <Image
        src={SHOP_PRODUCTS["showreel-prompts"].poster}
        alt={t("coverAlt")}
        width={900}
        height={1600}
        sizes="20rem"
        preload
        className="skeleton mt-[var(--space-12)] block h-auto w-full max-w-[20rem] border border-hairline"
      />

      <section aria-labelledby="library" className="mt-[var(--space-22)]">
        <h2 id="library" className={H2}>{t("library.title")}</h2>
        <p dir="auto" className={SUB}>{t("library.body")}</p>
      </section>

      <section aria-labelledby="one-line" className="mt-[var(--space-22)]">
        <h2 id="one-line" className={H2}>{t("oneLine.title")}</h2>
        <p dir="auto" className={SUB}>{t("oneLine.body")}</p>
      </section>

      <section id="changes" aria-labelledby="changes-heading" className="mt-[var(--space-22)]">
        <h2 id="changes-heading" className={H2}>{t("changes.title")}</h2>
        <p dir="auto" className={SUB}>{t("changes.sub")}</p>
        <ol className="mt-[var(--space-8)] grid gap-[var(--space-8)] md:grid-cols-2 lg:grid-cols-3">
          {CHANGES.map((change, i) => (
            <li key={change} className="border-t-2 border-hairline pt-[var(--space-4)]">
              <span aria-hidden className="font-mono text-[length:var(--text-sm)] text-signal-text">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 dir="auto" className={cn(H3, "mt-[var(--space-2)]")}>{t(`changes.${change}.title`)}</h3>
              <p dir="auto" className={BODY}>{t(`changes.${change}.body`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="vertical" className="mt-[var(--space-22)]">
        <h2 id="vertical" className={H2}>{t("vertical.title")}</h2>
        <p dir="auto" className={SUB}>{t("vertical.body")}</p>
      </section>

      <section aria-labelledby="get" className="mt-[var(--space-22)] border-t border-hairline pt-[var(--space-12)]">
        <h2 id="get" className={H2}>{t("get.heading")}</h2>
        <p dir="auto" className={SUB}>{t("get.sub")}</p>
        <div className="mt-[var(--space-6)]">
          <FreePdfForm productId="showreel-prompts" />
        </div>
      </section>
    </main>
  );
}
