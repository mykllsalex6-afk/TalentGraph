import type { ScoredCandidate } from '../types';
import { cls, fmt, initials } from '../lib/util';
import { Bookmark, Briefcase, GraduationCap, MapPin, Shield, Star, Users } from './icons';

function scoreTone(score: number) {
  if (score >= 75) return 'text-good ring-good/30 bg-good/10';
  if (score >= 50) return 'text-brand ring-brand/30 bg-brand/10';
  if (score >= 30) return 'text-warn ring-warn/30 bg-warn/10';
  return 'text-slate-400 ring-edge bg-surface-2';
}

export function CandidateCard({
  item,
  onOpen,
  saved,
  onToggleSave,
  requiredSkills,
}: {
  item: ScoredCandidate;
  onOpen: () => void;
  saved: boolean;
  onToggleSave: () => void;
  requiredSkills: string[];
}) {
  const { c, score, reasons } = item;
  return (
    <div
      onClick={onOpen}
      className="group cursor-pointer rounded-xl border border-edge bg-surface/80 p-4 transition-all hover:border-brand/50 hover:bg-surface-2"
    >
      <div className="flex items-start gap-3.5">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ring-2 ring-white/10"
          style={{
            background: `linear-gradient(135deg, hsl(${c.avatarHue},65%,45%), hsl(${(c.avatarHue + 40) % 360},65%,35%))`,
          }}
        >
          {initials(c.name)}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="truncate font-semibold text-white">{c.name}</h3>
                {c.openToWork && (
                  <span className="rounded bg-good/15 px-1.5 py-0.5 text-[10px] font-semibold text-good">
                    Open to work
                  </span>
                )}
              </div>
              <p className="truncate text-sm text-slate-300">
                {c.currentTitle} · <span className="text-slate-400">{c.currentCompany}</span>
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSave();
                }}
                className={cls(
                  'rounded-md p-1.5 transition-colors',
                  saved ? 'text-brand' : 'text-slate-500 hover:text-slate-200',
                )}
                title={saved ? 'Saved' : 'Save to pipeline'}
              >
                <Bookmark className="h-4 w-4" />
              </button>
              <div
                className={cls(
                  'flex flex-col items-center rounded-lg px-2 py-1 ring-1',
                  scoreTone(score),
                )}
              >
                <span className="flex items-center gap-0.5 text-sm font-bold tabular-nums">
                  <Star className="h-3 w-3" />
                  {Math.round(score)}
                </span>
                <span className="text-[9px] uppercase tracking-wide opacity-70">match</span>
              </div>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" /> {c.city}, {c.stateCode}
            </span>
            <span className="flex items-center gap-1">
              <Briefcase className="h-3.5 w-3.5" /> {c.totalYears} yrs exp
            </span>
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" /> {fmt(c.connections)}+
            </span>
            {c.hasIvy && (
              <span className="flex items-center gap-1 text-warn">
                <GraduationCap className="h-3.5 w-3.5" /> Ivy League
              </span>
            )}
            {c.clearance !== 'None' && (
              <span className="flex items-center gap-1 text-warn">
                <Shield className="h-3.5 w-3.5" /> {c.clearance}
              </span>
            )}
            <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[11px] text-slate-300">{c.remotePref}</span>
            <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[11px] text-slate-300">{c.seniority}</span>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {c.skills.slice(0, 9).map((sk) => {
              const req = requiredSkills.includes(sk);
              return (
                <span
                  key={sk}
                  className={cls(
                    'rounded-md border px-1.5 py-0.5 text-[11px]',
                    req
                      ? 'border-good/40 bg-good/15 font-medium text-good'
                      : 'border-edge bg-canvas/40 text-slate-300',
                  )}
                >
                  {sk}
                </span>
              );
            })}
            {c.skills.length > 9 && (
              <span className="rounded-md border border-edge bg-canvas/40 px-1.5 py-0.5 text-[11px] text-slate-500">
                +{c.skills.length - 9}
              </span>
            )}
          </div>

          {reasons.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
              <span className="text-slate-500">Why:</span>
              {reasons.map((r) => (
                <span key={r} className="rounded bg-brand/10 px-1.5 py-0.5 text-brand">
                  {r}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
