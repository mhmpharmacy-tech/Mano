import assert from 'node:assert/strict';
import { createHash, createDecipheriv } from 'node:crypto';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = realpathSync(fileURLToPath(new URL('../../', import.meta.url)));
const dir = join(root, 'docs/review/encrypted-private-assets/v133');
const m = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
const cipher = readFileSync(join(dir, 'eight-private-visuals.aesgcm'));
const sha256 = b => createHash('sha256').update(b).digest('hex');
assert.equal(m.schemaVersion, 1);
assert.equal(m.format, 'AES-256-GCM');
assert.equal(m.aad, 'MANO-V133-private-visuals-v1');
assert.equal(m.noncePrefixBytes, 12);
assert.equal(m.tagSuffixBytes, 16);
assert.equal(m.ciphertextBytes, 620837);
assert.equal(cipher.length, m.ciphertextBytes);
assert.equal(sha256(cipher), '887f6666a4d9a8f4c0b9da536fd29c34c8ab0c7c791fddc79e150967bce3fd6b');
assert.equal(sha256(cipher), m.ciphertextSha256);
assert.equal(m.plaintextZipSha256, '759e80d9fa1bacd61748fe12f39a5f103ba28f091e0c109d876be328ead76896');
const products = new Set(JSON.parse(readFileSync(join(root, 'src/data/clinical-rules/unified-product-review.json'), 'utf8')).items.map(x => x.key));
assert.equal(m.entries.length, 8);
assert.equal(new Set(m.entries.map(e => e.productKey)).size, 8);
assert.equal(new Set(m.entries.map(e => e.sha256)).size, 8);
for (const e of m.entries) {
  assert(products.has(e.productKey), 'Unknown product key');
  assert.match(e.sha256, /^[a-f0-9]{64}$/);
  assert(e.path === 'assets/' + e.sha256 + '.webp' || e.path === 'assets/' + e.sha256 + '.jpg');
  assert(Number.isSafeInteger(e.bytes) && e.bytes > 0);
  for (const flag of ['clinicalApprovalGranted', 'labelVerified', 'publicDisplayAllowed', 'publicationRightsVerified']) assert.equal(e[flag], false);
}
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--verify') {
  console.log('V133 encrypted archive integrity and eight catalog identities verified. No public/clinical approval.');
} else {
  assert.equal(args.length, 2, 'Usage: node scripts/photo-review/recover-v133-private-bundle.mjs <private-key-file> <output-zip-outside-repository>');
  const output = resolve(args[1]);
  const parent = realpathSync(dirname(output));
  const rel = relative(root, parent);
  assert(rel === '..' || rel.startsWith('../') || rel.startsWith('..\\') || isAbsolute(rel), 'Output must be outside the repository');
  const keyFile = realpathSync(args[0]);
  const keyRel = relative(root, keyFile);
  assert(keyRel === '..' || keyRel.startsWith('../') || keyRel.startsWith('..\\') || isAbsolute(keyRel), 'Key must be outside the repository');
  const keyText = readFileSync(keyFile, 'utf8').trim();
  assert(/^[a-fA-F0-9]{64}$/.test(keyText), 'Expected 32-byte hex key');
  const decipher = createDecipheriv('aes-256-gcm', Buffer.from(keyText, 'hex'), cipher.subarray(0, 12));
  decipher.setAAD(Buffer.from(m.aad, 'utf8'));
  decipher.setAuthTag(cipher.subarray(-16));
  const plain = Buffer.concat([decipher.update(cipher.subarray(12, -16)), decipher.final()]);
  assert.equal(sha256(plain), m.plaintextZipSha256, 'Recovered archive digest mismatch');
  writeFileSync(output, plain, { flag: 'wx', mode: 0o600 });
  console.log('Authenticated private archive recovered outside repository. Do not publish or import into public runtime.');
}
