import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {normalizedPackshotPath} from './normalizedPackshotPath.ts';
import approval from '../../docs/review/catalog-photo-discovery/20261222-owner-nine-visual-approval.json';
import scope from '../data/clinical-rules/owner-catalog-scope-v71.json';

test('owner authorization binds nine visual derivatives without clinical approval', () => {
 assert.equal(approval.entries.length,9);
 assert.equal(approval.clinicalApprovalGranted,false);
 assert.equal(new Set(approval.entries.map(r=>r.sourceSha256)).size,9);
 for(const row of approval.entries){
  assert.equal(row.ownerVisualDisplayAuthorized,true);
  assert.equal(row.clinicalApprovalGranted,false);
  assert.equal(row.labelTextVerified,false);
  assert.equal(normalizedPackshotPath(row.sourcePath,row.sourceSha256),row.displayPath);
  const bytes=readFileSync(new URL('../../public'+row.displayPath,import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),row.displaySha256);
 }
 assert.equal(approval.entries.filter(r=>r.scope==='archived_reference_only').length,1);
 assert.ok(scope.excludedKeys.includes('family:tamavir-60-75'));
});
