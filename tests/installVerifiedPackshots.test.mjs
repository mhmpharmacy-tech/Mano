import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { detectImageFormat, installVerifiedPackshots } from '../scripts/install-verified-packshots.mjs';

function makeFakeWebp(seed) {
  const header = Buffer.from('RIFF\x24\x00\x00\x00WEBPVP8 ', 'latin1');
  const body = Buffer.alloc(64, seed);
  return Buffer.concat([header, body]);
}

function makeFakeJpeg(seed) {
  const header = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
  const body = Buffer.alloc(64, seed);
  return Buffer.concat([header, body, Buffer.from([0xff, 0xd9])]);
}

function makeFakePng(seed) {
  const header = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const body = Buffer.alloc(64, seed);
  return Buffer.concat([header, body]);
}

function createTempWorkspace() {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mano-packshot-test-'));
  const registryDir = path.join(tmpRoot, 'src', 'data', 'catalog-review');
  fs.mkdirSync(registryDir, { recursive: true });
  const minimalRegistry = {
    schemaVersion: 1,
    registryVersion: '2026-12-03.1',
    policy: {
      noHotlinks: true,
      noWatermarkOrOverlayTextOnImage: true,
      imageNeverSoleBasisForIdentification: true,
      representativeImageDoesNotImplyTherapeuticEquivalence: true,
      formulaReconstructionsRequireExactLabelVerification: true,
    },
    assets: [
      {
        productId: 'biogaia-protectis-baby',
        displayNameFa: 'BioGaia',
        category: 'probiotics',
        webPath: null,
        androidAssetPath: null,
        sha256: null,
        imageOrigin: 'original_packaging',
        confidenceTier: 'review_candidate',
        sourceReference: 'Pending',
        representativeMapping: {
          isRepresentative: false,
          sharedWithProductIds: [],
          therapeuticEquivalenceClaim: false,
          bioequivalenceClaim: false,
          disclosureFa: null,
        },
        reviewVersion: '2026-12-03.pending',
        reviewedAt: null,
        displayAllowed: false,
      },
      {
        productId: 'bebelac-3',
        displayNameFa: 'Bebelac 3',
        category: 'infant_formula',
        webPath: null,
        androidAssetPath: null,
        sha256: null,
        imageOrigin: 'original_packaging',
        confidenceTier: 'review_candidate',
        sourceReference: 'Pending',
        representativeMapping: {
          isRepresentative: false,
          sharedWithProductIds: [],
          therapeuticEquivalenceClaim: false,
          bioequivalenceClaim: false,
          disclosureFa: null,
        },
        reviewVersion: '2026-12-03.pending',
        reviewedAt: null,
        displayAllowed: false,
      },
      {
        productId: 'supramil-2',
        displayNameFa: 'Supramil 2',
        category: 'infant_formula',
        webPath: null,
        androidAssetPath: null,
        sha256: null,
        imageOrigin: 'original_packaging',
        confidenceTier: 'review_candidate',
        sourceReference: 'Pending',
        representativeMapping: {
          isRepresentative: false,
          sharedWithProductIds: [],
          therapeuticEquivalenceClaim: false,
          bioequivalenceClaim: false,
          disclosureFa: null,
        },
        reviewVersion: '2026-12-03.pending',
        reviewedAt: null,
        displayAllowed: false,
      },
    ],
  };
  fs.writeFileSync(path.join(registryDir, 'central-asset-registry.json'), JSON.stringify(minimalRegistry, null, 2));
  return tmpRoot;
}

test('detectImageFormat recognizes WebP, JPEG, PNG and rejects plain text', () => {
  assert.equal(detectImageFormat(makeFakeWebp(1)), 'webp');
  assert.equal(detectImageFormat(makeFakeJpeg(2)), 'jpg');
  assert.equal(detectImageFormat(makeFakePng(3)), 'png');
  assert.equal(detectImageFormat(Buffer.from('not an image payload at all, fake bytes')), null);
});

test('installVerifiedPackshots syncs Web + Android bytes, writes SHA-256, and passes registry validation', () => {
  const tmpRoot = createTempWorkspace();
  const srcDir = path.join(tmpRoot, 'incoming');
  fs.mkdirSync(srcDir, { recursive: true });

  const biogaiaFile = path.join(srcDir, 'biogaia.webp');
  const bebelacFile = path.join(srcDir, 'bebelac3.jpg');
  const supramilFile = path.join(srcDir, 'supramil2.png');
  fs.writeFileSync(biogaiaFile, makeFakeWebp(11));
  fs.writeFileSync(bebelacFile, makeFakeJpeg(22));
  fs.writeFileSync(supramilFile, makeFakePng(33));

  try {
    const result = installVerifiedPackshots({
      rootDir: tmpRoot,
      reviewedDate: '2026-12-09',
      inputs: {
        biogaia: biogaiaFile,
        bebelac3: bebelacFile,
        supramil2: supramilFile,
      },
    });

    assert.equal(result.installed.length, 3);
    assert.equal(result.validation.ok, true);
    assert.equal(result.validation.verifiedCount, 3);
    assert.equal(result.validation.pendingCount, 0);

    for (const item of result.installed) {
      const webDisk = path.join(tmpRoot, 'public', item.webPath.replace(/^\/+/, ''));
      const androidDisk = path.join(tmpRoot, item.androidAssetPath);
      assert.equal(fs.existsSync(webDisk), true);
      assert.equal(fs.existsSync(androidDisk), true);
      assert.deepEqual(fs.readFileSync(webDisk), fs.readFileSync(androidDisk));
    }
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('installVerifiedPackshots rejects external hotlinks, corrupt files, and duplicate hashes', () => {
  const tmpRoot = createTempWorkspace();
  const srcDir = path.join(tmpRoot, 'incoming');
  fs.mkdirSync(srcDir, { recursive: true });

  const corruptFile = path.join(srcDir, 'corrupt.webp');
  const validA = path.join(srcDir, 'valid-a.webp');
  const validDup = path.join(srcDir, 'valid-dup.webp');
  fs.writeFileSync(corruptFile, 'fake text pretending to be webp');
  fs.writeFileSync(validA, makeFakeWebp(99));
  fs.writeFileSync(validDup, makeFakeWebp(99));

  try {
    assert.throws(
      () => installVerifiedPackshots({ rootDir: tmpRoot, inputs: { biogaia: 'https://example.com/biogaia.webp' } }),
      /external URLs/i
    );
    assert.throws(
      () => installVerifiedPackshots({ rootDir: tmpRoot, inputs: { bebelac3: corruptFile } }),
      /unsupported or corrupt/i
    );
    assert.throws(
      () => installVerifiedPackshots({ rootDir: tmpRoot, inputs: { bebelac3: validA, supramil2: validDup } }),
      /duplicate image bytes/i
    );
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
