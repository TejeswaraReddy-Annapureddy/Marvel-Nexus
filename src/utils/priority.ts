import { priorityFromScore } from '../algorithms/planner';
import { getRoadmap } from '../data/roadmaps';
import type { ContentItem } from '../types/content';

export function eventScore(item: ContentItem, event: string) {
  return item.id === getRoadmap(event)?.targetItemId ? 0 : item.relevance[event]?.score ?? 0;
}

export function eventPriority(item: ContentItem, event: string) {
  const score = eventScore(item,event);
  return score > 0 ? priorityFromScore(score) : 'none';
}
