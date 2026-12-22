import type { V16Reference } from '../../scripts/v16-private-display.ts';
import type { IranReference } from '../../scripts/iran-packshot-review.ts';

// Review-only photo bytes must not enter a regular production build.
const reviewMode = import.meta.env?.VITE_MANO_CATALOG_REVIEW === 'true';
export const approvedFiles = reviewMode ? import.meta.glob<string>('../data/catalog-review/photos/*/*.webp', { eager: true, query: '?url', import: 'default' }) : {};
export const candidateFiles = reviewMode ? import.meta.glob<string>('../data/catalog-review/candidate-photos/*/*.webp', { eager: true, query: '?url', import: 'default' }) : {};
export const familyApprovedFiles = reviewMode ? import.meta.glob<string>('../data/catalog-review/family-photos/*/*.webp', { eager: true, query: '?url', import: 'default' }) : {};
export const familyFiles = reviewMode ? import.meta.glob<string>('../data/catalog-review/family-candidate-photos/*/*.webp', { eager: true, query: '?url', import: 'default' }) : {};
export const familyReferenceFiles = reviewMode ? import.meta.glob<string>('../data/catalog-review/family-reference-photos/*/*.webp', { eager: true, query: '?url', import: 'default' }) : {};
export const preservedManifests = reviewMode ? import.meta.glob<unknown>([
  '../../docs/review/packshots/*/manifest.json',
  '!../../docs/review/packshots/20261212-iranprivate/manifest.json',
  '!../../docs/review/packshots/20261212-accepted-iran/manifest.json',
  '!../../docs/review/packshots/20261212-v16display/manifest.json',
], { eager: true, import: 'default' }) : {};
export const preservedFiles = reviewMode ? import.meta.glob<string>('../../docs/review/packshots/*/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' }) : {};

// Never let this overlay fall through to the legacy representative-photo logic.
declare const __MANO_IRAN_PACKSHOTS__: readonly IranReference[];
export const iranPackshots = reviewMode ? __MANO_IRAN_PACKSHOTS__.flatMap(r => {
  const src = preservedFiles['../../docs/review/packshots/' + r.folder + '/' + r.file];
  return src ? [{ r, src }] : [];
}) : [];

declare const __MANO_V16_DISPLAY__: readonly V16Reference[];
export const v16Packshots = reviewMode ? __MANO_V16_DISPLAY__.flatMap(r => {
  const src=preservedFiles['../../docs/review/packshots/20261212-v16display/'+r.file];
  return src?[{r,src}]:[];
}) : [];
