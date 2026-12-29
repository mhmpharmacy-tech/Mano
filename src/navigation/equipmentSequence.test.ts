import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {DEVICE_GUIDES} from '../data/contentRepository.ts';
import {MEDICATION_ACADEMY_GUIDES} from '../domain/medicationUseAcademy.ts';
import {EquipmentSequence} from '../components/EquipmentSequence.tsx';

test('every equipment and academy lesson other than the dedicated spacer has a visual walkthrough',()=>{
  for(const guide of [...DEVICE_GUIDES,...MEDICATION_ACADEMY_GUIDES]){
    if(guide.id==='inhaler_spacer') continue;
    const steps='checklistFa' in guide ? guide.checklistFa : guide.checklistStepsFa;
    const html=renderToStaticMarkup(createElement(EquipmentSequence,{id:guide.id,title:guide.titleFa,steps}));
    assert.ok(html.includes('<svg') && html.includes(steps[0]),guide.id);
    assert.match(html,/aria-live="polite"/);
  }
});
