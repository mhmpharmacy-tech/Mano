import type { Article } from './models.ts';

/** Only reviewed material is eligible for the editorial spotlight. */
export function selectMagazineSpotlight(articles: readonly Article[]): Article | undefined {
  return articles.find(article => article.reviewStatus === 'VERIFIED');
}
