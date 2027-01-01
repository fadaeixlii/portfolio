import type { ReactNode } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { PageHead } from "@/components/layout/PageHead";
import { FreePdfForm } from "@/components/shop/FreePdfForm";
import { ResultVideo } from "@/components/shop/ResultVideo";
import { TrackVisit } from "@/components/shop/Track";
import { SHOP_PRODUCTS, type FreeProductId } from "@/content/shop";

export const H2 = "font-display text-[length:var(--text-3xl)] font-extrabold leading-[var(--leading-tight)] text-text";
export const H3 = "font-display text-[length:var(--text-xl)] font-bold text-text";
export const SUB = "mt-[var(--space-3)] max-w-[var(--measure)] text-[length:var(--text-base)] text-dim";
export const BODY = "mt-[var(--space-2)] text-[length:var(--text-base)] text-dim";

/**
 * The page of a small free product (a reel's resource: one PDF by email, maybe
 * a file with it): the heading, the email form, the reel's cover, what is
 * inside, and the form again. Its words live in the `ns` namespace: line1,
 * line2, sub, fileNote, coverAlt, inside.title, inside.<item>.title/body,
 * get.heading, get.sub. `children` goes between the cover and "inside".
 * With `videos` (names of the `.mp4` + `.jpg` pairs in the product's public
 * folder) the real examples play where the cover would be, each labelled by
 * videos.<name>. `action` sits above the form: what a visitor can do right here
 * (play the game).
 */
export function FreeProductPage({
  productId,
  ns,
  items,
  videos,
  action,
  children,
}: {
  productId: FreeProductId;
  ns: string;
  items: readonly string[];
  videos?: readonly string[];
  action?: ReactNode;
  children?: ReactNode;
}) {
  const t = useTranslations(ns);

  return (
    <main
      id="main"
      className="min-h-dvh px-[var(--space-6)] pt-[var(--shell-top)] pb-[var(--space-22)]"
    >
      <TrackVisit productId={productId} />
      <div className="min-w-0">
        <PageHead line1={t("line1")} line2={t("line2")} sub={t("sub")} />
        <div className="mt-[var(--space-8)] flex flex-col gap-[var(--space-4)]">
          {action}
          <p dir="auto" className="text-[length:var(--text-base)] text-dim">{t("fileNote")}</p>
          <FreePdfForm productId={productId} />
        </div>
      </div>

      {videos ? (
        <div id="examples" className="mt-[var(--space-12)] grid max-w-[60rem] grid-cols-2 gap-[var(--space-4)] sm:grid-cols-3 sm:gap-[var(--space-6)]">
          {videos.map((name) => (
            <ResultVideo key={name} name={name} product={productId} label={t(`videos.${name}`)} />
          ))}
        </div>
      ) : (
        <Image
          src={SHOP_PRODUCTS[productId].poster}
          alt={t("coverAlt")}
          width={900}
          height={1600}
          sizes="20rem"
          preload
          className="skeleton mt-[var(--space-12)] block h-auto w-full max-w-[20rem] border border-hairline"
        />
      )}

      {children}

      <section id="inside" aria-labelledby="inside-heading" className="mt-[var(--space-22)]">
        <h2 id="inside-heading" className={H2}>{t("inside.title")}</h2>
        <ul className="mt-[var(--space-8)] grid gap-[var(--space-8)] lg:grid-cols-3">
          {items.map((item) => (
            <li key={item} className="border-t-2 border-hairline pt-[var(--space-4)]">
              <h3 dir="auto" className={H3}>{t(`inside.${item}.title`)}</h3>
              <p dir="auto" className={BODY}>{t(`inside.${item}.body`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="get" className="mt-[var(--space-22)] border-t border-hairline pt-[var(--space-12)]">
        <h2 id="get" className={H2}>{t("get.heading")}</h2>
        <p dir="auto" className={SUB}>{t("get.sub")}</p>
        <div className="mt-[var(--space-6)]">
          <FreePdfForm productId={productId} />
        </div>
      </section>
    </main>
  );
}
