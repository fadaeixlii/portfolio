/**
 * Everything the shop sells and where it gets paid. Pure data, safe to
 * import from the client (the wallets and token contracts are public).
 *
 * One structure for every skill video's product, free or paid: a paid entry
 * has a price and a zip in `private/shop/`, sold through the crypto checkout;
 * a free entry has `free: true` and a PDF in `private/shop/` that is only ever
 * sent by email, to whoever asks through the form on its page (which also puts
 * them on the list). A free entry may add files: `attach` goes in the same
 * email, `zip` (code too big for email, or with .js files Gmail refuses) is a
 * link in it, served by /api/shop/file for SHOP_RULES.downloadDays. Adding a product is one entry in SHOP_PRODUCTS, its page
 * under `src/app/[locale]/skills/<slug>/` and its file in `private/shop/`; the
 * /skills list and the email form pick it up from here (newest last in this
 * object, first on the list).
 */

export type Chain = "eth" | "tron";
export type Token = "USDT" | "USDC";

type PaidProduct = {
  name: string;
  /** In stablecoin units (1 USDT = 1 USDC = 1 USD). */
  priceUsd: number;
  /** Shown beside the price only — never used for maths. */
  approxEur: number;
  /** Served from `private/shop/<file>`, never from `public/`. */
  file: string;
  /** Card image on /skills, a file under `public/`. */
  poster: string;
};

type FreeProduct = {
  name: string;
  free: true;
  /** Served from `private/shop/<pdf>`, never from `public/`: the only way to
   *  it is the email the form sends. Also the attachment's file name. */
  pdf: string;
  /** More files from `private/shop/` attached to the same email. */
  attach?: readonly string[];
  /** A zip in `private/shop/`, linked from the email instead of attached. */
  zip?: string;
  /** Card image on /skills, a file under `public/`. */
  poster: string;
};

/** Generic so the `else` branch is every paid entry: with optional fields on
 *  FreeProduct, a plain `product is FreeProduct` guard no longer filters the
 *  union (the strict subtype check wants the optional fields present). */
export const isFree = <P extends PaidProduct | FreeProduct>(product: P): product is Extract<P, { free: true }> =>
  "free" in product;

export const SHOP_PRODUCTS = {
  // The five small reel resources (2026-12-07) sit first here on purpose, so /skills
  // lists them last, after every pack and guide (his call, 2026-12-08).
  "cache-leak-test": {
    name: "AI Cache Leak Test",
    free: true,
    pdf: "ai-cache-leak-test.pdf",
    poster: "/shop/cache-leak-test/cover.webp",
  },
  "line-art-landing": {
    name: "Line-Art Landing Page",
    free: true,
    pdf: "line-art-landing-page-guide.pdf",
    zip: "line-art-landing-page.zip",
    poster: "/shop/line-art-landing/cover.webp",
  },
  "jdm-site": {
    name: "JDM Garage Site",
    free: true,
    pdf: "jdm-garage-site-guide.pdf",
    zip: "jdm-garage-site.zip",
    poster: "/shop/jdm-site/cover.webp",
  },
  "jelly-bean-jar": {
    name: "Jelly Bean Jar Test",
    free: true,
    pdf: "jelly-bean-jar-test.pdf",
    attach: ["jelly-bean-jar.png"],
    poster: "/shop/jelly-bean-jar/cover.webp",
  },
  tictactoe: {
    name: "Tic-Tac-Toe Trick",
    free: true,
    pdf: "tictactoe-trick.pdf",
    poster: "/shop/tictactoe/cover.webp",
  },
  "ink-motion": {
    name: "Ink Motion",
    priceUsd: 6,
    approxEur: 5,
    file: "ink-motion.zip",
    poster: "/shop/ink-motion/ferry.jpg",
  },
  "paper-trail": {
    name: "Paper Trail",
    priceUsd: 6,
    approxEur: 5,
    file: "paper-trail.zip",
    poster: "/shop/paper-trail/reel.jpg",
  },
  "lights-on": {
    name: "Lights On",
    priceUsd: 6,
    approxEur: 5,
    file: "lights-on.zip",
    poster: "/shop/lights-on/after-phone.webp",
  },
  "trail-reel": {
    name: "Trail Reel",
    priceUsd: 6,
    approxEur: 5,
    file: "trail-reel.zip",
    poster: "/shop/trail-reel/dolomites-atlas.jpg",
  },
  "one-folder-studio": {
    name: "One Folder Studio",
    priceUsd: 12,
    approxEur: 10,
    file: "one-folder-studio.zip",
    poster: "/shop/one-folder-studio/reel.jpg",
  },
  "first-skim": {
    name: "First Skim",
    priceUsd: 6,
    approxEur: 5,
    file: "first-skim.zip",
    poster: "/shop/first-skim/reel.jpg",
  },
  "motion-tips": {
    name: "4 Motion Tips for Claude Videos",
    free: true,
    pdf: "4-motion-tips.pdf",
    poster: "/shop/motion-tips/page-1.webp",
  },
  "ai-video-editor": {
    name: "AI Video Editor Setup",
    free: true,
    pdf: "3-ai-video-editor.pdf",
    poster: "/shop/ai-video-editor/cover.webp",
  },
  "showreel-prompts": {
    name: "Showreel Prompts",
    free: true,
    pdf: "5-showreel-prompts.pdf",
    poster: "/shop/showreel-prompts/cover.webp",
  },
  "video-styles": {
    name: "4 Claude Video Styles",
    free: true,
    pdf: "4-claude-video-styles.pdf",
    poster: "/shop/video-styles/cover.webp",
  },
  "bold-styles": {
    name: "4 Bold Claude Video Styles",
    free: true,
    pdf: "4-bold-claude-video-styles.pdf",
    poster: "/shop/bold-styles/cover.webp",
  },
  "self-fix": {
    name: "AI that fixes its own setup",
    free: true,
    pdf: "ai-that-fixes-its-own-setup.pdf",
    poster: "/shop/self-fix/cover.webp",
  },
  "claude-limits": {
    name: "Claude Limits Guide",
    free: true,
    pdf: "claude-limits-token-guide.pdf",
    poster: "/shop/claude-limits/cover.webp",
  },
  "real-job-styles": {
    name: "4 Claude Video Styles for Real Jobs",
    free: true,
    pdf: "4-claude-video-styles-for-real-jobs.pdf",
    poster: "/shop/real-job-styles/cover.webp",
  },
  "living-3d-worlds": {
    name: "Living 3D Worlds",
    free: true,
    pdf: "living-3d-worlds.pdf",
    zip: "living-3d-worlds.zip",
    poster: "/shop/living-3d-worlds/cover.webp",
  },
  "website-setup": {
    name: "Claude Website Setup",
    free: true,
    pdf: "claude-website-setup.pdf",
    zip: "claude-website-setup.zip",
    poster: "/shop/website-setup/cover.webp",
  },
  "3d-game-setup": { name: "3D Game Setup", free: true, pdf: "3d-game-setup.pdf", zip: "3d-game-setup.zip", poster: "/shop/3d-game-setup/cover.webp" },
  "local-pdf-reader": { name: "Local PDF Reader Setup", free: true, pdf: "local-pdf-reader.pdf", zip: "local-pdf-reader.zip", poster: "/shop/local-pdf-reader/cover.webp" },
  "same-answer-twice": { name: "Same Answer Twice", free: true, pdf: "same-answer-twice.pdf", poster: "/shop/same-answer-twice/cover.webp" },
  "catalog-house": { name: "The Catalog House", free: true, pdf: "catalog-house.pdf", poster: "/shop/catalog-house/cover.webp" },
  "one-chef-six-looks": { name: "One Chef, Six Looks", free: true, pdf: "one-chef-six-looks.pdf", zip: "one-chef-six-looks.zip", poster: "/shop/one-chef-six-looks/cover.webp" },
  "more-claude-styles": { name: "4 More Claude Video Styles", free: true, pdf: "more-claude-styles.pdf", zip: "more-claude-styles.zip", poster: "/shop/more-claude-styles/cover.webp" },
  "one-sentence-3d": { name: "One Sentence to 3D", free: true, pdf: "one-sentence-3d.pdf", poster: "/shop/one-sentence-3d/cover.webp" },
  "same-prompt-new-claude": { name: "Same Prompt, New Claude", free: true, pdf: "same-prompt-new-claude.pdf", poster: "/shop/same-prompt-new-claude/cover.webp" },
  "words-behind": { name: "Words Behind", free: true, pdf: "words-behind-guide.pdf", zip: "words-behind.zip", poster: "/shop/words-behind/cover.webp" },
  "year-wrapped": { name: "Year Wrapped", free: true, pdf: "year-wrapped-guide.pdf", zip: "year-wrapped.zip", poster: "/shop/year-wrapped/cover.webp" },
  "designed-slides": { name: "Designed Slides", free: true, pdf: "designed-slides-prompts.pdf", zip: "designed-slides.zip", poster: "/shop/designed-slides/cover.webp" },
  "interview-prep": { name: "Interview Prep", free: true, pdf: "interview-prep-guide.pdf", zip: "interview-prep.zip", poster: "/shop/interview-prep/cover.webp" },
  "launch-films": { name: "Launch Films", free: true, pdf: "launch-films-guide.pdf", zip: "launch-films.zip", poster: "/shop/launch-films/cover.webp" },
  "boss-fight": { name: "Boss Fight", free: true, pdf: "boss-fight-guide.pdf", zip: "boss-fight.zip", poster: "/shop/boss-fight/cover.webp" },
} satisfies Record<string, PaidProduct | FreeProduct>;

export type ProductId = keyof typeof SHOP_PRODUCTS;
/** What the crypto checkout sells: passing it a free product does not compile. */
export type PaidProductId = {
  [K in ProductId]: (typeof SHOP_PRODUCTS)[K] extends FreeProduct ? never : K;
}[ProductId];
/** What the email form gives away. */
export type FreeProductId = Exclude<ProductId, PaidProductId>;
export const FREE_PRODUCT_IDS = (Object.keys(SHOP_PRODUCTS) as ProductId[]).filter((id) =>
  isFree(SHOP_PRODUCTS[id]),
) as FreeProductId[];

type ChainConfig = {
  /** Receiving wallet. Tron in base58, Ethereum in 0x hex. */
  wallet: string;
  /** Blocks on top of the payment's block before it counts. */
  minConfirmations: number;
  tokens: Partial<Record<Token, { contract: string; decimals: number }>>;
};

export const SHOP_CHAINS: Record<Chain, ChainConfig> = {
  eth: {
    wallet: "0x7f09CbbFcF4C4da5Af810734a5687Fb458c26fb3",
    minConfirmations: 6,
    tokens: {
      USDT: { contract: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
      USDC: { contract: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
    },
  },
  tron: {
    wallet: "TMchjoJ4uSYekSrQea95jAfEJkhSPFhd3W",
    minConfirmations: 19,
    tokens: {
      USDT: { contract: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", decimals: 6 },
    },
  },
};

export const SHOP_RULES = {
  maxOrdersPerIpPerDay: 10,
  /** Buyers retry while confirmations land, so this is looser than orders. */
  maxVerifiesPerIpPerDay: 30,
  /** Visits + WhatsApp taps one visitor can log per day; reloads past it are ignored. */
  maxEventsPerVisitorPerDay: 20,
  /** Free-PDF requests one visitor can make, across every product: the hour
   *  cap slows a script down, the day cap is the ceiling. Past either: 429. */
  maxLeadsPerVisitorPerHour: 3,
  maxLeadsPerVisitorPerDay: 5,
  /** The same address and product get the PDF at most once per this many
   *  minutes, so the form cannot be used to flood someone's inbox. */
  leadResendMinutes: 10,
  /** PDF emails one address gets in 24 hours, across every product. Past it
   *  the form still answers `{ ok: true }` and sends nothing, so it can
   *  neither flood an inbox nor tell anyone what it did. */
  maxPdfEmailsPerAddressPerDay: 3,
  /** PDF emails the whole site sends in 24 hours. Resend's free plan sends
   *  100 a day; the other 40 are for sales, orders, contact messages,
   *  bookings and the daily summary. Past it the form answers "try later". */
  maxPdfEmailsPerDay: 60,
  /** A free-PDF form posted sooner than this after the page drew it (or with
   *  its hidden field filled) is a bot's: `{ ok: true }`, nothing happens. */
  minFormSeconds: 2,
  maxDownloads: 5,
  downloadDays: 14,
  /** A payment may predate its order by this much (clock skew, or the buyer
   *  sending before pressing the button). Anything older is someone else's. */
  paymentBeforeOrderGraceMs: 10 * 60_000,
} as const;
