import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { extname, join } from "node:path";
import { Readable } from "node:stream";

export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".gltf": "model/gltf+json",
  ".jpg": "image/jpeg",
  ".mp3": "audio/mpeg",
  ".ttf": "font/ttf",
  ".md": "text/plain; charset=utf-8",
};

/**
 * A browser game from a reel, played on the site: /play/<game>/index.html.
 * Its files sit in private/shop/play/<game>/ on the server only (about 70 MB,
 * and the models have no place in a public repo), so this streams them.
 * Everything in that folder is public. Models and the sky are named .bin:
 * Cloudflare caches that by itself, and not .glb or .hdr.
 * The page moves on a deploy of the game at once, its code within 5 minutes,
 * the rest within a day.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  const missing = () => new Response("Not found", { status: 404 });
  // Plain names only: no "..", no hidden files, no slashes smuggled in as %2F or %5C.
  if (!path.every((part) => /^[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(part))) return missing();

  const file = join(process.cwd(), "private", "shop", "play", ...path);
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return missing();

  const type = TYPES[extname(file)] ?? "application/octet-stream";
  const age = type.startsWith("text/html") ? 0 : type.startsWith("text/javascript") ? 300 : 86_400;
  return new Response(Readable.toWeb(createReadStream(file)) as ReadableStream, {
    headers: {
      "Content-Type": type,
      "Content-Length": String(info.size),
      "Cache-Control": age ? `public, max-age=${age}` : "no-cache",
    },
  });
}
