import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

test('all ten owner package originals and corresponding derivatives retain their source hashes', () => {
  const archive = JSON.parse(readFileSync('docs/review/catalog-photo-discovery/20261222-owner-eternivit-zito-vitapedia.json', 'utf8')) as {
    clinicalApprovalGranted: boolean;
    entries: Array<{ sourceOriginal: string; displayDerivative: string; sourceSha256: string; displaySha256: string; clinicalApprovalGranted: boolean; labelTextVerified: boolean; status: string }>;
  };
  assert.equal(archive.clinicalApprovalGranted, false);
  assert.equal(archive.entries.length, 10);
  assert.equal(new Set(archive.entries.map(row => row.sourceOriginal)).size, 10);
  for (const row of archive.entries) {
    assert.equal(hash(readFileSync(row.sourceOriginal)), row.sourceSha256);
    const derivative = readFileSync(row.displayDerivative);
    assert.equal(hash(derivative), row.displaySha256);
    assert.equal(derivative.toString('ascii', 12, 16), 'VP8L');
    assert.equal(row.clinicalApprovalGranted, false);
    assert.equal(row.labelTextVerified, false);
    if(row.status === 'existing_record_preserve_current_display') assert.match(row.displayDerivative, /^docs\/review\//);
  }
  assert.equal(archive.entries.filter(row => row.displayDerivative.startsWith('public/')).length, 8);
});
