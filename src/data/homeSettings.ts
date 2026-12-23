import type { HomeSettings } from "./types";
import { siteConfig } from "@/config/site";

export const DEFAULT_HOME_SETTINGS: HomeSettings = {
  heroEyebrow: `${siteConfig.org.fullName} — ${siteConfig.org.game}`,
  heroHeadlines: [
    { line1: "WE PLAY", line2: "TO WIN." },
    { line1: "BUILT FOR", line2: "THE FIGHT." },
    { line1: "THREE SQUADS.", line2: "ONE STANDARD." },
    { line1: "PLAY HARD.", line2: "PLAY TOGETHER." },
    { line1: "OWN THE", line2: "LAND OF DAWN." },
  ],
  heroSubtext: `Three squads. One standard. ${siteConfig.org.description}`,
  heroPrimaryCta: "Request for scrims",
  heroSecondaryCta: "Join squad",
  heroScrollLabel: "Season 2026 — Three squads",
  tickerItems: [
    "SEASON 2026",
    "7 CAMPAIGNS PLAYED",
    "THREE SQUADS",
    "ONE STANDARD",
    "PLAY HARD. PLAY TOGETHER.",
  ],
  squadsTitle: "THREE SQUADS. ONE STANDARD.",
  orgStats: [
    { value: 105, label: "Matches played" },
    { value: 71, suffix: "%", label: "Org win rate" },
    { value: 8, label: "Players" },
    { value: 0, label: "Trophies" },
  ],
  communityLine1: "SERIOUS GAME.",
  communityLine2: "NOT-SERIOUS WEBSITE.",
  communitySubtext:
    "Get roasted by the roster, find your hero, rate your main, and vote on who's actually throwing the Lord.",
};

export function mergeHomeSettings(raw: unknown): HomeSettings {
  if (!raw || typeof raw !== "object") return structuredClone(DEFAULT_HOME_SETTINGS);
  const r = raw as Partial<HomeSettings>;
  return {
    heroEyebrow: typeof r.heroEyebrow === "string" && r.heroEyebrow.trim() ? r.heroEyebrow : DEFAULT_HOME_SETTINGS.heroEyebrow,
    heroHeadlines:
      Array.isArray(r.heroHeadlines) && r.heroHeadlines.length > 0
        ? r.heroHeadlines.map((h) => ({
            line1: String(h?.line1 ?? ""),
            line2: String(h?.line2 ?? ""),
          }))
        : structuredClone(DEFAULT_HOME_SETTINGS.heroHeadlines),
    heroSubtext: typeof r.heroSubtext === "string" ? r.heroSubtext : DEFAULT_HOME_SETTINGS.heroSubtext,
    heroPrimaryCta: typeof r.heroPrimaryCta === "string" && r.heroPrimaryCta.trim() ? r.heroPrimaryCta : DEFAULT_HOME_SETTINGS.heroPrimaryCta,
    heroSecondaryCta: typeof r.heroSecondaryCta === "string" && r.heroSecondaryCta.trim() ? r.heroSecondaryCta : DEFAULT_HOME_SETTINGS.heroSecondaryCta,
    heroScrollLabel: typeof r.heroScrollLabel === "string" ? r.heroScrollLabel : DEFAULT_HOME_SETTINGS.heroScrollLabel,
    tickerItems:
      Array.isArray(r.tickerItems) && r.tickerItems.length > 0
        ? r.tickerItems.map((x) => String(x)).filter(Boolean)
        : [...DEFAULT_HOME_SETTINGS.tickerItems],
    squadsTitle: typeof r.squadsTitle === "string" && r.squadsTitle.trim() ? r.squadsTitle : DEFAULT_HOME_SETTINGS.squadsTitle,
    orgStats:
      Array.isArray(r.orgStats) && r.orgStats.length > 0
        ? r.orgStats.map((s) => ({
            value: Number(s?.value ?? 0),
            ...(s?.suffix ? { suffix: String(s.suffix) } : {}),
            label: String(s?.label ?? ""),
          }))
        : structuredClone(DEFAULT_HOME_SETTINGS.orgStats),
    communityLine1: typeof r.communityLine1 === "string" ? r.communityLine1 : DEFAULT_HOME_SETTINGS.communityLine1,
    communityLine2: typeof r.communityLine2 === "string" ? r.communityLine2 : DEFAULT_HOME_SETTINGS.communityLine2,
    communitySubtext: typeof r.communitySubtext === "string" ? r.communitySubtext : DEFAULT_HOME_SETTINGS.communitySubtext,
  };
}
