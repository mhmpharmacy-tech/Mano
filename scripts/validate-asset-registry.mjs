import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const VALID_ORIGINS = new Set([
  'original_packaging',
  'processed_real',
  'controlled_reconstruction',
  'representative_same_strength',
  'generic_dosage_form',
  'educational_medical_illustration',
]);

const VALID_CONFIDENCE_TIERS = new Set([
  'approved_original',
  'educational_approved',
  'controlled_reconstruction',
  'review_candidate',
]);

export function validateCentralAssetRegistry(options = {}) {
  const rootDir = options.rootDir ?? ROOT;
  const registryPath =
    options.registryPath ??
    path.join(rootDir, 'src', 'data', 'catalog-review', 'central-asset-registry.json');

  const errors = [];
  const warnings = [];
  const verified = [];

  let registry;
  try {
    registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
  } catch {
    return { ok: false, verified, warnings, errors: ['Central asset registry JSON could not be parsed.'] };
  }

  if (registry.schemaVersion !== 1 || !Array.isArray(registry.assets)) {
    return { ok: false, verified, warnings, errors: ['Invalid central asset registry schemaVersion or assets array.'] };
  }

  const seenIds = new Set();
  const seenHashesByUniqueAsset = new Map();

  for (const asset of registry.assets) {
    const id = asset?.productId;
    if (!id || typeof id !== 'string') {
      errors.push('Asset record missing string productId.');
      continue;
    }
    if (seenIds.has(id)) {
      errors.push(`Duplicate productId in central asset registry: ${id}`);
    }
    seenIds.add(id);

    if (!VALID_ORIGINS.has(asset.imageOrigin)) {
      errors.push(`${id}: invalid imageOrigin "${String(asset.imageOrigin)}".`);
    }
    if (!VALID_CONFIDENCE_TIERS.has(asset.confidenceTier)) {
      errors.push(`${id}: invalid confidenceTier "${String(asset.confidenceTier)}".`);
    }
    if (!asset.sourceReference || typeof asset.sourceReference !== 'string') {
      errors.push(`${id}: missing sourceReference.`);
    }

    // Representative mapping must NEVER imply therapeutic or bioequivalence!
    const rep = asset.representativeMapping;
    if (
      !rep ||
      rep.therapeuticEquivalenceClaim !== false ||
      rep.bioequivalenceClaim !== false
    ) {
      errors.push(`${id}: representativeMapping must explicitly set therapeuticEquivalenceClaim=false and bioequivalenceClaim=false.`);
    }

    // Infant formula safety guard: never allow unverified/controlled reconstructions on infant formulas
    if (
      asset.category === 'infant_formula' &&
      asset.imageOrigin === 'controlled_reconstruction' &&
      asset.displayAllowed === true
    ) {
      errors.push(`${id}: infant_formula cannot display controlled_reconstruction assets (Protocol Section 6).`);
    }

    // Reject any external hotlink in webPath or androidAssetPath
    for (const field of ['webPath', 'androidAssetPath']) {
      const val = asset[field];
      if (typeof val === 'string' && /^https?:\/\//i.test(val.trim())) {
        errors.push(`${id}: external hotlink forbidden in ${field}.`);
      }
    }

    if (asset.displayAllowed === true) {
      if (!asset.webPath || typeof asset.webPath !== 'string' || !asset.webPath.startsWith('/assets/images/')) {
        errors.push(`${id}: displayAllowed=true requires local webPath under /assets/images/.`);
        continue;
      }
      if (!asset.sha256 || !/^[a-f0-9]{64}$/.test(asset.sha256)) {
        errors.push(`${id}: displayAllowed=true requires valid 64-hex sha256.`);
        continue;
      }
      const diskWebPath = path.join(rootDir, 'public', asset.webPath.replace(/^\/+/, ''));
      if (!fs.existsSync(diskWebPath)) {
        errors.push(`${id}: missing web image file on disk (${asset.webPath}).`);
        continue;
      }
      const actualHash = crypto.createHash('sha256').update(fs.readFileSync(diskWebPath)).digest('hex');
      if (actualHash !== asset.sha256) {
        errors.push(`${id}: SHA-256 mismatch on disk (expected ${asset.sha256}, actual ${actualHash}).`);
        continue;
      }

      if (asset.androidAssetPath) {
        const diskAndroidPath = path.join(rootDir, asset.androidAssetPath);
        if (!fs.existsSync(diskAndroidPath)) {
          errors.push(`${id}: missing Android synced asset (${asset.androidAssetPath}).`);
          continue;
        }
        const androidHash = crypto.createHash('sha256').update(fs.readFileSync(diskAndroidPath)).digest('hex');
        if (androidHash !== asset.sha256) {
          errors.push(`${id}: Android asset SHA-256 differs from Web asset.`);
          continue;
        }
      }

      if (!rep.isRepresentative) {
        if (seenHashesByUniqueAsset.has(actualHash)) {
          errors.push(`${id}: duplicate image hash shared with ${seenHashesByUniqueAsset.get(actualHash)} without representativeMapping.isRepresentative=true.`);
        } else {
          seenHashesByUniqueAsset.set(actualHash, id);
        }
      }

      verified.push(`${id} (${asset.imageOrigin}, sha256=${actualHash.slice(0, 12)}...)`);
    } else {
      if (asset.webPath != null || asset.androidAssetPath != null || asset.sha256 != null) {
        errors.push(`${id}: non-displayable asset must not retain active runtime paths or sha256; preserve prior values only under historical evidence fields.`);
      }
      warnings.push(`${id}: staged/pending review (displayAllowed=false).`);
    }
  }

  return {
    ok: errors.length === 0,
    totalAssets: registry.assets.length,
    verifiedCount: verified.length,
    pendingCount: warnings.length,
    verified,
    warnings,
    errors,
  };
}

const isDirectRun = Boolean(process.argv[1]) && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  const report = validateCentralAssetRegistry();
  console.log(`=== MANO Kid Central Asset Registry Check (${report.verifiedCount}/${report.totalAssets} active) ===`);
  for (const okItem of report.verified) console.log(`[OK]   ${okItem}`);
  for (const warn of report.warnings) console.warn(`[PEND] ${warn}`);
  for (const err of report.errors) console.error(`[FAIL] ${err}`);
  if (!report.ok) process.exitCode = 1;
}
