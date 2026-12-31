import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {DEVICE_GUIDES} from '../data/symptomFlows.ts';
import {MEDICATION_ACADEMY_GUIDES} from '../domain/medicationUseAcademy.ts';
import {EquipmentSequence} from '../components/EquipmentSequence.tsx';
import {SyringeScale} from '../components/OralSyringeGuide.tsx';
import {oralSyringeScaleLayout} from '../domain/oralSyringe.ts';
import {equipmentFrames,equipmentScenes} from '../domain/equipmentScenes.ts';

test('equipment and academy lessons have matching scenes; legacy spacer wording is withheld',()=>{
  for(const guide of [...DEVICE_GUIDES,...MEDICATION_ACADEMY_GUIDES]){
    const steps='checklistFa' in guide ? guide.checklistFa : guide.checklistStepsFa;
    assert.ok(equipmentScenes[guide.id],guide.id);
    if(guide.id==='inhaler_spacer' && !steps[2]?.includes('بدون نشت')) {
      assert.equal(renderToStaticMarkup(createElement(EquipmentSequence,{id:guide.id,title:guide.titleFa,steps})), '');
      continue;
    }
    const frames=equipmentFrames(guide.id,steps);
    assert.ok(frames,guide.id);
    assert.equal(frames.map(f=>f.caption).join(' '),steps.join(' '),guide.id);
    const html=renderToStaticMarkup(createElement(EquipmentSequence,{id:guide.id,title:guide.titleFa,steps}));
    assert.ok(html.includes('<svg') && html.includes(steps[0]),guide.id);
    assert.match(html,/aria-live="polite"/);
  }
});

test('spacer visual sequence cannot actuate before the mask seal',()=>{
  const sequence=equipmentScenes.inhaler_spacer;
  assert.equal(sequence.indexOf('sealedMask'),2);
  assert.equal(sequence.indexOf('maskedActuation'),3);
  assert.ok(sequence.indexOf('sealedMask')<sequence.indexOf('maskedActuation'));
});


test('device tab separates mask seal and puff; unknown or reversed text is withheld',()=>{
  const id='nasal_oral_inhaler_spacer';
  const steps=DEVICE_GUIDES.find(guide=>guide.id===id)!.checklistFa;
  const frames=equipmentFrames(id,steps);
  assert.ok(frames);
  assert.equal(frames[1].scene,'sealedMask');
  assert.equal(frames[2].scene,'maskedActuation');
  assert.match(frames[1].caption,/اول ماسک/);
  assert.doesNotMatch(frames[1].caption,/پاف بزنید/);
  assert.match(frames[2].caption,/^بعد یک پاف بزنید/);
  assert.equal(equipmentFrames(id,['a',frames[2].caption+frames[1].caption,'b']),null);
  assert.equal(equipmentFrames('unknown',steps),null);
  assert.equal(equipmentFrames('measuring',['a','b']),null);
  assert.equal(equipmentFrames('inhaler_spacer',['a','b','یک پاف بزنید','بدون نشت','c','d']),null);
});

test('cough highlight ends at the exact registered tick without moving the signed guide',()=>{
  const layout=oralSyringeScaleLayout({capacityUl:5000,stepUl:500,confirmed:true},'۲٫۵');
  assert.ok(layout);
  const props={layout,volume:'۲٫۵'};
  assert.doesNotMatch(renderToStaticMarkup(createElement(SyringeScale,props)),/mano-cough-mark/);
  const html=renderToStaticMarkup(createElement(SyringeScale,{...props,highlight:true}));
  assert.match(html,/class="mano-cough-mark" x="36" y="46" width="124"/);
  assert.match(html,/data-volume-ul="2500" data-selected="true" x1="160"/);
  assert.match(html,/prefers-reduced-motion: no-preference/);
});
