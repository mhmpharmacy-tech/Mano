import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {digest} from '../policy.mjs';
import {transaction,setSession} from './database.mjs';
import {freezeCounselingEvidence} from './clinical-evidence-review.mjs';

export async function testClinicalGovernance(admin,pool){
 if(process.env.MANO_CARE_TEST_DISPOSABLE!=='true')throw Error('Disposable database required');
 const db=await admin.connect();
 try{
  await db.query("SET mano_clinical_review.disposable='yes'");
  await db.query(readFileSync(new URL('clinical-governance-pilot.sql',import.meta.url),'utf8'));
 }finally{db.release(true)}
 const pharmacy=async label=>(await admin.query('INSERT INTO mano_care.pharmacies(name) VALUES($1) RETURNING id',[label])).rows[0].id;
 const a=await pharmacy('Synthetic clinical review A'),b=await pharmacy('Synthetic clinical review B');
 async function account(role,pharmacyId){
  const token=randomBytes(32).toString('base64url');
  const id=(await admin.query('INSERT INTO mano_care.accounts(label,role,pharmacy_id,verification_ref) VALUES($1,$2,$3,$4) RETURNING id',['Synthetic reviewer',role,pharmacyId,role==='pharmacist'?'fixture verification':null])).rows[0].id;
  await admin.query('INSERT INTO mano_care.sessions(digest,account_id) VALUES($1,$2)',[digest(token),id]);return {id,token};
 }
 const author=await account('pharmacist',a),first=await account('pharmacist',a),second=await account('pharmacist',a),outside=await account('pharmacist',b),family=await account('family',null);
 const as=(actor,sql,params=[])=>transaction(pool,async c=>{if(actor)await setSession(c,actor.token);return c.query(sql,params)});
 const ids=['administration','food','missed','interactions','adverse','urgent','storage','followup'];
 const input={revision:'synthetic-v1',product:'synthetic product',identity:'synthetic package',label:'synthetic source',sections:Object.fromEntries(ids.map(id=>[id,{status:'documented',note:'synthetic note',source:'synthetic reference'}]))};
 const snapshot=freezeCounselingEvidence(input);assert.ok(snapshot);
 const store='SELECT mano_clinical_review.store_snapshot($1) AS id';
 const raw=JSON.stringify(snapshot.evidence);
 for(const actor of [null,family])await assert.rejects(as(actor,store,[raw]),{code:'42501'});
 const id=(await as(author,store,[raw])).rows[0].id;
 const read='SELECT * FROM mano_clinical_review.read_snapshot($1)';
 const row=(await as(author,read,[id])).rows[0];
 assert.equal(row.sha256,snapshot.sha256);assert.equal(row.author_id,author.id);assert.equal(row.publication_allowed,false);
 for(const actor of [null,family,outside])assert.equal((await as(actor,read,[id])).rowCount,0);
 const review='SELECT mano_clinical_review.record_review($1,$2,$3,$4,$5)';
 const params=[id,snapshot.sha256,'accept_for_further_review','synthetic independent review',new Date(Date.now()+86400000)];
 for(const actor of [null,author,family,outside])await assert.rejects(as(actor,review,params),{code:'42501'});
 await assert.rejects(as(first,review,[id,'0'.repeat(64),...params.slice(2)]),{code:'22023'});
 await assert.rejects(as(first,review,[...params.slice(0,4),new Date(0)]),{code:'22023'});
 await as(first,review,params);
 await assert.rejects(as(first,review,params),{code:'23505'});
 await as(second,review,params);
 const complete=(await as(author,read,[id])).rows[0];
 assert.equal(complete.reviews.length,2);assert.equal(complete.publication_allowed,false);assert.equal(complete.care_card_transfer_allowed,false);
 for(const stmt of ['SELECT * FROM mano_clinical_review.snapshots','UPDATE mano_clinical_review.snapshots SET evidence_text=\'changed\'','DELETE FROM mano_clinical_review.reviews','TRUNCATE mano_clinical_review.reviews'])await assert.rejects(as(author,stmt),{code:'42501'});
 const incomplete=freezeCounselingEvidence({...input,sections:{...input.sections,food:{status:'unknown',note:'',source:''}}});
 const missingId=(await as(author,store,[JSON.stringify(incomplete.evidence)])).rows[0].id;
 await assert.rejects(as(first,review,[missingId,incomplete.sha256,...params.slice(2)]),{code:'22023'});
 await admin.query('UPDATE mano_care.accounts SET active=false WHERE id=$1',[second.id]);
 assert.equal((await as(second,read,[id])).rowCount,0);
 console.log('PASS: disposable clinical evidence storage, session-derived actors, pharmacy isolation, append-only runtime and no release path');
}
