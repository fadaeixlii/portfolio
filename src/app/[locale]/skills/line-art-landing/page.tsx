import { use } from "react";
import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { FreeProductPage } from "@/components/shop/FreeProductPage";
import { buildMetadata } from "@/lib/seo/metadata";
import type { Locale } from "@/lib/i18n/routing";

const ITEMS = ["page", "yours", "skill"] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "lineArtLanding" });
  return buildMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/skills/line-art-landing",
    locale: locale as Locale,
  });
}

/** A free product from a reel: the Hairline landing page: a guide by email and a link to the page. */
export default function LineArtLandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);

  return (
    <FreeProductPage productId="line-art-landing" ns="lineArtLanding" items={ITEMS} />
  );
}
