import { DOOMSDAY_SCORES, STORYLINE_NOTE } from './doomsday';

/** Preliminary editorial picks. Edit independently after Doomsday. */
const baseline = [
  ...DOOMSDAY_SCORES.map(([id, score, tag]) => ({ id, score, note: STORYLINE_NOTE[tag] })),
  { id: 'avengers-doomsday-2026', score: 100, note: 'Previous Avengers film; recommended once released.' },
];

// Keys override a pick, add a pick or remove it with null after editorial review.
const overrides: Record<string,{score:number;note:string}|null> = {};
const picks = new Map<string,{id:string;score:number;note:string}>(baseline.map(p=>[p.id,p]));
for (const [id,pick] of Object.entries(overrides)) {
  if (pick) picks.set(id,{id,...pick});
  else picks.delete(id);
}
export const SECRET_WARS_SCORES = [...picks.values()];
