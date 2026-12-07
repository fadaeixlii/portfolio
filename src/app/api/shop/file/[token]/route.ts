import { NextResponse } from "next/server";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";
import { sql } from "@/lib/db";
import { SHOP_PRODUCTS, SHOP_RULES, isFree, type ProductId } from "@/content/shop";

export const dynamic = "force-dynamic";

/**
 * A free product's zip, from the link in the email the form sent (some files
 * cannot be attached: too big, or code Gmail refuses). The token is that
 * address's row in shop_leads; it works for SHOP_RULES.downloadDays after the
 * last email went out, for that row's product only.
 * ponytail: no download count, unlike paid orders; add one if a link gets shared around.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  if (!/^[0-9a-f]{64}$/.test(token)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const since = new Date(Date.now() - SHOP_RULES.downloadDays * 86_400_000).toISOString();

  let row: { product_id: string } | undefined;
  try {
    [row] = await sql<{ product_id: string }[]>`
      select product_id from shop_leads
      where unsubscribe_token = ${token} and last_sent_at >= ${since}
    `;
  } catch (error) {
    console.error("free file lookup failed", error);
    return NextResponse.json({ error: "server" }, { status: 503 });
  }
  const product = row && SHOP_PRODUCTS[row.product_id as ProductId];
  if (!product || !isFree(product) || !("zip" in product) || !product.zip) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  // Outside public/ on purpose: nothing here is reachable without the email.
  const path = join(process.cwd(), "private", "shop", product.zip);
  let size: number;
  try {
    ({ size } = await stat(path));
  } catch (error) {
    console.error("free file missing", path, error);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }

  return new Response(Readable.toWeb(createReadStream(path)) as ReadableStream, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Length": String(size),
      "Content-Disposition": `attachment; filename="${product.zip}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
