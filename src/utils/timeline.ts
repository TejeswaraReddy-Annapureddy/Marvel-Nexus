import type { ContentItem } from '../types/content';

export type Scope = 'Main MCU' | 'Movies only' | 'Complete MCU';

export function timelineItems(items: readonly ContentItem[], scope: Scope) {
  return items.filter(item => item.phaseId !== null && (
    scope === 'Complete MCU' ||
    (scope === 'Movies only' ? item.contentType === 'movie'
      : item.contentType !== 'short' && item.seriesId !== 'i-am-groot')
  ));
}
