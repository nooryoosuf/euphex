"use client";
import { useEffect, useState, type ReactNode } from "react";
import { AlertTriangle, Loader2, Plus, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* ── field primitives (mobile-first) ── */

export function F({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">
        {label}
      </span>
      <span className="mt-1.5 block">{children}</span>
      {hint && <span className="mt-1 block text-[11px] text-white/35">{hint}</span>}
    </label>
  );
}

const inputCls =
  "w-full rounded-md border border-white/10 bg-black/45 px-3.5 py-2.5 text-sm text-white placeholder:text-white/25 transition-colors focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/40";

export function T(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(inputCls, props.className)} />;
}

export function N(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input type="number" {...props} className={cn(inputCls, props.className)} />;
}

export function TA(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={cn(inputCls, props.className)} />;
}

export function Sel({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={cn(inputCls, "[&>option]:bg-[#0C0F16]", props.className)}>
      {children}
    </select>
  );
}

/* ── generic list editor (hero pools, achievements, games…) ── */

export function ListEditor<T>({
  items,
  onChange,
  render,
  onAdd,
  addLabel,
}: {
  items: T[];
  onChange: (next: T[]) => void;
  render: (item: T, update: (patch: Partial<T>) => void, remove: () => void, index: number) => ReactNode;
  onAdd: () => T;
  addLabel: string;
}) {
  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={i} className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
          <div className="mb-3 flex items-center justify-between border-b border-white/[0.06] pb-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
              Item #{i + 1}
            </span>
            <button
              type="button"
              onClick={() => onChange(items.filter((_, j) => j !== i))}
              aria-label={`Remove item ${i + 1}`}
              className="inline-flex size-7 items-center justify-center rounded border border-white/10 text-white/45 hover:text-red-300 hover:border-red-400/50 hover:bg-red-500/10 cursor-pointer transition-colors"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
          {render(
            item,
            (patch) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it))),
            () => onChange(items.filter((_, j) => j !== i)),
            i,
          )}
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...items, onAdd()])}
        className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-white/15 bg-white/[0.015] px-4 py-3 text-[11px] font-bold tracking-[0.16em] uppercase text-white/60 hover:text-white hover:border-[var(--accent)] hover:bg-[var(--accent)]/5 cursor-pointer transition-colors"
      >
        <Plus className="size-4" /> {addLabel}
      </button>
    </div>
  );
}

/* ── slide-over editor drawer (fullscreen bottom-sheet on mobile) ── */

export function Sheet({
  title,
  subtitle,
  saving = false,
  onClose,
  onSave,
  children,
}: {
  title: string;
  subtitle?: string;
  saving?: boolean;
  onClose: () => void;
  onSave: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end md:items-stretch justify-end bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="flex max-h-[94vh] md:max-h-screen w-full md:max-w-2xl flex-col border-t md:border-t-0 md:border-l border-white/12 bg-[#0B0E15] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4 bg-[#0E121B]">
          <div>
            <p className="font-display text-xl font-bold tracking-tight">{title}</p>
            {subtitle && <p className="text-xs text-white/45 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close editor"
            className="inline-flex size-9 items-center justify-center rounded-md border border-white/12 text-white/60 hover:text-white hover:border-[var(--accent)] cursor-pointer transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">{children}</div>
        <div className="flex items-center justify-end gap-3 border-t border-white/10 bg-[#0E121B] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-md border border-white/12 px-5 py-2.5 text-xs font-bold tracking-[0.16em] uppercase text-white/70 hover:text-white hover:bg-white/5 cursor-pointer transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-md bg-[var(--accent)] px-6 py-2.5 text-xs font-bold tracking-[0.16em] uppercase text-white hover:brightness-110 disabled:opacity-60 cursor-pointer transition-all"
          >
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function useConfirm() {
  const [msg, setMsg] = useState<string | null>(null);
  const [fn, setFn] = useState<(() => void) | null>(null);
  const ask = (message: string, onYes: () => void) => {
    setMsg(message);
    setFn(() => onYes);
  };
  const node = msg ? (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-6"
      role="alertdialog"
      aria-modal="true"
      aria-label="Confirm"
    >
      <div className="w-full max-w-sm rounded-lg border border-white/12 bg-[#0C0F16] p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-red-400/30 bg-red-500/10 text-red-400">
            <AlertTriangle className="size-4" />
          </div>
          <div>
            <p className="font-display text-lg font-bold">Confirm delete</p>
            <p className="mt-1 text-sm leading-relaxed text-white/65">{msg}</p>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setMsg(null)}
            className="rounded-md border border-white/12 px-4 py-2.5 text-xs font-bold tracking-[0.14em] uppercase text-white/75 hover:text-white hover:bg-white/5 cursor-pointer transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              fn?.();
              setMsg(null);
            }}
            className="rounded-md bg-red-500/90 px-4 py-2.5 text-xs font-bold tracking-[0.14em] uppercase text-white hover:bg-red-500 cursor-pointer transition-colors"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  ) : null;
  return { ask, node };
}
