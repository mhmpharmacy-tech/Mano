// Bundled only in explicit review builds; regular builds resolve this module to empty maps.
export const candidateFiles = (() => { try { return import.meta.glob<string>('../data/catalog-review/candidate-photos/*/*.webp', { eager: true, query: '?url', import: 'default' }); } catch { return {} as Record<string,string>; } })();
export const familyApprovedFiles = (() => { try { return import.meta.glob<string>('../data/catalog-review/family-photos/*/*.webp', { eager: true, query: '?url', import: 'default' }); } catch { return {} as Record<string,string>; } })();
export const familyFiles = (() => { try { return import.meta.glob<string>('../data/catalog-review/family-candidate-photos/*/*.webp', { eager: true, query: '?url', import: 'default' }); } catch { return {} as Record<string,string>; } })();

export const familyReferenceFiles = (() => { try { return import.meta.glob<string>('../data/catalog-review/family-reference-photos/*/*.webp', { eager: true, query: '?url', import: 'default' }); } catch { return {} as Record<string,string>; } })();
