import type { PlanResult } from '../types/planner';
import { formatMinutes } from './time';

export function planToText(plan: PlanResult, title: string, detailed = true): string {
  const lines: string[] = [
    `${title} (Marvel Nexus)`,
    `Time: ${formatMinutes(plan.scheduledMinutes)} of ${formatMinutes(plan.budgetMinutes)}, ${plan.days.length} day(s)`,
    ...(plan.schedule ? [(plan.schedule.mode==='whole'?'Flexible target':'Strict limit')+' of '+formatMinutes(plan.schedule.minutes)+' per day for '+plan.schedule.days+' day(s)'] : []),
    plan.coverage.essentialCovered+' of '+plan.coverage.essentialTotal+' essential titles covered',
    ...(plan.approximateIds.length ? ['Some runtimes are estimates.'] : []),
    '',
  ];
  for (const d of plan.days) {
    lines.push(`Day ${d.day} (${formatMinutes(d.minutes)})`);
    for (const e of d.entries) {
      const ep = e.episode ? ` ep ${e.episode}` : '';
      const part = e.part ? ` part ${e.part.index}/${e.part.of}` : '';
      lines.push(`- [ ] ${e.title}${ep}${part} (${formatMinutes(e.minutes)})`);
    }
    lines.push('');
  }
  if (plan.schedule && plan.days.length && plan.schedule.days > plan.days.length) {
    lines.push('Rest after day '+plan.days.length+' through day '+plan.schedule.days+'.');
  }
  if (detailed && plan.skipped.length) {
    lines.push('Skipped:');
    for (const s of plan.skipped) lines.push(`- ${s.title}: ${s.detail}`);
    lines.push('');
  }
  lines.push('Unofficial fan-made plan. Not affiliated with Marvel or Disney.');
  return lines.join('\n');
}

/** Splits text into messages shorter than 1,000 characters, preferring line breaks. Adds "(i/n)" when split. */
export function splitForMessages(text: string, limit = 999): string[] {
  const reserve = 10; // room for "(10/10) "
  const max = limit - reserve;
  const chunks: string[] = [];
  let cur = '';
  const flush = () => {
    if (cur.trim()) chunks.push(cur.replace(/\s+$/, ''));
    cur = '';
  };
  for (const rawLine of text.split('\n')) {
    let line = rawLine;
    while (line.length > max) {
      flush();
      chunks.push(line.slice(0, max));
      line = line.slice(max);
    }
    if (cur.length + line.length + 1 > max) flush();
    cur += line + '\n';
  }
  flush();
  return chunks.length <= 1 ? chunks : chunks.map((c, i) => `(${i + 1}/${chunks.length}) ${c}`);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/** Uses the Web Share API when available. Returns false if unsupported so the caller can fall back to copying. */
export async function shareText(title: string, text: string): Promise<boolean | null> {
  if (typeof navigator.share !== 'function') return false;
  try {
    await navigator.share({ title, text });
    return true;
  } catch (error) {
    return error instanceof Error && error.name === 'AbortError' ? null : false;
  }
}
