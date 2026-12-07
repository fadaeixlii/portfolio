import { use } from "react";
import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { FreeProductPage } from "@/components/shop/FreeProductPage";
import { buildMetadata } from "@/lib/seo/metadata";
import type { Locale } from "@/lib/i18n/routing";

const ITEMS = ["code", "run", "skills"] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "jdmSite" });
  return buildMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/skills/jdm-site",
    locale: locale as Locale,
  });
}

/** A free product from a reel: the JDM garage site: a guide by email and a link to the code. */
export default function JdmSitePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);

  return (
    <FreeProductPage productId="jdm-site" ns="jdmSite" items={ITEMS} />
  );
}
