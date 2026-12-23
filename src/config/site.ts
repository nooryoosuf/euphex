// ─────────────────────────────────────────────
// EUPHEX — central brand + theme configuration.
// Change names, accent, and links here; UI consumes this file.
// ─────────────────────────────────────────────

export const siteConfig = {
  org: {
    name: "EUPHEX",
    fullName: "EUPHEX ESPORTS",
    tagline: "PLAY HARD. PLAY TOGETHER.",
    game: "MOBILE LEGENDS: BANG BANG",
    shortGame: "MLBB",
    founded: 2023,
    description:
      "Euphex is a competitive Mobile Legends: Bang Bang esports organization fielding three squads under one standard — Euphex, Aurex, and Xorex.",
    url: "https://euphex.mv",
  },
  theme: {
    /** Single recognizable organization accent. Change once, everywhere updates. */
    accent: "#E3256B",
    accentSoft: "rgba(227,37,107,0.12)",
    accentStrong: "#B01150",
    background: "#07090D",
    surface: "#0C0F16",
    surface2: "#11141D",
    line: "rgba(255,255,255,0.08)",
    text: "#F2F4F8",
    muted: "#9AA3B2",
  },
  socials: {
    instagram: "https://www.instagram.com/euphex.official",
    tiktok: "https://www.tiktok.com/@euphex.official",
  },
  launch: {
    /** Full-screen coming-soon takeover of the homepage. Set enabled:false
     *  to restore the normal homepage. Date is Maldives time (GMT+05:00). */
    enabled: false,
    date: "2026-10-27T00:00:00+05:00",
  },
  contact: {
    /** Public org email — shown in the footer, used for recruit + scrim mailto fallbacks. */
    email: "euphex.official@gmail.com",
    /** Scrim request inbox. Empty = local-only mode (requests save on the
     *  visitor's device). Set an org email to also deliver every request
     *  there instantly — no signup, first delivery needs one activation click. */
    scrimInboxEmail: "euphex.official@gmail.com",
    /** Same deal for recruitment applications. Falls back to scrimInboxEmail. */
    recruitInboxEmail: "euphex.official@gmail.com",
  },
  nav: {
    compete: [
      { label: "Teams", href: "/teams" },
      { label: "Players", href: "/players" },
      { label: "Matches", href: "/matches" },
      { label: "Tournaments", href: "/tournaments" },
      { label: "Meta", href: "/meta" },
      { label: "News", href: "/news" },
      { label: "Request Scrim", href: "/scrim" },
      { label: "Recruitment", href: "/recruit" },
    ],
    community: [
      { label: "Retribution Test", href: "/retri-test" },
      { label: "Who's That Hero", href: "/whos-that-hero" },
      { label: "Roast the Roster", href: "/roast" },
    ],
  },
} as const;

export type SiteConfig = typeof siteConfig;
