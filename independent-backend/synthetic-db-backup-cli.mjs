import pg from 'pg';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {captureSnapshot,sealSnapshot,openSnapshot,rehearseSnapshot} from './synthetic-db-backup.mjs';

let pool;
try{
 const [action,file,...rest]=process.argv.slice(2);
 if(process.env.MANO_BACKUP_SYNTHETIC_ONLY!=='true'||!['backup','verify','rehearse'].includes(action)||!file||rest.length)throw Error('Explicit synthetic mode required');
 const pass=process.env.MANO_BACKUP_PASSPHRASE;
 const password=process.env.PGPASSWORD;
 delete process.env.PGPASSWORD;delete process.env.MANO_BACKUP_PASSPHRASE;
 if(typeof pass!=='string'||pass.length<16||pass.length>256)throw Error('Passphrase must be 16-256 characters');
 let snapshot;
 if(action==='backup'||action==='rehearse'){
  const tls=process.env.MANO_BACKUP_TLS||'verify-full';
  if(!['private-test','verify-full'].includes(tls)||!password)throw Error('Explicit transport and operator password required');
  // Hard-coded Liara private hostname and exact database. Never use a public endpoint.
  pool=new pg.Pool({host:'mano-db',port:5432,user:'root',password,
   database:action==='backup'?'mano_stage':'mano_stage_restore_check',
   ssl:tls==='private-test'?false:{rejectUnauthorized:true,...(process.env.MANO_BACKUP_CA?{ca:process.env.MANO_BACKUP_CA}:{})},
   max:1,connectionTimeoutMillis:5000,statement_timeout:10000,query_timeout:15000});
 }
 if(action==='backup'){
  snapshot=await captureSnapshot(pool);
  const blob=sealSnapshot(snapshot,pass);
  // Never overwrite an existing backup; protect the output before writing.
  await writeFile(file,blob,{mode:0o600,flag:'wx'});
  const saved=await readFile(file);
  snapshot=openSnapshot(saved,pass);
  console.log('ENCRYPTED SNAPSHOT: PASS');
  console.log('SHA256:',createHash('sha256').update(saved).digest('hex'));
  console.log('BYTES:',saved.length);
 }else{
  snapshot=openSnapshot(await readFile(file),pass);
  console.log('BACKUP AUTHENTICATION: PASS');
  if(action==='rehearse')console.log(JSON.stringify(await rehearseSnapshot(pool,snapshot)));
 }
 console.log('SCHEMA VERSION:',snapshot.version);
 console.log('TABLE COUNTS:',JSON.stringify(Object.fromEntries(Object.entries(snapshot.tables).map(([t,r])=>[t,r.length]))));
 console.log('AUTH RECORDS OMITTED:',JSON.stringify(snapshot.omitted));
 console.log('SYNTHETIC ONLY; NO PRODUCTION BACKUP OR CUTOVER');
}catch(e){console.error('MANO SYNTHETIC BACKUP: FAIL',e.code||e.name);process.exitCode=1;}
finally{if(pool)await pool.end();}
