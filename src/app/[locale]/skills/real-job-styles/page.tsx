import { use } from "react";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { BODY, FreeProductPage, H2, H3, SUB } from "@/components/shop/FreeProductPage";
import { buildMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/cn";
import type { Locale } from "@/lib/i18n/routing";

/** One free skill per style, each for a real job. Credits live in the PDF only. */
const STYLES = ["goldenHour", "cosmicScale", "demoscene", "kineticType"] as const;
const INSIDE = ["prompts", "download", "install"] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "realJobStyles" });
  return buildMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/skills/real-job-styles",
    locale: locale as Locale,
  });
}

/** A free product: the four-styles PDF by email, no price, no checkout. */
export default function RealJobStylesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("realJobStyles");

  return (
    <FreeProductPage productId="real-job-styles" ns="realJobStyles" items={INSIDE}>
      <section id="styles" aria-labelledby="styles-heading" className="mt-[var(--space-22)]">
        <h2 id="styles-heading" className={H2}>{t("styles.title")}</h2>
        <p dir="auto" className={SUB}>{t("styles.sub")}</p>
        <ol className="mt-[var(--space-8)] grid gap-[var(--space-8)] md:grid-cols-2">
          {STYLES.map((style, i) => (
            <li key={style} className="border-t-2 border-hairline pt-[var(--space-4)]">
              <span aria-hidden className="font-mono text-[length:var(--text-sm)] text-signal-text">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 dir="auto" className={cn(H3, "mt-[var(--space-2)]")}>{t(`styles.${style}.title`)}</h3>
              <p dir="auto" className={BODY}>{t(`styles.${style}.body`)}</p>
            </li>
          ))}
        </ol>
      </section>
    </FreeProductPage>
  );
}
