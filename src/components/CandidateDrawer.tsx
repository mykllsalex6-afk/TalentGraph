import type { Candidate } from '../types';
import { fmt, initials } from '../lib/util';
import { Bookmark, Briefcase, Building, GraduationCap, MapPin, Shield, Users, XIcon } from './icons';

export function CandidateDrawer({
  c,
  onClose,
  saved,
  onToggleSave,
}: {
  c: Candidate | null;
  onClose: () => void;
  saved: boolean;
  onToggleSave: () => void;
}) {
  if (!c) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex h-full w-full max-w-xl flex-col border-l border-edge bg-surface shadow-2xl">
        {/* header */}
        <div className="relative h-28 shrink-0 bg-gradient-to-r from-brand/30 via-brand-2/20 to-accent/20">
          <button
            onClick={onClose}
            className="absolute right-4 top-4 rounded-md bg-black/30 p-1.5 text-white hover:bg-black/50"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-8">
          <div className="-mt-10 flex items-end gap-4">
            <div
              className="flex h-20 w-20 items-center justify-center rounded-2xl text-xl font-bold text-white ring-4 ring-surface"
              style={{
                background: `linear-gradient(135deg, hsl(${c.avatarHue},65%,45%), hsl(${(c.avatarHue + 40) % 360},65%,35%))`,
              }}
            >
              {initials(c.name)}
            </div>
            <div className="mb-1 flex-1">
              <h2 className="text-xl font-bold text-white">{c.name}</h2>
              <p className="text-sm text-slate-300">{c.headline}</p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              onClick={onToggleSave}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${saved ? 'bg-brand text-white' : 'border border-edge text-slate-200 hover:bg-white/5'}`}
            >
              <Bookmark className="h-4 w-4" /> {saved ? 'Saved to pipeline' : 'Save to pipeline'}
            </button>
            <button className="rounded-lg border border-edge px-3 py-1.5 text-sm text-slate-200 hover:bg-white/5">
              Message
            </button>
            {c.openToWork && (
              <span className="rounded-lg bg-good/15 px-2.5 py-1.5 text-sm font-medium text-good">Open to work</span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
            <Info icon={<MapPin className="h-4 w-4" />} label="Location" value={`${c.city}, ${c.state} ${c.zip}`} />
            <Info icon={<Briefcase className="h-4 w-4" />} label="Experience" value={`${c.totalYears} years total`} />
            <Info icon={<Building className="h-4 w-4" />} label="Industry" value={c.currentIndustry} />
            <Info icon={<Users className="h-4 w-4" />} label="Network" value={`${fmt(c.connections)}+ connections`} />
            <Info icon={<Shield className="h-4 w-4" />} label="Clearance" value={c.clearance} />
            <Info icon={<GraduationCap className="h-4 w-4" />} label="Work auth" value={c.workAuth} />
          </div>

          <Block title="Summary">
            <p className="text-sm leading-relaxed text-slate-300">{c.summary}</p>
          </Block>

          <Block title="Skills">
            <div className="flex flex-wrap gap-1.5">
              {c.skills.map((s) => (
                <span key={s} className="rounded-md border border-edge bg-canvas/40 px-2 py-0.5 text-xs text-slate-200">
                  {s}
                </span>
              ))}
            </div>
          </Block>

          <Block title="Experience">
            <div className="space-y-3">
              {c.experience.map((e, i) => (
                <div key={i} className="flex gap-3">
                  <div className="mt-1 flex flex-col items-center">
                    <div className={`h-2.5 w-2.5 rounded-full ${e.isCurrent ? 'bg-brand' : 'bg-edge'}`} />
                    {i < c.experience.length - 1 && <div className="mt-1 w-px flex-1 bg-edge" />}
                  </div>
                  <div className="pb-1">
                    <p className="text-sm font-medium text-white">{e.title}</p>
                    <p className="text-sm text-slate-300">{e.company}</p>
                    <p className="text-xs text-slate-500">
                      {e.startYear} – {e.endYear ?? 'Present'} · {e.industry}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Block>

          {c.education.length > 0 && (
            <Block title="Education">
              <div className="space-y-2">
                {c.education.map((e, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-slate-500" />
                    <div>
                      <p className="text-sm text-white">
                        {e.school} {e.isIvy && <span className="text-warn">· Ivy League</span>}
                      </p>
                      <p className="text-xs text-slate-400">
                        {e.degree}, {e.field} · {e.endYear}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </Block>
          )}

          {c.certifications.length > 0 && (
            <Block title="Certifications">
              <div className="flex flex-wrap gap-1.5">
                {c.certifications.map((cert) => (
                  <span key={cert} className="rounded-md border border-edge bg-canvas/40 px-2 py-0.5 text-xs text-slate-200">
                    {cert}
                  </span>
                ))}
              </div>
            </Block>
          )}

          <Block title="Languages">
            <p className="text-sm text-slate-300">{c.languages.join(' · ')}</p>
          </Block>

          <div className="mt-4 rounded-lg border border-edge bg-canvas/40 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Document ID</p>
            <p className="font-mono text-xs text-slate-400">{c.id} · vector dim {c.vector.length} · indexed</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-edge bg-canvas/40 px-3 py-2">
      <span className="text-brand">{icon}</span>
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wide text-slate-500">{label}</p>
        <p className="truncate text-sm text-slate-200">{value}</p>
      </div>
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <h3 className="mb-2 text-sm font-semibold text-white">{title}</h3>
      {children}
    </div>
  );
}
