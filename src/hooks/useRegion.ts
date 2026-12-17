import { useState } from 'react';
import { isRegion, REGION_KEY, type RegionId } from '../data/regions';
export function useRegion() {
  const [region, update] = useState<RegionId>(() => { try { const value = localStorage.getItem(REGION_KEY); return isRegion(value) ? value : 'IN'; } catch { return 'IN'; } });
  const setRegion = (value: RegionId) => { update(value); try { localStorage.setItem(REGION_KEY,value); } catch { /* preference remains in memory */ } };
  return [region,setRegion] as const;
}
