import { Link } from 'react-router-dom';
import { UNIVERSE_ART } from '../data/art';
import { BackdropImage } from './PosterImage';
import { useState } from 'react';
import { CONNECTIONS, type ConnectionStatus } from '../data/connections';
import { universeName } from './ui';

const SHORT: Record<string, string> = {
  mcu: 'Main MCU', 'wolverine-deadpool': 'Deadpool & Wolverine', 'fox-xmen': 'Fox X-Men', 'raimi-spider-man': 'Raimi Spider-Man',
  'amazing-spider-man': 'Amazing Spider-Man', 'sony-spider-man': 'Sony Spider-Man', defenders: 'Defenders',
  'agents-of-shield': 'Agents of S.H.I.E.L.D.', 'fantastic-four-first-steps': 'Fantastic Four: First Steps',
};
const STATUS_TEXT: Record<ConnectionStatus, string> = { confirmed: 'Confirmed on screen', disputed: 'Disputed', speculative: 'Not established' };

// Keep the Fox branch behind Deadpool & Wolverine, away from the MCU spokes.
const positions: Record<string,[number,number]> = {
  mcu:[51,50], 'fox-xmen':[12,15], 'wolverine-deadpool':[12,50],
  'raimi-spider-man':[40,15], 'amazing-spider-man':[78,15],
  'sony-spider-man':[86,50], defenders:[19,85], 'agents-of-shield':[50,85],
  'fantastic-four-first-steps':[82,85],
};
const colors = { confirmed:'#ff5368',disputed:'#ffca70',speculative:'#b6c8e7' };

export function ConnectionMap() {
  const [active,setActive] = useState<string|null>(null);
  const edges = CONNECTIONS.map((c,i)=>({...c,number:i+1}));
  function cardCount(id:string) {
    const count = edges.filter(c=>c.a===id || c.b===id).length;
    return count===1?'1 card':count+' cards';
  }
  const selected = edges.filter(c=>!active || c.a===active || c.b===active);
  return <div>
    <p className="mb-4 text-sm text-mute">Select a world to explore its connections in released stories. <span className="hidden md:inline">Numbers match the cards below.</span></p>
    <div className="rounded-xl border border-edge bg-[#0b101d] p-3 text-white">
      <div className="relative grid grid-cols-2 gap-2 md:block md:h-[350px]" role="group" aria-label="Explore connections">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 hidden h-full w-full md:block">
          {edges.map(c=>{
            const [x,y]=positions[c.a]!, [u,v]=positions[c.b]!;
            return <line key={c.number} x1={x} y1={y} x2={u} y2={v} vectorEffect="non-scaling-stroke"
              stroke={colors[c.status]} strokeWidth={active && selected.includes(c)?3:2}
              strokeDasharray={c.status==='confirmed'?undefined:c.status==='disputed'?'9 5':'2 5'}
              opacity={selected.includes(c)?1:.35}/>;
          })}
        </svg>
        {edges.map(c=>{
          const [x,y]=positions[c.a]!, [u,v]=positions[c.b]!;
          return <span aria-hidden key={c.number} style={{left:(x+u)/2+'%',top:(y+v)/2+'%',color:colors[c.status]}}
            className="absolute hidden h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border bg-[#0b101d] text-xs font-bold md:grid">{c.number}</span>;
        })}
        {Object.entries(positions).map(([id,[x,y]])=>
          <button type="button" key={id} aria-pressed={active===id} aria-controls="connection-cards"
            onClick={()=>setActive(active===id?null:id)} style={{left:x+'%',top:y+'%'}}
            className={'min-h-12 rounded-lg border px-2 py-2 text-sm font-semibold leading-tight md:absolute md:w-[19%] md:-translate-x-1/2 md:-translate-y-1/2 '+
            (id==='mcu'?'col-span-2 ':'')+(active===id?'border-white bg-crimson':id==='mcu'?'border-[#ff5368] bg-[#411623]':'border-slate-500 bg-[#182137]')}>
            {SHORT[id] ?? universeName(id)}
            <span aria-hidden className="mt-1 block text-xs font-normal text-slate-100 md:hidden">{cardCount(id)}</span>
          </button>)}
      </div>
      <div className="mt-3 hidden flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs md:flex">
        {(['confirmed','disputed','speculative'] as const).map((s,i)=>
          <span key={s} className="flex items-center gap-2"><span aria-hidden className="w-6 border-t-2" style={{borderColor:colors[s],borderStyle:['solid','dashed','dotted'][i]}}/>{STATUS_TEXT[s]}</span>)}
      </div>
    </div>
    <div className="my-3 flex min-h-10 items-center justify-between gap-2">
      <p role="status" className="font-semibold">{active ? SHORT[active] : 'All worlds'} &middot; {selected.length} {selected.length===1?'connection':'connections'}</p>
      {active && <button type="button" className="text-sm underline" onClick={()=>setActive(null)}>Show all</button>}
    </div>
    <ul id="connection-cards" className="grid gap-3 lg:grid-cols-2">
      {selected.map(c=><li key={c.number} className="glass overflow-hidden rounded-xl">
        <div className="relative isolate flex min-h-20 items-end gap-3 bg-[#101423] p-3 text-white">
          <BackdropImage contentId={UNIVERSE_ART[c.a==='mcu'?c.b:c.a]!} className="-z-20"/>
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/75 to-black/30"/>
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border bg-black/80 text-sm font-bold" style={{color:colors[c.status]}}>{c.number}</span>
          <h3 className="font-semibold"><Link className="hover:underline" to={'/universes/'+c.a}>{SHORT[c.a]}</Link> &middot; <Link className="hover:underline" to={'/universes/'+c.b}>{SHORT[c.b]}</Link></h3>
        </div>
        <div className="p-4 text-sm">
          <p className="font-semibold">{STATUS_TEXT[c.status]} &middot; {c.label}</p>
          <p className="mt-1 text-mute">{c.evidence}</p>
        </div>
      </li>)}
    </ul>
  </div>;
}
