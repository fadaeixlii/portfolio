import { use } from "react";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { BODY, FreeProductPage, H2, H3, SUB } from "@/components/shop/FreeProductPage";
import { buildMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/cn";
import type { Locale } from "@/lib/i18n/routing";

/** The setup steps, in the PDF's order. */
const STEPS = ["tools", "unzip", "product", "prompt"] as const;
const INSIDE = ["guide", "zip", "prompts"] as const;
/** The three films from the reel, playing on the page. */
const VIDEOS = ["claude-code", "telegram", "openrouter"] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "launchFilms" });
  return buildMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/skills/launch-films",
    locale: locale as Locale,
  });
}

/** A free product: the PDF by email plus a zip link (the setup), no price, no checkout. */
export default function LaunchFilmsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("launchFilms");

  return (
    <FreeProductPage productId="launch-films" ns="launchFilms" items={INSIDE} videos={VIDEOS}>
      <section id="what" aria-labelledby="what-heading" className="mt-[var(--space-22)]">
        <h2 id="what-heading" className={H2}>{t("what.title")}</h2>
        <p dir="auto" className={SUB}>{t("what.body")}</p>
      </section>

      <section id="steps" aria-labelledby="steps-heading" className="mt-[var(--space-22)]">
        <h2 id="steps-heading" className={H2}>{t("steps.title")}</h2>
        <p dir="auto" className={SUB}>{t("steps.sub")}</p>
        <ol className="mt-[var(--space-8)] grid gap-[var(--space-8)] md:grid-cols-2">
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
        <p id="credit" dir="auto" className={SUB}>{t("credit")}</p>
      </section>
    </FreeProductPage>
  );
}
