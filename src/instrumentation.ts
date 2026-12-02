/**
 * Runs once when the server starts. Starts the owner's daily summary email
 * (src/lib/email/digest.ts), which decides for itself whether it is on:
 * production with a Resend key, never a dev server or the Playwright server.
 * Next does not call this during `next build`.
 */
export async function register() {
  // The edge runtime has no database driver and no long-lived timers.
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startDigestSchedule } = await import("@/lib/email/digest");
  startDigestSchedule();
}
