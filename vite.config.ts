import { orbitShelfPhotos } from './scripts/orbit-shelf.ts';
import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readV16Display } from './scripts/v16-private-display.ts';
import { readIranReferences } from './scripts/iran-packshot-review.ts';
import { assertPublicBuildEnv } from './scripts/public-build-env.ts';
import { compactDisplayRegistry } from './scripts/compact-display-registry.ts';

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  assertPublicBuildEnv(env);
  const review = env.VITE_MANO_CATALOG_REVIEW === 'true';
  return ({
  define: {
    __MANO_SHELF__: JSON.stringify(orbitShelfPhotos()),
    __MANO_IRAN_PACKSHOTS__: JSON.stringify(review ? readIranReferences(process.cwd()) : []),
    __MANO_V16_DISPLAY__: JSON.stringify(review ? readV16Display(process.cwd()) : []),
  },
  plugins: [{
    name: 'responsive-packshots',
    apply: 'build',
    async writeBundle(options) {
      if (options.dir) {
        const { buildPackshotSizes } = await import('./scripts/build-packshot-sizes.mjs');
        await buildPackshotSizes(options.dir);
      }
    },
  }, {
    name: 'exclude-review-photo-assets',
    enforce: 'pre',
    resolveId(source) {
      if (!review && source.includes('reviewPhotoAssets')) return '\0mano-empty-review-photo-assets';
    },
    load(id) {
      const emptyReviewModule = 'export const approvedFiles = {}, candidateFiles = {}, familyApprovedFiles = {}, familyFiles = {}, familyReferenceFiles = {}, preservedManifests = {}, preservedFiles = {}, iranPackshots = [], v16Packshots = [];';
      if (!review && (id === '\0mano-empty-review-photo-assets' || id.includes('reviewPhotoAssets.ts'))) {
        return emptyReviewModule;
      }
    },
  }, {
    name: 'compact-normalized-display-registry',
    enforce: 'pre',
    transform(code, id) {
      if (id.replaceAll('\\', '/').endsWith('/src/data/catalog-review/normalized-display-photos.json')) {
        return { code: JSON.stringify(compactDisplayRegistry(JSON.parse(code))), map: null };
      }
    },
  }, react(), tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        app: fileURLToPath(new URL('./index.html', import.meta.url)),
        preview: fileURLToPath(new URL('./preview/index.html', import.meta.url)),
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    hmr: false,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
  },
});
});
