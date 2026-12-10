import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CABINET_GROUP_PRESETS,createHomeCabinetItem,evaluateCabinetItem} from './homeMedicineCabinet.ts';

test('a family-entered expiry and ingredient category never authorize dosing',()=>{
 for(const preset of CABINET_GROUP_PRESETS){
  const item=createHomeCabinetItem({id:'synthetic:'+preset.group,productNameFa:preset.exampleNameFa,ingredientGroup:preset.group,expiryJalaliYear:1407,expiryJalaliMonth:1,isOpened:false,labelConfirmed:true});
  assert.ok(item);
  const review=evaluateCabinetItem(item,Date.UTC(2026,11,6));
  assert.equal(preset.iranianStandardDosingMatch,false);
  assert.equal(review.iranianStandardDosingMatch,false);
  assert.match(review.dosingBadgeFa,/نیازمند تطبیق برچسب و نظر داروساز/);
 }
 const native=readFileSync(new URL('../../app/src/main/java/com/example/ui/components/HomeMedicineCabinet.kt',import.meta.url),'utf8');
 assert.ok(native.includes('ثبت خانگی؛ دوز و غلظت نیازمند تطبیق برچسب و نظر داروساز است.'));
 assert.ok(!native.includes('بدون نیاز به تأیید داروساز'));
});
