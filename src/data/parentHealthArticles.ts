import type { Article } from '../domain/models.ts';

// Approved articles live in ARTICLES_CATALOG. Keep future drafts out of the public bundle.
export const PARENT_HEALTH_ARTICLES: Article[] = [];
