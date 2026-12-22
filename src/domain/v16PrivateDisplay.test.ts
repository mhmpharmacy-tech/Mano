import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readV16Display, v16Folder } from '../../scripts/v16-private-display.ts';
test('V16 private display is optional and rejects a substituted manifest', () => {
 const root=mkdtempSync(join(tmpdir(),'mano-v16-'));
 try {
  assert.deepEqual(readV16Display(root),[]);
  const folder=join(root,'docs/review/packshots',v16Folder);
  mkdirSync(folder,{recursive:true});
  writeFileSync(join(folder,'manifest.json'),JSON.stringify({schemaVersion:1,mode:'v16_private_display_only',entries:[]}));
  assert.throws(()=>readV16Display(root),/manifest checksum/);
 } finally { rmSync(root,{recursive:true,force:true}); }
});
