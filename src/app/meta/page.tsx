"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Search, Sparkles, Users, X } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { SECTION_BG } from "@/data/imagery";
import { useContent } from "@/components/content";
import { mlbbId } from "@/data/mlbb";
import {
  TIER_ORDER,
  resolveMetaHeroArt,
  tierRank,
  tierStyle,
  useMetaData,
  type MetaHero,
} from "@/lib/meta";
import { cn } from "@/lib/utils";

type SortKey = "tier" | "winRate" | "pickRate" | "banRate";

const LANES = ["All", "Gold Lane", "Mid Lane", "Exp Lane", "Jungle", "Roam"] as const;

export default function MetaPage() {
  const { meta, liveSynced } = useMetaData();
  const { players, getTeam } = useContent();

  const [lane, setLane] = useState<string>("All");
  const [tier, setTier] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("tier");
  const [squadOnly, setSquadOnly] = useState(false);

  // Pick up ?q=... when arriving from the homepage MetaBand
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search).get("q");
      if (q) setQuery(q);
    } catch {
      /* ignore */
    }
  }, []);

  // Map normalized hero slug -> Euphex / Aurex / Xorex players who play it
  const playersByHero = useMemo(() => {
    const map = new Map<string, typeof players>();
    const add = (heroKey: string, p: (typeof players)[number]) => {
      if (!heroKey) return;
      const list = map.get(heroKey) ?? [];
      if (!list.some((x) => x.slug === p.slug)) list.push(p);
      map.set(heroKey, list);
    };
    for (const p of players) {
      if (p.favoriteHero) add(mlbbId(p.favoriteHero), p);
      for (const h of p.heroPool ?? []) {
        add(mlbbId(h.hero || h.name || ""), p);
      }
    }
    return map;
  }, [players]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = meta.heroes.filter((h) => {
      if (lane !== "All" && h.lane.toLowerCase() !== lane.toLowerCase()) return false;
      if (tier !== "All" && h.tier.toUpperCase() !== tier) return false;
      if (squadOnly && !(playersByHero.get(mlbbId(h.slug))?.length)) return false;
      if (q && !h.name.toLowerCase().includes(q) && !h.lane.toLowerCase().includes(q)) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "tier") {
        const diff = tierRank(a.tier) - tierRank(b.tier);
        if (diff !== 0) return diff;
        return (b.winRate ?? 0) - (a.winRate ?? 0);
      }
      return (b[sortBy] ?? -1) - (a[sortBy] ?? -1);
    });
  }, [meta.heroes, lane, tier, query, sortBy, squadOnly, playersByHero]);

  const maxBan = useMemo(() => Math.max(...meta.heroes.map((h) => h.banRate ?? 0), 1), [meta.heroes]);
  const maxPick = useMemo(() => Math.max(...meta.heroes.map((h) => h.pickRate ?? 0), 1), [meta.heroes]);

  const tierCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const h of meta.heroes) {
      const t = h.tier.toUpperCase();
      counts[t] = (counts[t] || 0) + 1;
    }
    return counts;
  }, [meta.heroes]);

  const formatRate = (v: number | null) => (typeof v === "number" ? `${v.toFixed(1)}%` : "—");

  const renderSortBtn = (key: SortKey, label: string) => (
    <button
      type="button"
      onClick={() => setSortBy(key)}
      className={cn(
        "inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer",
        sortBy === key ? "text-[var(--accent)]" : "text-white/45 hover:text-white",
      )}
    >
      {label}
      {sortBy === key && <ArrowDown className="size-3" />}
    </button>
  );

  return (
    <>
      <PageHero
        index="05"
        label={`Live ranked${meta.patch ? ` · Patch ${meta.patch}` : ""}${meta.snapshot ? ` · ${meta.snapshot}` : ""}`}
        title="META HEROES."
        sub="Live MLBB ranked tier list, win rates, pick rates, and draft ban priority — auto-synced with MLBB Codex and cross-referenced with our squads."
        image={SECTION_BG.meta}
      />

      {/* Sticky lane + search bar */}
      <div className="sticky top-16 md:top-20 z-30 border-b border-white/8 bg-[#07090D]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-5 md:px-10 py-3">
          <div className="flex gap-1.5 overflow-x-auto" role="tablist" aria-label="Lane filter">
            {LANES.map((l) => (
              <button
                key={l}
                type="button"
                role="tab"
                aria-selected={lane === l}
                onClick={() => setLane(l)}
                className={cn(
                  "shrink-0 px-3.5 py-2 text-[11px] font-bold tracking-[0.16em] uppercase transition-all cursor-pointer",
                  lane === l
                    ? "bg-[var(--accent)] text-white"
                    : "border border-white/12 text-white/55 hover:text-white hover:border-white/30",
                )}
              >
                {l.replace(" Lane", "")}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-white/35" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search hero..."
                className="w-full border border-white/12 bg-black/50 pl-9 pr-8 py-2 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--accent)]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSquadOnly((s) => !s)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 px-3.5 py-2 text-[11px] font-bold tracking-[0.14em] uppercase border transition-colors cursor-pointer",
                squadOnly
                  ? "border-[var(--accent)] bg-[var(--accent)]/15 text-white"
                  : "border-white/12 text-white/55 hover:text-white hover:border-white/30",
              )}
              title="Only show heroes played by Euphex, Aurex, or Xorex"
            >
              <Users className="size-3.5" />
              Squad picks
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1400px] px-5 md:px-10 py-10 md:py-14">
        {/* Tier filter pills + meta status */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTier("All")}
              className={cn(
                "px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider border transition-colors cursor-pointer",
                tier === "All"
                  ? "border-white/40 bg-white/10 text-white"
                  : "border-white/10 text-white/45 hover:text-white",
              )}
            >
              All ({meta.heroes.length})
            </button>
            {TIER_ORDER.map((t) => {
              const count = tierCounts[t] ?? 0;
              if (!count) return null;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTier(tier === t ? "All" : t)}
                  className={cn(
                    "px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider border transition-colors cursor-pointer",
                    tier === t ? tierStyle(t) : "border-white/10 text-white/45 hover:text-white",
                  )}
                >
                  {t} <span className="opacity-60">({count})</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 font-mono text-[11px] text-white/45">
            <span>Showing {filtered.length} heroes</span>
            {liveSynced && (
              <span className="inline-flex items-center gap-1.5 text-emerald-400">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live synced
              </span>
            )}
          </div>
        </div>

        {/* Meta Table */}
        <div className="border border-white/8 bg-[#0C0F16] overflow-hidden">
          {/* Desktop header */}
          <div className="hidden md:grid md:grid-cols-[44px_1.5fr_90px_1fr_1fr_1fr_1.1fr] items-center gap-4 border-b border-white/8 bg-black/35 px-5 py-3.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/35">#</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/35">Hero</span>
            <div>{renderSortBtn("tier", "Tier")}</div>
            <div>{renderSortBtn("winRate", "Win %")}</div>
            <div>{renderSortBtn("pickRate", "Pick %")}</div>
            <div>{renderSortBtn("banRate", "Ban %")}</div>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/35">Squad players</span>
          </div>

          {/* Mobile sort bar */}
          <div className="flex md:hidden items-center justify-between gap-2 border-b border-white/8 bg-black/35 px-4 py-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/40">Sort by:</span>
            <div className="flex items-center gap-3">
              {renderSortBtn("tier", "Tier")}
              {renderSortBtn("winRate", "Win")}
              {renderSortBtn("pickRate", "Pick")}
              {renderSortBtn("banRate", "Ban")}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-12 text-center text-sm text-white/45">
              No heroes match those filters.{" "}
              <button
                type="button"
                onClick={() => {
                  setLane("All");
                  setTier("All");
                  setQuery("");
                  setSquadOnly(false);
                }}
                className="text-[var(--accent)] underline cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {filtered.map((h: MetaHero, idx: number) => {
                const art = resolveMetaHeroArt(h.slug);
                const roster = playersByHero.get(mlbbId(h.slug)) ?? [];
                const winW = Math.min(Math.max(((h.winRate ?? 0) - 40) * 4, 8), 100);
                const pickW = Math.max(Math.round(((h.pickRate ?? 0) / maxPick) * 100), 4);
                const banW = Math.max(Math.round(((h.banRate ?? 0) / maxBan) * 100), 4);

                return (
                  <div
                    key={h.slug}
                    className="grid gap-3 px-4 py-3.5 md:px-5 md:grid-cols-[44px_1.5fr_90px_1fr_1fr_1fr_1.1fr] md:items-center hover:bg-white/[0.02] transition-colors"
                  >
                    {/* Rank */}
                    <span className="hidden md:block font-mono text-xs font-bold text-white/30">
                      {String(idx + 1).padStart(2, "0")}
                    </span>

                    {/* Hero */}
                    <div className="flex items-center gap-3 min-w-0">
                      {art.icon ? (
                        <img
                          src={art.icon}
                          alt={h.name}
                          loading="lazy"
                          className="size-10 border border-white/12 object-cover object-top bg-black/50 shrink-0"
                        />
                      ) : (
                        <div className="size-10 border border-white/12 bg-white/5 flex items-center justify-center font-display text-xs font-bold text-white/50 shrink-0">
                          {h.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-display text-lg font-bold tracking-tight truncate">{h.name}</p>
                          <span
                            className={cn(
                              "md:hidden inline-flex border px-1.5 py-px font-mono text-[10px] font-bold uppercase",
                              tierStyle(h.tier),
                            )}
                          >
                            {h.tier}
                          </span>
                        </div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">
                          {h.lane}
                        </p>
                      </div>
                    </div>

                    {/* Tier (desktop) */}
                    <div className="hidden md:block">
                      <span
                        className={cn(
                          "inline-flex border px-2 py-0.5 font-mono text-xs font-bold uppercase",
                          tierStyle(h.tier),
                        )}
                      >
                        {h.tier}
                      </span>
                    </div>

                    {/* Stats (responsive 3-col on mobile, inline cols on desktop) */}
                    <div className="grid grid-cols-3 gap-3 md:contents">
                      <div>
                        <p className="md:hidden font-mono text-[9px] uppercase text-white/35">Win</p>
                        <p className="font-mono text-xs font-bold tabular-nums text-emerald-400">
                          {formatRate(h.winRate)}
                        </p>
                        <div className="mt-1 h-1 w-full bg-white/[0.06] overflow-hidden">
                          <div className="h-full bg-emerald-400/85" style={{ width: `${winW}%` }} />
                        </div>
                      </div>

                      <div>
                        <p className="md:hidden font-mono text-[9px] uppercase text-white/35">Pick</p>
                        <p className="font-mono text-xs font-bold tabular-nums text-white/85">
                          {formatRate(h.pickRate)}
                        </p>
                        <div className="mt-1 h-1 w-full bg-white/[0.06] overflow-hidden">
                          <div className="h-full bg-white/70" style={{ width: `${pickW}%` }} />
                        </div>
                      </div>

                      <div>
                        <p className="md:hidden font-mono text-[9px] uppercase text-white/35">Ban</p>
                        <p className="font-mono text-xs font-bold tabular-nums text-[var(--accent)]">
                          {formatRate(h.banRate)}
                        </p>
                        <div className="mt-1 h-1 w-full bg-white/[0.06] overflow-hidden">
                          <div className="h-full bg-[var(--accent)]" style={{ width: `${banW}%` }} />
                        </div>
                      </div>
                    </div>

                    {/* Squad Players */}
                    <div className="flex flex-wrap gap-1.5">
                      {roster.length > 0 ? (
                        roster.map((p) => {
                          const team = getTeam(p.teamSlug);
                          return (
                            <Link
                              key={p.slug}
                              href={`/players/${p.slug}`}
                              className="inline-flex items-center gap-1 border border-white/12 bg-black/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/80 hover:border-[var(--accent)] hover:text-white transition-colors"
                            >
                              {p.gamertag}
                              {team?.shortName && (
                                <span className="text-white/35">{team.shortName}</span>
                              )}
                            </Link>
                          );
                        })
                      ) : (
                        <span className="font-mono text-[10px] text-white/20">—</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Attribution footer */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/8 pt-6 text-xs text-white/40">
          <p className="flex items-center gap-2">
            <Sparkles className="size-3.5 text-[var(--accent)] shrink-0" />
            <span>
              {meta.source || "MLBBDex ranked statistics"} · Auto-synced from{" "}
              <a
                href="https://github.com/nooryoosuf/mlbb-codex"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white/70 hover:text-white underline"
              >
                MLBB Codex
              </a>
              .
            </span>
          </p>
          {meta.url && (
            <a
              href={meta.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-white/55 hover:text-white"
            >
              Source stats <ArrowUpRight className="size-3" />
            </a>
          )}
        </div>
      </div>
    </>
  );
}
