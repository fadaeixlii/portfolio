import type { MetadataRoute } from "next";
import { routing } from "@/lib/i18n/routing";
import { getProjects } from "@/content";
import { SITE_URL } from "@/lib/seo/metadata";

const STATIC = ["", "/work", "/experience", "/stack", "/schedule", "/contact", "/privacy", "/skills", "/skills/ink-motion", "/skills/paper-trail", "/skills/lights-on", "/skills/trail-reel", "/skills/one-folder-studio", "/skills/first-skim", "/skills/motion-tips", "/skills/ai-video-editor", "/skills/showreel-prompts", "/skills/video-styles", "/skills/bold-styles", "/skills/self-fix", "/skills/claude-limits", "/skills/real-job-styles", "/skills/living-3d-worlds", "/skills/website-setup", "/skills/3d-game-setup", "/skills/local-pdf-reader", "/skills/same-answer-twice", "/skills/catalog-house", "/skills/one-chef-six-looks", "/skills/more-claude-styles", "/skills/one-sentence-3d", "/skills/same-prompt-new-claude", "/skills/words-behind", "/skills/year-wrapped", "/skills/designed-slides", "/skills/interview-prep", "/skills/launch-films", "/skills/boss-fight", "/skills/tictactoe", "/skills/jelly-bean-jar", "/skills/jdm-site", "/skills/line-art-landing", "/skills/cache-leak-test"];

/** /styleguide, /admin and /auth are deliberately absent — dev tooling and
 *  a private admin tool, neither meant for a search index. robots.ts
 *  disallows all three too. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [...STATIC, ...getProjects().map((p) => `/work/${p.slug}`)];

  return routing.locales.flatMap((locale) =>
    paths.map((path) => ({
      url: `${SITE_URL}/${locale}${path}`,
      lastModified: new Date(),
      alternates: {
        languages: Object.fromEntries(
          routing.locales.map((l) => [l, `${SITE_URL}/${l}${path}`]),
        ),
      },
    })),
  );
}
