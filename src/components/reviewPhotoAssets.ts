// Bundled only in explicit review builds; regular builds resolve this module to empty maps.
export const candidateFiles = (() => { try { return import.meta.glob<string>('../data/catalog-review/candidate-photos/*/*.webp', { eager: true, query: '?url', import: 'default' }); } catch { return {} as Record<string,string>; } })();
export const familyApprovedFiles = (() => { try { return import.meta.glob<string>('../data/catalog-review/family-photos/*/*.webp', { eager: true, query: '?url', import: 'default' }); } catch { return {} as Record<string,string>; } })();
export const familyFiles = (() => { try { return import.meta.glob<string>('../data/catalog-review/family-candidate-photos/*/*.webp', { eager: true, query: '?url', import: 'default' }); } catch { return {} as Record<string,string>; } })();

export const familyReferenceFiles = (() => { try { return import.meta.glob<string>('../data/catalog-review/family-reference-photos/*/*.webp', { eager: true, query: '?url', import: 'default' }); } catch { return {} as Record<string,string>; } })();

export const preservedManifests = import.meta.glob<unknown>('../../docs/review/packshots/*/manifest.json', { eager: true, import: 'default' });
export const preservedFiles = import.meta.glob<string>('../../docs/review/packshots/*/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' });
