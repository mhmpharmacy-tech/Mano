import {test} from 'node:test';
import assert from 'node:assert/strict';
import {careCaseHistory,type HistoryCase} from './careCaseHistory.ts';
const row:HistoryCase={id:'a',childId:'child1',sharedAt:'2026-12-10T09:00:00Z',withdrawn:false,isReplacement:false,replacementRequested:false,card:{issuedAt:'2026-12-10T10:00:00Z'},recall:null};
test('chronological history is scoped to the same child and case, not private or sibling records',()=>{
  const results=careCaseHistory(row,[
    {id:'late',childId:'child1',caseId:'a',createdAt:'2026-12-13T10:00:00Z'},
    {id:'early',childId:'child1',caseId:'a',createdAt:'2026-12-11T10:00:00Z'},
    {id:'early',childId:'child1',caseId:'a',createdAt:'2026-12-11T10:00:00Z'},
    {id:'sibling',childId:'child2',caseId:'a',createdAt:'2026-12-11T10:00:00Z'},
    {id:'private',childId:'child1',caseId:null,createdAt:'2026-12-11T10:00:00Z'},
    {id:'other',childId:'child1',caseId:'b',createdAt:'2026-12-11T10:00:00Z'},
    {id:'invalid',childId:'child1',caseId:'a',createdAt:'invalid'},
  ]);
  assert.deepEqual(results.map(e=>e.key),['request','issued','followup:early','followup:late']);
});
test('recall and withdrawal never restore old instructions or fabricate issuance',()=>{
  assert.deepEqual(careCaseHistory({...row,recall:{recalledAt:'2026-12-12T10:00:00Z',acknowledgedAt:'2026-12-12T12:00:00Z'}},[]).map(e=>e.kind),['request','recalled','recall-ack']);
  assert.deepEqual(careCaseHistory({...row,withdrawn:true},[]).map(e=>e.kind),['request']);
  assert.deepEqual(careCaseHistory({...row,isReplacement:true,card:null},[]).map(e=>e.kind),['replacement-request']);
});
