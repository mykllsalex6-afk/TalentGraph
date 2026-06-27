import { useEffect, useMemo, useRef, useState } from 'react';
import { cls, fmtCompact } from '../lib/util';
import { ChevronDown, PlusIcon, XIcon } from './icons';

export function Chip({
  label,
  tone = 'neutral',
  onRemove,
}: {
  label: string;
  tone?: 'neutral' | 'include' | 'exclude' | 'brand';
  onRemove?: () => void;
}) {
  const toneCls =
    tone === 'include'
      ? 'bg-good/15 text-good border-good/30'
      : tone === 'exclude'
        ? 'bg-bad/15 text-bad border-bad/30'
        : tone === 'brand'
          ? 'bg-brand/15 text-brand border-brand/30'
          : 'bg-surface-2 text-slate-200 border-edge';
  return (
    <span
      className={cls(
        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium',
        toneCls,
      )}
    >
      {tone === 'exclude' && <span className="font-bold">−</span>}
      {label}
      {onRemove && (
        <button onClick={onRemove} className="ml-0.5 opacity-60 hover:opacity-100">
          <XIcon className="h-3 w-3" />
        </button>
      )}
    </span>
  );
}

export function TokenInput({
  placeholder,
  values,
  onAdd,
  onRemove,
  suggestions,
  tone = 'neutral',
}: {
  placeholder: string;
  values: string[];
  onAdd: (v: string) => void;
  onRemove: (v: string) => void;
  suggestions?: string[];
  tone?: 'neutral' | 'include' | 'exclude' | 'brand';
}) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  const matches = useMemo(() => {
    if (!suggestions) return [];
    const ql = q.trim().toLowerCase();
    if (!ql) return [];
    return suggestions
      .filter((s) => s.toLowerCase().includes(ql) && !values.includes(s))
      .slice(0, 8);
  }, [q, suggestions, values]);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const commit = (v: string) => {
    const val = v.trim();
    if (val) onAdd(val);
    setQ('');
    setHi(0);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-edge bg-canvas/60 px-2 py-1.5 focus-within:border-brand/60">
        {values.map((v) => (
          <Chip key={v} label={v} tone={tone} onRemove={() => onRemove(v)} />
        ))}
        <input
          value={q}
          placeholder={values.length ? '' : placeholder}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (matches[hi]) commit(matches[hi]);
              else commit(q);
            } else if (e.key === 'ArrowDown') {
              setHi((h) => Math.min(h + 1, matches.length - 1));
            } else if (e.key === 'ArrowUp') {
              setHi((h) => Math.max(h - 1, 0));
            } else if (e.key === 'Backspace' && !q && values.length) {
              onRemove(values[values.length - 1]);
            }
          }}
          className="min-w-[80px] flex-1 bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"
        />
      </div>
      {open && matches.length > 0 && (
        <div className="absolute z-30 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-edge bg-surface-2 p-1 shadow-2xl shadow-black/40">
          {matches.map((m, i) => (
            <button
              key={m}
              onMouseEnter={() => setHi(i)}
              onClick={() => commit(m)}
              className={cls(
                'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm',
                i === hi ? 'bg-brand/20 text-white' : 'text-slate-300 hover:bg-white/5',
              )}
            >
              <PlusIcon className="h-3.5 w-3.5 opacity-60" />
              {m}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Section({
  title,
  icon,
  children,
  defaultOpen = true,
  badge,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
  badge?: number;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-edge/60 py-3">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between text-left"
      >
        <span className="flex items-center gap-2 text-[13px] font-semibold text-slate-200">
          {icon && <span className="text-brand">{icon}</span>}
          {title}
          {badge ? (
            <span className="rounded-full bg-brand/20 px-1.5 text-[10px] font-bold text-brand">{badge}</span>
          ) : null}
        </span>
        <ChevronDown
          className={cls('h-4 w-4 text-slate-500 transition-transform', open && 'rotate-180')}
        />
      </button>
      {open && <div className="mt-2.5 space-y-2">{children}</div>}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between text-sm text-slate-300"
    >
      <span>{label}</span>
      <span
        className={cls(
          'relative h-5 w-9 rounded-full transition-colors',
          checked ? 'bg-brand' : 'bg-edge',
        )}
      >
        <span
          className={cls(
            'absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition-transform',
            checked ? 'translate-x-4' : 'translate-x-0',
          )}
        />
      </span>
    </button>
  );
}

export function CheckRow({
  label,
  count,
  checked,
  onChange,
}: {
  label: string;
  count?: number;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-2 rounded-md px-1.5 py-1 text-left hover:bg-white/5"
    >
      <span className="flex items-center gap-2">
        <span
          className={cls(
            'flex h-4 w-4 items-center justify-center rounded border',
            checked ? 'border-brand bg-brand text-white' : 'border-edge',
          )}
        >
          {checked && <span className="text-[10px]">✓</span>}
        </span>
        <span className={cls('text-sm', checked ? 'text-white' : 'text-slate-300')}>{label}</span>
      </span>
      {count != null && <span className="text-xs tabular-nums text-slate-500">{fmtCompact(count)}</span>}
    </button>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; icon?: React.ReactNode }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex rounded-lg border border-edge bg-canvas/60 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cls(
            'flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
            value === o.value ? 'bg-brand text-white shadow' : 'text-slate-400 hover:text-slate-200',
          )}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}
