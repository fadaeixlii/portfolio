import { z } from "zod";
import type { caseStudySchema } from "./schema";

/** One per project, slugs match `projects.ts`. `figures` stays empty unless a number has a source. */
export const caseStudies: z.input<typeof caseStudySchema>[] = [
  {
    slug: "aim2balance",
    problem:
      "The product explains itself once someone is inside it. Before that, a visitor needs to know what it is and why the price includes a tree.",
    approach: [
      "Built the public site as the explanation layer: what the service does, where the data stays, and how the environmental fee is worked out.",
      "Wired the automation workflows behind it, so a sign-up, a billing event or a monthly report moves without someone running a script.",
      "Kept the marketing site and the product on separate deploys, so a copy change never waits on a platform release.",
    ],
    how: [
      {
        title: "One view, two languages",
        text: "Every page has a German and an English address that draw the same view. The text sits in two matching files, and a check fails the build if one is missing a line.",
      },
      {
        title: "Built to plain HTML",
        text: "Next.js exports the whole site as static files, so a visitor or a search engine gets finished pages with no app server behind them.",
      },
      {
        title: "The right language first",
        text: "Someone opening the home page gets German or English from their country, browser language and any earlier choice. The country lookup runs on the site's own server.",
      },
      {
        title: "Contact form",
        text: "A small Node helper beside the web server checks each message for length and spam, then sends it by email.",
      },
    ],
    decisions: [
      {
        title: "Static instead of a server",
        text: "The pages are the same for every visitor, so nothing has to be computed on request, and search engines can read the finished text.",
      },
      {
        title: "Two small containers",
        text: "One only serves pages. The other handles the two things that need code: the contact form and the blog login.",
      },
      {
        title: "No third party for location",
        text: "The country lookup reads a list kept on the same server, so a visitor's address is not sent to an outside service just to pick a language.",
      },
    ],
    outcome:
      "The site carries the explanation and the sign-up path, with the routine operational steps behind it automated.",
    limits: [
      "A text change needs a rebuild before it is live.",
    ],
    figures: [],
  },
  {
    slug: "aim2balance-chat",
    problem:
      "A chat that charges for energy has to show the energy, or the charge is just a line on a bill nobody believes.",
    approach: [
      "Built the conversation UI on LibreChat, with a model picker that names the gateway's own routing profile rather than the provider behind it.",
      "Put the environmental readout beside the answer, not in a settings page, so the cost of a reply arrives with the reply.",
      "Kept the usage summary aggregate — time spent and topic mix — so the panel says something without reading anyone's conversations.",
    ],
    how: [
      {
        title: "Send",
        text: "The server turns each message into a job and returns an id at once. The answer arrives on a separate stream.",
      },
      {
        title: "Route",
        text: "A small, fast model reads the conversation and picks who should answer: a general, writing, engineering or planning agent, all built on LangGraph.",
      },
      {
        title: "Look things up",
        text: "Questions about uploaded files search PostgreSQL with pgvector, and the answer shows which passages it used.",
      },
      {
        title: "Stream",
        text: "Text appears as the model writes it. If the connection drops, the browser picks the same stream up again instead of losing the answer.",
      },
      {
        title: "Measure",
        text: "When the answer is done, its energy, water and CO2 are worked out and shown with it.",
      },
    ],
    decisions: [
      {
        title: "A strict shape for routing",
        text: "With loose JSON the routing model sometimes made values up. It now has to fill a fixed schema, and an invalid choice stops the turn instead of guessing.",
      },
      {
        title: "Agents see the whole conversation",
        text: "The router hands over control, not a rewritten question, so nothing the user said gets lost in between.",
      },
      {
        title: "Only redraw the last block",
        text: "Drawing the full answer again for every word made long replies stutter. Now only the paragraph being written is drawn, once per frame.",
      },
      {
        title: "Own code kept apart from LibreChat",
        text: "New features live in their own packages, so updates from the open-source project can still be merged.",
      },
    ],
    outcome:
      "The chat shipped as the platform's front door, with per-answer environmental figures in the same view as the answer.",
    limits: [
      "Energy and water figures are calculated from published formulas, not measured at the data centre.",
    ],
    figures: [],
  },
  {
    slug: "aim2balance-ios",
    problem:
      "The platform worked in a browser, but people expect an AI assistant to be an icon on their home screen.",
    approach: [
      "Wrapped the existing web build with Capacitor rather than starting a second codebase, so the app and the site never drift apart.",
      "Added the native pieces a browser cannot give: push permissions, safe-area layout and the keyboard behaviour iOS expects.",
      "Took it through App Store review, including the disclosures a service that bills inside the app has to make.",
    ],
    how: [
      {
        title: "Build once",
        text: "The React app is built a single time and copied into a Capacitor shell. The app works out at run time which platform it is on.",
      },
      {
        title: "Sign in",
        text: "API calls go through iOS networking, so the secure login cookie survives closing the app.",
      },
      {
        title: "Chat",
        text: "Answers use the web view's own streaming, so text shows up word by word.",
      },
      {
        title: "Feel native",
        text: "Small Swift plugins save images to Photos, save files and add aim2balance to the iOS share sheet.",
      },
      {
        title: "Release",
        text: "Xcode Cloud builds and signs each version for the App Store.",
      },
    ],
    decisions: [
      {
        title: "Two network paths",
        text: "The native layer keeps logins alive but holds a reply back until it is complete. Streaming therefore takes the browser path and everything else takes the native one.",
      },
      {
        title: "Move the keyboard by hand",
        text: "iOS resizes the page only when the keyboard has finished sliding, so the input box jumped late. The app moves the layout itself, in step with the keyboard.",
      },
      {
        title: "Ask for less",
        text: "Saving an image needs permission to add photos, not to read the library, so that is all the app asks for.",
      },
    ],
    outcome: "Published on the App Store, sharing one codebase with the web platform.",
    limits: [
      "A change to the native part always needs a new App Store release.",
    ],
    figures: [],
  },
  {
    slug: "aim2balance-android",
    problem:
      "Half the audience is on Android, and a second native codebase would have doubled the cost of every feature.",
    approach: [
      "Shipped the same Capacitor build to Android, so one change reaches web, iOS and Android together.",
      "Handled the platform differences that do not travel: back-button behaviour, Play billing disclosure and Android's permission prompts.",
      "Took it through Play Store review.",
    ],
    how: [
      {
        title: "Same bundle as iOS",
        text: "The web build is identical. Only the shell and a few native plugins differ.",
      },
      {
        title: "Sign in",
        text: "API calls go through Android networking, and the web view runs on an https address so the login cookie is kept.",
      },
      {
        title: "Stream natively",
        text: "A small Java plugin reads the chat stream and passes each piece of text to the web view. If the stream goes quiet, the app reconnects.",
      },
      {
        title: "Release",
        text: "GitHub Actions builds the app and puts it on an internal test track. A person promotes it to the public.",
      },
    ],
    decisions: [
      {
        title: "A plugin just for streaming",
        text: "Android's usual paths either held the reply back or never reached the server, so the answer came all at once. The plugin was the smallest fix that brought back word-by-word text.",
      },
      {
        title: "No broad storage permission",
        text: "The file picker already gives access to the one file a user chooses, so the app dropped the permission to read everything.",
      },
      {
        title: "No stored release key",
        text: "The pipeline gets a short-lived credential for each release, so there is no long-lived Play Store key to leak.",
      },
    ],
    outcome: "Published on Google Play from the same codebase as the web platform and the iOS app.",
    limits: [
      "Old Office formats open in another app; PDF, Word, Excel and PowerPoint files preview inside.",
    ],
    figures: [],
  },
  {
    slug: "aim2balance-gateway",
    problem:
      "Three EU providers, three APIs, three pricing schemes — and a product that has to bill in one currency and keep working when one of them is down.",
    approach: [
      "Put LiteLLM in front of all three behind a single OpenAI-compatible endpoint, so the product codes against one API.",
      "Set routing and fallback so a provider outage moves traffic instead of returning an error.",
      "Normalised each provider's token price into one internal cost unit, which is what makes a single wallet possible without a per-model rate table.",
      "Metered energy and water per request at the gateway, where every call already passes through.",
      "Built the public API on top from start to finish, with guardrails that mask personal data, spending caps and request tracing.",
    ],
    how: [
      {
        title: "Check the key",
        text: "Every request gets an id, then its API key and rate limit are checked.",
      },
      {
        title: "Protect personal data",
        text: "If the key's owner turned the guardrail on, bank, card and ID numbers are masked or the request is refused, before any model sees it.",
      },
      {
        title: "Hold the cost",
        text: "The key's spending cap is checked and an estimate is set aside, so many requests at once cannot overspend a balance.",
      },
      {
        title: "Route",
        text: "LiteLLM sends the request to a model. If that provider fails, a fallback model answers instead.",
      },
      {
        title: "Settle",
        text: "The answer streams back. The real usage in the last piece replaces the estimate, and energy and water are recorded with it.",
      },
    ],
    decisions: [
      {
        title: "The guardrail runs before the cost",
        text: "A blocked request costs the customer nothing, and one check covers every route into the models.",
      },
      {
        title: "Three request formats, one path",
        text: "Calls written for OpenAI's chat, OpenAI's responses or Anthropic's messages are translated into one form, so they all pass the same checks.",
      },
      {
        title: "Switch, do not retry",
        text: "A failed call goes straight to the fallback model. A model is rested only after several failures, because a single blip used to take a healthy one out of use.",
      },
      {
        title: "Safe to send twice",
        text: "A client can put its own key on a request. If the network drops and it sends the call again, it gets the stored answer and is not charged again.",
      },
    ],
    outcome:
      "One endpoint served the platform, the apps and the extension, with per-request cost and environmental figures recorded at the boundary.",
    limits: [
      "The guardrail finds numbers with a known format, such as IBANs and cards. It does not catch names or addresses in free text.",
    ],
    figures: [{ value: "3", label: "EU model providers" }],
  },
  {
    slug: "aim2balance-admin",
    problem:
      "Running the service meant reading the database by hand: who signed up, which models were enabled, what the month cost.",
    approach: [
      "Built an operator console over the same API the product uses, so there is no second source of truth.",
      "Grouped it the way the work actually splits: accounts and organisations, model and gateway config, usage and finance, and the environmental ledger.",
      "Gated it behind role checks and an audit trail, because an admin panel is the one place every record is reachable.",
    ],
    how: [
      {
        title: "Sign in",
        text: "An operator chooses an environment and signs in to it. The session belongs to that environment only.",
      },
      {
        title: "Check access",
        text: "The API checks the sign-in, then admin rights, then which sections this person may see.",
      },
      {
        title: "Hide what is not needed",
        text: "Email addresses and amounts are masked for people whose role does not include them.",
      },
      {
        title: "Change with a reason",
        text: "Every change asks for a reason and leaves an entry in the audit trail.",
      },
    ],
    decisions: [
      {
        title: "Start from LibreChat's panel",
        text: "The open-source project already had an admin panel for its settings. The console builds on it and adds what running this service needs: organisations, usage and the environmental ledger.",
      },
      {
        title: "Mask the whole response",
        text: "Hiding fields happens in one place, on the way out. A new page is covered from its first day without anyone remembering to add it.",
      },
      {
        title: "Conversations stay closed",
        text: "An operator can open a conversation only when its user agreed to share it, and every opening is logged.",
      },
    ],
    outcome:
      "Day-to-day operation moved out of the database and into a console with roles and an audit trail.",
    limits: [
      "Moving to another environment means signing out and in again.",
    ],
    figures: [],
  },
  {
    slug: "ai-cost-extension",
    problem:
      "People using ChatGPT, Claude or Gemini had no idea what a conversation cost in energy or water.",
    approach: [
      "Watched each chat request in the browser and estimated its tokens from how long the answer took.",
      "Turned the estimate into energy, water and CO2 with the same rates the platform uses.",
      "Showed energy, water and CO2 next to the conversation as it runs.",
    ],
    how: [
      {
        title: "Notice a chat",
        text: "A background worker watches for requests to the chat endpoints of the supported sites and ignores all other traffic.",
      },
      {
        title: "Estimate the size",
        text: "It times each answer from start to finish and turns that time into an estimated number of tokens.",
      },
      {
        title: "Turn it into impact",
        text: "Fixed factors convert the tokens into energy, water and CO2, with everyday comparisons such as phone charges.",
      },
      {
        title: "Keep it local",
        text: "Daily totals stay in the browser. Signing in is optional and syncs the totals to an aim2balance account.",
      },
    ],
    decisions: [
      {
        title: "Time instead of text",
        text: "The chat sites do not tell the page how many tokens an answer used. Timing the answer gives a usable estimate without reading what anyone wrote.",
      },
      {
        title: "Works without an account",
        text: "The whole panel is there from the first minute. An account only adds the sync.",
      },
      {
        title: "A sync that can repeat",
        text: "The browser can stop an extension at any moment, so a sync may run twice. Sending the same day again never counts it twice.",
      },
    ],
    outcome:
      "A user sees the environmental cost of their chat on any of the three sites.",
    limits: [
      "The figures are estimates. They show the scale of a habit, not an exact bill.",
      "Hidden reasoning that a model does before answering is not counted separately.",
    ],
    figures: [],
  },
  {
    slug: "youtube-script-engine",
    problem:
      "A language model writes a confident story whether or not the facts are true, and a search over books looks fine until someone measures it.",
    approach: [
      "Built retrieval over a library of books and sources in PostgreSQL with pgvector, and a multi-pass Claude agent loop that writes the script and then checks each claim against the sources.",
      "Wrote a golden set of English and Persian questions, with an LLM grading how relevant each passage is, so every search setup was scored on the same test.",
      "Compared the setups one change at a time and kept only what moved the score. A reranker made results clearly better; keyword search made them worse, so it is switched off.",
      "Versioned every prompt and logged every model call with its cost, so a better script can be traced to the change that caused it.",
    ],
    how: [
      {
        title: "Research",
        text: "An agent proposes web sources for the topic. A worker downloads them and pulls out claims, each one stored with the exact quote it came from.",
      },
      {
        title: "Search",
        text: "Questions become vectors with bge-m3 and are matched in pgvector. A reranker re-reads the closest passages, and anything under a learned score is dropped, so the search can answer “nothing found”.",
      },
      {
        title: "Outline",
        text: "The model plans the story part by part and asks the search for the facts each part needs. The run stops here until a person approves the outline.",
      },
      {
        title: "Write and check",
        text: "One pass tells the whole story and a second compares it with the stored facts. Each fix has to quote the exact sentence it replaces, and code applies it, so nothing else in the text can move.",
      },
      {
        title: "Score",
        text: "A small fact-checking model scores every factual sentence against its source. Then come checks for pace, repeated phrases and text too close to other channels, and an LLM judge.",
      },
    ],
    decisions: [
      {
        title: "Search picked by a test",
        text: "The questions were written and frozen before any setup ran, by an agent that never saw the code or a score. That stops the test from being bent towards a favourite.",
      },
      {
        title: "Persian broke the tie",
        text: "The three best setups were level in English. Only one stayed strong on Persian questions, so that one is in use.",
      },
      {
        title: "Fewer agents, better story",
        text: "The first version had a writer and three editor agents. In a blind comparison the simpler two-pass method read better, so the editors were retired from the main path.",
      },
      {
        title: "One database",
        text: "Text, vectors, versions and the job queue all live in PostgreSQL. There is one thing to back up, and a cancelled run picks up from its last saved draft.",
      },
    ],
    results: {
      metric: "nDCG@10",
      rows: [
        { label: "Vectors + reranker", value: "0.70", picked: true },
        { label: "Vectors + keywords + reranker", value: "0.66" },
        { label: "Vectors only", value: "0.58" },
        { label: "Vectors + keywords", value: "0.47" },
        { label: "Keywords only", value: "0.16" },
      ],
      note: "Same embedding and reranking models in every row that uses them, scored on the 49 questions the books can answer. nDCG@10 is 1.0 when the best passages come first. The reranker adds 0.12 over vectors alone (95% interval 0.07 to 0.17).",
      link: {
        label: "A small public version of this test on GitHub",
        href: "https://github.com/fadaeixlii/rag-eval-sample",
      },
    },
    outcome:
      "The search setup in use was chosen by a test, not by feel, and every script carries the sources behind its claims.",
    limits: [
      "The relevance grades came from LLM graders, not from people.",
      "The cut-off score was tuned on the same questions it was tested on, so its error rate is probably a little optimistic.",
    ],
    figures: [
      { value: "64", label: "Test questions" },
      { value: "13", label: "Search setups compared" },
    ],
  },
  {
    slug: "ai-job-matching-engine",
    problem:
      "Good remote jobs collect hundreds of applicants in a day, and most of what a job alert sends is spam, unpaid or office-only.",
    approach: [
      "Collected new posts from LinkedIn, Greenhouse, Lever and Ashby around the clock, with a fast lane for posts only minutes old, and removed the same job seen on two sites.",
      "Put cheap rules first: spam, unpaid and office jobs are dropped before a model is ever called.",
      "Had an LLM read each remaining job next to the CV and return a structured score, the matching skills and a draft cover letter.",
      "Ran those calls on a fallback chain over several model providers, so one outage or rate limit does not stop the scoring.",
    ],
    how: [
      {
        title: "Collect",
        text: "Three loops run side by side: a full sweep every half hour, a faster one for priority countries, and a two-minute lane for posts less than 15 minutes old.",
      },
      {
        title: "Filter with rules",
        text: "Block list, title, age, language, office presence, unpaid work and company size are checked in order. The cheap checks run before the full job text is even downloaded.",
      },
      {
        title: "Score how remote it is",
        text: "A fixed formula gives 0 to 100 from country, contract type, age and work-permit rules. The same post always gets the same score.",
      },
      {
        title: "Score the match",
        text: "An LLM reads the job next to the CV and returns a 1 to 5 score, the matching skills and which CV version to send.",
      },
      {
        title: "Alert",
        text: "The job goes to Telegram the moment it passes, with buttons to mark it as done or to draft a cover letter.",
      },
    ],
    decisions: [
      {
        title: "Rules before the model",
        text: "Most posts are junk that a rule can spot. Dropping them first keeps the model calls for jobs worth reading, which is what lets the engine run on free model tiers.",
      },
      {
        title: "One alert per company",
        text: "Some companies post the same role again and again. After one alert, that company stays quiet for a week.",
      },
      {
        title: "A deadline on every cycle",
        text: "Twice a cycle hung without an error and alerts stopped for days. Now a cycle that runs over an hour ends the process, and Docker starts a clean one.",
      },
      {
        title: "Every rejection is recorded",
        text: "Each dropped job is stored with the rule that dropped it, so a rule that turns out too strict can be found and loosened.",
      },
    ],
    outcome:
      "Good jobs reach Telegram minutes after they are posted, already scored. A person still reviews and sends every application.",
    limits: [
      "It uses no embeddings. Rules narrow the list and the model reads what is left, which is enough at this volume.",
      "The match score is a model's opinion. It sorts the list; it does not decide.",
    ],
    figures: [],
  },
  {
    slug: "jeofferte",
    problem:
      "Dutch customers gave up on quote sites because getting three prices meant making an account first.",
    approach: [
      "Let customers post a request with no account and no login.",
      "Matched each request to suppliers by location and trade as soon as it was saved, so the match was ready before anyone asked for it.",
      "Charged suppliers per lead through Stripe.",
      "Sent every new match to suppliers over WhatsApp and confirmed each request to the customer by email.",
    ],
    how: [
      {
        title: "Post",
        text: "A customer describes the job and leaves an address. One request can ask for several trades at once.",
      },
      {
        title: "Save",
        text: "The address is turned into a point on the map and everything is saved together. The rest of the system hears about it only once the save has worked.",
      },
      {
        title: "Match",
        text: "PostGIS finds the companies whose work area contains that point, and the list is narrowed to the trades that were asked for.",
      },
      {
        title: "Tell the supplier",
        text: "Each match goes out over WhatsApp. If that fails, an SMS is sent instead.",
      },
      {
        title: "Unlock the lead",
        text: "The supplier pays from a wallet or through Stripe Checkout, and gets the contact details once the payment is confirmed.",
      },
      {
        title: "Answer",
        text: "The customer accepts or declines each supplier from a private link, still without an account.",
      },
    ],
    decisions: [
      {
        title: "Matching works both ways",
        text: "When a supplier changes area or trades, the open matches are worked out again. Leads already bought or in progress are left alone.",
      },
      {
        title: "Payments expect repeats",
        text: "Stripe can send the same event twice, and two purchases can arrive together. A repeated deposit is skipped, and the wallet is locked while money leaves it.",
      },
      {
        title: "Sign-up survives a slow registry",
        text: "Company details come from the Dutch business register. If it has not answered after ten seconds, the supplier can carry on and type them in.",
      },
    ],
    outcome:
      "A customer posts a request and suppliers can answer it the same minute.",
    limits: [
      "A work area is a circle on the map, which is close enough for a town or region but not an exact border.",
    ],
    figures: [],
  },
  {
    slug: "roofcast",
    problem:
      "Trading on where property values go meant trusting a company to hold the money and call the result.",
    approach: [
      "Wrote Solidity contracts on Polygon using Gnosis conditional tokens for threshold outcomes.",
      "Settled every position in USDC on-chain, so nobody held the pot.",
      "Added wallet login, which removed the account and the password.",
      "Fed live property market data into the trading screens.",
    ],
    how: [
      {
        title: "Open a market",
        text: "An admin writes a question with a clear rule, such as “above $500k”, and deploys it as a contract from the admin screen.",
      },
      {
        title: "Buy a side",
        text: "A trader approves USDC once and the YES or NO purchase starts by itself, so it feels like one action instead of two.",
      },
      {
        title: "Follow the chain",
        text: "The backend hears each contract event, waits until the block is settled, and puts the event in a queue.",
      },
      {
        title: "Update the numbers",
        text: "The trade is recorded, then the price is read again from the contract and shown on the market page.",
      },
      {
        title: "Settle",
        text: "When the market closes, every prediction is marked won or lost from the result on the chain.",
      },
    ],
    decisions: [
      {
        title: "The contract sets the price",
        text: "Working the price out a second time on the server gave small rounding differences. The server now asks the contract, so the screen and the chain agree.",
      },
      {
        title: "No event counts twice",
        text: "Every event is stored under its transaction and position in the block. Hearing it again changes nothing.",
      },
      {
        title: "A second look every hour",
        text: "Live listeners miss things when a connection drops. An hourly scan goes back over the chain and picks up what was missed.",
      },
      {
        title: "One id on both sides",
        text: "The market's database id is written into the contract when it is created, so the two records can always be matched.",
      },
    ],
    outcome:
      "Users trade property-value outcomes and the chain pays out the winners.",
    figures: [],
  },
  {
    slug: "meshi",
    problem:
      "Meshi's ordering screens were legacy code, and people could not tell which kitchens near them were open.",
    approach: [
      "Designed the ordering flow in Figma, then rebuilt it in React and Tailwind.",
      "Matched users to nearby kitchens with PostGIS location queries.",
      "Tracked availability so a closed kitchen never showed as orderable.",
    ],
    how: [
      {
        title: "Find the address",
        text: "The visitor types an address and picks one from Google's suggestions, which gives the site a point on the map.",
      },
      {
        title: "Find the zone",
        text: "The point is matched to a delivery zone, so the list only holds places that serve that address.",
      },
      {
        title: "List the kitchens",
        text: "Kitchens come back with distance and open or closed status, and can be searched, sorted and filtered by category.",
      },
      {
        title: "Check again at checkout",
        text: "Opening hours and delivery or pickup are checked once more before the order goes through.",
      },
    ],
    decisions: [
      {
        title: "New Google address search",
        text: "Google retired the old address search, so the picker moved to the new one. It waits a moment between keystrokes instead of asking on every letter.",
      },
      {
        title: "The location panel stays put",
        text: "The old panel closed while people were still typing their address. The new one stays open until they are done.",
      },
      {
        title: "One service for the list",
        text: "The city page used to load kitchens through older filter calls. One service now takes location, category, search and sort together.",
      },
    ],
    outcome:
      "Ordering pages load faster and list only kitchens that can cook right now.",
    figures: [],
  },
  {
    slug: "exmodules",
    problem:
      "Buying property with crypto asked one side to send money before the paperwork was checked.",
    approach: [
      "Held the funds in a smart contract until document verification passed.",
      "Added WalletConnect login and on-chain signing, so there was no separate account.",
      "Built token creation into the same flow.",
      "Shipped a generic data hook and a CRUD table so new screens took less code.",
    ],
    how: [
      {
        title: "Browse and offer",
        text: "A buyer scrolls through listings and sends an offer. The seller accepts or rejects it from their own panel.",
      },
      {
        title: "Agree the terms",
        text: "The payment schedule, the delivery date and what the seller has to do are written into the order.",
      },
      {
        title: "Check the people",
        text: "Only buyers and sellers with a validated profile can go on to the deed draft and the signature.",
      },
      {
        title: "Sign with a wallet",
        text: "The contract details are hashed and signed in the user's wallet, and the signature is kept with the order.",
      },
    ],
    decisions: [
      {
        title: "One hook for every list",
        text: "Give it a name and the addresses, and it returns everything a screen needs to list, read, create, update and delete. More than twenty files use it.",
      },
      {
        title: "Tables from a description",
        text: "A screen describes its columns and the shared table draws them, with switches, dates and delete buttons included.",
      },
      {
        title: "Forms from the same idea",
        text: "One dialog builds the add and edit forms from a list of fields and checks what was typed.",
      },
    ],
    outcome: "Money only moves once the documents check out.",
    figures: [],
  },
  {
    slug: "intex-exchange",
    problem:
      "The exchange opened slowly, and every new trading screen was built from copied markup.",
    approach: [
      "Profiled the load path and cleared the biggest blockers.",
      "Added a PWA caching layer: cache-first for static assets, network-first for market data.",
      "Wired TradingView charts to a WebSocket feed for live prices and orders.",
      "Standardised the team's patterns behind a shared component library.",
    ],
    how: [
      {
        title: "Open",
        text: "A service worker keeps the app's own files on the device, so the screen appears before the network answers.",
      },
      {
        title: "Show the last prices",
        text: "The market list draws the last saved copy at once, then replaces it with fresh data.",
      },
      {
        title: "Go live",
        text: "New prices arrive over a socket as compressed messages and update the list in place.",
      },
      {
        title: "Draw the chart",
        text: "TradingView loads the price history once. After that each live price moves the current candle or opens a new one.",
      },
      {
        title: "Follow one market",
        text: "The order book loads a snapshot, listens to the chosen pair, and stops listening when the trader moves to another.",
      },
    ],
    decisions: [
      {
        title: "Never cache an order book",
        text: "Old prices are fine for a first glance at a list and dangerous in an order book, so order book and live requests always skip the saved copy.",
      },
      {
        title: "Slow the screen, not the data",
        text: "The order book changes many times a second. Redrawing it about once a second keeps it readable and the page responsive.",
      },
      {
        title: "Load the chart when it is needed",
        text: "The chart library is heavy. It is fetched when a trading page opens, not with the first screen.",
      },
    ],
    outcome: "Pages opened faster and a feature reached traders in fewer days.",
    limits: [
      "Cache versions were raised by hand with each release.",
    ],
    figures: [
      { value: "4.2s → 2.9s", label: "Page load" },
      { value: "8 days → 5 days", label: "Feature cycle" },
    ],
  },
  {
    slug: "panikar-assessment",
    problem:
      "The academy assessed students on paper, so results came back too late to guide a choice.",
    approach: [
      "Built the test interface, the results view and the admin dashboard in React.",
      "Served the questions and results over a GraphQL API.",
      "Tuned the Webpack build so the test opened faster on slow connections.",
      "Pulled the shared parts into an internal design system the team reused.",
    ],
    how: [
      {
        title: "Load",
        text: "One GraphQL request brings the tests and their questions.",
      },
      {
        title: "Pick up where you stopped",
        text: "A student who closed the page returns to the first question without an answer.",
      },
      {
        title: "Answer",
        text: "Each answer is saved as it is given and the next question opens.",
      },
      {
        title: "Finish",
        text: "The server decides when the test is complete.",
      },
    ],
    decisions: [
      {
        title: "Show the answer first",
        text: "A choice appears on screen at once, while it is still being saved. If the save fails, the earlier answer comes back.",
      },
      {
        title: "The server has the last word",
        text: "The browser never judges whether a test is done. It asks the server after each answer.",
      },
    ],
    outcome:
      "Students finish the test and read their result in the same sitting.",
    figures: [{ value: "5,000+", label: "Students" }],
  },
  {
    slug: "3gaam",
    problem:
      "Students could not find the right study material, and the GraphQL layer feeding the app was broken.",
    approach: [
      "Built the interactive learning screens in React.",
      "Fixed the GraphQL schema and resolver bugs that were blocking the team.",
      "Moved the codebase to TypeScript, the first production TypeScript at the company.",
    ],
    outcome: "The platform shipped and the team kept building on TypeScript.",
    figures: [],
  },
];
