import { REGIONS, isRegion, type RegionId } from '../data/regions';
export function RegionSelect({region,onChange}:{region:RegionId;onChange:(id:RegionId)=>void}) {
 return <label className="flex flex-wrap items-center gap-2 text-sm text-mute">Release region <select value={region} onChange={e=>{if(isRegion(e.target.value))onChange(e.target.value);}} className="rounded-md border border-edge bg-panel px-3 py-2 text-ink">{REGIONS.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>;
}
