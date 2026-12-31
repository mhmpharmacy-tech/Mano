import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {DEVICE_GUIDES} from '../data/contentRepository.ts';
import {MEDICATION_ACADEMY_GUIDES} from '../domain/medicationUseAcademy.ts';
import {EquipmentSequence} from '../components/EquipmentSequence.tsx';
import {equipmentScenes} from '../domain/equipmentScenes.ts';

test('equipment and academy lessons have matching scenes; legacy spacer wording is withheld',()=>{
  for(const guide of [...DEVICE_GUIDES,...MEDICATION_ACADEMY_GUIDES]){
    const steps='checklistFa' in guide ? guide.checklistFa : guide.checklistStepsFa;
    assert.equal(equipmentScenes[guide.id]?.length,steps.length,guide.id);
    if(guide.id==='inhaler_spacer' && !steps[2]?.includes('بدون نشت')) {
      assert.equal(renderToStaticMarkup(createElement(EquipmentSequence,{id:guide.id,title:guide.titleFa,steps})), '');
      continue;
    }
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
