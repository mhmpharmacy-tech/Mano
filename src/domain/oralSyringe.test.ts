import {test} from 'node:test';
import assert from 'node:assert/strict';
import {exactVolumeUl,validateOralSyringe,selectedOralSyringe,oralSyringeScaleLayout,schematicCapacityLimitUl} from './oralSyringe.ts';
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

test('optional schematic rejects oversized capacity and unsupported volumes without rounding',()=>{
  const mk=(capacityUl:number,stepUl:number)=>({capacityUl,stepUl,confirmed:true});
  for(const [dose,cap] of [['0.1',1000],['1',1000],['1.001',5000],['5',5000],['5.001',10000],['10',10000]] as const)
    assert.equal(schematicCapacityLimitUl(exactVolumeUl(dose)!),cap);
  assert.equal(schematicCapacityLimitUl(10001),null);
  assert.deepEqual(validateOralSyringe(mk(1000,100),'0.1'),mk(1000,100));
  assert.equal(validateOralSyringe(mk(5000,100),'0.1'),null);
  assert.equal(validateOralSyringe(mk(10000,500),'2.5'),null);
  assert.equal(validateOralSyringe(mk(20000,1000),'15'),null);
  assert.deepEqual(validateOralSyringe(mk(10000,500),'7.5'),mk(10000,500));
});
test('schematic zero is at outlet; selected tick is exact and increasing independently of RTL',()=>{
  const layout=oralSyringeScaleLayout({capacityUl:5000,stepUl:500,confirmed:true},'۲٫۵');
  assert.ok(layout);
  assert.equal(layout.ticks[0].volumeUl,0);
  assert.equal(layout.ticks[0].x,36);
  assert.equal(layout.ticks.at(-1)?.volumeUl,5000);
  assert.equal(layout.ticks.at(-1)?.x,284);
  assert.equal(layout.ticks.filter(t=>t.selected).length,1);
  assert.equal(layout.ticks.find(t=>t.selected)?.volumeUl,2500);
  assert.equal(layout.targetX,160);
  assert.ok(layout.ticks.every((t,i)=>i===0||t.x>layout.ticks[i-1].x));
  assert.equal(oralSyringeScaleLayout(device,'2.5'),null);
  assert.equal(oralSyringeScaleLayout({capacityUl:10000,stepUl:500,confirmed:true},'2.5'),null);
});
