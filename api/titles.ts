import { handleChunk } from './_lib/tmdb.js';

/** GET /api/titles?chunk=N : posters, backdrops, synopses, dates and runtimes for a fixed group of titles. */
export function GET(request: Request): Promise<Response> {
  return handleChunk(request, { token: process.env.TMDB_READ_ACCESS_TOKEN });
}
