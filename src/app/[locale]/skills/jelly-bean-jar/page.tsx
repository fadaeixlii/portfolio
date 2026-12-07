import { use } from "react";
import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { FreeProductPage } from "@/components/shop/FreeProductPage";
import { buildMetadata } from "@/lib/seo/metadata";
import type { Locale } from "@/lib/i18n/routing";

const ITEMS = ["picture", "question", "answers"] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "jellyBeanJar" });
  return buildMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/skills/jelly-bean-jar",
    locale: locale as Locale,
  });
}

/** A free product from a reel: the jelly bean jar test: the picture and the question by email. */
export default function JellyBeanJarPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);

  return (
    <FreeProductPage productId="jelly-bean-jar" ns="jellyBeanJar" items={ITEMS} />
  );
}
