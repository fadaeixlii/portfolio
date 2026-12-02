/**
 * A form post no person made: its hidden field is filled, or it arrived
 * sooner than `minSeconds` after the page drew the form, or without that
 * time at all. Routes answer such a post like a real one and do nothing, so
 * a bot learns nothing.
 *
 * `renderedAt` is the browser's clock, `now` the server's. A render time in
 * the future means the visitor's clock runs ahead, not a bot (a bot that
 * knows the field can send any time it likes anyway), so it passes.
 */
export function looksLikeBot(
  honeypot: string | undefined,
  renderedAt: number | undefined,
  minSeconds: number,
  now = Date.now(),
): boolean {
  if (honeypot || renderedAt === undefined) return true;
  const elapsed = now - renderedAt;
  return elapsed >= 0 && elapsed < minSeconds * 1000;
}
