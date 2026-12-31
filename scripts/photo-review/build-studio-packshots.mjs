#!/usr/bin/env node
/**
 * Deterministic studio packshot standardizer for MANO Kid.
 *
 * Keeps all canonical source photographs and SHA-256 audit hashes untouched, and
 * emits uniform 800x800 pure-white (#FFFFFF) studio WebP derivatives with balanced
 * padding and deterministic sharpness recovery (zero generative text alteration).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const PUBLIC_IMAGES = path.join(ROOT, 'public', 'assets', 'images');
const STUDIO_ROOT = path.join(PUBLIC_IMAGES, 'studio-packshots');
const MANIFEST_PATH = path.join(ROOT, 'src', 'data', 'catalog-review', 'studio-packshots-manifest.json');

const PIPELINE_VERSION = 1;
const CANVAS_SIZE = 800;
const INNER_BOX = 704; // 88% visual fill (~6% uniform breathing margin around product edges)
const IMAGE_EXTENSIONS = new Set(['.webp', '.jpg', '.jpeg', '.png']);
const FORCE = process.argv.includes('--force');

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function collectSources() {
  const sources = [];

  const addDir = (dirPath, group, webPrefix) => {
    if (!fs.existsSync(dirPath)) return;
    for (const name of fs.readdirSync(dirPath).sort()) {
      const ext = path.extname(name).toLowerCase();
      if (!IMAGE_EXTENSIONS.has(ext)) continue;
      const fullPath = path.join(dirPath, name);
      if (!fs.statSync(fullPath).isFile()) continue;
      sources.push({
        group,
        webPath: `${webPrefix}/${name}`,
        fullPath,
      });
    }
  };

  addDir(path.join(PUBLIC_IMAGES, 'published-products'), 'published', '/assets/images/published-products');
  addDir(path.join(PUBLIC_IMAGES, 'family-representatives'), 'representatives', '/assets/images/family-representatives');
  addDir(path.join(PUBLIC_IMAGES, 'products'), 'products', '/assets/images/products');
  addDir(path.join(PUBLIC_IMAGES, 'related-form-references'), 'references', '/assets/images/related-form-references');
  addDir(path.join(PUBLIC_IMAGES, 'recall-identification'), 'references', '/assets/images/recall-identification');

  // Product/hygiene/medication studio assets in root public/assets/images/
  const rootCatalogMatch = /^(?:img_med_|img_prod_|img_hyg_|img_supp_(?:vit_d3|iron|zinc_multi|probiotic|omega3)\.)/;
  for (const name of fs.readdirSync(PUBLIC_IMAGES).sort()) {
    if (!rootCatalogMatch.test(name)) continue;
    const ext = path.extname(name).toLowerCase();
    if (!IMAGE_EXTENSIONS.has(ext)) continue;
    const fullPath = path.join(PUBLIC_IMAGES, name);
    if (!fs.statSync(fullPath).isFile()) continue;
    sources.push({
      group: 'catalog',
      webPath: `/assets/images/${name}`,
      fullPath,
    });
  }

  return sources;
}

async function identifyDimensions(filePath) {
  const { stdout } = await execFileAsync('identify', ['-format', '%w %h', `${filePath}[0]`]);
  const [wStr, hStr] = stdout.trim().split(/\s+/);
  return { width: Number.parseInt(wStr, 10), height: Number.parseInt(hStr, 10) };
}

async function convertToStudioWebp(srcPath, destPath, srcWidth, srcHeight, useTrim = true) {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  const upscaled = Math.max(srcWidth, srcHeight) < INNER_BOX;
  const unsharp = upscaled ? '0x0.75+0.55+0.02' : '0x0.5+0.25+0.02';

  const args = [
    `${srcPath}[0]`,
    '-auto-orient',
    '-colorspace',
    'sRGB',
    '-background',
    '#FFFFFF',
    '-alpha',
    'remove',
    '-alpha',
    'off',
  ];

  if (useTrim) {
    args.push('-bordercolor', '#FFFFFF', '-border', '2x2', '-fuzz', '3%', '-trim', '+repage');
  }

  args.push(
    '-filter',
    'Lanczos',
    '-resize',
    `${INNER_BOX}x${INNER_BOX}`,
    '-unsharp',
    unsharp,
    '-gravity',
    'center',
    '-background',
    '#FFFFFF',
    '-extent',
    `${CANVAS_SIZE}x${CANVAS_SIZE}`,
    '-strip',
    '-quality',
    '90',
    '-define',
    'webp:method=6',
    '-define',
    'webp:auto-filter=true',
    destPath,
  );

  await execFileAsync('convert', args);
}

async function main() {
  let existingManifest = null;
  if (!FORCE && fs.existsSync(MANIFEST_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
      if (parsed?.pipelineVersion === PIPELINE_VERSION && parsed?.canvasSize === CANVAS_SIZE) {
        existingManifest = parsed;
      }
    } catch {
      existingManifest = null;
    }
  }

  const allSources = collectSources();
  const bySourcePath = {};
  const bySourceSha256 = {};
  const uniqueTasks = new Map();

  for (const src of allSources) {
    const sourceSha256 = sha256File(src.fullPath);
    if (!uniqueTasks.has(sourceSha256)) {
      uniqueTasks.set(sourceSha256, {
        group: src.group,
        sourceSha256,
        representativeSourcePath: src.fullPath,
        sourceWebPaths: [],
      });
    }
    uniqueTasks.get(sourceSha256).sourceWebPaths.push(src.webPath);
  }

  const taskList = [...uniqueTasks.values()];
  const concurrency = Math.max(2, Math.min(6, os.cpus().length || 4));
  let cursor = 0;
  let generatedCount = 0;
  let reusedCount = 0;
  let upscaledCount = 0;

  async function worker() {
    while (cursor < taskList.length) {
      const index = cursor++;
      const task = taskList[index];
      const studioWebPath = `/assets/images/studio-packshots/${task.group}/${task.sourceSha256}.webp`;
      const studioDiskPath = path.join(ROOT, 'public', studioWebPath.replace(/^\/+/, ''));

      const prev = existingManifest?.bySourceSha256?.[task.sourceSha256];
      if (
        !FORCE &&
        prev &&
        prev.studioPath === studioWebPath &&
        fs.existsSync(studioDiskPath) &&
        sha256File(studioDiskPath) === prev.studioSha256
      ) {
        bySourceSha256[task.sourceSha256] = prev;
        for (const wp of task.sourceWebPaths) {
          bySourcePath[wp] = { sourcePath: wp, ...prev };
        }
        if (prev.upscaled) upscaledCount++;
        reusedCount++;
        continue;
      }

      const { width: srcW, height: srcH } = await identifyDimensions(task.representativeSourcePath);
      const upscaled = Math.max(srcW, srcH) < INNER_BOX;
      if (upscaled) upscaledCount++;

      try {
        await convertToStudioWebp(task.representativeSourcePath, studioDiskPath, srcW, srcH, true);
      } catch {
        // Safe fallback if a solid frame trims to zero pixels.
        await convertToStudioWebp(task.representativeSourcePath, studioDiskPath, srcW, srcH, false);
      }

      const outDim = await identifyDimensions(studioDiskPath);
      if (outDim.width !== CANVAS_SIZE || outDim.height !== CANVAS_SIZE) {
        await convertToStudioWebp(task.representativeSourcePath, studioDiskPath, srcW, srcH, false);
      }

      const studioSha256 = sha256File(studioDiskPath);
      const bytes = fs.statSync(studioDiskPath).size;
      const entry = {
        sourceSha256: task.sourceSha256,
        studioPath: studioWebPath,
        studioSha256,
        width: CANVAS_SIZE,
        height: CANVAS_SIZE,
        sourceWidth: srcW,
        sourceHeight: srcH,
        upscaled,
        bytes,
      };
      bySourceSha256[task.sourceSha256] = entry;
      for (const wp of task.sourceWebPaths) {
        bySourcePath[wp] = { sourcePath: wp, ...entry };
      }
      generatedCount++;
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  // Remove any orphaned studio files not referenced by current canonical sources
  const expectedFiles = new Set(Object.values(bySourceSha256).map((e) => e.studioPath));
  if (fs.existsSync(STUDIO_ROOT)) {
    for (const groupDir of fs.readdirSync(STUDIO_ROOT)) {
      const groupFull = path.join(STUDIO_ROOT, groupDir);
      if (!fs.statSync(groupFull).isDirectory()) continue;
      for (const fileName of fs.readdirSync(groupFull)) {
        const webP = `/assets/images/studio-packshots/${groupDir}/${fileName}`;
        if (!expectedFiles.has(webP)) {
          fs.rmSync(path.join(groupFull, fileName), { force: true });
        }
      }
    }
  }

  // Deterministic sorted serialization
  const sortedByPath = Object.fromEntries(
    Object.keys(bySourcePath)
      .sort()
      .map((k) => [k, bySourcePath[k]]),
  );
  const sortedBySha = Object.fromEntries(
    Object.keys(bySourceSha256)
      .sort()
      .map((k) => [k, bySourceSha256[k]]),
  );

  const manifest = {
    schemaVersion: 1,
    pipelineVersion: PIPELINE_VERSION,
    canvasSize: CANVAS_SIZE,
    innerContentBox: INNER_BOX,
    backgroundHex: '#FFFFFF',
    format: 'webp',
    totalSourcePaths: Object.keys(sortedByPath).length,
    totalUniqueStudioAssets: Object.keys(sortedBySha).length,
    upscaledAssets: upscaledCount,
    bySourcePath: sortedByPath,
    bySourceSha256: sortedBySha,
  };

  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  console.log(
    `Studio packshots ready: ${manifest.totalUniqueStudioAssets} unique 800x800 WebP assets ` +
      `(${generatedCount} built, ${reusedCount} verified cached, ${upscaledCount} crisp-upscaled) -> ${manifest.totalSourcePaths} web paths.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
