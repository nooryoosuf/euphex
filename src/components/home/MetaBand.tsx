"use client";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { resolveMetaHeroArt, tierStyle, useMetaData, type MetaHero } from "@/lib/meta";
import { cn } from "@/lib/utils";

const COLUMNS = [
  {
    key: "banRate" as const,
    title: "Most banned",
    note: "Draft priority",
    bar: "bg-[var(--accent)]",
    text: "text-[var(--accent)]",
    minPick: 0,
  },
  {
    key: "pickRate" as const,
    title: "Most picked",
    note: "Popularity",
    bar: "bg-white/75",
    text: "text-white",
    minPick: 0,
  },
  {
    key: "winRate" as const,
    title: "Highest win rate",
    note: "Pick rate ≥ 0.5%",
    bar: "bg-emerald-400",
    text: "text-emerald-400",
    minPick: 0.5,
  },
];

function topBy(heroes: MetaHero[], key: (typeof COLUMNS)[number]["key"], minPick: number): MetaHero[] {
  return heroes
    .filter((entry) => entry[key] !== null && (entry.pickRate ?? 0) >= minPick)
    .sort((a, b) => (b[key] ?? 0) - (a[key] ?? 0))
    .slice(0, 5);
}

export function MetaBand() {
  const { meta } = useMetaData();

  if (!meta.heroes.length) return null;

  return (
    <section
      aria-labelledby="live-meta-heading"
      className="relative border-y border-white/8 bg-[#090C12]"
    >
      <div className="mx-auto max-w-[1400px] px-5 md:px-10 py-16 md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/8 pb-6">
          <div>
            <p className="label text-[var(--accent)]">
              03 — Live ranked
              {meta.patch ? ` · Patch ${meta.patch}` : ""}
              {meta.snapshot ? ` · ${meta.snapshot}` : ""}
            </p>
            <h2
              id="live-meta-heading"
              className="font-display mt-3 text-4xl md:text-6xl font-bold leading-[0.95] tracking-tight"
            >
              THE CURRENT META.
            </h2>
          </div>
          <Link
            href="/meta"
            className="group inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.18em] uppercase text-white/65 hover:text-white border-b border-white/20 pb-1 transition-colors"
          >
            Full meta board
            <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>

        <div className="mt-8 grid gap-px border border-white/8 bg-white/8 lg:grid-cols-3">
          {COLUMNS.map((column) => {
            const rows = topBy(meta.heroes, column.key, column.minPick);
            const max = Math.max(...rows.map((r) => r[column.key] ?? 0), 1);

            return (
              <div key={column.key} className="bg-[#0C0F16] p-5 md:p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h3 className={cn("font-mono text-[11px] font-bold uppercase tracking-[0.2em]", column.text)}>
                    {column.title}
                  </h3>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">
                    {column.note}
                  </span>
                </div>

                <ol className="divide-y divide-white/[0.06]">
                  {rows.map((row, index) => {
                    const art = resolveMetaHeroArt(row.slug);
                    const val = row[column.key] ?? 0;
                    const widthPct = Math.max(Math.round((val / max) * 100), 6);

                    return (
                      <li key={row.slug}>
                        <Link
                          href={`/meta?q=${encodeURIComponent(row.name)}`}
                          className="group flex items-center gap-3 py-3 hover:bg-white/[0.02] -mx-2 px-2 transition-colors"
                        >
                          <span className="font-mono text-[11px] font-bold text-white/30 w-4 text-right shrink-0">
                            {index + 1}
                          </span>

                          {art.icon ? (
                            <img
                              src={art.icon}
                              alt=""
                              aria-hidden="true"
                              loading="lazy"
                              className="size-9 border border-white/12 object-cover object-top bg-black/50 shrink-0"
                            />
                          ) : (
                            <div className="size-9 border border-white/12 bg-white/5 flex items-center justify-center font-display text-xs font-bold text-white/50 shrink-0">
                              {row.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="font-display text-base font-bold tracking-tight text-white group-hover:text-[var(--accent)] transition-colors truncate">
                                  {row.name}
                                </span>
                                <span
                                  className={cn(
                                    "hidden sm:inline-flex border px-1.5 py-px font-mono text-[9px] font-bold uppercase",
                                    tierStyle(row.tier),
                                  )}
                                >
                                  {row.tier}
                                </span>
                              </div>
                              <span className="font-mono text-xs font-bold tabular-nums text-white/90 shrink-0">
                                {val.toFixed(1)}%
                              </span>
                            </div>

                            <div className="mt-1.5 flex items-center gap-2">
                              <div className="h-1 flex-1 bg-white/[0.06] overflow-hidden">
                                <div
                                  className={cn("h-full transition-all duration-500", column.bar)}
                                  style={{ width: `${widthPct}%` }}
                                />
                              </div>
                              <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/35 shrink-0">
                                {row.lane.replace(" Lane", "")}
                              </span>
                            </div>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
