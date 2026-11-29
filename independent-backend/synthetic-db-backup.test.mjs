import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import pg from 'pg';
import {captureSnapshot,sealSnapshot,openSnapshot,rehearseSnapshot} from './synthetic-db-backup.mjs';

test('known schema snapshot, encryption, actual separate restore and rollback',async()=>{
 const url=new URL(process.env.MANO_TEST_ADMIN_URL||'invalid:');
 if(url.hostname!=='127.0.0.1'||url.username!=='postgres'||url.pathname!=='/mano_stage')throw Error('Disposable CI only');
 const source=new pg.Pool({connectionString:url.href});
 let target;
 try{
  const s=await captureSnapshot(source);
  assert.equal(s.version,2);
  assert.ok(s.tables.profiles.length>0);
  assert.ok(s.tables.care_cards.length>0);
  assert.ok(!('sessions' in s.tables)&&!('demo_challenge' in s.tables));
  const pass='test-only long random passphrase';
  const blob=sealSnapshot(s,pass);
  assert.deepEqual(openSnapshot(blob,pass),s);
  assert.throws(()=>openSnapshot(blob,'another invalid passphrase'));
  const modified=Buffer.from(blob);modified[modified.length-1]^=1;
  assert.throws(()=>openSnapshot(modified,pass));
  await assert.rejects(rehearseSnapshot(source,s));
  await source.query('CREATE DATABASE mano_stage_restore_check');
  url.pathname='/mano_stage_restore_check';
  target=new pg.Pool({connectionString:url.href});
  await target.query(await readFile(new URL('schema.sql',import.meta.url),'utf8'));
  const v1=structuredClone(s);v1.version=1;delete v1.tables.care_cards;delete v1.tables.care_events;
  assert.equal((await rehearseSnapshot(target,openSnapshot(sealSnapshot(v1,pass),pass))).rehearsal,'pass');
  await assert.rejects(rehearseSnapshot(target,s));
  await target.query(await readFile(new URL('care-loop.sql',import.meta.url),'utf8'));
  const result=await rehearseSnapshot(target,openSnapshot(blob,pass));
  assert.equal(result.rehearsal,'pass');assert.equal(result.persisted,false);assert.equal(result.authRestored,false);
  for(const table of [...Object.keys(s.tables),'sessions','demo_challenge']){
   const {rows:[r]}=await target.query('SELECT count(*)::int AS n FROM mano_stage.'+table);assert.equal(r.n,0);
  }
  const bad=structuredClone(s);bad.tables.profiles[0].owner_id='00000000-0000-4000-8000-000000000000';
  await assert.rejects(rehearseSnapshot(target,bad));
  assert.equal((await target.query('SELECT count(*)::int AS n FROM mano_stage.accounts')).rows[0].n,0);
 }finally{if(target)await target.end();await source.end();}
});
