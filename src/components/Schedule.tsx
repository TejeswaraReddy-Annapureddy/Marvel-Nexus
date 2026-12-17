import { useEffect, useRef, useState } from 'react';
import { LayoutGrid, List } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useProgress } from '../context/ProgressContext';
import { CATALOG_BY_ID } from '../data';
import type { DayPlan, PlanResult } from '../types/planner';
import { scheduleView, sessionComplete } from '../utils/scheduleView';
import { formatMinutes } from '../utils/time';
import { PosterImage } from './PosterImage';
import { EmptyState, ProgressBar } from './ui';

export function Schedule({plan}:{plan:PlanResult}) {
  const {state, setStatus, toggleEpisode} = useProgress();
  const [grid,setGrid] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const {weeks,minutes} = scheduleView(plan.days,state);
  const last = plan.days.length;
  const total = plan.schedule?.days ?? last;

  // Print the entire checklist, then restore the reader's expanded weeks.
  useEffect(()=>{
    let closed: HTMLDetailsElement[] = [];
    const expand = ()=>{
      closed = Array.from(root.current?.querySelectorAll<HTMLDetailsElement>('details:not([open])') ?? []);
      closed.forEach(el=>{el.open=true;});
    };
    const restore = ()=>closed.forEach(el=>{el.open=false;});
    window.addEventListener('beforeprint',expand);
    window.addEventListener('afterprint',restore);
    return ()=>{
      window.removeEventListener('beforeprint',expand);
      window.removeEventListener('afterprint',restore);
    };
  },[]);

  if (!last) return <EmptyState title={plan.coverage.percent === 100 ? 'You are fully prepared' : 'Nothing fits'}
    body={plan.coverage.percent === 100 ? 'All relevant watchable titles are covered.' : 'Add days or minutes, allow splitting, or choose a shallower depth.'}/>;

  function renderDays(days:DayPlan[]) {
    return <ol className={grid?'schedule-grid grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4':'space-y-3'}>
      {days.map(day=><li key={day.day} className="glass rounded-xl p-3">
        <h4 className="mb-3 flex items-center justify-between gap-2 font-display text-2xl font-semibold">
          Day {day.day}<span className="font-sans text-sm font-semibold text-mute">{formatMinutes(day.minutes)}</span>
        </h4>
        <ul className="divide-y divide-edge">
          {day.entries.map((entry,index)=>{
            const item = CATALOG_BY_ID.get(entry.itemId);
            const done = sessionComplete(state,entry);
            const large = grid && day.entries.length===1;
            const title = entry.title+(entry.episode?' · Episode '+entry.episode:'');
            const part = entry.part ? 'Part '+entry.part.index+' of '+entry.part.of : '';
            const link = '/title/'+entry.itemId;
            return <li key={index} className={'schedule-entry py-3 first:pt-0 last:pb-0 '+(large?'space-y-3':'flex items-center gap-3')}>
              {item && <Link tabIndex={-1} aria-label={title} to={link} className={'no-print block shrink-0 '+(large?'mx-auto w-full max-w-56':grid?'w-24':'w-14')}>
                <PosterImage item={item} sizes={large?'224px':grid?'96px':'56px'}/>
              </Link>}
              <div className={'min-w-0 flex-1 '+(!grid?'flex flex-wrap items-center justify-between gap-2':'')}>
                <div className="min-w-0">
                  <Link className="font-semibold leading-tight hover:underline" to={link}>{title}</Link>
                  <p className="mt-1 text-sm text-mute">{part && part+' · '}{plan.approximateIds.includes(entry.itemId)?'≈':''}{formatMinutes(entry.minutes)}</p>
                </div>
                {entry.part ? <Link to={link} className="inline-block py-2 text-sm font-semibold text-crimson underline">
                  {done?'Completed':entry.episode?'Track full episode':'Track full movie'}
                </Link> : <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" aria-label={'Mark '+title+' watched'} checked={done} disabled={!item || item.releaseStatus!=='released'}
                    onChange={ev=>item && entry.episode ? toggleEpisode(item,entry.episode) : setStatus(entry.itemId,ev.target.checked?'watched':'unwatched')}/>
                  {done?'Watched':'Mark watched'}
                </label>}
              </div>
            </li>;
          })}
        </ul>
      </li>)}
    </ol>;
  }

  return <div ref={root} className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="font-display text-3xl font-semibold">Day by day</h3>
      <div role="group" aria-label="Schedule view" className="no-print flex rounded-lg border border-edge p-1">
        {[true,false].map(value=>{
          const Icon = value ? LayoutGrid : List;
          return <button key={String(value)} type="button" aria-pressed={grid===value} onClick={()=>setGrid(value)}
            className={'flex items-center gap-2 rounded px-3 py-2 text-sm font-semibold '+(grid===value?'bg-crimson text-white':'text-mute')}>
            <Icon size={16} aria-hidden/>{value?'Grid':'List'}</button>;
        })}
      </div>
    </div>
    <p className="text-sm" role="status">{formatMinutes(minutes)} of {formatMinutes(plan.scheduledMinutes)} watched · {last} viewing {last===1?'day':'days'}</p>
    <ProgressBar value={plan.scheduledMinutes ? Math.round(100*minutes/plan.scheduledMinutes) : 0} label="Scheduled viewing completed"/>
    {weeks.map((week,i)=>weeks.length===1 ? <div key={i}>{renderDays(week)}</div> :
      <details key={i} open={i===0} className="rounded-xl border border-edge p-3">
        <summary className="cursor-pointer py-1 font-semibold">Week {i+1}{' '}
          <span className="ml-2 text-sm font-normal text-mute">Day {week[0]!.day}{week.length>1?'–'+week[week.length-1]!.day:''} · {formatMinutes(week.reduce((n,d)=>n+d.minutes,0))}</span>
        </summary>
        <div className="mt-3">{renderDays(week)}</div>
      </details>)}
    {total>last && <p className="rounded-xl border border-dashed border-edge p-4 text-sm">
      Rest {total===last+1 ? 'day '+total : 'days '+(last+1)+'–'+total} · No viewing scheduled
    </p>}
  </div>;
}
