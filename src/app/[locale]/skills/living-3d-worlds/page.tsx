import { use } from "react";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { BODY, FreeProductPage, H2, H3, SUB } from "@/components/shop/FreeProductPage";
import { buildMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/cn";
import type { Locale } from "@/lib/i18n/routing";

/** The four example worlds, each from one prompt. The prompts live in the PDF. */
const WORLDS = ["reef", "rain", "volcano", "globe"] as const;
const INSIDE = ["prompts", "download", "install"] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "living3dWorlds" });
  return buildMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/skills/living-3d-worlds",
    locale: locale as Locale,
  });
}

/** A free product: the PDF by email with the skill zip linked, no price, no checkout. */
export default function LivingWorldsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("living3dWorlds");

  return (
    <FreeProductPage productId="living-3d-worlds" ns="living3dWorlds" items={INSIDE}>
      <section id="worlds" aria-labelledby="worlds-heading" className="mt-[var(--space-22)]">
        <h2 id="worlds-heading" className={H2}>{t("worlds.title")}</h2>
        <p dir="auto" className={SUB}>{t("worlds.sub")}</p>
        <ol className="mt-[var(--space-8)] grid gap-[var(--space-8)] md:grid-cols-2">
          {WORLDS.map((world, i) => (
            <li key={world} className="border-t-2 border-hairline pt-[var(--space-4)]">
              <span aria-hidden className="font-mono text-[length:var(--text-sm)] text-signal-text">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 dir="auto" className={cn(H3, "mt-[var(--space-2)]")}>{t(`worlds.${world}.title`)}</h3>
              <p dir="auto" className={BODY}>{t(`worlds.${world}.body`)}</p>
            </li>
          ))}
        </ol>
      </section>
    </FreeProductPage>
  );
}
