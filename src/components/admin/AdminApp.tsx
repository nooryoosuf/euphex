"use client";
import { useEffect, useRef, useState, type ComponentType } from "react";
import Link from "next/link";
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Home,
  Image as ImageIcon,
  Inbox,
  LogOut,
  Newspaper,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  Upload,
  UserPlus,
  Users,
  X,
  XCircle,
} from "lucide-react";
import type {
  HomeSettings,
  Match,
  MediaItem,
  NewsArticle,
  Player,
  Team,
  TimelineEvent,
  Tournament,
} from "@/data/types";
import {
  supabase,
  fetchLiveContent,
  seedBundle,
  playerToRow,
  teamToRow,
  matchToRow,
  tournamentToRow,
  newsToRow,
  mediaToRow,
  timelineToRow,
} from "@/lib/supabase";
import { imageForAvatar, imageForPlayer } from "@/data/imagery";
import { Sheet, useConfirm } from "./ui";
import { ScrimsInbox } from "./ScrimsInbox";
import { RecruitsInbox } from "./RecruitsInbox";
import { InsightsTab } from "./InsightsTab";
import { HomepageEditor } from "./HomepageEditor";
import {
  PlayerEditor,
  TeamEditor,
  MatchEditor,
  TournamentEditor,
  NewsEditor,
  MediaEditor,
  TimelineEditor,
} from "./editors";
import { EuphexLogo, TeamLogo } from "@/components/ui/TeamLogos";
import { cn } from "@/lib/utils";

type Tab =
  | "insights"
  | "homepage"
  | "players"
  | "teams"
  | "matches"
  | "tournaments"
  | "news"
  | "media"
  | "timeline"
  | "scrims"
  | "recruits";

interface NavItem {
  id: Tab;
  label: string;
  desc: string;
  icon: ComponentType<{ className?: string }>;
  group: "Overview" | "Esports Ops" | "Editorial" | "Inbox";
}

const NAV_ITEMS: NavItem[] = [
  { id: "insights", label: "Insights", desc: "Real-time traffic, top pages, and referral trends", icon: BarChart3, group: "Overview" },
  { id: "homepage", label: "Homepage", desc: "Edit hero headlines, ticker bar, org stats, and community copy", icon: Home, group: "Overview" },
  { id: "players", label: "Players", desc: "Manage active rosters, hero pools, and player profiles", icon: Users, group: "Esports Ops" },
  { id: "teams", label: "Teams", desc: "Manage squads, tiers, records, and branding", icon: Shield, group: "Esports Ops" },
  { id: "matches", label: "Matches", desc: "Schedule upcoming series and record match results", icon: Swords, group: "Esports Ops" },
  { id: "tournaments", label: "Tournaments", desc: "Track campaigns, placements, and standings", icon: Trophy, group: "Esports Ops" },
  { id: "news", label: "News", desc: "Publish announcements, recaps, and matchday stories", icon: Newspaper, group: "Editorial" },
  { id: "media", label: "Media", desc: "Curate gallery items and behind-the-scenes highlights", icon: ImageIcon, group: "Editorial" },
  { id: "timeline", label: "Timeline", desc: "Maintain organization milestones and history", icon: Clock, group: "Editorial" },
  { id: "scrims", label: "Scrims", desc: "Review incoming scrimmage requests from other teams", icon: Inbox, group: "Inbox" },
  { id: "recruits", label: "Recruits", desc: "Review open trial applications and player signups", icon: UserPlus, group: "Inbox" },
];

const NAV_GROUPS: NavItem["group"][] = ["Overview", "Esports Ops", "Editorial", "Inbox"];

type TLRow = TimelineEvent & { id?: number };

interface Working {
  players: Player[];
  teams: Team[];
  matches: Match[];
  tournaments: Tournament[];
  news: NewsArticle[];
  media: MediaItem[];
  timeline: TLRow[];
  homeSettings: HomeSettings;
}

interface ToastEntry {
  id: number;
  ok: boolean;
  text: string;
  time: string;
}

const TABLE_OF: Record<string, string> = {
  players: "players",
  teams: "teams",
  matches: "matches",
  tournaments: "tournaments",
  news: "news",
  media: "media",
  timeline: "timeline",
};

const PK_OF: Record<string, string> = {
  players: "slug",
  teams: "slug",
  matches: "id",
  tournaments: "slug",
  news: "slug",
  media: "id",
  timeline: "id",
};

const asRecs = (v: unknown): Record<string, unknown>[] => v as unknown as Record<string, unknown>[];

export function AdminApp() {
  const [user, setUser] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authErr, setAuthErr] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const [tab, setTab] = useState<Tab>("insights");
  const [work, setWork] = useState<Working | null>(null);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<{ tab: Tab; id: string | null } | null>(null);
  const [draft, setDraft] = useState<Record<string, unknown> | null>(null);
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [settingsTableMissing, setSettingsTableMissing] = useState(false);
  const { ask, node: confirmNode } = useConfirm();
  const fileRef = useRef<HTMLInputElement>(null);

  const hasSupabase = Boolean(supabase());

  const pushToast = (ok: boolean, text: string) => {
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setToasts((prev) => [{ id: Date.now() + Math.random(), ok, text, time: now }, ...prev].slice(0, 4));
  };

  // session
  useEffect(() => {
    supabase()?.auth.getSession().then(({ data }) => {
      setUser(data.session?.user?.email ?? null);
    });
    const { data: sub } =
      supabase()?.auth.onAuthStateChange((_e, s) => {
        setUser(s?.user?.email ?? null);
      }) ?? { data: null };
    return () => {
      sub?.subscription.unsubscribe();
    };
  }, []);

  const load = async () => {
    setLoading(true);
    const live = await fetchLiveContent();
    const base = live ?? seedBundle();
    let timeline: TLRow[] = base.timeline;
    try {
      const sb = supabase();
      if (sb) {
        const { data: pRows } = await sb.from("players").select("slug");
        const legacy = ["kairo", "fe", "drift", "onyx", "wisp"];
        if ((pRows ?? []).some((r: { slug?: string }) => legacy.includes(String(r.slug)))) {
          await sb.from("players").upsert(base.players.map(playerToRow), { onConflict: "slug" });
          await sb.from("players").delete().in("slug", legacy);
        }
        const { data } = await sb.from("timeline").select("*").order("id");
        if (data) timeline = data.map((r) => ({ ...(r as TLRow) }));
      }
    } catch {
      /* keep seed */
    }
    setWork({ ...base, timeline });
    setLoading(false);
  };

  useEffect(() => {
    if (user || demoMode) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, demoMode]);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr("");
    const sb = supabase();
    if (!sb) {
      setAuthErr("Supabase is not configured in this local environment.");
      return;
    }
    setSigningIn(true);
    const { error } = await sb.auth.signInWithPassword({ email, password });
    setSigningIn(false);
    if (error) setAuthErr(error.message);
  };

  const signOut = async () => {
    await supabase()?.auth.signOut();
    setDemoMode(false);
    setWork(null);
  };

  if (!user && !demoMode) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#07090D] px-5 py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(600px circle at 50% 25%, rgba(227,37,107,0.14), transparent 65%)",
          }}
        />
        <div className="relative w-full max-w-md rounded-xl border border-white/10 bg-[#0C0F16]/90 p-8 shadow-2xl backdrop-blur-md">
          <div className="flex flex-col items-center text-center">
            <div className="flex size-14 items-center justify-center rounded-xl border border-white/10 bg-black/50">
              <EuphexLogo className="h-9 w-auto text-white" />
            </div>
            <p className="mt-5 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[var(--accent)]">
              Euphex Operations Studio
            </p>
            <h1 className="font-display mt-2 text-3xl font-bold tracking-tight">ADMIN SIGN IN.</h1>
            <p className="mt-1.5 text-sm text-white/50">
              Manage rosters, matches, news, and live site traffic.
            </p>
          </div>

          <form className="mt-7 space-y-4" onSubmit={signIn}>
            <div>
              <label className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setAuthErr("");
                }}
                placeholder="admin@euphex.mv"
                aria-label="Email"
                autoComplete="username"
                className="mt-1.5 w-full rounded-md border border-white/12 bg-black/50 px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/40"
              />
            </div>

            <div>
              <label className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setAuthErr("");
                }}
                placeholder="••••••••••••"
                aria-label="Password"
                autoComplete="current-password"
                className="mt-1.5 w-full rounded-md border border-white/12 bg-black/50 px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/40"
              />
            </div>

            {authErr && (
              <div className="rounded-md border border-red-400/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                {authErr}
              </div>
            )}

            <button
              type="submit"
              disabled={signingIn}
              className="w-full rounded-md bg-[var(--accent)] py-3 text-xs font-bold tracking-[0.2em] uppercase text-white hover:brightness-110 disabled:opacity-60 cursor-pointer transition-all"
            >
              {signingIn ? "Signing in…" : "Sign in to dashboard"}
            </button>
          </form>

          {!hasSupabase && (
            <div className="mt-5 border-t border-white/8 pt-5 text-center">
              <p className="text-[11px] text-white/40 mb-2.5">
                No local Supabase env detected — preview the UI with bundled data:
              </p>
              <button
                type="button"
                onClick={() => setDemoMode(true)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-white/15 bg-white/[0.04] py-2.5 text-xs font-bold tracking-[0.16em] uppercase text-white/85 hover:border-[var(--accent)] hover:text-white cursor-pointer transition-colors"
              >
                <Sparkles className="size-3.5 text-[var(--accent)]" />
                Open Local Preview Mode
              </button>
            </div>
          )}

          <div className="mt-6 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-white/45 hover:text-white transition-colors"
            >
              ← Back to euphex.mv
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const teamSlugs = (work?.teams ?? []).map((t) => t.slug);
  const currentNav = NAV_ITEMS.find((n) => n.id === tab) ?? NAV_ITEMS[0];
  const isCollectionTab = !["insights", "homepage", "scrims", "recruits"].includes(tab);

  const saveHomepage = async (next: HomeSettings) => {
    setBusy(true);
    setSettingsTableMissing(false);
    try {
      const sb = supabase();
      if (!sb) {
        if (demoMode) {
          setWork((w) => (w ? { ...w, homeSettings: next } : w));
          pushToast(true, "Updated homepage settings in local preview");
          setBusy(false);
          return;
        }
        throw new Error("Supabase is not configured.");
      }
      const { error } = await sb
        .from("site_settings")
        .upsert({ key: "homepage", value: next, updated_at: new Date().toISOString() }, { onConflict: "key" });
      if (error) {
        const msg = error.message || "";
        if (
          error.code === "42P01" ||
          error.code === "PGRST205" ||
          msg.includes("does not exist") ||
          msg.includes("Could not find the table")
        ) {
          setSettingsTableMissing(true);
        }
        throw error;
      }
      setWork((w) => (w ? { ...w, homeSettings: next } : w));
      pushToast(true, "Saved homepage copy & stats — live now");
    } catch (e) {
      pushToast(false, `Save failed: ${e instanceof Error ? e.message : "unknown error"}`);
    } finally {
      setBusy(false);
    }
  };

  const countFor = (id: Tab): number | null => {
    if (!work) return null;
    if (id === "players") return work.players.length;
    if (id === "teams") return work.teams.length;
    if (id === "matches") return work.matches.length;
    if (id === "tournaments") return work.tournaments.length;
    if (id === "news") return work.news.length;
    if (id === "media") return work.media.length;
    if (id === "timeline") return work.timeline.length;
    return null;
  };

  const openNew = (t: Tab) => {
    const blanks: Record<string, Record<string, unknown>> = {
      players: {
        slug: "new-player",
        gamertag: "NEW",
        realName: "",
        role: "Jungle",
        teamSlug: teamSlugs[0] ?? "euphex",
        country: "",
        countryCode: "",
        joined: "",
        matches: 0,
        winRate: 50,
        mvps: 0,
        quote: "",
        playstyle: "",
        signatureMove: "",
        favoriteHero: "",
        hue: 220,
        number: 99,
        heroPool: [],
        achievements: [],
      },
      teams: {
        slug: "new-team",
        name: "NEW TEAM",
        shortName: "NEW",
        tier: "SECOND",
        index: String((work?.teams.length ?? 2) + 1).padStart(2, "0"),
        verb: "PROVE",
        tagline: "",
        description: "",
        playstyle: [],
        hue: 220,
        founded: 2026,
        wins: 0,
        losses: 0,
        championships: 0,
        achievements: [],
      },
      matches: {
        id: "new-match",
        tournamentSlug: "",
        tournamentName: "",
        stage: "",
        teamSlug: teamSlugs[0] ?? "euphex",
        opponent: "",
        opponentShort: "",
        date: new Date().toISOString().slice(0, 16) + ":00",
        status: "upcoming",
      },
      tournaments: {
        slug: "new-tournament",
        name: "NEW TOURNAMENT",
        stage: "",
        status: "UPCOMING",
        date: "",
        hue: 220,
        description: "",
        teamSlugs: [],
      },
      news: {
        slug: "new-article",
        category: "TEAM",
        title: "",
        excerpt: "",
        date: new Date().toISOString().slice(0, 10),
        readMinutes: 3,
        hue: 220,
        body: [],
        image: "",
      },
      media: { id: "m-new", category: "TEAM", title: "", hue: 220 },
      timeline: { year: "2026", title: "", text: "" },
    };
    setDraft(blanks[t]);
    setEditing({ tab: t, id: null });
  };

  const openEdit = (t: Tab, id: string) => {
    if (!work) return;
    const item = asRecs(work[t as keyof Working]).find((x) =>
      t === "matches"
        ? x.id === id
        : t === "media"
          ? x.id === id
          : t === "timeline"
            ? String((x as { id?: number }).id ?? `${x.year}-${x.title}`) === id
            : (x as { slug?: string }).slug === id,
    );
    if (!item) return;
    setDraft(structuredClone(item));
    setEditing({ tab: t, id });
  };

  const rowOf = (t: Tab, d: Record<string, unknown>) => {
    switch (t) {
      case "players":
        return playerToRow(d as unknown as Player);
      case "teams":
        return teamToRow(d as unknown as Team);
      case "matches":
        return matchToRow(d as unknown as Match);
      case "tournaments":
        return tournamentToRow(d as unknown as Tournament);
      case "news":
        return newsToRow(d as unknown as NewsArticle);
      case "media":
        return mediaToRow(d as unknown as MediaItem);
      case "timeline":
        return timelineToRow(d as unknown as TLRow);
      default:
        throw new Error("bad tab");
    }
  };

  const saveDraft = async () => {
    if (!editing || !draft || !work) return;
    const t = editing.tab;
    const key = t as keyof Working;
    setBusy(true);
    try {
      const sb = supabase();
      if (!sb) {
        if (demoMode) {
          setWork((w) => {
            if (!w) return w;
            const list = [...asRecs(w[key])];
            const finder = (x: Record<string, unknown>) =>
              t === "matches" || t === "media"
                ? x.id === editing.id
                : t === "timeline"
                  ? tid(x) === editing.id
                  : (x as { slug?: string }).slug === editing.id;
            const i = editing.id === null ? -1 : list.findIndex(finder);
            if (i >= 0) list[i] = draft;
            else list.push(draft);
            return { ...w, [key]: list };
          });
          pushToast(true, `Updated ${t} in local preview`);
          setEditing(null);
          setDraft(null);
          setBusy(false);
          return;
        }
        throw new Error("Supabase is not configured.");
      }

      const row = rowOf(t, draft);
      if (t === "timeline" && editing.id === null) {
        const { data, error } = await sb.from("timeline").insert(row).select().single();
        if (error) throw error;
        const withId = { ...(draft as unknown as TLRow), id: (data as { id: number }).id };
        setWork((w) => (w ? { ...w, timeline: [...w.timeline, withId] } : w));
      } else if (t === "timeline") {
        const id = Number(editing.id);
        const { error } = await sb.from("timeline").update(row).eq("id", id);
        if (error) throw error;
        setWork((w) =>
          w
            ? {
                ...w,
                timeline: w.timeline.map((x) =>
                  x.id === id ? { ...(draft as unknown as TLRow), id } : x,
                ),
              }
            : w,
        );
      } else {
        const pk = PK_OF[t];
        let { error } = await sb.from(TABLE_OF[t]).upsert(row, { onConflict: pk });
        if (error && t === "news" && row.image && error.message?.includes("image")) {
          const fallbackRow = { ...row };
          delete fallbackRow.image;
          const coverTag = `<!-- cover: ${row.image} -->`;
          const rawBody = Array.isArray(fallbackRow.body) ? fallbackRow.body : [];
          fallbackRow.body = [coverTag, ...rawBody.filter((b) => !b.startsWith("<!-- cover:"))];
          const res = await sb.from("news").upsert(fallbackRow, { onConflict: "slug" });
          error = res.error;
        }
        if (error) throw error;
        setWork((w) => {
          if (!w) return w;
          const list = [...asRecs(w[key])];
          const finder = (x: Record<string, unknown>) =>
            t === "matches" || t === "media"
              ? x.id === editing.id ||
                (editing.id === null && (x.slug ?? x.id) === (draft.slug ?? draft.id))
              : (x as { slug?: string }).slug === (editing.id ?? (draft.slug as string));
          const i = editing.id === null ? -1 : list.findIndex(finder);
          if (i >= 0) list[i] = draft;
          else list.push(draft);
          return { ...w, [key]: list };
        });
      }
      pushToast(true, `Saved ${t} — live now`);
    } catch (e) {
      pushToast(false, `Save failed: ${e instanceof Error ? e.message : "unknown error"}`);
      setBusy(false);
      return;
    }
    setEditing(null);
    setDraft(null);
    setBusy(false);
  };

  const removeItem = (t: Tab, id: string) => {
    if (!work) return;
    const key = t as keyof Working;
    const apply = () => {
      setWork((w) => {
        if (!w) return w;
        const filtered = asRecs(w[key]).filter((x) =>
          t === "matches" || t === "media"
            ? x.id !== id
            : t === "timeline"
              ? String((x as { id?: number }).id ?? `${x.year}-${x.title}`) !== id
              : (x as { slug?: string }).slug !== id,
        );
        return { ...w, [key]: filtered };
      });
    };

    const sb = supabase();
    if (!sb) {
      if (demoMode) {
        apply();
        pushToast(true, `Deleted ${t}/${id} in local preview`);
      }
      return;
    }

    (async () => {
      try {
        if (t === "timeline") {
          const num = Number(id);
          if (Number.isFinite(num)) {
            const { error } = await sb.from("timeline").delete().eq("id", num);
            if (error) throw error;
          } else {
            const [year, ...rest] = id.split("-");
            const { error } = await sb
              .from("timeline")
              .delete()
              .eq("year", year)
              .eq("title", rest.join("-"));
            if (error) throw error;
          }
        } else {
          const { error } = await sb.from(TABLE_OF[t]).delete().eq(PK_OF[t], id);
          if (error) throw error;
        }
        apply();
        pushToast(true, `Deleted ${t}/${id} — live now`);
      } catch (e) {
        pushToast(false, `Delete failed: ${e instanceof Error ? e.message : "unknown error"}`);
      }
    })();
  };

  const downloadBackup = () => {
    if (!work) return;
    const blob = new Blob([JSON.stringify(work, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `euphex-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast(true, "Downloaded JSON backup");
  };

  const ql = q.toLowerCase();
  const matchQ = (s: string) => s.toLowerCase().includes(ql);
  const singularLabel = (t: Tab) => (t === "news" ? "article" : t === "media" ? "media item" : t === "timeline" ? "milestone" : t.slice(0, -1));

  return (
    <div className="min-h-screen bg-[#07090D] text-white lg:flex">
      {/* ── Desktop Left Sidebar ── */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-white/8 bg-[#0A0D14] sticky top-0 h-screen">
        {/* Brand */}
        <div className="flex items-center gap-3 border-b border-white/8 px-5 py-5">
          <div className="flex size-9 items-center justify-center rounded-lg border border-white/10 bg-black/50">
            <EuphexLogo className="h-5 w-auto text-white" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-lg font-bold leading-none tracking-tight">EUPHEX</p>
            <p className="mt-1 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/45">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  demoMode ? "bg-amber-400" : "bg-emerald-400 animate-pulse",
                )}
              />
              {demoMode ? "Preview mode" : "Live studio"}
            </p>
          </div>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Admin sections">
          {NAV_GROUPS.map((group) => (
            <div key={group}>
              <p className="px-2.5 mb-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">
                {group}
              </p>
              <div className="space-y-0.5">
                {NAV_ITEMS.filter((n) => n.group === group).map((item) => {
                  const Icon = item.icon;
                  const count = countFor(item.id);
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setTab(item.id);
                        setQ("");
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-2.5 rounded-md px-2.5 py-2 text-left text-xs font-semibold transition-all cursor-pointer",
                        active
                          ? "bg-[var(--accent)] text-white shadow-sm"
                          : "text-white/60 hover:bg-white/[0.05] hover:text-white",
                      )}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className={cn("size-4 shrink-0", active ? "text-white" : "text-white/45")} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {count !== null && (
                        <span
                          className={cn(
                            "rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums",
                            active ? "bg-black/25 text-white" : "bg-white/[0.06] text-white/45",
                          )}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="border-t border-white/8 p-3 space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            <Link
              href="/"
              target="_blank"
              className="flex items-center justify-center gap-1.5 rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-2 text-[11px] font-semibold text-white/70 hover:text-white hover:border-white/25 transition-colors"
            >
              <ExternalLink className="size-3.5" />
              Site
            </Link>
            <button
              type="button"
              onClick={downloadBackup}
              className="flex items-center justify-center gap-1.5 rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-2 text-[11px] font-semibold text-white/70 hover:text-white hover:border-white/25 cursor-pointer transition-colors"
            >
              <Download className="size-3.5" />
              Backup
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-md border border-white/8 bg-black/35 px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white/85">
                {user ?? "Local Preview"}
              </p>
              <p className="font-mono text-[10px] text-white/35">
                {demoMode ? "Seed data" : "Authenticated"}
              </p>
            </div>
            <button
              type="button"
              onClick={signOut}
              title="Sign out"
              className="inline-flex size-7 shrink-0 items-center justify-center rounded border border-white/10 text-white/50 hover:text-red-300 hover:border-red-400/40 cursor-pointer transition-colors"
            >
              <LogOut className="size-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main Content Area ── */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-white/8 bg-[#07090D]/90 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 md:px-8 py-4">
            <div className="flex items-center gap-3 min-w-0">
              <EuphexLogo className="h-7 w-auto text-white lg:hidden shrink-0" />
              <div className="min-w-0">
                <h1 className="font-display text-2xl md:text-3xl font-bold leading-none tracking-tight uppercase">
                  {currentNav.label}
                </h1>
                <p className="mt-1 text-xs text-white/45 truncate">{currentNav.desc}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={load}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-white/[0.03] px-3 py-2 text-[11px] font-bold tracking-[0.14em] uppercase text-white/70 hover:text-white hover:border-white/25 cursor-pointer transition-colors"
              >
                <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
                <span className="hidden sm:inline">Reload</span>
              </button>

              {isCollectionTab && work && (
                <button
                  type="button"
                  onClick={() => openNew(tab)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-4 py-2 text-[11px] font-bold tracking-[0.16em] uppercase text-white hover:brightness-110 cursor-pointer transition-all shadow-sm"
                >
                  <Plus className="size-4" />
                  New {singularLabel(tab)}
                </button>
              )}

              <button
                type="button"
                onClick={signOut}
                className="lg:hidden inline-flex size-9 items-center justify-center rounded-md border border-white/12 text-white/60 hover:text-white cursor-pointer"
                aria-label="Sign out"
              >
                <LogOut className="size-4" />
              </button>
            </div>
          </div>

          {/* Mobile / Tablet horizontal nav */}
          <div className="flex lg:hidden gap-1.5 overflow-x-auto border-t border-white/[0.06] px-4 py-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setQ("");
                  }}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors",
                    active ? "bg-[var(--accent)] text-white" : "bg-white/[0.04] text-white/55 hover:text-white",
                  )}
                >
                  <Icon className="size-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* Body */}
        <main className="flex-1 px-4 md:px-8 py-6 md:py-8 max-w-6xl w-full mx-auto">
          {/* Demo notice */}
          {demoMode && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-400/30 bg-amber-400/[0.06] px-4 py-3 text-xs text-amber-200">
              <span>
                <strong>Local Preview Mode:</strong> Showing bundled seed data. Edits stay in memory until Supabase env vars are connected.
              </span>
              <button
                type="button"
                onClick={() => setDemoMode(false)}
                className="font-bold underline text-amber-100 hover:text-white cursor-pointer"
              >
                Back to Sign-In
              </button>
            </div>
          )}

          {/* Toasts */}
          {toasts.length > 0 && (
            <div className="mb-6 space-y-2" role="status">
              {toasts.map((t) => (
                <div
                  key={t.id}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs",
                    t.ok
                      ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-200"
                      : "border-red-400/30 bg-red-500/10 text-red-200",
                  )}
                >
                  <span className="flex items-center gap-2 font-medium">
                    {t.ok ? <CheckCircle2 className="size-4 shrink-0" /> : <XCircle className="size-4 shrink-0" />}
                    {t.text}
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="font-mono text-[10px] opacity-60">{t.time}</span>
                    <button
                      type="button"
                      onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                      className="opacity-60 hover:opacity-100 cursor-pointer"
                      aria-label="Dismiss notification"
                    >
                      <X className="size-3.5" />
                    </button>
                  </span>
                </div>
              ))}
            </div>
          )}

          {loading || !work ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 py-8">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-28 rounded-lg border border-white/8 bg-[#0C0F16] animate-pulse" />
              ))}
            </div>
          ) : tab === "insights" ? (
            <InsightsTab
              news={work.news}
              players={work.players}
              teams={work.teams}
              tournaments={work.tournaments}
            />
          ) : tab === "homepage" ? (
            <HomepageEditor
              value={work.homeSettings}
              saving={busy}
              tableMissing={settingsTableMissing}
              onSave={saveHomepage}
            />
          ) : tab === "scrims" ? (
            <ScrimsInbox />
          ) : tab === "recruits" ? (
            <RecruitsInbox />
          ) : (
            <div className="space-y-6">
              {/* Quick Org KPI Strip */}
              <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
                {(
                  [
                    { id: "players", label: "Players", val: work.players.length, sub: "Active roster", icon: Users },
                    { id: "teams", label: "Squads", val: work.teams.length, sub: "Active divisions", icon: Shield },
                    { id: "matches", label: "Matches", val: work.matches.length, sub: "Tracked series", icon: Swords },
                    { id: "news", label: "Articles", val: work.news.length, sub: "Published wire", icon: Newspaper },
                  ] as const
                ).map((s) => {
                  const Icon = s.icon;
                  const active = tab === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setTab(s.id);
                        setQ("");
                      }}
                      className={cn(
                        "rounded-lg border p-4 text-left transition-all cursor-pointer",
                        active
                          ? "border-[var(--accent)]/50 bg-[var(--accent)]/[0.06]"
                          : "border-white/8 bg-[#0C0F16] hover:border-white/20",
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">
                          {s.label}
                        </span>
                        <Icon className={cn("size-4", active ? "text-[var(--accent)]" : "text-white/30")} />
                      </div>
                      <p className="font-display mt-2 text-3xl font-bold tabular-nums">{s.val}</p>
                      <p className="mt-0.5 text-[11px] text-white/40">{s.sub}</p>
                    </button>
                  );
                })}
              </div>

              {/* Search & utility toolbar */}
              <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                <label className="relative flex flex-1 max-w-md items-center">
                  <Search className="pointer-events-none absolute left-3.5 size-4 text-white/35" />
                  <span className="sr-only">Search {tab}</span>
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder={`Filter ${tab} by name, role, or tag…`}
                    className="w-full rounded-md border border-white/12 bg-[#0C0F16] pl-10 pr-9 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[var(--accent)]"
                  />
                  {q && (
                    <button
                      type="button"
                      onClick={() => setQ("")}
                      aria-label="Clear filter"
                      className="absolute right-3 text-white/40 hover:text-white cursor-pointer"
                    >
                      <X className="size-4" />
                    </button>
                  )}
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={downloadBackup}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-[#0C0F16] px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white/65 hover:text-white hover:border-white/25 cursor-pointer transition-colors"
                  >
                    <Download className="size-3.5" /> Backup JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-[#0C0F16] px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white/65 hover:text-white hover:border-white/25 cursor-pointer transition-colors"
                  >
                    <Upload className="size-3.5" /> Inspect
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => {
                      e.target.value = "";
                      pushToast(true, "Backups are reference-only — edit items directly to publish live.");
                    }}
                  />
                </div>
              </div>

              {/* Collection Grid / List */}
              <ListBody
                tab={tab}
                work={work}
                ql={ql}
                matchQ={matchQ}
                openEdit={openEdit}
                ask={ask}
                removeItem={removeItem}
              />
            </div>
          )}
        </main>
      </div>

      {/* Slide-over Editor */}
      {editing && draft && (
        <Sheet
          title={
            editing.id === null
              ? `New ${singularLabel(editing.tab)}`
              : `Edit ${singularLabel(editing.tab)}`
          }
          subtitle={demoMode ? "Local preview — changes stay in memory" : "Saving publishes live to euphex.mv instantly"}
          saving={busy}
          onClose={() => {
            setEditing(null);
            setDraft(null);
          }}
          onSave={saveDraft}
        >
          <EditorBody tab={editing.tab} draft={draft} setDraft={setDraft} teamSlugs={teamSlugs} />
        </Sheet>
      )}
      {confirmNode}
    </div>
  );
}

function tid(x: Record<string, unknown>): string {
  return String((x as { id?: number }).id ?? `${x.year}-${x.title}`);
}

function ActionButtons({ onEdit, onDelete, label }: { onEdit: () => void; onDelete: () => void; label: string }) {
  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-white/[0.03] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white/80 hover:border-[var(--accent)] hover:text-white cursor-pointer transition-colors"
      >
        <Pencil className="size-3" /> Edit
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete ${label}`}
        className="inline-flex size-8 items-center justify-center rounded-md border border-white/10 text-white/40 hover:border-red-400/50 hover:bg-red-500/10 hover:text-red-300 cursor-pointer transition-colors"
      >
        <Trash2 className="size-3.5" />
      </button>
    </div>
  );
}

function ListBody({
  tab,
  work,
  ql,
  matchQ,
  openEdit,
  ask,
  removeItem,
}: {
  tab: Tab;
  work: Working;
  ql: string;
  matchQ: (s: string) => boolean;
  openEdit: (t: Tab, id: string) => void;
  ask: (m: string, f: () => void) => void;
  removeItem: (t: Tab, id: string) => void;
}) {
  if (tab === "players") {
    const list = work.players.filter(
      (p) => !ql || matchQ(`${p.gamertag} ${p.realName} ${p.role} ${p.teamSlug}`),
    );
    if (!list.length) return <Empty />;
    return (
      <div className="grid gap-3 md:grid-cols-2">
        {list.map((p) => {
          const thumb = imageForAvatar(p) ?? imageForPlayer(p.favoriteHero, p.role);
          return (
            <div
              key={p.slug}
              className="group flex items-center justify-between gap-4 rounded-lg border border-white/8 bg-[#0C0F16] p-4 hover:border-[var(--accent)]/40 transition-all"
            >
              <button
                type="button"
                onClick={() => openEdit("players", p.slug)}
                className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer"
              >
                <div className="relative size-12 shrink-0 overflow-hidden rounded-md border border-white/12 bg-black/50">
                  <img src={thumb} alt="" className="h-full w-full object-cover object-top" />
                  <span className="absolute bottom-0 right-0 bg-black/80 px-1 font-mono text-[9px] font-bold text-white/80">
                    #{String(p.number).padStart(2, "0")}
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-xl font-bold tracking-tight group-hover:text-[var(--accent)] transition-colors truncate">
                      {p.gamertag}
                    </span>
                    <span className="rounded border border-white/12 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] uppercase text-white/60">
                      {p.teamSlug}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-white/45 truncate">
                    {p.role} · {p.heroPool.length} heroes · {p.winRate}% WR
                  </p>
                </div>
              </button>
              <ActionButtons
                label={p.gamertag}
                onEdit={() => openEdit("players", p.slug)}
                onDelete={() => ask(`Delete player ${p.gamertag}?`, () => removeItem("players", p.slug))}
              />
            </div>
          );
        })}
      </div>
    );
  }

  if (tab === "teams") {
    const list = work.teams.filter((t) => !ql || matchQ(`${t.name} ${t.shortName} ${t.tier}`));
    if (!list.length) return <Empty />;
    return (
      <div className="grid gap-3 md:grid-cols-2">
        {list.map((t) => {
          const rosterCount = work.players.filter((p) => p.teamSlug === t.slug).length;
          return (
            <div
              key={t.slug}
              className="group flex items-center justify-between gap-4 rounded-lg border border-white/8 bg-[#0C0F16] p-4 hover:border-[var(--accent)]/40 transition-all"
            >
              <button
                type="button"
                onClick={() => openEdit("teams", t.slug)}
                className="flex items-center gap-4 min-w-0 flex-1 text-left cursor-pointer"
              >
                <div className="flex size-12 shrink-0 items-center justify-center rounded-md border border-white/10 bg-black/50 p-2">
                  <TeamLogo slug={t.slug} className="h-8 w-auto text-white" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-xl font-bold tracking-tight group-hover:text-[var(--accent)] transition-colors truncate">
                      {t.name}
                    </span>
                    <span className="rounded border border-[var(--accent)]/35 bg-[var(--accent)]/10 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[var(--accent)]">
                      {t.tier}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-white/45">
                    {rosterCount} players · {t.wins}–{t.losses} record · {t.championships} titles
                  </p>
                </div>
              </button>
              <ActionButtons
                label={t.name}
                onEdit={() => openEdit("teams", t.slug)}
                onDelete={() =>
                  ask(
                    `Delete team ${t.name}? Players on it become orphaned — reassign them first.`,
                    () => removeItem("teams", t.slug),
                  )
                }
              />
            </div>
          );
        })}
      </div>
    );
  }

  if (tab === "matches") {
    const list = work.matches.filter(
      (m) => !ql || matchQ(`${m.tournamentName} ${m.opponent} ${m.stage} ${m.teamSlug}`),
    );
    if (!list.length) return <Empty />;
    return (
      <div className="space-y-2.5">
        {list.map((m) => {
          const statusCls =
            m.status === "live"
              ? "border-red-400/40 bg-red-500/15 text-red-300"
              : m.result === "WIN"
                ? "border-emerald-400/35 bg-emerald-500/10 text-emerald-300"
                : m.result === "LOSS"
                  ? "border-red-400/30 bg-red-500/10 text-red-300"
                  : "border-white/15 bg-white/[0.04] text-white/65";
          return (
            <div
              key={m.id}
              className="group flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 rounded-lg border border-white/8 bg-[#0C0F16] p-4 hover:border-[var(--accent)]/40 transition-all"
            >
              <button
                type="button"
                onClick={() => openEdit("matches", m.id)}
                className="min-w-0 flex-1 text-left cursor-pointer"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn("rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase", statusCls)}>
                    {m.result ?? m.status}
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-white/45 truncate">
                    {m.tournamentName} · {m.stage}
                  </span>
                </div>
                <p className="font-display mt-1.5 text-xl font-bold tracking-tight group-hover:text-[var(--accent)] transition-colors">
                  {m.teamSlug.toUpperCase()}{" "}
                  <span className="text-white/35">
                    {m.scoreUs ?? "–"} : {m.scoreThem ?? "–"}
                  </span>{" "}
                  {m.opponent}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-white/40">{m.date.slice(0, 10)}</p>
              </button>
              <ActionButtons
                label={`match vs ${m.opponent}`}
                onEdit={() => openEdit("matches", m.id)}
                onDelete={() => ask(`Delete match vs ${m.opponent}?`, () => removeItem("matches", m.id))}
              />
            </div>
          );
        })}
      </div>
    );
  }

  if (tab === "tournaments") {
    const list = work.tournaments.filter((t) => !ql || matchQ(`${t.name} ${t.stage} ${t.status}`));
    if (!list.length) return <Empty />;
    return (
      <div className="grid gap-3 md:grid-cols-2">
        {list.map((t) => (
          <div
            key={t.slug}
            className="group flex items-center justify-between gap-4 rounded-lg border border-white/8 bg-[#0C0F16] p-4 hover:border-[var(--accent)]/40 transition-all"
          >
            <button
              type="button"
              onClick={() => openEdit("tournaments", t.slug)}
              className="min-w-0 flex-1 text-left cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="rounded border border-white/12 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[var(--accent)]">
                  {t.status}
                </span>
                {t.placement && (
                  <span className="font-mono text-[10px] uppercase text-amber-300">{t.placement}</span>
                )}
              </div>
              <p className="font-display mt-1.5 text-xl font-bold tracking-tight group-hover:text-[var(--accent)] transition-colors truncate">
                {t.name}
              </p>
              <p className="mt-0.5 text-xs text-white/45 truncate">
                {t.stage || "Main Event"} {t.date ? `· ${t.date}` : ""}
              </p>
            </button>
            <ActionButtons
              label={t.name}
              onEdit={() => openEdit("tournaments", t.slug)}
              onDelete={() => ask(`Delete tournament ${t.name}?`, () => removeItem("tournaments", t.slug))}
            />
          </div>
        ))}
      </div>
    );
  }

  if (tab === "news") {
    const list = work.news.filter((a) => !ql || matchQ(`${a.title} ${a.category}`));
    if (!list.length) return <Empty />;
    return (
      <div className="space-y-2.5">
        {list.map((a) => (
          <div
            key={a.slug}
            className="group flex items-center justify-between gap-4 rounded-lg border border-white/8 bg-[#0C0F16] p-4 hover:border-[var(--accent)]/40 transition-all"
          >
            <button
              type="button"
              onClick={() => openEdit("news", a.slug)}
              className="flex items-center gap-4 min-w-0 flex-1 text-left cursor-pointer"
            >
              {a.image ? (
                <img
                  src={a.image}
                  alt=""
                  className="hidden sm:block h-14 w-24 shrink-0 rounded-md border border-white/10 object-cover bg-black/50"
                />
              ) : (
                <div className="hidden sm:flex h-14 w-24 shrink-0 items-center justify-center rounded-md border border-white/8 bg-white/[0.03] text-white/25">
                  <Newspaper className="size-5" />
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="rounded border border-white/12 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[var(--accent)]">
                    {a.category}
                  </span>
                  <span className="font-mono text-[11px] text-white/40">
                    {a.date} · {a.readMinutes} min read
                  </span>
                </div>
                <p className="font-display mt-1 text-lg font-bold leading-snug group-hover:text-[var(--accent)] transition-colors truncate">
                  {a.title || "(Untitled article)"}
                </p>
              </div>
            </button>
            <ActionButtons
              label={a.title || a.slug}
              onEdit={() => openEdit("news", a.slug)}
              onDelete={() => ask(`Delete article "${a.title}"?`, () => removeItem("news", a.slug))}
            />
          </div>
        ))}
      </div>
    );
  }

  if (tab === "media") {
    const list = work.media.filter((m) => !ql || matchQ(`${m.title} ${m.category}`));
    if (!list.length) return <Empty />;
    return (
      <div className="grid gap-3 md:grid-cols-2">
        {list.map((m) => (
          <div
            key={m.id}
            className="group flex items-center justify-between gap-4 rounded-lg border border-white/8 bg-[#0C0F16] p-4 hover:border-[var(--accent)]/40 transition-all"
          >
            <button
              type="button"
              onClick={() => openEdit("media", m.id)}
              className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer"
            >
              <span
                className="size-10 shrink-0 rounded-md border border-white/15"
                style={{ background: `linear-gradient(135deg, hsl(${m.hue}, 70%, 35%), hsl(${(m.hue + 40) % 360}, 60%, 15%))` }}
              />
              <div className="min-w-0">
                <p className="font-display text-lg font-bold truncate group-hover:text-[var(--accent)] transition-colors">
                  {m.title}
                </p>
                <p className="font-mono text-[10px] uppercase tracking-wider text-white/45">{m.category}</p>
              </div>
            </button>
            <ActionButtons
              label={m.title}
              onEdit={() => openEdit("media", m.id)}
              onDelete={() => ask(`Delete media item?`, () => removeItem("media", m.id))}
            />
          </div>
        ))}
      </div>
    );
  }

  const list = work.timeline.filter((t) => !ql || matchQ(`${t.year} ${t.title} ${t.text}`));
  if (!list.length) return <Empty />;
  return (
    <div className="space-y-2.5">
      {list.map((t, i) => (
        <div
          key={`${t.id ?? i}`}
          className="group flex items-center justify-between gap-4 rounded-lg border border-white/8 bg-[#0C0F16] p-4 hover:border-[var(--accent)]/40 transition-all"
        >
          <button
            type="button"
            onClick={() => openEdit("timeline", tid(t as unknown as Record<string, unknown>))}
            className="flex items-center gap-4 min-w-0 flex-1 text-left cursor-pointer"
          >
            <span className="shrink-0 rounded-md border border-[var(--accent)]/35 bg-[var(--accent)]/10 px-3 py-1.5 font-mono text-sm font-bold text-[var(--accent)]">
              {t.year}
            </span>
            <div className="min-w-0">
              <p className="font-display text-lg font-bold truncate group-hover:text-[var(--accent)] transition-colors">
                {t.title}
              </p>
              <p className="text-xs text-white/45 truncate">{t.text}</p>
            </div>
          </button>
          <ActionButtons
            label={t.title}
            onEdit={() => openEdit("timeline", tid(t as unknown as Record<string, unknown>))}
            onDelete={() =>
              ask(`Delete timeline entry "${t.title}"?`, () =>
                removeItem("timeline", tid(t as unknown as Record<string, unknown>)),
              )
            }
          />
        </div>
      ))}
    </div>
  );
}

function Empty() {
  return (
    <div className="rounded-lg border border-dashed border-white/12 bg-white/[0.015] py-14 text-center">
      <p className="text-sm text-white/45">No matching items found.</p>
      <p className="mt-1 text-xs text-white/30">Clear your search filter or click the New button above to add one.</p>
    </div>
  );
}

function EditorBody({
  tab,
  draft,
  setDraft,
  teamSlugs,
}: {
  tab: Tab;
  draft: Record<string, unknown>;
  setDraft: (d: Record<string, unknown>) => void;
  teamSlugs: string[];
}) {
  const c = (patch: Record<string, unknown>) => setDraft({ ...draft, ...patch });
  if (tab === "players")
    return (
      <PlayerEditor
        value={draft as unknown as Player}
        onChange={c as (p: Partial<Player>) => void}
        teamSlugs={teamSlugs}
      />
    );
  if (tab === "teams")
    return <TeamEditor value={draft as unknown as Team} onChange={c as (p: Partial<Team>) => void} />;
  if (tab === "matches")
    return (
      <MatchEditor
        value={draft as unknown as Match}
        onChange={c as (p: Partial<Match>) => void}
        teamSlugs={teamSlugs}
      />
    );
  if (tab === "tournaments")
    return (
      <TournamentEditor
        value={draft as unknown as Tournament}
        onChange={c as (p: Partial<Tournament>) => void}
      />
    );
  if (tab === "news")
    return <NewsEditor value={draft as unknown as NewsArticle} onChange={c as (p: Partial<NewsArticle>) => void} />;
  if (tab === "media")
    return <MediaEditor value={draft as unknown as MediaItem} onChange={c as (p: Partial<MediaItem>) => void} />;
  return (
    <TimelineEditor
      value={draft as unknown as TimelineEvent}
      onChange={c as (p: Partial<TimelineEvent>) => void}
    />
  );
}
