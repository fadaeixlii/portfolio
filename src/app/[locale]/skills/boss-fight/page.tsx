import { use } from "react";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { BODY, FreeProductPage, H2, H3, SUB } from "@/components/shop/FreeProductPage";
import { buildMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/cn";
import type { Locale } from "@/lib/i18n/routing";

/** The nine prompts, in the reel's and the PDF's order. */
const STEPS = ["body", "skin", "past", "light", "air", "hit", "impact", "weight", "camera"] as const;
const INSIDE = ["guide", "models", "game"] as const;
/** The toy, the "make it realistic" run, and the game after the nine steps. */
const VIDEOS = ["plain", "realistic", "final"] as const;
/** Streamed by src/app/play from the server's own folder. */
const GAME = "/play/boss-fight";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "bossFight" });
  return buildMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/skills/boss-fight",
    locale: locale as Locale,
  });
}

/** A free product: a game to play on the site, the prompts as a PDF by email plus a zip link. */
export default function BossFightPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("bossFight");

  return (
    <FreeProductPage
      productId="boss-fight"
      ns="bossFight"
      items={INSIDE}
      videos={VIDEOS}
      action={
        <div id="play" className="flex flex-wrap items-center gap-[var(--space-4)]">
          {/* A plain link: the game is not a localised route. */}
          <a
            href={`${GAME}/index.html`}
            target="_blank"
            rel="noopener"
            className="inline-flex h-11 items-center justify-center rounded-[var(--radius-full)] bg-signal-fill px-6 text-[length:var(--text-base)] font-medium text-signal-ink hover:brightness-110"
          >
            {t("play.button")}
          </a>
          <p dir="auto" className="min-w-0 flex-1 basis-[16rem] text-[length:var(--text-sm)] text-dim">{t("play.note")}</p>
        </div>
      }
    >
      <section id="steps" aria-labelledby="steps-heading" className="mt-[var(--space-22)]">
        <h2 id="steps-heading" className={H2}>{t("steps.title")}</h2>
        <p dir="auto" className={SUB}>{t("steps.sub")}</p>
        <ol className="mt-[var(--space-8)] grid gap-[var(--space-8)] md:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step} className="border-t-2 border-hairline pt-[var(--space-4)]">
              <span aria-hidden className="font-mono text-[length:var(--text-sm)] text-signal-text">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 dir="auto" className={cn(H3, "mt-[var(--space-2)]")}>{t(`steps.${step}.title`)}</h3>
              <p dir="auto" className={BODY}>{t(`steps.${step}.body`)}</p>
            </li>
          ))}
        </ol>
        <p id="catch" dir="auto" className={cn(SUB, "mt-[var(--space-8)]")}>{t("catch")}</p>
        <p id="credit" dir="auto" className={SUB}>
          {t("credit")}{" "}
          <a href={`${GAME}/CREDITS.md`} className="text-signal-text underline underline-offset-2">{t("creditLink")}</a>
        </p>
      </section>
    </FreeProductPage>
  );
}
