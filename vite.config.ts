import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { assertPublicBuildEnv } from './scripts/public-build-env.ts';

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  assertPublicBuildEnv(env);
  return ({
  plugins: [{
    name: 'exclude-review-photo-assets',
    enforce: 'pre',
    resolveId(source) {
      const review = env.VITE_MANO_CATALOG_REVIEW === 'true';
      if (!review && source.includes('reviewPhotoAssets')) return '\\0mano-empty-review-photo-assets';
    },
    load(id) {
      if (id === '\\0mano-empty-review-photo-assets') return 'export const candidateFiles = {}, familyApprovedFiles = {}, familyFiles = {}, familyReferenceFiles = {}, preservedManifests = {}, preservedFiles = {};';
    },
    transform(_code, id) {
      const review = env.VITE_MANO_CATALOG_REVIEW === 'true';
      if (!review && id.replaceAll('\\\\', '/').endsWith('/src/components/reviewPhotoAssets.ts')) {
        return { code: 'export const candidateFiles = {}, familyApprovedFiles = {}, familyFiles = {}, familyReferenceFiles = {}, preservedManifests = {}, preservedFiles = {};', map: null };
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
