// Review-only photo bytes must not enter a regular production build.
const reviewMode = import.meta.env?.VITE_MANO_CATALOG_REVIEW === 'true';
export const approvedFiles = reviewMode ? import.meta.glob<string>('../data/catalog-review/photos/*/*.webp', { eager: true, query: '?url', import: 'default' }) : {};
export const candidateFiles = reviewMode ? import.meta.glob<string>('../data/catalog-review/candidate-photos/*/*.webp', { eager: true, query: '?url', import: 'default' }) : {};
export const familyApprovedFiles = reviewMode ? import.meta.glob<string>('../data/catalog-review/family-photos/*/*.webp', { eager: true, query: '?url', import: 'default' }) : {};
export const familyFiles = reviewMode ? import.meta.glob<string>('../data/catalog-review/family-candidate-photos/*/*.webp', { eager: true, query: '?url', import: 'default' }) : {};
export const familyReferenceFiles = reviewMode ? import.meta.glob<string>('../data/catalog-review/family-reference-photos/*/*.webp', { eager: true, query: '?url', import: 'default' }) : {};
export const preservedManifests = reviewMode ? import.meta.glob<unknown>('../../docs/review/packshots/*/manifest.json', { eager: true, import: 'default' }) : {};
export const preservedFiles = reviewMode ? import.meta.glob<string>('../../docs/review/packshots/*/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' }) : {};
