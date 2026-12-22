import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {atlasShelfPackageEntries, isAtlasOwnerPackageEntry} from './atlasOwnerPackageIntake.ts';

const keys = ["pack:iran-daru-multivitamin-120","pack:kharazmi-vita-zinc-plus-iron-30","pack:beezmax-honey-multi-zinc-145","pack:vita-pedia-omega-plus-120","pack:vita-pedia-vitamin-ad-30"];
const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
test('five pediatric supplement references are unique and have matching lossless assets', () => {
  for (const key of keys) {
    const matches = atlasShelfPackageEntries.filter(row => row.key === key);
    assert.equal(matches.length, 1, key);
    const row = matches[0];
    assert.ok(isAtlasOwnerPackageEntry(row), key);
    assert.ok(row.photo, key);
    const bytes = readFileSync('public' + row.photo.path);
    assert.equal(hash(bytes), row.photo.sha256, key);
    assert.equal(bytes.toString('ascii', 12, 16), 'VP8L', key);
  }
});
