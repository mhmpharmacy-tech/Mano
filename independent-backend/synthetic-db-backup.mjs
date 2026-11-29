import {createCipheriv,createDecipheriv,randomBytes,scryptSync} from 'node:crypto';

// Known synthetic schema only. Auth hashes/challenges deliberately excluded.
const base={
 accounts:['id','role','active','created_at'],
 pharmacies:['id','active'],
 memberships:['account_id','pharmacy_id','active'],
 profiles:['id','owner_id','alias','age_months','created_at'],
 shares:['profile_id','pharmacy_id','consent_version','granted_at','revoked_at'],
 demo_identity:['handle','account_id'],
 audit_events:['id','actor_id','action','occurred_at']
};
const care={care_cards:['id','profile_id','pharmacy_id','author_id','template','state','created_at','updated_at'],
 care_events:['id','card_id','actor_id','state','occurred_at']};
const excluded=['sessions','demo_challenge'];
const MAX=2*1024*1024;
const aad=Buffer.from('MANO-SYNTHETIC-DB-BACKUP-v1');
const tableSpec=version=>version===1?base:version===2?{...base,...care}:null;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sorted=a=>[...a].sort();
function validate(s){
 const spec=tableSpec(s?.version);
 if(!spec||s.syntheticOnly!==true||!s.tables||!same(sorted(Object.keys(s.tables)),sorted(Object.keys(spec))))throw Error('Invalid snapshot');
 for(const [name,cols] of Object.entries(spec)){
  const rows=s.tables[name];
  if(!Array.isArray(rows)||rows.length>5000||rows.some(r=>!r||!same(sorted(Object.keys(r)),sorted(cols))))throw Error('Invalid rows');
 }
 if(s.tables.profiles.some(r=>typeof r.alias!=='string'||!/^demo-[a-z0-9-]{1,40}$/.test(r.alias)))throw Error('Synthetic aliases required');
 if(s.tables.demo_identity.some(r=>typeof r.handle!=='string'||!/^demo-[a-z0-9]{1,40}$/.test(r.handle)))throw Error('Synthetic identities required');
 if(s.tables.shares.some(r=>r.consent_version!=='synthetic-v1')||s.tables.care_cards?.some(r=>r.template!=='demo-care-v1'))throw Error('Synthetic consent/template required');
 return s;
}
function key(pass,salt){
 if(typeof pass!=='string'||pass.length<16||pass.length>256)throw Error('Passphrase must be 16-256 characters');
 return scryptSync(pass,salt,32,{N:32768,r:8,p:1,maxmem:64*1024*1024});
}
export function sealSnapshot(s,pass){
 const raw=Buffer.from(JSON.stringify(validate(s)));
 if(raw.length>MAX)throw Error('Snapshot too large');
 const salt=randomBytes(16),iv=randomBytes(12),k=key(pass,salt);
 try{
  const c=createCipheriv('aes-256-gcm',k,iv);c.setAAD(aad);
  const body=Buffer.concat([c.update(raw),c.final()]);
  return Buffer.concat([aad,salt,iv,c.getAuthTag(),body]);
 }finally{k.fill(0);raw.fill(0);}
}
export function openSnapshot(blob,pass){
 if(!Buffer.isBuffer(blob)||blob.length>MAX+128||blob.length<=aad.length+44||!blob.subarray(0,aad.length).equals(aad))throw Error('Invalid backup');
 const offset=aad.length,k=key(pass,blob.subarray(offset,offset+16));
 try{
  const d=createDecipheriv('aes-256-gcm',k,blob.subarray(offset+16,offset+28));d.setAAD(aad);d.setAuthTag(blob.subarray(offset+28,offset+44));
  return validate(JSON.parse(Buffer.concat([d.update(blob.subarray(offset+44)),d.final()]).toString('utf8')));
 }finally{k.fill(0);}
}
async function inspect(c,db){
 const {rows:[r]}=await c.query("SELECT current_database() AS db,current_user AS usr,(SELECT pg_get_userbyid(nspowner) FROM pg_namespace WHERE nspname='mano_stage') AS owner");
 if(r.db!==db||r.usr!==r.owner||r.usr==='mano_stage_app')throw Error('Dedicated schema owner required');
 const {rows}=await c.query("SELECT tablename FROM pg_tables WHERE schemaname='mano_stage'");
 const names=sorted(rows.map(r=>r.tablename));
 const version=[1,2].find(v=>same(names,sorted([...Object.keys(tableSpec(v)),...excluded])));
 if(!version)throw Error('Unknown schema tables');
 const {rows:actual}=await c.query("SELECT table_name,column_name FROM information_schema.columns WHERE table_schema='mano_stage'");
 for(const [t,cols] of Object.entries(tableSpec(version))){
  if(!same(sorted(actual.filter(r=>r.table_name===t).map(r=>r.column_name)),sorted(cols)))throw Error('Unexpected schema columns');
 }
 return version;
}
async function rowsFor(c,t,cols){
 // Cast bigint to text to preserve identifiers; JSONB preserves timestamps to microsecond precision as text.
 const projection=cols.map(x=>x==='id'&&['audit_events','care_events'].includes(t)?'id::text AS id':x).join(',');
 const {rows}=await c.query('SELECT row_to_json(r)::text AS row FROM (SELECT '+projection+' FROM mano_stage.'+t+' LIMIT 5001) r');
 if(rows.length>5000)throw Error('Table too large');
 return rows.map(x=>JSON.parse(x.row)).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
}
export async function captureSnapshot(pool){
 const c=await pool.connect();let discard=false;
 try{
  await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  await c.query("SET LOCAL TIME ZONE 'UTC'");
  const version=await inspect(c,'mano_stage'),tables={};
  for(const [t,cols] of Object.entries(tableSpec(version)))tables[t]=await rowsFor(c,t,cols);
  const omitted={};
  for(const t of excluded){const {rows:[r]}=await c.query('SELECT count(*)::text AS n FROM mano_stage.'+t);omitted[t]=r.n;}
  return validate({version,syntheticOnly:true,tables,omitted});
 }finally{try{await c.query('ROLLBACK');}catch(e){discard=true;throw e;}finally{c.release(discard);}}
}
// Rehearsal only: pre-provisioned separate empty database, same reviewed schema,
// all writes rolled back. Never overwrite the source or restore session credentials.
export async function rehearseSnapshot(pool,snapshot){
 const s=validate(snapshot),c=await pool.connect();let discard=false;
 try{
  await c.query('BEGIN');
  await c.query("SET LOCAL TIME ZONE 'UTC'");
  if(await inspect(c,'mano_stage_restore_check')!==s.version)throw Error('Schema version mismatch');
  const spec=tableSpec(s.version);
  for(const t of [...Object.keys(spec),...excluded]){
   await c.query('LOCK TABLE mano_stage.'+t+' IN ACCESS EXCLUSIVE MODE');
   const {rows:[r]}=await c.query('SELECT EXISTS(SELECT 1 FROM mano_stage.'+t+') AS occupied');
   if(r.occupied)throw Error('Restore target must be empty');
  }
  for(const [t,cols] of Object.entries(spec)){
   for(const r of s.tables[t]){
    const override=['audit_events','care_events'].includes(t)?' OVERRIDING SYSTEM VALUE':'';
    await c.query('INSERT INTO mano_stage.'+t+' ('+cols.join(',')+')'+override+' VALUES ('+cols.map((_,i)=>'$'+(i+1)).join(',')+')',cols.map(k=>r[k]));
   }
   if(!same(await rowsFor(c,t,cols),s.tables[t]))throw Error('Restored rows differ');
  }
  for(const t of excluded){
   const {rows:[r]}=await c.query('SELECT EXISTS(SELECT 1 FROM mano_stage.'+t+') AS occupied');if(r.occupied)throw Error('Auth state restored');
  }
  return {rehearsal:'pass',persisted:false,counts:Object.fromEntries(Object.entries(s.tables).map(([t,r])=>[t,r.length])),authRestored:false};
 }finally{try{await c.query('ROLLBACK');}catch(e){discard=true;throw e;}finally{c.release(discard);}}
}
