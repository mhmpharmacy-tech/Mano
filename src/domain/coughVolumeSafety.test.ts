import {test} from 'node:test';
import assert from 'node:assert/strict';
import {coughVolumeHolds} from './coughVolumeSafety.ts';
import {publicAtlasProducts} from './publicAtlasProduct.ts';
test('cough guidance screens known ingredients without inferring a licensed dose',()=>{
  const products=publicAtlasProducts.filter(p=>p.group==='cough'&&!p.packageIdentificationOnly&&['شربت','شربت خوراکی'].includes(p.reportedIdentity?.form??''));
  const counts=[11,12,24,36].map(age=>products.filter(p=>coughVolumeHolds(p.reportedIdentity?.active,age).length).length);
  assert.deepEqual(counts,[12,10,3,0]);
  for (const m of [null,-1,1.5,NaN,145]) assert.ok(coughVolumeHolds('آویشن',m).length);
  assert.equal(coughVolumeHolds('عسل + عشقه',11).length,2);
  assert.equal(coughVolumeHolds('عسل + عشقه',12).length,1);
  assert.equal(coughVolumeHolds('پیچک',23).length,1);
  assert.equal(coughVolumeHolds('پلارگونیوم',35).length,1);
});
