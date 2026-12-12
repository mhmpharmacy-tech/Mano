import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readIranReferences } from './scripts/iran-packshot-review.ts';
import { assertPublicBuildEnv } from './scripts/public-build-env.ts';

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  assertPublicBuildEnv(env);
  const review = env.VITE_MANO_CATALOG_REVIEW === 'true';
  return ({
  define: {
    __MANO_IRAN_PACKSHOTS__: JSON.stringify(review ? readIranReferences(process.cwd()) : []),
  },
  plugins: [{
    name: 'exclude-review-photo-assets',
    enforce: 'pre',
    resolveId(source) {
      if (!review && source.includes('reviewPhotoAssets')) return '\0mano-empty-review-photo-assets';
    },
    load(id) {
      const emptyReviewModule = 'export const approvedFiles = {}, candidateFiles = {}, familyApprovedFiles = {}, familyFiles = {}, familyReferenceFiles = {}, preservedManifests = {}, preservedFiles = {}, iranPackshots = [];';
      if (!review && (id === '\0mano-empty-review-photo-assets' || id.includes('reviewPhotoAssets.ts'))) {
        return emptyReviewModule;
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
