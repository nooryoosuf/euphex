"use client";
import { useEffect, useState } from "react";
import seedMeta from "@/data/meta.json";
import { mlbbHeroImage } from "@/data/mlbb";
import { allHero, dexHero } from "@/data/imagery";

export interface MetaHero {
  slug: string;
  name: string;
  lane: string;
  tier: string;
  winRate: number | null;
  pickRate: number | null;
  banRate: number | null;
}

export interface MetaDataset {
  snapshot: string;
  patch?: string;
  source?: string;
  attribution?: string;
  url?: string;
  heroes: MetaHero[];
}

export const CODEX_META_URL =
  "https://raw.githubusercontent.com/nooryoosuf/mlbb-codex/main/src/data/meta.json";
const CACHE_KEY = "euphex_meta_cache_v1";
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

export const SEED_META = seedMeta as MetaDataset;

export const TIER_ORDER = ["S+", "S", "A", "B", "C", "D"] as const;

export function tierRank(tier: string): number {
  const idx = TIER_ORDER.indexOf(tier.toUpperCase() as (typeof TIER_ORDER)[number]);
  return idx === -1 ? 99 : idx;
}

export function tierStyle(tier: string): string {
  switch (tier.toUpperCase()) {
    case "S+":
      return "border-[var(--accent)]/50 bg-[var(--accent)]/15 text-[var(--accent)]";
    case "S":
      return "border-amber-400/40 bg-amber-400/12 text-amber-300";
    case "A":
      return "border-emerald-400/35 bg-emerald-400/10 text-emerald-300";
    case "B":
      return "border-sky-400/30 bg-sky-400/10 text-sky-300";
    default:
      return "border-white/15 bg-white/[0.04] text-white/55";
  }
}

/** Maldives calendar date key (UTC+5) so Hero of the Day rotates once daily at midnight MVT. */
export function getMaldivesDateKey(date = new Date()): string {
  const mvt = new Date(date.getTime() + 5 * 60 * 60 * 1000);
  return mvt.toISOString().slice(0, 10);
}

/** Format YYYY-MM-DD into a readable label like "Dec 23, 2026". */
export function formatDateKey(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  if (!y || !m || !d) return key;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministic daily Hero of the Day from the live meta list.
 * Prefers heroes that have full splash artwork so the spotlight card always looks crisp.
 */
export function pickHeroOfTheDay(heroes: MetaHero[], dateKey = getMaldivesDateKey()): MetaHero | null {
  if (!heroes.length) return null;
  const withSplash = heroes.filter((h) => Boolean(mlbbHeroImage(h.slug)));
  const pool = withSplash.length >= 20 ? withSplash : heroes;
  const idx = hashString(`euphex-hotd-${dateKey}`) % pool.length;
  return pool[idx] ?? heroes[0];
}

/** Resolve local splash, portrait, icon, difficulty, and skills for a meta hero slug. */
export function resolveMetaHeroArt(slug: string) {
  const normalized = slug.toLowerCase().replace(/[^a-z0-9]/g, "");
  const splash = mlbbHeroImage(slug) ?? mlbbHeroImage(normalized) ?? dexHero(normalized)?.splash ?? null;
  const lite = allHero(slug) ?? allHero(normalized);
  const full = dexHero(slug) ?? dexHero(normalized);
  return {
    splash,
    portrait: lite?.portrait ?? full?.portrait ?? splash,
    icon: lite?.icon ?? full?.icon ?? lite?.portrait ?? splash,
    difficulty: lite?.difficulty ?? full?.difficulty ?? null,
    skills: full?.skills ?? [],
  };
}

/**
 * Instant static seed + automatic live sync from nooryoosuf/mlbb-codex meta.json.
 * Whenever mlbb-codex updates its meta snapshot, Euphex reflects it automatically.
 */
export function useMetaData() {
  const [data, setData] = useState<MetaDataset>(SEED_META);
  const [liveSynced, setLiveSynced] = useState(false);

  useEffect(() => {
    let active = true;

    const applyIfValid = (candidate: unknown) => {
      if (
        candidate &&
        typeof candidate === "object" &&
        Array.isArray((candidate as MetaDataset).heroes) &&
        (candidate as MetaDataset).heroes.length > 0
      ) {
        const next = candidate as MetaDataset;
        // Only override bundled data if remote snapshot is newer
        if (next.snapshot && SEED_META.snapshot && next.snapshot < SEED_META.snapshot) {
          return false;
        }
        if (active) {
          setData(next);
          setLiveSynced(true);
        }
        return true;
      }
      return false;
    };

    try {
      const cached = sessionStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as { ts: number; data: MetaDataset };
        if (Date.now() - parsed.ts < CACHE_TTL_MS && applyIfValid(parsed.data)) {
          return () => {
            active = false;
          };
        }
      }
    } catch {
      /* ignore storage errors */
    }

    fetch(CODEX_META_URL, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (applyIfValid(json)) {
          try {
            sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data: json }));
          } catch {
            /* ignore quota errors */
          }
        }
      })
      .catch(() => {
        /* keep bundled seed silently */
      });

    return () => {
      active = false;
    };
  }, []);

  return { meta: data, liveSynced };
}
