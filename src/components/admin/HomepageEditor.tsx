"use client";
import { useState } from "react";
import {
  Check,
  Copy,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { HomeSettings } from "@/data/types";
import { DEFAULT_HOME_SETTINGS } from "@/data/homeSettings";
import { F, N, T, TA } from "./ui";

const SQL_SETUP = `-- Run once in your Supabase SQL Editor to enable live Homepage editing:
create table if not exists site_settings (
  key text primary key,
  value jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

alter table site_settings enable row level security;
drop policy if exists "public read" on site_settings;
create policy "public read" on site_settings for select using (true);
drop policy if exists "auth write" on site_settings;
create policy "auth write" on site_settings for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');`;

export function HomepageEditor({
  value,
  saving,
  tableMissing,
  onSave,
}: {
  value: HomeSettings;
  saving: boolean;
  tableMissing: boolean;
  onSave: (next: HomeSettings) => void;
}) {
  const [form, setForm] = useState<HomeSettings>(() => structuredClone(value));
  const [previewIdx, setPreviewIdx] = useState(0);
  const [copiedSql, setCopiedSql] = useState(false);

  const patch = (p: Partial<HomeSettings>) => setForm((prev) => ({ ...prev, ...p }));
  const activeHeadline = form.heroHeadlines[previewIdx] ?? form.heroHeadlines[0] ?? { line1: "", line2: "" };

  const copySql = () => {
    navigator.clipboard.writeText(SQL_SETUP);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/8 bg-[#0C0F16] p-4">
        <div>
          <p className="font-display text-lg font-bold">Homepage Copy & Stats</p>
          <p className="text-xs text-white/45">
            Edit hero headlines, scrolling ticker, org stats strip, and community teaser.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setForm(structuredClone(DEFAULT_HOME_SETTINGS))}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-white/[0.03] px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-white/65 hover:text-white cursor-pointer transition-colors"
          >
            <RotateCcw className="size-3.5" /> Reset defaults
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => onSave(form)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-5 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-white hover:brightness-110 disabled:opacity-60 cursor-pointer transition-all"
          >
            {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
            {saving ? "Saving…" : "Save & publish"}
          </button>
        </div>
      </div>

      {/* Missing table SQL helper */}
      {tableMissing && (
        <div className="rounded-lg border border-amber-400/30 bg-amber-400/[0.05] p-5 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-amber-300">
                One-time Supabase setup required for Homepage Settings
              </p>
              <p className="mt-1 text-xs text-white/65 leading-relaxed">
                Run this snippet once in your Supabase SQL Editor to create the{" "}
                <code className="font-mono text-amber-200">site_settings</code> table, then hit{" "}
                <strong>Save &amp; publish</strong> again:
              </p>
            </div>
            <button
              type="button"
              onClick={copySql}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-amber-400 px-3 py-1.5 text-xs font-bold text-black hover:bg-amber-300 cursor-pointer transition-colors"
            >
              {copiedSql ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copiedSql ? "Copied!" : "Copy SQL"}
            </button>
          </div>
          <pre className="overflow-x-auto rounded border border-white/10 bg-black/60 p-3 font-mono text-[11px] text-white/65">
            {SQL_SETUP}
          </pre>
        </div>
      )}

      {/* Live Mini Hero Preview */}
      <div className="relative overflow-hidden rounded-lg border border-white/10 bg-gradient-to-br from-[#0F1320] via-[#0A0D14] to-[#07090D] p-6 md:p-8">
        <div className="flex items-center justify-between gap-2 mb-4">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
            <Sparkles className="size-3" /> Live Hero Preview
          </span>
          <div className="flex items-center gap-1.5">
            {form.heroHeadlines.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPreviewIdx(i)}
                className={`h-1.5 rounded-full cursor-pointer transition-all ${
                  i === previewIdx ? "w-6 bg-[var(--accent)]" : "w-2 bg-white/25 hover:bg-white/50"
                }`}
                aria-label={`Preview slide ${i + 1}`}
              />
            ))}
          </div>
        </div>
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--accent)]">
          {form.heroEyebrow}
        </p>
        <p className="font-display mt-2 text-4xl md:text-5xl font-bold leading-[0.92] tracking-tight">
          <span className="block">{activeHeadline.line1 || "LINE 1"}</span>
          <span className="block">
            {activeHeadline.line2?.endsWith(".") ? (
              <>
                {activeHeadline.line2.slice(0, -1)}
                <span className="text-[var(--accent)]">.</span>
              </>
            ) : (
              activeHeadline.line2 || "LINE 2"
            )}
          </span>
        </p>
        <p className="mt-3 max-w-lg text-xs md:text-sm text-white/65 leading-relaxed">
          {form.heroSubtext}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-3">
          <div className="flex gap-2">
            <span className="bg-[var(--accent)] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white">
              {form.heroPrimaryCta}
            </span>
            <span className="border border-white/20 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white/80">
              {form.heroSecondaryCta}
            </span>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/40">
            {form.heroScrollLabel}
          </span>
        </div>
      </div>

      {/* 1. Hero Section */}
      <section className="rounded-lg border border-white/8 bg-[#0C0F16] p-5 md:p-6 space-y-5">
        <div className="border-b border-white/8 pb-3">
          <h3 className="font-display text-lg font-bold">1. Hero Section</h3>
          <p className="text-xs text-white/45">Top banner text, rotating headlines, and CTA buttons.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <F label="Eyebrow label">
            <T value={form.heroEyebrow} onChange={(e) => patch({ heroEyebrow: e.target.value })} />
          </F>
          <F label="Scroll bar right label">
            <T value={form.heroScrollLabel} onChange={(e) => patch({ heroScrollLabel: e.target.value })} />
          </F>
          <F label="Primary CTA button">
            <T value={form.heroPrimaryCta} onChange={(e) => patch({ heroPrimaryCta: e.target.value })} />
          </F>
          <F label="Secondary CTA button">
            <T value={form.heroSecondaryCta} onChange={(e) => patch({ heroSecondaryCta: e.target.value })} />
          </F>
        </div>

        <F label="Hero subtext">
          <TA rows={2} value={form.heroSubtext} onChange={(e) => patch({ heroSubtext: e.target.value })} />
        </F>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">
              Rotating Headlines ({form.heroHeadlines.length})
            </span>
            <button
              type="button"
              onClick={() =>
                patch({
                  heroHeadlines: [...form.heroHeadlines, { line1: "NEW LINE", line2: "HERE." }],
                })
              }
              className="inline-flex items-center gap-1 rounded border border-white/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/70 hover:border-[var(--accent)] hover:text-white cursor-pointer"
            >
              <Plus className="size-3" /> Add slide
            </button>
          </div>

          <div className="space-y-2">
            {form.heroHeadlines.map((h, i) => (
              <div
                key={i}
                className="grid gap-2 sm:grid-cols-[36px_1fr_1fr_36px] items-center rounded-md border border-white/8 bg-black/30 p-2.5"
              >
                <button
                  type="button"
                  onClick={() => setPreviewIdx(i)}
                  className={`font-mono text-[11px] font-bold cursor-pointer ${
                    previewIdx === i ? "text-[var(--accent)]" : "text-white/35 hover:text-white"
                  }`}
                  title="Preview this slide"
                >
                  0{i + 1}
                </button>
                <T
                  value={h.line1}
                  placeholder="Line 1 (e.g. WE PLAY)"
                  onChange={(e) => {
                    const next = [...form.heroHeadlines];
                    next[i] = { ...next[i], line1: e.target.value };
                    patch({ heroHeadlines: next });
                  }}
                />
                <T
                  value={h.line2}
                  placeholder="Line 2 (e.g. TO WIN.)"
                  onChange={(e) => {
                    const next = [...form.heroHeadlines];
                    next[i] = { ...next[i], line2: e.target.value };
                    patch({ heroHeadlines: next });
                  }}
                />
                <button
                  type="button"
                  disabled={form.heroHeadlines.length <= 1}
                  onClick={() => {
                    const next = form.heroHeadlines.filter((_, j) => j !== i);
                    patch({ heroHeadlines: next });
                    setPreviewIdx((p) => Math.min(p, Math.max(0, next.length - 1)));
                  }}
                  aria-label={`Remove headline ${i + 1}`}
                  className="inline-flex size-8 items-center justify-center rounded border border-white/10 text-white/40 hover:text-red-300 hover:border-red-400/40 disabled:opacity-30 cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Homepage Org Stats & Squads Heading */}
      <section className="rounded-lg border border-white/8 bg-[#0C0F16] p-5 md:p-6 space-y-5">
        <div className="border-b border-white/8 pb-3">
          <h3 className="font-display text-lg font-bold">2. Squads Section &amp; Homepage Stats Strip</h3>
          <p className="text-xs text-white/45">
            Controls the animated stat counters shown right under your squad cards on the homepage.
          </p>
        </div>

        <F label="Squads section title">
          <T value={form.squadsTitle} onChange={(e) => patch({ squadsTitle: e.target.value })} />
        </F>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">
              Stat Counters ({form.orgStats.length})
            </span>
            <button
              type="button"
              onClick={() =>
                patch({
                  orgStats: [...form.orgStats, { value: 0, suffix: "", label: "New stat" }],
                })
              }
              className="inline-flex items-center gap-1 rounded border border-white/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/70 hover:border-[var(--accent)] hover:text-white cursor-pointer"
            >
              <Plus className="size-3" /> Add stat
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {form.orgStats.map((s, i) => (
              <div key={i} className="rounded-md border border-white/8 bg-black/30 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
                    Stat #{i + 1}
                  </span>
                  <button
                    type="button"
                    disabled={form.orgStats.length <= 1}
                    onClick={() => patch({ orgStats: form.orgStats.filter((_, j) => j !== i) })}
                    className="text-white/35 hover:text-red-300 disabled:opacity-25 cursor-pointer"
                    aria-label={`Remove stat ${i + 1}`}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-[1fr_84px] gap-2.5">
                  <F label="Number">
                    <N
                      value={s.value}
                      onChange={(e) => {
                        const next = [...form.orgStats];
                        next[i] = { ...next[i], value: Number(e.target.value) };
                        patch({ orgStats: next });
                      }}
                    />
                  </F>
                  <F label="Suffix">
                    <T
                      value={s.suffix ?? ""}
                      placeholder="% / +"
                      onChange={(e) => {
                        const next = [...form.orgStats];
                        next[i] = { ...next[i], suffix: e.target.value || undefined };
                        patch({ orgStats: next });
                      }}
                    />
                  </F>
                </div>
                <F label="Label">
                  <T
                    value={s.label}
                    onChange={(e) => {
                      const next = [...form.orgStats];
                      next[i] = { ...next[i], label: e.target.value };
                      patch({ orgStats: next });
                    }}
                  />
                </F>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Scrolling Ticker Bar */}
      <section className="rounded-lg border border-white/8 bg-[#0C0F16] p-5 md:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-white/8 pb-3">
          <div>
            <h3 className="font-display text-lg font-bold">3. Scrolling Ticker Bar</h3>
            <p className="text-xs text-white/45">Marquee badges running right beneath the hero banner.</p>
          </div>
          <button
            type="button"
            onClick={() => patch({ tickerItems: [...form.tickerItems, "NEW ITEM"] })}
            className="inline-flex items-center gap-1 rounded border border-white/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/70 hover:border-[var(--accent)] hover:text-white cursor-pointer"
          >
            <Plus className="size-3" /> Add item
          </button>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {form.tickerItems.map((item, i) => (
            <div key={i} className="flex items-center gap-2">
              <T
                value={item}
                onChange={(e) => {
                  const next = [...form.tickerItems];
                  next[i] = e.target.value;
                  patch({ tickerItems: next });
                }}
              />
              <button
                type="button"
                disabled={form.tickerItems.length <= 1}
                onClick={() => patch({ tickerItems: form.tickerItems.filter((_, j) => j !== i) })}
                aria-label={`Remove ticker item ${i + 1}`}
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-white/10 text-white/40 hover:text-red-300 hover:border-red-400/40 disabled:opacity-30 cursor-pointer"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Community Teaser */}
      <section className="rounded-lg border border-white/8 bg-[#0C0F16] p-5 md:p-6 space-y-4">
        <div className="border-b border-white/8 pb-3">
          <h3 className="font-display text-lg font-bold">4. Community Teaser</h3>
          <p className="text-xs text-white/45">Headline and intro copy for the fan zone section.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <F label="Heading line 1">
            <T value={form.communityLine1} onChange={(e) => patch({ communityLine1: e.target.value })} />
          </F>
          <F label="Heading line 2">
            <T value={form.communityLine2} onChange={(e) => patch({ communityLine2: e.target.value })} />
          </F>
        </div>
        <F label="Subtext">
          <TA rows={2} value={form.communitySubtext} onChange={(e) => patch({ communitySubtext: e.target.value })} />
        </F>
      </section>
    </div>
  );
}
