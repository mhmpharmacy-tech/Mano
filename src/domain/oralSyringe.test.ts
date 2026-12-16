import {test} from 'node:test';
import assert from 'node:assert/strict';
import {exactVolumeUl,validateOralSyringe,selectedOralSyringe} from './oralSyringe.ts';
const device={capacityUl:5000,stepUl:200,confirmed:true};
test('exact volume conversion does not round to a graduation',()=>{
  assert.equal(exactVolumeUl('۲٫۴'),2400);
  assert.equal(exactVolumeUl('٢٫٤'),2400);
  assert.equal(exactVolumeUl('2.401'),2401);
  for(const raw of ['0','2.4001','2e0','-1',''])assert.equal(exactVolumeUl(raw),null);
});
test('only confirmed devices with exact in-range graduations are accepted',()=>{
  assert.deepEqual(validateOralSyringe(device,'2.4'),device);
  assert.deepEqual(validateOralSyringe(device,'5'),device);
  for(const volume of ['2.5','5.2','0','0.001'])assert.equal(validateOralSyringe(device,volume),null);
  for(const invalid of [{...device,confirmed:false},{...device,stepUl:300},{...device,stepUl:1},{...device,extra:true}])assert.equal(validateOralSyringe(invalid,'2.4'),null);
});
test('only opted-in liquid reviews can attach a guide',()=>{
  const body={reviewMode:'liquid',review_enteredMl:'2.4',care_syringeEnabled:'on',care_syringeCapacity:'5',care_syringeStep:'0.2',care_syringeConfirmed:'on'};
  assert.deepEqual(selectedOralSyringe(body),device);
  assert.equal(selectedOralSyringe({...body,care_syringeEnabled:undefined}),undefined);
  assert.throws(()=>selectedOralSyringe({...body,reviewMode:'other'}));
  assert.throws(()=>selectedOralSyringe({...body,care_syringeConfirmed:undefined}));
  assert.throws(()=>selectedOralSyringe({...body,review_enteredMl:'2.5'}));
});
