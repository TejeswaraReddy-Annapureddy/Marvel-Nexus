import { CONNECTIONS, type ConnectionStatus } from '../data/connections';
import { universeName } from './ui';

const SHORT: Record<string, string> = {
  mcu: 'Main MCU', 'wolverine-deadpool': 'Deadpool & Wolverine', 'fox-xmen': 'Fox X-Men', 'raimi-spider-man': 'Raimi Spider-Man',
  'amazing-spider-man': 'Amazing Spider-Man', 'sony-spider-man': 'Sony Spider-Man', defenders: 'Defenders',
  'agents-of-shield': 'Agents of S.H.I.E.L.D.', 'fantastic-four-first-steps': 'Fantastic Four: First Steps',
};
const STATUS_TEXT: Record<ConnectionStatus, string> = { confirmed: 'Confirmed on screen', disputed: 'Disputed', speculative: 'Not established' };
const W = 640;
const H = 420;

export function ConnectionMap() {
  const ids = [...new Set(CONNECTIONS.flatMap((c) => [c.a, c.b]))];
  const outer = ids.filter((i) => i !== 'mcu');
  const pos = new Map<string, { x: number; y: number }>([['mcu', { x: W / 2, y: H / 2 }]]);
  outer.forEach((id, i) => {
    const a = (i / outer.length) * Math.PI * 2 - Math.PI / 2;
    pos.set(id, { x: W / 2 + Math.cos(a) * 250, y: H / 2 + Math.sin(a) * 160 });
  });
  const stroke = (s: ConnectionStatus) => (s === 'confirmed' ? 'rgb(var(--nx-crimson))' : 'rgb(var(--nx-mute))');
  const dash = (s: ConnectionStatus) => (s === 'confirmed' ? undefined : s === 'disputed' ? '8 5' : '2 5');

  return (
    <div>
      <div className="overflow-x-auto rounded-lg border border-edge bg-panel p-2 text-ink">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Map of confirmed, disputed and unestablished connections between Marvel universes. The same information is listed below." className="mx-auto min-w-[520px]">
          {CONNECTIONS.map((c) => {
            const a = pos.get(c.a)!;
            const b = pos.get(c.b)!;
            return <line key={c.a + c.b} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={stroke(c.status)} strokeWidth={2} strokeDasharray={dash(c.status)} />;
          })}
          {ids.map((id) => {
            const p = pos.get(id)!;
            return (
              <g key={id}>
                <rect x={p.x - 70} y={p.y - 15} width={140} height={30} rx={15} fill="rgb(var(--nx-raised))" stroke="rgb(var(--nx-edge))" />
                <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize={11} fill="currentColor">{SHORT[id] ?? universeName(id)}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <ul className="mt-3 space-y-2 text-sm">
        {CONNECTIONS.map((c) => (
          <li key={c.a + c.b}>
            <span className="font-semibold">{SHORT[c.a] ?? c.a} and {SHORT[c.b] ?? c.b}</span>{' '}
            <span className="rounded border border-edge px-1.5 py-0.5 text-xs">{STATUS_TEXT[c.status]}</span>
            <span className="block text-mute">{c.evidence}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-mute">Solid line: shown on screen. Dashed: disputed. Dotted: no link established. Only released material is used.</p>
    </div>
  );
}
