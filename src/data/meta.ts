export interface Named { id: string; name: string }
export interface Phase extends Named { sagaId: string }

export const SAGAS: Named[] = [
  { id: 'infinity-saga', name: 'Infinity Saga' },
  { id: 'multiverse-saga', name: 'Multiverse Saga' },
];

export const PHASES: Phase[] = [
  { id: 'phase-1', name: 'Phase One', sagaId: 'infinity-saga' },
  { id: 'phase-2', name: 'Phase Two', sagaId: 'infinity-saga' },
  { id: 'phase-3', name: 'Phase Three', sagaId: 'infinity-saga' },
  { id: 'phase-4', name: 'Phase Four', sagaId: 'multiverse-saga' },
  { id: 'phase-5', name: 'Phase Five', sagaId: 'multiverse-saga' },
  { id: 'phase-6', name: 'Phase Six', sagaId: 'multiverse-saga' },
];

export const UNIVERSES: Named[] = [
  { id: 'mcu', name: 'Main Marvel Cinematic Universe' },
  { id: 'fox-xmen', name: 'Fox X-Men Universe' },
  { id: 'wolverine-deadpool', name: 'Wolverine and Deadpool' },
  { id: 'raimi-spider-man', name: 'Sam Raimi Spider-Man Universe' },
  { id: 'amazing-spider-man', name: 'The Amazing Spider-Man Universe' },
  { id: 'sony-spider-man', name: 'Sony Spider-Man Universe' },
  { id: 'spider-verse', name: 'Spider-Verse Animated Universe' },
  { id: 'fantastic-four-legacy', name: 'Fantastic Four legacy universes' },
  { id: 'fantastic-four-first-steps', name: 'Fantastic Four: First Steps universe' },
  { id: 'defenders', name: 'Defenders Saga' },
  { id: 'agents-of-shield', name: 'Agents of S.H.I.E.L.D.' },
  { id: 'other-tv', name: 'Other Marvel Television universes' },
  { id: 'blade', name: 'Blade Universe' },
  { id: 'ghost-rider', name: 'Ghost Rider Universe' },
  { id: 'other-legacy', name: 'Other legacy Marvel films' },
  { id: 'animated', name: 'Marvel animated universes' },
  { id: 'anime', name: 'Marvel anime' },
];
