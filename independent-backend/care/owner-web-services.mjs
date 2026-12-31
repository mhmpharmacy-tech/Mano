import {createHash,createHmac,randomBytes} from 'node:crypto';
import {emailAddress,emailLookup,encryptEmail,familyKey} from './family-crypto.mjs';
const role='mano_care_owner_web';
const digest=value=>createHash('sha256').update(value).digest('hex');
const fields=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))throw Error('Invalid request');};
const id=value=>{if(typeof value!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value))throw Error('Invalid id');return value;};
const cursor=value=>value===null?null:id(value);
const text=(value,n)=>{if(typeof value!=='string'||!value.trim()||[...value.trim()].length>n)throw Error('Invalid text');return value.trim();};
const confirmed=data=>{if(data.confirmed!==true)throw Error('Explicit confirmation required');};
const result=async(pool,query,params=[])=>{const {rows:[r]}=await pool.query(query,params);if(!r)throw Error('Owner API unavailable');return r.value;};
const array=value=>{if(!Array.isArray(value)||value.length>51)throw Error('Invalid owner response');return value;};
const page=(rows,mapper)=>({items:rows.slice(0,50).map(mapper),next:rows.length>50?rows[49].id:null});
export async function verifyLimitedOwnerPool(pool){
 const {rows:[r]}=await pool.query(`SELECT t.ssl AND t.client_dn='CN=mano_care_owner_web' AS tls,
 current_database()='mano_care' AND current_user='mano_care_owner_web'
 AND NOT (r.rolsuper OR r.rolcreatedb OR r.rolcreaterole OR r.rolbypassrls OR r.rolreplication OR r.rolinherit)
 AND r.rolcanlogin AND NOT EXISTS(SELECT 1 FROM pg_auth_members WHERE member=r.oid)
 AND NOT has_schema_privilege(current_user,'mano_care','USAGE')
 AND has_schema_privilege(current_user,'mano_owner_web','USAGE')
 AND NOT has_schema_privilege(current_user,'mano_owner_web','CREATE')
 AND NOT EXISTS(SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE n.nspname='mano_care' AND c.relkind IN ('r','v','p','m') AND (has_table_privilege(current_user,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') OR has_any_column_privilege(current_user,c.oid,'SELECT,INSERT,UPDATE,REFERENCES')))
 AND (SELECT count(*)=9 AND bool_and(p.prosecdef AND has_function_privilege(current_user,p.oid,'EXECUTE') AND NOT has_function_privilege('mano_care_app',p.oid,'EXECUTE')) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='mano_owner_web') AS restricted
 FROM pg_roles r CROSS JOIN pg_stat_ssl t WHERE r.rolname=current_user AND t.pid=pg_backend_pid()`);
 if(!r?.tls||!r.restricted)throw Error('Owner limited role, grants or TLS not verified');
 return true;
}
export function limitedOwnerServices(pool,env){
 const key=createHmac('sha256',familyKey(env)).update('mano-staff-auth-v1').digest();
 const denied=async()=>{throw Error('Unavailable for owner web');};
 return {
  provision:denied,
  dashboard:{
   async overview(data){fields(data,[]);const v=await result(pool,'SELECT mano_owner_web.overview() AS value');return {realFamilies:v.families,pending:v.pending,staff:v.staff,pharmacies:v.pharmacies,suspended:v.suspended,audit:true,staffEmailSchema:true};},
   async audit(data){fields(data,['before']);const b=data.before;if(b!==null&&(typeof b!=='string'||!/^\d{1,19}$/.test(b)))throw Error('Invalid cursor');const rows=array(await result(pool,'SELECT mano_owner_web.staff_audit($1::bigint) AS value',[b]));const p=page(rows,x=>x);return {events:p.items,next:p.next};},
   async createPharmacy(data){fields(data,['name','confirmed']);confirmed(data);return {status:'created',pharmacyId:await result(pool,'SELECT mano_owner_web.create_pharmacy($1) AS value',[text(data.name,100)])};},
   async pharmacyAccess(data){fields(data,['pharmacyId','action','confirmed']);confirmed(data);if(!['suspend','reopen'].includes(data.action))throw Error('Invalid action');return result(pool,'SELECT mano_owner_web.pharmacy_access($1::uuid,$2) AS value',[id(data.pharmacyId),data.action]);}
  },
  staff:{
   async list(data){fields(data,['after']);const rows=array(await result(pool,'SELECT mano_owner_web.staff_page($1::uuid) AS value',[cursor(data.after)]));const p=page(rows,r=>({accountId:r.id,label:r.label,pharmacy:r.pharmacy,active:r.active,pharmacyActive:r.pharmacy_active,pending:r.pending,hasKey:r.has_key,hasPassword:r.has_password}));return {emailSchemaAvailable:true,accounts:p.items,next:p.next};},
   async pharmacies(data){const all=Object.hasOwn(data??{},'includeInactive');fields(data,all?['after','includeInactive']:['after']);if(all&&data.includeInactive!==true)throw Error('Invalid inventory mode');const rows=array(await result(pool,'SELECT mano_owner_web.pharmacy_page($1::uuid) AS value',[cursor(data.after)]));const p=page(rows,r=>r);return {pharmacies:all?p.items:p.items.filter(r=>r.active).map(({id,name})=>({id,name})),next:p.next};},
   async create(data){fields(data,['label','pharmacyId','confirmed']);confirmed(data);return {status:'pending',accountId:await result(pool,'SELECT mano_owner_web.create_staff($1,$2::uuid) AS value',[text(data.label,80),id(data.pharmacyId)])};},
   async access(data){fields(data,['accountId','action','confirmed','verificationRef']);confirmed(data);if(!['approve','suspend'].includes(data.action)||(data.action==='suspend'&&data.verificationRef!==null))throw Error('Invalid action');const reference=data.action==='approve'?text(data.verificationRef,160):null;return {status:await result(pool,'SELECT mano_owner_web.staff_access($1::uuid,$2,$3) AS value',[id(data.accountId),data.action,reference])};},
   async setup(data){fields(data,['accountId','email','confirmed']);confirmed(data);const account=id(data.accountId),mail=emailAddress(data.email),code=randomBytes(32).toString('base64url');const status=await result(pool,'SELECT mano_owner_web.setup_staff($1::uuid,$2,$3,$4) AS value',[account,emailLookup(mail,key),encryptEmail(mail,account,key),digest(code)]);if(status!=='setup_issued')throw Error('Setup failed');return {status,code,expiresIn:900};}
  }
 };
}
export {role as limitedOwnerRole};
