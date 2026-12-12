import type { ContentItem } from '../types/content';

export type PresetId = 'new' | 'infinity' | 'mcu' | 'mcu-no-xmen' | 'custom';

export const PRESETS: Array<{ id: PresetId; label: string; description: string }> = [
  { id: 'new', label: 'Completely new to Marvel', description: 'Assumes you have seen nothing and ignores your Library history.' },
  { id: 'infinity', label: 'Watched the Infinity Saga', description: 'Counts all Phase One to Three films as seen.' },
  { id: 'mcu', label: 'Watched the entire MCU', description: 'Counts every released MCU film and series as seen. Fox X-Men and other studios are not counted.' },
  { id: 'mcu-no-xmen', label: 'Watched MCU but not X-Men', description: 'Same as the entire MCU, except Deadpool & Wolverine, which leans on the Fox X-Men films.' },
  { id: 'custom', label: 'Custom viewing history', description: 'Uses only the titles you marked as watched in the Library.' },
];

/** Ids a preset assumes are watched. Library history is merged by the caller (except for 'new'). */
export function presetWatched(id: PresetId, catalog: readonly ContentItem[]): string[] {
  const released = catalog.filter((i) => i.releaseStatus === 'released');
  switch (id) {
    case 'infinity':
      return released.filter((i) => i.sagaId === 'infinity-saga').map((i) => i.id);
    case 'mcu':
      return released.filter((i) => i.phaseId !== null).map((i) => i.id);
    case 'mcu-no-xmen':
      return released.filter((i) => i.phaseId !== null && i.id !== 'deadpool-and-wolverine-2024').map((i) => i.id);
    default:
      return [];
  }
}
