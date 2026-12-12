/**
 * Poster integration point. Marvel Nexus ships with NO third-party artwork.
 * To add posters legally, implement PosterProvider (for example, a serverless function that proxies
 * TMDB with your own key and shows TMDB's required attribution), set it below, and fill
 * ContentItem.posterRef with the provider's image path. Until then every title shows a typographic fallback.
 */
export interface PosterProvider {
  resolve(ref: string, size: 'small' | 'large'): string | null;
}

export const posterProvider: PosterProvider | null = null;

export function posterUrl(ref: string | null, size: 'small' | 'large' = 'small'): string | null {
  return ref && posterProvider ? posterProvider.resolve(ref, size) : null;
}
