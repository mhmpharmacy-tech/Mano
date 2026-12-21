import test from 'node:test';
import assert from 'node:assert/strict';
import { atlasPediatricSafetyNote } from './atlasPediatricSafetyNotes.ts';

test('pediatric age and license uncertainty stay scoped to the four products',()=>{
  for(const key of ['family:picolaxin-behsa-15','family:famotidine-shayegan','family:loratadine-tehranchemie-60','family:carbomer-sina-gel-10']){
    const note=atlasPediatricSafetyNote(key);
    assert.ok(note);
    assert.match(note.license,/استعلام تی‌تک/);
    assert.equal(new URL(note.source).protocol,'https:');
  }
  assert.equal(atlasPediatricSafetyNote('family:alfamino-400-recall-review'),undefined);
  assert.equal(atlasPediatricSafetyNote('unknown'),undefined);
});
