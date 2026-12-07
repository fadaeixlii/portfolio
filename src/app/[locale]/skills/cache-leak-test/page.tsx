import { use } from "react";
import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { FreeProductPage } from "@/components/shop/FreeProductPage";
import { buildMetadata } from "@/lib/seo/metadata";
import type { Locale } from "@/lib/i18n/routing";

const ITEMS = ["checks", "test", "found"] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "cacheLeakTest" });
  return buildMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/skills/cache-leak-test",
    locale: locale as Locale,
  });
}

/** A free product from a reel: the AI cache leak test: five checks and a test, by email. */
export default function CacheLeakTestPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);

  return (
    <FreeProductPage productId="cache-leak-test" ns="cacheLeakTest" items={ITEMS} />
  );
}
