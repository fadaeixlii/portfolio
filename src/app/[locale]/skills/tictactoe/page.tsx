import { use } from "react";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { FreeProductPage } from "@/components/shop/FreeProductPage";
import { buildMetadata } from "@/lib/seo/metadata";
import type { Locale } from "@/lib/i18n/routing";

const ITEMS = ["trick", "code", "interview"] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "tictactoe" });
  return buildMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/skills/tictactoe",
    locale: locale as Locale,
  });
}

/** A free product from a reel: the tic-tac-toe trick: a board to play here, the code by email. */
export default function TictactoePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("tictactoe");

  return (
    <FreeProductPage productId="tictactoe" ns="tictactoe" items={ITEMS}>
      <section id="board" aria-labelledby="board-heading" className="mt-[var(--space-22)]">
        <h2 id="board-heading" className="font-display text-[length:var(--text-3xl)] font-extrabold leading-[var(--leading-tight)] text-text">
          {t("board.title")}
        </h2>
        <p dir="auto" className="mt-[var(--space-3)] max-w-[var(--measure)] text-[length:var(--text-base)] text-dim">{t("board.sub")}</p>
        {/* Plain HTML on purpose: the same board as the video, its own code is the lesson. */}
        <iframe
          src="/shop/tictactoe/board.html"
          title={t("board.frameTitle")}
          loading="lazy"
          className="mt-[var(--space-8)] block h-[40rem] w-full max-w-[30rem] border border-hairline"
        />
      </section>
    </FreeProductPage>
  );
}
