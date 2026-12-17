import { useState } from 'react';

/** Required TMDB notice. The logo shows once public/attribution/tmdb-logo.svg exists (see README there). */
export function TmdbAttribution() {
  const [hasLogo, setHasLogo] = useState(true);
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-mute">
      {hasLogo && <img src="/attribution/tmdb-logo.svg" alt="TMDB" width={92} height={12} className="h-3 w-auto" onError={() => setHasLogo(false)} />}
      <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
    </div>
  );
}
