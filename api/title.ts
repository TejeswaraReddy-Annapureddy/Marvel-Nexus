import { handleDetail } from './_lib/tmdb.js';

/** GET /api/title?id=<content id> : the same metadata plus top-billed cast. */
export function GET(request: Request): Promise<Response> {
  return handleDetail(request, { token: process.env.TMDB_READ_ACCESS_TOKEN });
}
