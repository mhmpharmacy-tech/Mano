import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateCentralAssetRegistry } from './validate-asset-registry.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..');

export const TARGET_PACKSHOTS = {
  biogaia: {
    productId: 'biogaia-protectis-baby',
    webBaseName: 'biogaia-protectis-baby',
    androidDrawableBaseName: 'pack_biogaia_protectis_baby',
  },
  bebelac3: {
    productId: 'bebelac-3',
    webBaseName: 'bebelac-3',
    androidDrawableBaseName: 'pack_bebelac_3',
  },
  supramil2: {
    productId: 'supramil-2',
    webBaseName: 'supramil-2',
    androidDrawableBaseName: 'pack_supramil_2',
  },
};

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const MIN_IMAGE_BYTES = 32;

/**
 * Inspects binary magic bytes to identify genuine WebP, JPEG, or PNG images.
 * Returns normalized extension ('webp' | 'jpg' | 'png') or null if invalid.
 */
export function detectImageFormat(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < MIN_IMAGE_BYTES || buffer.length > MAX_IMAGE_BYTES) {
    return null;
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }
  return null;
}

function assertLocalFilePath(flagKey, filePath) {
  if (!filePath || typeof filePath !== 'string') {
    throw new Error(`${flagKey}: missing local file path.`);
  }
  const trimmed = filePath.trim();
  if (/^(https?:|data:|ftp:)/i.test(trimmed)) {
    throw new Error(`${flagKey}: external URLs or data URIs are forbidden; supply a verified local file.`);
  }
  const resolved = path.resolve(trimmed);
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    throw new Error(`${flagKey}: local image file not found at ${resolved}`);
  }
  return resolved;
}

/**
 * Installs one or more owner-verified real product packaging photos synchronously across
 * Web (public/assets/images/products/) and Android (app/src/main/res/drawable-nodpi/),
 * computes SHA-256 digests, updates central-asset-registry.json, and validates the registry.
 */
export function installVerifiedPackshots({
  rootDir = DEFAULT_ROOT,
  inputs = {},
  sourceNote = 'Owner-supplied verified original packaging photo installed via scripts/install-verified-packshots.mjs',
  reviewedDate = new Date().toISOString().slice(0, 10),
  dryRun = false,
} = {}) {
  const entries = Object.entries(inputs).filter(([, value]) => Boolean(value));
  if (entries.length === 0) {
    throw new Error(
      'No input files provided. Pass at least one of --biogaia=<file> --bebelac3=<file> --supramil2=<file>.'
    );
  }

  const registryPath = path.join(rootDir, 'src', 'data', 'catalog-review', 'central-asset-registry.json');
  const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
  if (registry.schemaVersion !== 1 || !Array.isArray(registry.assets)) {
    throw new Error('Invalid central-asset-registry.json structure.');
  }

  const existingHashes = new Map();
  for (const asset of registry.assets) {
    if (asset.displayAllowed && asset.sha256 && !asset.representativeMapping?.isRepresentative) {
      existingHashes.set(asset.sha256, asset.productId);
    }
  }

  const staged = [];
  const batchHashes = new Map();

  for (const [key, rawFilePath] of entries) {
    const spec = TARGET_PACKSHOTS[key];
    if (!spec) {
      throw new Error(`Unsupported product key "${key}". Allowed keys: ${Object.keys(TARGET_PACKSHOTS).join(', ')}`);
    }

    const assetRecord = registry.assets.find((item) => item.productId === spec.productId);
    if (!assetRecord) {
      throw new Error(`Product "${spec.productId}" not found in central-asset-registry.json.`);
    }

    const resolvedSource = assertLocalFilePath(key, rawFilePath);
    const bytes = fs.readFileSync(resolvedSource);
    const ext = detectImageFormat(bytes);
    if (!ext) {
      throw new Error(`${spec.productId}: unsupported or corrupt image bytes (must be valid WebP, JPEG, or PNG).`);
    }

    const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
    if (existingHashes.has(sha256) && existingHashes.get(sha256) !== spec.productId) {
      throw new Error(`${spec.productId}: duplicate image bytes already registered for ${existingHashes.get(sha256)}.`);
    }
    if (batchHashes.has(sha256)) {
      throw new Error(`${spec.productId}: duplicate image bytes shared with ${batchHashes.get(sha256)} in this batch.`);
    }
    batchHashes.set(sha256, spec.productId);

    const webPath = `/assets/images/products/${spec.webBaseName}.${ext}`;
    const androidAssetPath = `app/src/main/res/drawable-nodpi/${spec.androidDrawableBaseName}.${ext}`;

    staged.push({
      spec,
      assetRecord,
      bytes,
      ext,
      sha256,
      webPath,
      diskWebPath: path.join(rootDir, 'public', webPath.replace(/^\/+/, '')),
      androidAssetPath,
      diskAndroidPath: path.join(rootDir, androidAssetPath),
    });
  }

  if (!dryRun) {
    for (const item of staged) {
      fs.mkdirSync(path.dirname(item.diskWebPath), { recursive: true });
      fs.mkdirSync(path.dirname(item.diskAndroidPath), { recursive: true });
      fs.writeFileSync(item.diskWebPath, item.bytes);
      fs.writeFileSync(item.diskAndroidPath, item.bytes);

      item.assetRecord.webPath = item.webPath;
      item.assetRecord.androidAssetPath = item.androidAssetPath;
      item.assetRecord.sha256 = item.sha256;
      item.assetRecord.imageOrigin = 'original_packaging';
      item.assetRecord.confidenceTier = 'approved_original';
      item.assetRecord.sourceReference = `${sourceNote} (${reviewedDate})`;
      item.assetRecord.representativeMapping = {
        isRepresentative: false,
        sharedWithProductIds: [],
        therapeuticEquivalenceClaim: false,
        bioequivalenceClaim: false,
        disclosureFa: null,
      };
      item.assetRecord.reviewVersion = `${reviewedDate}.1`;
      item.assetRecord.reviewedAt = reviewedDate;
      item.assetRecord.displayAllowed = true;
    }

    registry.registryVersion = `${reviewedDate}.1`;
    fs.writeFileSync(registryPath, `${JSON.stringify(registry, null, 2)}\n`, 'utf8');
  }

  const validation = validateCentralAssetRegistry({ rootDir, registryPath });
  if (!dryRun && !validation.ok) {
    throw new Error(`Central asset registry validation failed:\n${validation.errors.join('\n')}`);
  }

  return {
    dryRun,
    installed: staged.map(({ spec, webPath, androidAssetPath, sha256, ext }) => ({
      productId: spec.productId,
      format: ext,
      webPath,
      androidAssetPath,
      sha256,
    })),
    validation,
  };
}

function parseCliArgs(argv) {
  const inputs = {};
  let dryRun = false;
  let sourceNote;
  for (const arg of argv) {
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg.startsWith('--biogaia=')) {
      inputs.biogaia = arg.slice('--biogaia='.length);
    } else if (arg.startsWith('--bebelac3=')) {
      inputs.bebelac3 = arg.slice('--bebelac3='.length);
    } else if (arg.startsWith('--supramil2=')) {
      inputs.supramil2 = arg.slice('--supramil2='.length);
    } else if (arg.startsWith('--source=')) {
      sourceNote = arg.slice('--source='.length);
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        [
          'Usage: node scripts/install-verified-packshots.mjs [options]',
          '  --biogaia=<local-file>    Real packaging photo for biogaia-protectis-baby (.webp/.jpg/.png)',
          '  --bebelac3=<local-file>   Real packaging photo for bebelac-3 (.webp/.jpg/.png)',
          '  --supramil2=<local-file>  Real packaging photo for supramil-2 (.webp/.jpg/.png)',
          '  --source=<note>           Optional audit provenance note',
          '  --dry-run                 Validate files and hashes without writing changes',
        ].join('\n')
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return { inputs, dryRun, sourceNote };
}

const isDirectRun = Boolean(process.argv[1]) && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  try {
    const { inputs, dryRun, sourceNote } = parseCliArgs(process.argv.slice(2));
    const result = installVerifiedPackshots({ inputs, dryRun, ...(sourceNote ? { sourceNote } : {}) });
    console.log(dryRun ? '=== Dry Run Passed ===' : '=== Verified Packshots Installed ===');
    for (const item of result.installed) {
      console.log(`[OK] ${item.productId} -> ${item.webPath} & ${item.androidAssetPath} (sha256=${item.sha256.slice(0, 12)}...)`);
    }
    console.log(`Registry status: ${result.validation.verifiedCount}/${result.validation.totalAssets} active.`);
  } catch (error) {
    console.error(`[FAIL] ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
