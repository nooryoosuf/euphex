#!/usr/bin/env node
/**
 * Auto-sync live MLBB ranked meta stats into src/data/meta.json.
 *
 * Fetches rankings from https://mlbbdex.com/api/v1/rankings and hero lane
 * metadata from https://mlbbdex.com/api/v1/heroes (with fallback to existing
 * lanes in src/data/meta.json). Also checks the current patch version.
 *
 * Usage:
 *   node scripts/fetch-meta.mjs
 */
import dns from "node:dns";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

dns.setDefaultResultOrder("ipv4first");

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "src", "data", "meta.json");
const API = "https://mlbbdex.com/api/v1";
const STATS_URL = "https://mlbbdex.com/en/statistics";
const UA = {
  "User-Agent": "EuphexSite/1.0 (+https://github.com/nooryoosuf/euphex; esports meta sync)",
};

const LANE_MAP = {
  exp: "Exp Lane",
  "exp lane": "Exp Lane",
  gold: "Gold Lane",
  "gold lane": "Gold Lane",
  mid: "Mid Lane",
  "mid lane": "Mid Lane",
  jungle: "Jungle",
  roam: "Roam",
};

function normalizeLane(lanes) {
  if (!lanes) return "";
  const arr = Array.isArray(lanes) ? lanes : String(lanes).split(/[,/]/);
  const out = [];
  for (const raw of arr) {
    const clean = String(raw).trim();
    if (!clean) continue;
    const mapped = LANE_MAP[clean.toLowerCase()] ?? clean;
    if (!out.includes(mapped)) out.push(mapped);
  }
  return out.join(" / ");
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function detectPatch(fallback) {
  try {
    const res = await fetch(STATS_URL, { headers: UA });
    if (!res.ok) return fallback;
    const html = await res.text();
    const m = html.match(/Patch\s+(\d+\.\d+\.\d+[a-z]?)/i);
    return m ? m[1] : fallback;
  } catch {
    return fallback;
  }
}

async function main() {
  let prev = { patch: "", heroes: [] };
  try {
    prev = JSON.parse(readFileSync(OUT, "utf8"));
  } catch {
    /* first run */
  }
  const prevLaneBySlug = new Map((prev.heroes ?? []).map((h) => [h.slug, h.lane]));

  console.log("Fetching live MLBB rankings from MLBBDex…");
  const rankingsRes = await fetchJson(`${API}/rankings`);
  const rankingsData = rankingsRes.data ?? rankingsRes;
  const rawHeroes = Array.isArray(rankingsData.heroes) ? rankingsData.heroes : [];
  if (rawHeroes.length < 50) {
    throw new Error(`Unexpectedly small hero list (${rawHeroes.length}) — aborting to keep existing meta.json`);
  }

  // Fetch hero lanes from /api/v1/heroes (best-effort)
  const apiLaneBySlug = new Map();
  try {
    const listRes = await fetchJson(`${API}/heroes`);
    for (const h of listRes.data ?? []) {
      if (h.slug && h.lanes?.length) {
        apiLaneBySlug.set(h.slug, normalizeLane(h.lanes));
      }
    }
  } catch (e) {
    console.log(`NOTE: /api/v1/heroes unavailable (${e.message}), using cached lanes.`);
  }

  const patch = await detectPatch(prev.patch || "");
  const measuredAt = rankingsData.measuredAt || new Date().toISOString();
  const snapshot = String(measuredAt).slice(0, 10);

  const round1 = (v) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v * 10) / 10 : null);

  const heroes = rawHeroes
    .filter((h) => h.slug && h.name)
    .map((h) => ({
      slug: String(h.slug),
      name: String(h.name),
      lane: apiLaneBySlug.get(h.slug) || prevLaneBySlug.get(h.slug) || "Mid Lane",
      tier: String(h.tier || "B"),
      winRate: round1(h.winRate),
      pickRate: round1(h.pickRate),
      banRate: round1(h.banRate),
    }));

  const payload = {
    snapshot,
    patch,
    source: `MLBBDex hero statistics — all ranks, rolling 7 days${patch ? `, patch ${patch}` : ""}`,
    attribution:
      "Data: MLBBDex tier list and statistics, derived from official Mobile Legends ranked data. MLBBDex is an independent fan site, not affiliated with Moonton.",
    url: STATS_URL,
    heroes,
  };

  writeFileSync(OUT, JSON.stringify(payload, null, 2) + "\n", "utf8");
  console.log(`Wrote ${heroes.length} heroes to src/data/meta.json (snapshot ${snapshot}${patch ? `, patch ${patch}` : ""}).`);
}

main().catch((err) => {
  console.error("fetch-meta failed:", err.message);
  process.exit(1);
});
