import type { Article } from './models.ts';

/** Metadata for the article view. Unreviewed drafts must not be indexed. */
export function articleSeo(article: Article) {
  const description = article.subtitleFa.trim().replace(/\s+/g, ' ');
  return {
    title: `${article.titleFa} | مجله مانو کید`,
    description: description.length <= 160 ? description : description.slice(0, 157).replace(/\s+\S*$/, '') + '…',
    robots: article.reviewStatus === 'VERIFIED' ? null : 'noindex, follow',
  };
}
