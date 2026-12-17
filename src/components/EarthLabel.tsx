import { REALITIES } from '../data/realities';

export function EarthLabel({id,detail=false}:{id:string;detail?:boolean}) {
  const reality = REALITIES[id];
  if (!reality) return detail ? <p className="mt-2 text-sm text-mute">Viewing collection · No single verified Earth designation</p> : null;
  return <div className={detail ? 'mt-3 max-w-2xl text-sm text-mute' : 'mb-2 text-xs text-ink/80'}>
    <span className="font-semibold tracking-wide">{reality.label}</span> · {reality.kind}
    {detail && <p className="mt-1">{reality.note} {reality.source && <a className="underline" href={reality.source} target="_blank" rel="noopener noreferrer">Reference</a>}</p>}
  </div>;
}
