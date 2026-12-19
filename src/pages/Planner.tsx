import { regionalRelease, regionInfo } from '../data/regions';
import { useRegion } from '../hooks/useRegion';
import { RegionSelect } from '../components/RegionSelect';
import { useMemo, useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { resolveRoadmap } from '../algorithms/roadmap';
import { itemMinutes } from '../algorithms/packer';
import { generatePlan } from '../algorithms/planner';
import { Schedule } from '../components/Schedule';
import { Film, Clock } from 'lucide-react';
import { ProgressBar, universeName } from '../components/ui';
import { useProgress } from '../context/ProgressContext';
import { CATALOG, CATALOG_BY_ID } from '../data';
import { PRESETS, presetWatched, type PresetId } from '../data/presets';
import { FEATURED_EVENT } from '../data/events';
import { ROADMAPS, getRoadmap } from '../data/roadmaps';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import type { PlanResult, PlannerInput, PreferenceLevel, ViewingOrder } from '../types/planner';
import { availableDays, calendarDaysUntil } from '../utils/dates';
import { watchedIds } from '../utils/progress';
import { copyText, planToText, shareText, splitForMessages } from '../utils/share';
import { formatMinutes } from '../utils/time';

const field = 'rounded border border-edge bg-panel px-3 py-2 text-ink';
const label = 'flex flex-col gap-1 text-sm text-mute';
const btn = 'rounded border border-edge px-4 py-2';
const STEPS = ['History', 'Goal', 'Roadmap', 'Time', 'Preferences'];


function kindLabel(kind: string, priority: string): string {
  if (kind === 'prerequisite') return 'Required prerequisite';
  if (kind === 'rewatch') return 'Rewatch';
  return priority === 'essential' ? 'Essential' : priority === 'recommended' ? 'Recommended background' : 'Optional';
}

export default function Planner() {
  useDocumentMeta('Watchlist planner', 'Tell the planner your time and viewing history and it builds a day-by-day Marvel watchlist for your chosen roadmap.');
  const { state, saved, savePlan, cloudStatus, cloudAvailable } = useProgress();
  const [params] = useSearchParams();
  const [region, setRegion] = useRegion();
  const [releaseDeadline, setReleaseDeadline] = useState(false);
  const initialTarget = getRoadmap(params.get('target') ?? '') ? (params.get('target') as string) : FEATURED_EVENT.roadmapId;

  const [step, setStep] = useState(0);
  const wizard = useRef<HTMLFormElement>(null);
  const previousStep = useRef(step);
  useEffect(() => {
    if (step === previousStep.current) return;
    previousStep.current = step;
    wizard.current?.focus({preventScroll:true});
    wizard.current?.scrollIntoView({block:'start'});
  }, [step]);
  const [targetId, setTargetId] = useState(initialTarget);
  const [preset, setPreset] = useState<PresetId>('custom');
  const [targetDate, setTargetDate] = useState('');
  const [daysText, setDaysText] = useState('5');
  const [hours, setHours] = useState('2');
  const [minutes, setMinutes] = useState('0');
  const [preference, setPreference] = useState<PreferenceLevel>('balanced');
  const [order, setOrder] = useState<ViewingOrder>('release');
  const [animated, setAnimated] = useState(true);
  const [series, setSeries] = useState(true);
  const [legacy, setLegacy] = useState(true);
  const [rewatch, setRewatch] = useState(false);
  const [mode, setMode] = useState<'whole' | 'strict'>('whole');
  const [manual, setManual] = useState<Record<string, boolean>>({});
  const [search, setSearch] = useState('');
  const [favUniverses, setFavUniverses] = useState<string[]>([]);
  const [favCharacters, setFavCharacters] = useState<string[]>([]);

  const [viewSaved,setViewSaved] = useState(params.get('saved') === '1');
  const [draft,setPlan] = useState<PlanResult | null>(null);
  const [draftTitle,setPlanTitle] = useState('');
  const plan = viewSaved ? saved?.plan ?? null : draft;
  const showingPlan = !!plan;
  useEffect(()=>{
    if (showingPlan) {
      const result = document.getElementById('result');
      result?.focus({preventScroll:true});
      result?.scrollIntoView({block:'start'});
    }
  },[showingPlan]);
  const planTitle = viewSaved ? saved?.title ?? '' : draftTitle;
  const [note, setNote] = useState<string | null>(null);

  const roadmap = getRoadmap(targetId)!;
  const targetItem = roadmap.targetItemId ? CATALOG_BY_ID.get(roadmap.targetItemId) : undefined;
  const release = regionalRelease(targetItem?.id ?? '', targetItem?.releaseDate, region);
  const tz = releaseDeadline ? release.zone : regionInfo(region).zone;
  const library = watchedIds(state);
  const assumed = useMemo(
    () => { const ids = new Set(preset === 'new' ? [] : [...presetWatched(preset, CATALOG), ...library]); for (const [id, seen] of Object.entries(manual)) { if (seen) ids.add(id); else ids.delete(id); } return [...ids]; },
    [preset, library.join('|'), manual],
  );

  const options = useMemo(() => {
    const scored = CATALOG.filter((i) => (i.relevance[targetId]?.score ?? 0) > 0);
    const universes = [...new Set(scored.map((i) => i.universeId))];
    const freq = new Map<string, number>();
    for (const i of scored) for (const c of i.characters) freq.set(c, (freq.get(c) ?? 0) + 1);
    const characters = [...freq.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 14).map(([c]) => c);
    return { universes, characters };
  }, [targetId]);

  const calculated = targetDate ? availableDays(targetDate, new Date(), tz) : null;
  const effectiveDays = calculated ?? Number(daysText);
  const perDay = Math.max(0, Number(hours) || 0) * 60 + Math.max(0, Number(minutes) || 0);
  const totalMinutes = Math.max(0, effectiveDays) * perDay;
  const validDuration = [hours,minutes].every(n=>Number.isInteger(Number(n)) && Number(n)>=0)
    && Number(minutes)<60 && perDay>0 && perDay<=1440;
  const validTime = validDuration && Number.isInteger(effectiveDays) && effectiveDays>0 && effectiveDays<=3650;
  const chooseDays = (value:string) => { setTargetDate(''); setReleaseDeadline(false); setDaysText(value); };
  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const generate = () => {
    const input: PlannerInput = {
      targetId, ...(roadmap.targetItemId ? { targetItemId: roadmap.targetItemId } : {}),
      totalDays: effectiveDays, minutesPerDay: perDay, watchedIds: assumed, episodesWatched: preset === 'new' ? {} : Object.fromEntries(Object.entries(state.entries).filter(([id,e]) => e.status === 'watching' && manual[id] !== false).map(([id,e]) => [id,e.episodesWatched ?? []])), excludedIds: preset === 'new' ? [] : Object.keys(state.entries).filter((id) => state.entries[id]?.status === 'skipped'), allowRewatch: rewatch, preference,
      include: { animated, series, legacy }, allowSplitAcrossDays: mode === 'strict', flexibleDays: mode === 'whole', order,
      ...(favUniverses.length || favCharacters.length ? { favorites: { universes: favUniverses, characters: favCharacters } } : {}),
    };
    setViewSaved(false);
    setPlan({...generatePlan(CATALOG, input), schedule:{mode,days:effectiveDays,minutes:perDay,roadmapId:targetId}});
    setPlanTitle(roadmap.title);
    setNote(null);
  };

  const text = plan ? planToText(plan, planTitle, false) : '';
  const approx = new Set(plan?.approximateIds ?? []);
  const flash = (m: string) => setNote(m);
  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ title: planTitle, plan }, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'marvel-nexus-plan.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const save = async () => {
    if (!plan || (saved && !window.confirm(cloudAvailable
      ? 'Replace the saved plan? This also updates your account if signed in.'
      : 'Replace the saved plan in this browser?'))) return;
    const ok = await savePlan({ savedAt:new Date().toISOString(), title:planTitle, plan });
    if (!ok) flash('Save failed. Check storage or export JSON before refreshing.');
    else flash(!cloudAvailable || cloudStatus === 'Guest mode' ? 'Plan saved in this browser.' : 'Plan saved locally. Check My Nexus for cloud status.');
  };
  const counts = plan ? {
    essential: plan.items.filter((i) => i.kind !== 'prerequisite' && i.priority === 'essential').length,
    recommended: plan.items.filter((i) => i.kind !== 'prerequisite' && i.priority === 'recommended').length,
    optional: plan.items.filter((i) => i.kind !== 'prerequisite' && i.priority === 'optional').length,
    required: plan.items.filter((i) => i.kind === 'prerequisite').length,
  } : null;
  const otherGoals = ROADMAPS.filter((r) => r.id !== FEATURED_EVENT.roadmapId);

  return (
    <div className="space-y-8">
      <div className="no-print" hidden={!!plan}>
        <h1 className="font-display text-5xl font-extrabold uppercase">Watchlist planner</h1>
        <p className="mt-1 max-w-2xl text-mute">Five steps to a personalized Marvel watchlist.</p>
        <Link to="/how-it-works" className="mt-2 inline-block text-sm text-blue-400 underline">How the planner works</Link>
      </div>

      {!plan && <form ref={wizard} tabIndex={-1} aria-label={STEPS[step]} className="no-print scroll-mt-24 glass space-y-6 rounded-xl p-5 sm:p-8" onSubmit={(e) => { e.preventDefault(); if (step === 4) { if(validTime) generate(); else setStep(3); } }}>
        <ol className="flex flex-wrap gap-2" aria-label="Steps">
          {STEPS.map((s, i) => (
            <li key={s}>
              <button type="button" disabled={i > step} onClick={() => setStep(i)} aria-current={step === i ? 'step' : undefined}
                className={`flex items-center gap-2 rounded-full border px-2 sm:px-4 py-1.5 text-sm font-semibold ${step === i ? 'border-crimson bg-crimson text-white' : i < step ? 'border-crimson text-crimson' : 'border-edge text-mute'}`}>
                <span className="tabular">{i + 1}</span><span className={step === i ? "" : "sr-only sm:not-sr-only"}>{s}</span>
              </button>
            </li>
          ))}
        </ol>

        {step === 0 && (
          <fieldset>
            <legend className="mb-3 font-display text-3xl font-semibold">What have you already seen?</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {PRESETS.map((p) => (
                <label key={p.id} className={`flex cursor-pointer gap-3 rounded-lg border p-4 text-sm ${preset === p.id ? 'border-crimson bg-raised' : 'border-edge'}`}>
                  <input type="radio" name="preset" checked={preset === p.id} onChange={() => { setPreset(p.id); setManual({}); }} />
                  <span><span className="font-semibold">{p.label}</span><span className="block text-mute">{p.description}</span></span>
                </label>
              ))}
            </div>
            <details className="mt-4 rounded-lg border border-edge p-4"><summary className="cursor-pointer font-semibold">Customize watched titles</summary><input className={field + ' my-3 w-full'} placeholder="Search titles" aria-label="Search watched titles" value={search} onChange={e => setSearch(e.target.value)} /><div className="max-h-64 space-y-2 overflow-y-auto">{CATALOG.filter(i => i.releaseStatus === 'released' && i.title.toLowerCase().includes(search.toLowerCase())).map(i => <label key={i.id} className="flex gap-2 text-sm"><input type="checkbox" checked={assumed.includes(i.id)} onChange={e => setManual(old => ({...old, [i.id]: e.target.checked}))}/>{i.title}</label>)}</div></details><p className="mt-3 text-sm text-green-500">{assumed.length} {assumed.length === 1 ? 'title' : 'titles'} already watched.</p>
          </fieldset>
        )}

        {step === 1 && <fieldset className="space-y-4"><legend className="font-display text-3xl">What are you preparing for?</legend><div className="grid gap-3 sm:grid-cols-2">{[getRoadmap(FEATURED_EVENT.roadmapId)!, ...otherGoals].map(r => <button type="button" key={r.id} aria-pressed={targetId === r.id} onClick={() => { if (releaseDeadline && r.id !== targetId) { setReleaseDeadline(false); setTargetDate(''); setDaysText('5'); } setTargetId(r.id); }} className={`rounded-xl border p-4 text-left ${targetId === r.id ? 'border-crimson bg-raised' : 'border-edge'}`}><span className="font-semibold">{r.title}</span><span className="mt-1 block text-sm text-mute">{r.blurb}</span></button>)}</div></fieldset>}
        {step === 2 && <fieldset className="space-y-4"><legend className="font-display text-3xl">Choose your viewing path</legend><p className="text-sm text-mute">Estimated remaining time based on your selected history, before scheduling and category filters.</p>{(['essential','recommended','ultimate'] as const).map((tier, i) => { const pref = (['essential','balanced','completionist'] as const)[i]!; const items = resolveRoadmap(roadmap, CATALOG)[tier].items.filter(x => x.releaseStatus === 'released' && !assumed.includes(x.id)); return <label key={tier} className={`grid cursor-pointer grid-cols-[auto_1fr] items-start gap-3 rounded-xl border p-4 sm:grid-cols-[auto_1fr_auto] ${preference === pref ? 'border-crimson bg-raised' : 'border-edge'}`}><input type="radio" name="depth" checked={preference === pref} onChange={() => setPreference(pref)}/><span className="flex-1"><strong className="capitalize">{tier}</strong>{i === 0 && <span className="ml-2 text-xs text-blue-400">Preferred for catch-up</span>}<span className="block text-sm text-mute">{['Core background titles','More connected storylines','All scored background titles'][i]}</span></span><span className="col-start-2 font-semibold text-ink sm:col-start-3 sm:text-right">{formatMinutes(items.reduce((n,x) => n + (itemMinutes(x) ?? 0),0))}<span className="block text-xs text-mute">{items.length} titles · {items.filter(x => itemMinutes(x) === null).length} unknown runtimes</span></span></label>; })}</fieldset>}
        {step === 3 && (
          <div className="space-y-6">
            <fieldset className="space-y-3">
              <legend className="font-display text-3xl font-semibold">How much time can you watch per day?</legend>
              <div className="flex flex-wrap gap-2">
                {[30,60,90,120,180].map(n=><button key={n} type="button" className="time-chip" aria-pressed={perDay===n && validDuration}
                  onClick={()=>{setHours(String(Math.floor(n/60)));setMinutes(String(n%60));}}>{formatMinutes(n)}</button>)}
              </div>
              <div className="grid max-w-sm grid-cols-2 gap-3">
                <label className={label}>Hours per day<input type="number" min={0} max={24} inputMode="numeric" value={hours} onChange={e=>setHours(e.target.value)} className={field}/></label>
                <label className={label}>Minutes<input type="number" min={0} max={59} inputMode="numeric" value={minutes} onChange={e=>setMinutes(e.target.value)} className={field}/></label>
              </div>
            </fieldset>
            <fieldset className="space-y-3">
              <legend className="font-display text-3xl font-semibold">How many days do you want to watch?</legend>
              <div className="flex flex-wrap gap-2">
                {[1,3,5,7,14,30].map(n=><button key={n} type="button" aria-pressed={effectiveDays===n} className="time-chip" onClick={()=>chooseDays(String(n))}>{n}</button>)}
              </div>
              <label className={label+' max-w-44'}>Days available<input type="number" min={1} max={3650} inputMode="numeric" value={targetDate ? effectiveDays : daysText} onChange={e=>chooseDays(e.target.value)} className={field}/></label>
            </fieldset>
            <div className="rounded-lg border-l-4 border-crimson bg-raised p-4" role="status">
              <p className="text-sm text-mute">Total available watch time</p>
              {validTime ? <p className="font-display text-4xl font-bold">{formatMinutes(totalMinutes)} <span className="block text-lg font-normal text-mute">{formatMinutes(perDay)} &times; {effectiveDays} {effectiveDays===1?'day':'days'}</span></p>
                : !validDuration ? 'Use whole hours and minutes, from 1 minute to 24 hours per day.' : 'Choose 1 to 3,650 whole days or a future deadline.'}
            </div>
            <details className="rounded-lg border border-edge p-4">
              <summary className="cursor-pointer font-semibold">Optional deadline {targetDate && ' / '+targetDate}</summary>
              <div className={label+' mt-3 max-w-md gap-3'}>
                <RegionSelect region={region} onChange={value=>{setRegion(value); if(releaseDeadline){setTargetDate('');setReleaseDeadline(false);setDaysText('5');}}}/><label htmlFor="plan-date">Finish before</label><input id="plan-date" type="date" value={targetDate} onChange={(e) => { setReleaseDeadline(false); setTargetDate(e.target.value); setDaysText('5'); }} className={field} />
                <span>{targetDate && calendarDaysUntil(targetDate, new Date(), tz) < 0 ? 'This deadline has passed.' : calculated === null ? 'Set a date to count the days.' : `${calculated} day(s) before that date (${tz}).`}</span>
                {targetItem && release.date && calendarDaysUntil(release.date, new Date(), release.zone) > 0 && targetItem.releaseStatus !== 'released' && (
                  <button type="button" className="self-start text-crimson underline" onClick={() => { setReleaseDeadline(true); setTargetDate(release.date!); setDaysText(''); }}>Use {targetItem.title} release date ({release.date}; {release.label})</button>
                )}
                <span>Choosing days manually clears the deadline.</span>
              </div>
            </details>
          </div>
        )}

        {step === 4 && (
          <fieldset className="space-y-5">
            <legend className="font-display text-3xl font-semibold">How should the plan feel?</legend>
            <fieldset>
              <legend className="mb-3 font-semibold">Movie scheduling</legend>
              <div className="grid gap-3 md:grid-cols-2">
                {(['whole','strict'] as const).map(m=>{
                  const Icon = m==='whole' ? Film : Clock;
                  return <label key={m} className={'flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 '+(mode===m?'border-crimson bg-raised':'border-edge')}>
                    <input className="mt-1" type="radio" name="schedule" checked={mode===m} onChange={()=>setMode(m)}/>
                    <span className="min-w-0 flex-1">
                      <span className="mb-2 flex flex-wrap items-center gap-2 text-crimson">
                        <Icon size={22} aria-hidden/>{m==='whole' && <span className="text-xs font-bold uppercase tracking-wider">Recommended</span>}
                      </span>
                      <strong className="block text-lg leading-tight">{m==='whole'?'Flexible days — Whole movies':'Strict daily limit'}</strong>
                      <span className="mt-2 block text-sm text-mute">{m==='whole'
                        ? 'Keep films and episodes together. Some days can run over '+formatMinutes(perDay)+', within your total budget.'
                        : 'Stop at '+formatMinutes(perDay)+' each day. Continue longer movies or episodes the next day.'}</span>
                    </span>
                  </label>;
                })}
              </div>
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={label}>Viewing order
                <select value={order} onChange={(e) => setOrder(e.target.value as ViewingOrder)} className={field}>
                  <option value="release">Release order (Preferred for newcomers)</option><option value="chronological">Story order (editorial)</option>
                </select><span>Release order preserves original reveals; story order follows known chronology.</span>
              </label>
              <div className="space-y-2 text-sm">
                {([
                  ['Include animated content', animated, setAnimated], ['Include TV series', series, setSeries], ['Include legacy universes', legacy, setLegacy],
                  ['Allow rewatching watched titles', rewatch, setRewatch],
                ] as const).map(([t, v, set]) => (
                  <label key={t} className="flex items-center gap-2"><input type="checkbox" checked={v} onChange={(e) => set(e.target.checked)} /> {t}</label>
                ))}
              </div>
            </div>
            <details className="rounded-lg border border-edge p-4">
              <summary className="cursor-pointer font-semibold">Prioritize my favourite universes and characters</summary>
              <p className="mt-2 text-sm text-mute">Matching titles that already score for this goal get a relevance boost. It never adds unrelated titles.</p>
              <fieldset className="mt-3"><legend className="text-sm text-mute">Universes</legend>
                <div className="mt-1 flex flex-wrap gap-3 text-sm">{options.universes.map((u) => <label key={u} className="flex items-center gap-1"><input type="checkbox" checked={favUniverses.includes(u)} onChange={() => toggle(favUniverses, setFavUniverses, u)} />{universeName(u)}</label>)}</div>
              </fieldset>
              <fieldset className="mt-3"><legend className="text-sm text-mute">Characters</legend>
                <div className="mt-1 flex flex-wrap gap-3 text-sm">{options.characters.map((c) => <label key={c} className="flex items-center gap-1"><input type="checkbox" checked={favCharacters.includes(c)} onChange={() => toggle(favCharacters, setFavCharacters, c)} />{c}</label>)}</div>
              </fieldset>
            </details>
          </fieldset>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-edge pt-5">
          <button type="button" className={btn + (step === 0 ? ' invisible' : '')} onClick={() => setStep((s) => Math.max(0, s - 1))}>Back</button>
          <div className="flex flex-wrap items-center gap-4">
            {saved && <button type="button" className="text-sm text-crimson underline" onClick={() => { setViewSaved(true); flash(`Loaded plan saved ${new Date(saved.savedAt).toLocaleString()}.`); }}>Load saved plan ({saved.title})</button>}
            {step < STEPS.length - 1 && <button type="button" disabled={step===3 && !validTime} className="rounded bg-crimson px-5 py-2.5 font-semibold text-white disabled:opacity-50" onClick={() => setStep((s) => s + 1)}>Next</button>}
            {step === 4 && <button type="submit" className="rounded bg-crimson px-6 py-3 font-semibold text-white shadow-[0_10px_30px_-8px_rgb(var(--nx-crimson)/0.7)]">Generate my watchlist</button>}
          </div>
        </div>
      </form>}

      {!plan && note && <p role="status" className="no-print text-sm">{note}</p>}


      {plan && counts && (
        <section aria-labelledby="result-title" id="result" tabIndex={-1} className="space-y-6 outline-none">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 id="result-title" className="font-display text-4xl font-extrabold uppercase">{planTitle}</h1>
            <button type="button" className={btn + " no-print"} onClick={() => { setViewSaved(false); setPlan(null); setStep(0); window.scrollTo(0,0); }}>Edit preferences</button>
          </div>
          <div className="glass space-y-4 rounded-xl p-5">
            <p className="font-display text-4xl font-semibold">{formatMinutes(plan.scheduledMinutes)} <span className="text-xl text-mute">scheduled of {formatMinutes(plan.budgetMinutes)}</span></p>
            <ProgressBar value={plan.budgetMinutes ? 100*plan.scheduledMinutes/plan.budgetMinutes : 0} label="Time used"/>
            <p><strong>{plan.coverage.essentialCovered} of {plan.coverage.essentialTotal} essential titles covered</strong> &middot; {plan.items.length} on your list</p>
            {plan.schedule && <p className="text-sm text-mute">{plan.schedule.mode==='strict'?'Strict daily limit':'Flexible daily target'} &middot; {formatMinutes(plan.schedule.minutes)} per day for {plan.schedule.days} {plan.schedule.days===1?'day':'days'}. {plan.schedule.mode==='whole'?'Longer days keep movies and episodes together.':'Continue split titles the next day.'}</p>}
            <div className="no-print flex flex-wrap items-start gap-2">
              <button type="button" className="rounded bg-crimson px-4 py-2 font-semibold text-white" onClick={save}>Save watchlist</button>
              <button type="button" className={btn} onClick={async () => { const shared = await shareText(planTitle, text); if (shared === null) return; if (shared) flash('Shared.'); else flash((await copyText(text)) ? 'Sharing is unavailable here, so the plan was copied.' : 'Sharing and copying both failed.'); }}>Share</button>
              <details>
                <summary className={btn+' cursor-pointer'}>More</summary>
                <div className="mt-2 grid gap-2">
                  <button type="button" className={btn} onClick={async () => flash((await copyText(planToText(plan,planTitle))) ? 'Copied as plain text.' : 'Copy failed.')}>Copy text</button>
                  <button type="button" className={btn} onClick={() => window.print()}>Print checklist</button>
                  <button type="button" className={btn} onClick={download}>Export JSON</button>
                </div>
              </details>
            </div>
            {note && <p role="status" className="no-print text-sm">{note}</p>}
          </div>
          {plan.warnings.length>0 && <div role="status" className="space-y-1 border-l-2 border-crimson pl-4 text-sm">
            {plan.warnings.some(w=>w.includes('essential title(s)')) && <p>Some essentials didn&apos;t fit your choices. Try more time or review the skipped titles below.</p>}
            {plan.incompleteSeries.length>0 && <p>This list covers selected seasons. Open the details below to see what you might miss.</p>}
            {plan.warnings.filter(w=>!w.includes('essential title(s)') && !w.startsWith('Series "')).map(w=><p key={w}>{w}</p>)}
          </div>}
          {approx.size>0 && <p className="text-sm text-mute">&asymp; marks estimated runtimes.</p>}
          <Schedule plan={plan}/>
          <details className="space-y-4 rounded-xl border border-edge p-4">
            <summary className="cursor-pointer font-semibold">Watchlist details &amp; skipped titles</summary>
            <p>Weighted relevance coverage {plan.coverage.percent}% &middot; {formatMinutes(plan.remainingMinutes)} unused</p>
              <ul className="mt-4 flex flex-wrap gap-2 text-xs">
                {([['Essential', counts.essential], ['Recommended', counts.recommended], ['Optional', counts.optional], ['Required prerequisites', counts.required]] as const).map(([k, v]) => <li key={k} className="rounded-full border border-edge px-3 py-1">{k}: <span className="font-semibold">{v}</span></li>)}
              </ul>

            {plan.warnings.map(w=><p className="text-sm text-mute" key={w}>{w}</p>)}
          <div>
            <h3 className="font-display text-3xl font-semibold">Why these titles</h3>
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
            <div className="mt-2 space-y-2">
              {splitForMessages(text).map((m, i) => (
                <div key={i}>
                  <pre className="whitespace-pre-wrap rounded bg-raised p-3 text-sm">{m}</pre>
                  <button type="button" className="mt-1 text-sm text-crimson underline" onClick={async () => flash((await copyText(m)) ? `Message ${i + 1} copied.` : 'Copy failed.')}>Copy message {i + 1}</button>
                </div>
              ))}
            </div>
          </details>

          <p className="text-sm text-mute">{plan.algorithm} Relevance scores are editorial background picks. They do not confirm that any character or story appears in an upcoming film. {(plan.schedule || !viewSaved) && <Link to={`/roadmaps/${plan.schedule?.roadmapId ?? targetId}`} className="text-crimson underline">See the roadmap</Link>}</p>
          </details>
        </section>
      )}
    </div>
  );
}
