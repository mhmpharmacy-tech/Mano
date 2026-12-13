import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import pg from 'pg';

// Only a fresh, disposable database. Never run against an installed application.
export async function testNotificationDatabase(db) {
 await db.query('CREATE ROLE mano_care_app NOLOGIN');
 for(const file of ['schema.sql','staff-email.sql','consultation-notifications.sql'])await db.exec(readFileSync(new URL(file,import.meta.url),'utf8'));
 const pharmacy=randomUUID(),otherPharmacy=randomUUID(),family=randomUUID(),staff=randomUUID(),otherStaff=randomUUID(),inactive=randomUUID(),demo=randomUUID(),child=randomUUID();
 await db.query('INSERT INTO mano_care.pharmacies(id,name) VALUES($1,\'Synthetic A\'),($2,\'Synthetic B\')',[pharmacy,otherPharmacy]);
 await db.query('INSERT INTO mano_care.accounts(id,label,role) VALUES($1,\'Synthetic family\',\'family\')',[family]);
 for(const [account,p,label,active] of [[staff,pharmacy,'Synthetic staff',true],[otherStaff,otherPharmacy,'Synthetic other',true],[inactive,pharmacy,'Synthetic inactive',false],[demo,pharmacy,'demo-test',true]]) {
  await db.query("INSERT INTO mano_care.accounts(id,label,role,pharmacy_id,verification_ref,active) VALUES($1,$2,'pharmacist',$3,'SYNTHETIC',$4)",[account,label,p,active]);
 }
 await db.query("INSERT INTO mano_care.children(id,family_id,alias,age_months) VALUES($1,$2,'Synthetic child',12)",[child,family]);
 const request=randomUUID();
 const insert="INSERT INTO mano_care.cases(id,child_id,family_id,pharmacy_id,question,consent_version) VALUES($1,$2,$3,$4,'Synthetic question','care-v1') ON CONFLICT DO NOTHING";
 const values=[request,child,family,pharmacy];
 await db.query('BEGIN');await db.query(insert,values);await db.query('ROLLBACK');
 assert.equal((await db.query('SELECT * FROM mano_care.consultation_notifications')).rows.length,0,'rollback cannot notify');
 await db.query(insert,values);await db.query(insert,values);
 const jobs=(await db.query('SELECT * FROM mano_care.consultation_notifications')).rows;
 assert.equal(jobs.length,1,'retry, other pharmacy, inactive and demo staff cannot duplicate notifications');
 assert.equal(jobs[0].account_id,staff);
 const session=async account=>{
  await db.query('RESET ROLE');
  const token=createHash('sha256').update(randomUUID()).digest('hex');
  await db.query('INSERT INTO mano_care.sessions(digest,account_id) VALUES($1,$2)',[token,account]);
  await db.query("SELECT set_config('mano_care.session_digest',$1,false)",[token]);
  await db.query('SET ROLE mano_care_app');
 };
 await session(otherStaff);
 assert.equal((await db.query('SELECT * FROM mano_care.consultation_inbox()')).rows.length,0);
 await db.query('SELECT mano_care.read_consultation_notification($1)',[jobs[0].id]);
 await session(family);
 assert.equal((await db.query('SELECT * FROM mano_care.consultation_inbox()')).rows.length,0);
 await assert.rejects(db.query('SELECT * FROM mano_care.consultation_notifications'));
 await session(staff);
 let inbox=(await db.query('SELECT * FROM mano_care.consultation_inbox()')).rows;
 assert.equal(inbox.length,1);assert.equal(inbox[0].read_at,null);
 await db.query('SELECT mano_care.read_consultation_notification($1)',[jobs[0].id]);
 assert.ok((await db.query('SELECT * FROM mano_care.consultation_inbox()')).rows[0].read_at);
 assert.equal((await db.query('SELECT * FROM mano_care.claim_consultation_email()')).rows.length,0,'no unbound recipient fallback');
 await db.query('RESET ROLE');
 await db.query('INSERT INTO mano_care.staff_email_bindings(account_id,email_lookup,email_cipher) VALUES($1,$2,$3)',[staff,'a'.repeat(64),'x'.repeat(50)]);
 await db.query('SET ROLE mano_care_app');
 const job=(await db.query('SELECT * FROM mano_care.claim_consultation_email()')).rows[0];
 assert.equal(job.account_id,staff);
 assert.equal((await db.query('SELECT * FROM mano_care.claim_consultation_email()')).rows.length,0,'active lease excludes other workers');
 await db.query('SELECT mano_care.finish_consultation_email($1,$2,false)',[job.id,job.lease]);
 assert.equal((await db.query('SELECT * FROM mano_care.claim_consultation_email()')).rows.length,0,'backoff enforced');
 await db.query('RESET ROLE');
 await db.query("UPDATE mano_care.consultation_notifications SET next_attempt_at=now()-interval '1 second'");
 await db.query('SET ROLE mano_care_app');
 const retry=(await db.query('SELECT * FROM mano_care.claim_consultation_email()')).rows[0];
 await db.query('SELECT mano_care.finish_consultation_email($1,$2,true)',[job.id,job.lease]);
 await db.query('RESET ROLE');
 assert.equal((await db.query('SELECT email_accepted_at FROM mano_care.consultation_notifications')).rows[0].email_accepted_at,null,'stale lease cannot finish a retried job');
 await db.query('SET ROLE mano_care_app');
 await db.query('SELECT mano_care.finish_consultation_email($1,$2,true)',[retry.id,retry.lease]);
 assert.equal((await db.query('SELECT * FROM mano_care.claim_consultation_email()')).rows.length,0,'accepted messages cannot resend');
 await db.query('RESET ROLE');
 const withdrawn=randomUUID();await db.query(insert,[withdrawn,child,family,pharmacy]);
 await db.query('UPDATE mano_care.cases SET withdrawn_at=now() WHERE id=$1',[withdrawn]);
 await session(staff);
 assert.equal((await db.query('SELECT * FROM mano_care.claim_consultation_email()')).rows.length,0,'withdrawn request cannot send');
 assert.equal((await db.query('SELECT * FROM mano_care.consultation_inbox()')).rows.length,1,'withdrawn request hidden');
 await db.query('RESET ROLE');
 console.log('PASS: consultation database atomicity, recipient scope, access control, read receipts, leases, backoff and withdrawal');
}
if(process.argv[1]===new URL(import.meta.url).pathname){
 if(process.env.MANO_CARE_TEST_DISPOSABLE!=='true')throw Error('Fresh disposable database required');
 const db=new pg.Client({connectionString:process.env.MANO_NOTIFICATION_TEST_DATABASE_URL});
 await db.connect();
 try {
  assert.equal((await db.query('SELECT current_database() AS name')).rows[0].name,'mano_care');
  await testNotificationDatabase({query:(...args)=>db.query(...args),exec:sql=>db.query(sql)});
 }finally{await db.end();}
}
