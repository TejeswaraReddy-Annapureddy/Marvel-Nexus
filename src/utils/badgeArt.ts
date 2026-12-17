// Original engraved emblems in a 100-unit die. Only constant geometry goes into SVG.
const symbols: Record<string, [string,string]> = {
  first: ['#ff735f','M33 65 49 31 53 48 69 52Z M43 60 29 73 M57 32 64 25'],
  ten: ['#4ee6cb','M50 24 56 44 76 50 56 56 50 76 44 56 24 50 44 44Z M32 32 36 36 M64 64 68 68'],
  fifty: ['#ffb63b','M28 39 40 48 50 30 60 48 72 39 66 62H34Z M37 69H63'],
  'phase-1': ['#ff6752','M31 64H69 M36 57Q26 41 50 26Q44 41 60 36Q73 52 60 57 M50 61V48'],
  'phase-2': ['#88d6ff','M30 63 43 32 50 48 57 32 70 63 50 53Z M41 68H59'],
  'phase-3': ['#ca9aff','M50 25 73 64H27Z M50 68V50L38 42 M50 50 62 42'],
  'phase-4': ['#66e3ae','M50 25 75 50 50 75 25 50Z M41 41H59V59H41Z'],
  'phase-5': ['#ff94b9','M50 26 73 44 64 70H36L27 44Z M27 44 50 57 73 44 M50 57V26'],
  'phase-6': ['#f3c769','M50 25 71 38V62L50 75 29 62V38Z M29 38 50 50 71 38 M50 50V75 M40 32 60 44'],
  infinity: ['#efa4ff','M50 50C18 10 18 90 50 50S82 90 50 50Z M46 30H54 M46 70H54'],
  mutants: ['#ffcf4f','M36 27C36 47 64 53 64 73 M64 27C64 47 36 53 36 73 M39 34H61 M39 66H61 M44 42H56 M44 58H56'],
  web: ['#ff516e','M50 25V75 M28 37 72 63 M28 63 72 37 M50 33Q50 43 65 42Q57 50 65 58Q50 57 50 67Q50 57 35 58Q43 50 35 42Q50 43 50 33Z'],
  tva: ['#ff9646','M32 29H68 M32 71H68 M36 30C36 54 64 46 64 70 M64 30C64 54 36 46 36 70 M44 37H56 M46 63H54'],
  defenders: ['#72c8ef','M28 66H72 M32 59V45H44V59 M44 45V34H57V59 M57 40H68V59 M50 34V26 M50 43V47'],
  'secret-wars': ['#89a4ff','M40 28Q10 51 41 70L48 56 40 50 55 31 M60 30Q89 50 59 72L51 66 64 48 57 42'],
  all: ['#92ee95','M27 40 50 28 73 40 50 52Z M27 50 50 62 73 50 M27 60 50 72 73 60'],
  watcher: ['#ffe39b','M23 50Q50 19 77 50Q50 81 23 50Z M40 50A10 10 0 1 0 60 50A10 10 0 1 0 40 50 M50 25V29 M50 71V75'],
};

export function badgeArt(id: string, earned: boolean) {
  const [hue,path] = symbols[id]!;
  const color = earned ? hue : '#8995a8';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 100 100">
    <defs><linearGradient id="foil" x2=".4" y2="1"><stop stop-color="white"/><stop offset=".4" stop-color="${color}"/><stop offset=".7" stop-color="#495063"/><stop offset="1" stop-color="${color}"/></linearGradient></defs>
    <path fill="url(#foil)" d="M50 1 81 12 98 39 92 70 70 92 50 99 30 92 8 70 2 39 19 12Z"/>
    <circle cx="50" cy="50" r="44" fill="#101321" stroke="#090a11"/>
    <circle cx="50" cy="50" r="40" fill="${color}" fill-opacity="${earned ? .18 : .04}" stroke="${color}" stroke-width="4" stroke-dasharray="1 4.0265"/>
    <circle cx="50" cy="50" r="35" fill="none" stroke="${color}" stroke-width=".8"/>
    <path d="${path}" fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.4"/>
    <path fill="${color}" d="M45 10 50 6 55 10 50 14Z M45 90 50 86 55 90 50 94Z"/>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export async function badgeFile(id: string, title: string) {
  const medal = new Image();
  medal.src = badgeArt(id,true);
  await medal.decode();
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0a0c14';
  ctx.fillRect(0,0,1080,1080);
  ctx.strokeStyle = '#444859';
  ctx.strokeRect(44,44,992,992);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff4860';
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText('MARVEL NEXUS',540,165);
  ctx.drawImage(medal,284,232,512,512);
  ctx.fillStyle = 'white';
  ctx.font = 'bold 76px sans-serif';
  ctx.fillText(title,540,860,930);
  ctx.font = '32px sans-serif';
  ctx.fillStyle = '#c6ccdc';
  ctx.fillText('ACHIEVEMENT UNLOCKED',540,940);
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve,'image/png'));
  if (!blob) throw Error('Image unavailable');
  return new File([blob], 'marvel-nexus-'+id+'.png', {type:'image/png'});
}
