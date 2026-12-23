"use client";
import { useMemo } from "react";
import Link from "next/link";
import { ArrowUpRight, Flame, Sparkles, ShieldAlert, TrendingUp } from "lucide-react";
import { useContent } from "@/components/content";
import { mlbbId } from "@/data/mlbb";
import {
  formatDateKey,
  getMaldivesDateKey,
  pickHeroOfTheDay,
  resolveMetaHeroArt,
  tierStyle,
  useMetaData,
} from "@/lib/meta";
import { Reveal } from "@/components/ui/Reveal";
import { Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export function HeroOfTheDay() {
  const { meta } = useMetaData();
  const { players, getTeam } = useContent();

  const dateKey = getMaldivesDateKey();
  const hero = useMemo(() => pickHeroOfTheDay(meta.heroes, dateKey), [meta.heroes, dateKey]);

  const squadPlayers = useMemo(() => {
    if (!hero) return [];
    const targetId = mlbbId(hero.slug);
    return players.filter((p) => {
      if (mlbbId(p.favoriteHero) === targetId) return true;
      return (p.heroPool ?? []).some((entry) => mlbbId(entry.hero || entry.name || "") === targetId);
    });
  }, [hero, players]);

  if (!hero) return null;

  const art = resolveMetaHeroArt(hero.slug);
  const bgSrc = art.splash ?? art.portrait;
  const pct = (v: number | null) => (typeof v === "number" ? `${v.toFixed(1)}%` : "—");

  return (
    <section className="mx-auto max-w-[1400px] px-5 md:px-10 py-14 md:py-20" aria-label="Hero of the day">
      <Reveal>
        <div className="relative overflow-hidden border border-white/8 bg-[#0C0F16]">
          {/* Full-bleed splash backdrop */}
          {bgSrc && (
            <>
              <img
                src={bgSrc}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[center_22%] opacity-40 scale-[1.02]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "linear-gradient(95deg, rgba(7,9,13,0.96) 0%, rgba(7,9,13,0.84) 46%, rgba(7,9,13,0.42) 100%), linear-gradient(180deg, rgba(7,9,13,0.2) 0%, rgba(7,9,13,0.85) 100%)",
                }}
              />
            </>
          )}

          <div className="relative z-10 grid gap-8 p-6 md:p-10 lg:grid-cols-[1.25fr_0.95fr] lg:items-end">
            {/* Left: Identity + Stats */}
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 border border-[var(--accent)]/40 bg-[var(--accent)]/12 px-2.5 py-1 text-[10px] font-bold tracking-[0.2em] uppercase text-[var(--accent)]">
                  <Sparkles className="size-3" />
                  Hero of the day
                </span>
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/45">
                  {formatDateKey(dateKey)}
                </span>
                {meta.patch && (
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/35">
                    · Patch {meta.patch}
                  </span>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-4">
                {art.portrait && (
                  <img
                    src={art.portrait}
                    alt={hero.name}
                    className="size-16 md:size-20 border border-white/15 object-cover object-top bg-black/50 shrink-0"
                  />
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-display text-4xl md:text-6xl font-bold leading-[0.95] tracking-tight uppercase">
                      {hero.name}
                    </h2>
                    <span
                      className={cn(
                        "inline-flex items-center border px-2.5 py-0.5 font-mono text-xs font-bold uppercase tracking-wider",
                        tierStyle(hero.tier),
                      )}
                    >
                      {hero.tier} Tier
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-bold uppercase tracking-[0.2em] text-white/55">
                    {hero.lane}
                    {art.difficulty !== null ? ` · Difficulty ${art.difficulty}/10` : ""}
                  </p>
                </div>
              </div>

              {/* Stat strip */}
              <div className="mt-7 grid grid-cols-3 gap-px border border-white/10 bg-white/10 max-w-xl">
                <div className="bg-[#07090D]/85 p-3.5 md:p-4">
                  <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-400">
                    <TrendingUp className="size-3" /> Win rate
                  </p>
                  <p className="font-display mt-1.5 text-2xl md:text-3xl font-bold tabular-nums">
                    {pct(hero.winRate)}
                  </p>
                </div>
                <div className="bg-[#07090D]/85 p-3.5 md:p-4">
                  <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/60">
                    <Flame className="size-3" /> Pick rate
                  </p>
                  <p className="font-display mt-1.5 text-2xl md:text-3xl font-bold tabular-nums">
                    {pct(hero.pickRate)}
                  </p>
                </div>
                <div className="bg-[#07090D]/85 p-3.5 md:p-4">
                  <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent)]">
                    <ShieldAlert className="size-3" /> Ban rate
                  </p>
                  <p className="font-display mt-1.5 text-2xl md:text-3xl font-bold tabular-nums">
                    {pct(hero.banRate)}
                  </p>
                </div>
              </div>

              {/* Squad tie-in */}
              {squadPlayers.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/45">
                    Played by our squads:
                  </span>
                  {squadPlayers.map((p) => {
                    const team = getTeam(p.teamSlug);
                    return (
                      <Link
                        key={p.slug}
                        href={`/players/${p.slug}`}
                        className="inline-flex items-center gap-1.5 border border-white/12 bg-black/50 px-2.5 py-1 text-xs font-bold tracking-wider uppercase text-white/85 hover:border-[var(--accent)] hover:text-white transition-colors"
                      >
                        {p.gamertag}
                        {team?.shortName && (
                          <span className="text-[10px] text-white/40">{team.shortName}</span>
                        )}
                        <ArrowUpRight className="size-3 text-[var(--accent)]" />
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Actions & Codex link */}
            <div className="flex flex-col items-start lg:items-end justify-end gap-4">
              <div className="flex flex-wrap gap-3">
                <Button href="/meta">Explore meta board</Button>
                <Button href="/whos-that-hero" variant="ghost">
                  Who&apos;s that hero
                </Button>
              </div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/35 lg:text-right">
                Rotates daily · Auto-synced with MLBB Codex
              </p>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
