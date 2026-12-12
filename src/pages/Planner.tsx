import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { generatePlan } from '../algorithms/planner';
import { EmptyState, ProgressBar, universeName } from '../components/ui';
import { useProgress } from '../context/ProgressContext';
import { CATALOG, CATALOG_BY_ID } from '../data';
import { PRESETS, presetWatched, type PresetId } from '../data/presets';
import { ROADMAPS, getRoadmap } from '../data/roadmaps';
import type { PlanResult, PlannerInput, PreferenceLevel, ViewingOrder } from '../types/planner';
import { availableDays } from '../utils/dates';
import { watchedIds } from '../utils/progress';
import { copyText, planToText, shareText, splitForMessages } from '../utils/share';
import { formatMinutes } from '../utils/time';

const SAVED_KEY = 'marvel-nexus:saved-plan:v1';
interface Saved { savedAt: string; title: string; plan: PlanResult }
const loadSaved = (): Saved | null => {
  try { const raw = window.localStorage.getItem(SAVED_KEY); return raw ? (JSON.parse(raw) as Saved) : null; } catch { return null; }
};

const field = 'rounded border border-edge bg-panel px-3 py-2 text-ink';
const label = 'flex flex-col gap-1 text-sm text-mute';
const btn = 'rounded border border-edge px-4 py-2';

function kindLabel(kind: string, priority: string): string {
  if (kind === 'prerequisite') return 'Required prerequisite';
  if (kind === 'rewatch') return 'Rewatch';
  return priority === 'essential' ? 'Essential' : priority === 'recommended' ? 'Recommended background' : 'Optional';
}

export default function Planner() {
  const { state } = useProgress();
  const [params] = useSearchParams();
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const initialTarget = getRoadmap(params.get('target') ?? '') ? (params.get('target') as string) : 'doomsday';

  const [targetId, setTargetId] = useState(initialTarget);
  const [preset, setPreset] = useState<PresetId>('custom');
  const [targetDate, setTargetDate] = useState('');
  const [daysText, setDaysText] = useState('3');
  const [hours, setHours] = useState('2');
  const [minutes, setMinutes] = useState('0');
  const [preference, setPreference] = useState<PreferenceLevel>('balanced');
  const [order, setOrder] = useState<ViewingOrder>('release');
  const [animated, setAnimated] = useState(true);
  const [series, setSeries] = useState(true);
  const [legacy, setLegacy] = useState(true);
  const [rewatch, setRewatch] = useState(false);
  const [split, setSplit] = useState(false);
  const [favUniverses, setFavUniverses] = useState<string[]>([]);
  const [favCharacters, setFavCharacters] = useState<string[]>([]);

  const [plan, setPlan] = useState<PlanResult | null>(null);
  const [planTitle, setPlanTitle] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [saved, setSaved] = useState<Saved | null>(loadSaved);

  const roadmap = getRoadmap(targetId)!;
  const targetItem = roadmap.targetItemId ? CATALOG_BY_ID.get(roadmap.targetItemId) : undefined;
  const library = watchedIds(state);
  const assumed = useMemo(
    () => (preset === 'new' ? [] : [...new Set([...presetWatched(preset, CATALOG), ...library])]),
    [preset, library.join('|')],
  );

  // Favourite options come from titles that actually score for this target.
  const options = useMemo(() => {
    const scored = CATALOG.filter((i) => (i.relevance[targetId]?.score ?? 0) > 0);
    const universes = [...new Set(scored.map((i) => i.universeId))];
    const freq = new Map<string, number>();
    for (const i of scored) for (const c of i.characters) freq.set(c, (freq.get(c) ?? 0) + 1);
    const characters = [...freq.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 14).map(([c]) => c);
    return { universes, characters };
  }, [targetId]);

  const calculated = targetDate ? availableDays(targetDate, new Date(), tz) : null;
  const effectiveDays = daysText !== '' ? Number(daysText) : (calculated ?? 0);
  const perDay = Math.max(0, Number(hours) || 0) * 60 + Math.max(0, Number(minutes) || 0);
  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const generate = () => {
    const input: PlannerInput = {
      targetId, ...(roadmap.targetItemId ? { targetItemId: roadmap.targetItemId } : {}),
      totalDays: effectiveDays, minutesPerDay: perDay, watchedIds: assumed, allowRewatch: rewatch, preference,
      include: { animated, series, legacy }, allowSplitAcrossDays: split, order,
      ...(favUniverses.length || favCharacters.length ? { favorites: { universes: favUniverses, characters: favCharacters } } : {}),
    };
    setPlan(generatePlan(CATALOG, input));
    setPlanTitle(roadmap.title);
    setNote(null);
  };

  const text = plan ? planToText(plan, planTitle) : '';
  const approx = new Set(plan?.approximateIds ?? []);
  const flash = (m: string) => setNote(m);
  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ title: planTitle, plan }, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'marvel-nexus-plan.json'; a.click(); URL.revokeObjectURL(url);
  };
  const save = () => {
    if (!plan) return;
    const s: Saved = { savedAt: new Date().toISOString(), title: planTitle, plan };
    try { window.localStorage.setItem(SAVED_KEY, JSON.stringify(s)); setSaved(s); flash('Plan saved in this browser.'); }
    catch { flash('Could not save: browser storage is unavailable. Use Export JSON instead.'); }
  };

  return (
    <div className="space-y-8">
      <div className="no-print">
        <h1 className="font-display text-4xl font-extrabold">Watchlist planner</h1>
        <p className="mt-1 text-mute">Choose a goal and your time. Required prerequisites are added for you; everything else is recommended background that gets cut first when time is short.</p>
      </div>

      <form className="no-print space-y-6 rounded-lg border border-edge bg-panel p-6" onSubmit={(e) => { e.preventDefault(); generate(); }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>
            Goal
            <select value={targetId} onChange={(e) => { setTargetId(e.target.value); setFavUniverses([]); setFavCharacters([]); }} className={field}>
              {ROADMAPS.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
            </select>
            <span>{roadmap.blurb}</span>
          </label>
          <label className={label}>
            Target date (optional)
            <input type="date" value={targetDate} onChange={(e) => { setTargetDate(e.target.value); setDaysText(''); }} className={field} />
            <span>{calculated === null ? 'Set a date to calculate the days available.' : `${calculated} day(s) available before that date (${tz}).`}</span>
            {targetItem?.releaseDate && targetItem.releaseStatus !== 'released' && (
              <button type="button" className="self-start text-crimson underline" onClick={() => { setTargetDate(targetItem.releaseDate!); setDaysText(''); }}>
                Use {targetItem.title} release date ({targetItem.releaseDate})
              </button>
            )}
          </label>
          <label className={label}>Days available {calculated !== null && '(override)'}
            <input type="number" min={0} inputMode="numeric" value={daysText} placeholder={calculated === null ? '' : String(calculated)} onChange={(e) => setDaysText(e.target.value)} className={field} />
          </label>
          <fieldset className="flex gap-3">
            <legend className="mb-1 text-sm text-mute">Time per day</legend>
            <label className={label + ' flex-1'}>Hours<input type="number" min={0} max={24} value={hours} onChange={(e) => setHours(e.target.value)} className={field} /></label>
            <label className={label + ' flex-1'}>Minutes<input type="number" min={0} max={59} value={minutes} onChange={(e) => setMinutes(e.target.value)} className={field} /></label>
          </fieldset>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm text-mute">What have you already seen?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {PRESETS.map((p) => (
              <label key={p.id} className={`flex cursor-pointer gap-2 rounded border p-3 text-sm ${preset === p.id ? 'border-crimson' : 'border-edge'}`}>
                <input type="radio" name="preset" checked={preset === p.id} onChange={() => setPreset(p.id)} />
                <span><span className="font-semibold">{p.label}</span><span className="block text-mute">{p.description}</span></span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-sm text-mute">{assumed.length} title(s) will be treated as already watched.</p>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className={label}>Depth
            <select value={preference} onChange={(e) => setPreference(e.target.value as PreferenceLevel)} className={field}>
              <option value="essential">Essential only</option><option value="balanced">Balanced</option><option value="completionist">Completionist</option>
            </select>
          </label>
          <label className={label}>Viewing order
            <select value={order} onChange={(e) => setOrder(e.target.value as ViewingOrder)} className={field}>
              <option value="release">Release order</option><option value="chronological">Story order (editorial)</option>
            </select>
          </label>
          <fieldset className="space-y-2 text-sm">
            <legend className="mb-1 text-mute">Options</legend>
            {([
              ['Include animated content', animated, setAnimated], ['Include TV series', series, setSeries], ['Include legacy universes', legacy, setLegacy],
              ['Allow rewatching watched titles', rewatch, setRewatch], ['Let a title continue on the next day', split, setSplit],
            ] as const).map(([t, v, set]) => (
              <label key={t} className="flex items-center gap-2"><input type="checkbox" checked={v} onChange={(e) => set(e.target.checked)} /> {t}</label>
            ))}
          </fieldset>
        </div>

        <details className="rounded border border-edge p-4">
          <summary className="cursor-pointer font-semibold">Prioritize my favourite universes and characters</summary>
          <p className="mt-2 text-sm text-mute">Matching titles that already score for this goal get a relevance boost. It never adds unrelated titles.</p>
          <fieldset className="mt-3"><legend className="text-sm text-mute">Universes</legend>
            <div className="mt-1 flex flex-wrap gap-3 text-sm">{options.universes.map((u) => <label key={u} className="flex items-center gap-1"><input type="checkbox" checked={favUniverses.includes(u)} onChange={() => toggle(favUniverses, setFavUniverses, u)} />{universeName(u)}</label>)}</div>
          </fieldset>
          <fieldset className="mt-3"><legend className="text-sm text-mute">Characters</legend>
            <div className="mt-1 flex flex-wrap gap-3 text-sm">{options.characters.map((c) => <label key={c} className="flex items-center gap-1"><input type="checkbox" checked={favCharacters.includes(c)} onChange={() => toggle(favCharacters, setFavCharacters, c)} />{c}</label>)}</div>
          </fieldset>
        </details>

        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" className="rounded bg-crimson px-6 py-3 font-semibold text-white">Generate watchlist</button>
          {saved && <button type="button" className="text-sm text-crimson underline" onClick={() => { setPlan(saved.plan); setPlanTitle(saved.title); flash(`Loaded plan saved ${new Date(saved.savedAt).toLocaleString()}.`); }}>Load saved plan ({saved.title})</button>}
        </div>
      </form>

      {note && <p role="status" className="no-print text-sm">{note}</p>}

      {!plan && <div className="no-print"><EmptyState title="No plan yet" body="Set your time and press Generate. Your schedule will appear here." /></div>}

      {plan && (
        <section aria-labelledby="result" className="space-y-8">
          <h2 id="result" className="font-display text-3xl font-semibold">{planTitle}</h2>

          <div className="rounded-lg border border-edge bg-panel p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-display text-2xl font-semibold">{formatMinutes(plan.scheduledMinutes)} <span className="text-base font-normal text-mute">of {formatMinutes(plan.budgetMinutes)} used</span></p>
              <p className="text-sm text-mute">{formatMinutes(plan.remainingMinutes)} unused · {plan.days.length} day(s) · {plan.items.length} titles</p>
            </div>
            <div className="mt-3"><ProgressBar value={plan.budgetMinutes === 0 ? 0 : Math.round((plan.scheduledMinutes / plan.budgetMinutes) * 100)} label="Time used" /></div>
            <p className="mt-4 text-sm">Preparation coverage <span className="font-semibold">{plan.coverage.percent}%</span> · essential titles covered {plan.coverage.essentialCovered} of {plan.coverage.essentialTotal}</p>
          </div>

          {plan.warnings.length > 0 && <ul role="status" className="space-y-1 rounded-lg border border-crimson p-4 text-sm">{plan.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
          {approx.size > 0 && <p className="text-sm text-mute">≈ marks runtimes that are estimates ({approx.size} title(s)).</p>}

          <div className="no-print flex flex-wrap gap-3">
            <button type="button" className={btn} onClick={async () => flash((await copyText(text)) ? 'Copied as plain text.' : 'Copy failed.')}>Copy text</button>
            <button type="button" className={btn} onClick={async () => { if (await shareText(planTitle, text)) flash('Shared.'); else flash((await copyText(text)) ? 'Sharing is unavailable here, so the plan was copied.' : 'Sharing and copying both failed.'); }}>Share</button>
            <button type="button" className={btn} onClick={() => window.print()}>Print checklist</button>
            <button type="button" className={btn} onClick={download}>Export JSON</button>
            <button type="button" className={btn} onClick={save}>Save plan</button>
          </div>

          <div>
            <h3 className="font-display text-2xl font-semibold">Day by day</h3>
            {plan.days.length === 0 ? <div className="mt-3"><EmptyState title="Nothing fits" body="Add days or minutes, or choose a shallower depth." /></div> : (
              <ol className="mt-3 space-y-4">
                {plan.days.map((d) => (
                  <li key={d.day} className="rounded-lg border border-edge bg-panel p-4">
                    <p className="font-semibold">Day {d.day} <span className="font-normal text-mute">({formatMinutes(d.minutes)})</span></p>
                    <ul className="mt-2 space-y-1">
                      {d.entries.map((e, i) => (
                        <li key={i} className="flex gap-2"><span aria-hidden>☐</span>
                          <span>{e.title}{e.episode ? `, episode ${e.episode}` : ''}{e.part ? ` (part ${e.part.index} of ${e.part.of})` : ''} <span className="text-mute">{approx.has(e.itemId) ? '≈' : ''}{formatMinutes(e.minutes)}</span></span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div>
            <h3 className="font-display text-2xl font-semibold">Why these titles</h3>
            <ul className="mt-3 divide-y divide-edge rounded-lg border border-edge bg-panel">
              {plan.items.map((i) => (
                <li key={i.id} className="px-4 py-3">
                  <p><span className="font-semibold">{i.title}</span> <span className="text-sm text-mute">{approx.has(i.id) ? '≈' : ''}{formatMinutes(i.minutes)}</span>
                    <span className="ml-2 rounded border border-edge px-1.5 py-0.5 text-xs">{kindLabel(i.kind, i.priority)}</span></p>
                  <p className="text-sm text-mute">{i.reason}</p>
                </li>
              ))}
            </ul>
          </div>

          {plan.skipped.length > 0 && (
            <details className="rounded-lg border border-edge bg-panel p-4">
              <summary className="cursor-pointer font-display text-2xl font-semibold">Skipped ({plan.skipped.length})</summary>
              <ul className="mt-3 divide-y divide-edge">{plan.skipped.map((s) => <li key={s.id} className="py-2"><span className="font-semibold">{s.title}</span> <span className="text-sm text-mute">{s.detail}</span></li>)}</ul>
            </details>
          )}

          <details className="no-print rounded-lg border border-edge bg-panel p-4">
            <summary className="cursor-pointer font-semibold">Instagram-sized messages</summary>
            <div className="mt-3 space-y-3">
              {splitForMessages(text).map((m, i) => (
                <div key={i}>
                  <pre className="whitespace-pre-wrap rounded bg-raised p-3 text-sm">{m}</pre>
                  <button type="button" className="mt-1 text-sm text-crimson underline" onClick={async () => flash((await copyText(m)) ? `Message ${i + 1} copied.` : 'Copy failed.')}>Copy message {i + 1}</button>
                </div>
              ))}
            </div>
          </details>

          <p className="text-sm text-mute">{plan.algorithm} Relevance scores are editorial background picks. They do not confirm that any character or story appears in an upcoming film. <Link to={`/roadmaps/${targetId}`} className="text-crimson underline">See the roadmap</Link>.</p>
        </section>
      )}
    </div>
  );
}
