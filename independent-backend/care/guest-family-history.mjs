import {guestDigest,openGuestCard} from './guest-card-envelope.mjs';
import {readGuestRuntimeKeys} from './guest-runtime.mjs';
import {exactBodyFields} from './request-policy.mjs';
import {CareError} from './errors.mjs';
import {guestCardView} from './guest-preview-routes.mjs';
const token=/^[A-Za-z0-9_-]{43}$/,hex=/^[a-f0-9]{64}$/;
const validCursor=c=>c===null||(exactBodyFields(c,['before','digest'])&&typeof c.before==='string'&&c.before.length<=40&&/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d{1,6})?[+-]\d{2}(?::\d{2})?$/.test(c.before)&&typeof c.digest==='string'&&hex.test(c.digest));
const authorize=actor=>{if(actor?.role!=='family')throw new CareError(403,'NOT_ALLOWED');};
export function createGuestFamilyHistory(guestKey){
 return {
  async adopt(client,actor,body,view){
   authorize(actor);
   if(!exactBodyFields(body,['locator','consent'])||body.consent!=='guest-history-v1'||typeof body.locator!=='string'||!token.test(body.locator)||typeof view!=='string'||!token.test(view))throw new CareError(400,'GUEST_UNAVAILABLE');
   const {rows:[r]}=await client.query('SELECT mano_care.adopt_guest_history($1,$2,$3) AS ok',[guestDigest(body.locator),guestDigest(view),body.consent]);
   if(r?.ok!==true)throw new CareError(409,'GUEST_UNAVAILABLE');
   return {ok:true};
  },
  async list(client,actor,body){
   authorize(actor);
   if(!exactBodyFields(body,['cursor'])||!validCursor(body.cursor))throw new CareError(400,'INVALID_INPUT');
   const {rows}=await client.query('SELECT * FROM mano_care.list_my_guest_history($1,$2)',[body.cursor?.before??null,body.cursor?.digest??null]);
   const items=rows.map(r=>{
    let card=null;
    if(r.status==='saved')try{
     card=guestCardView({card:openGuestCard(r.card_cipher,guestKey,{locatorDigest:r.locator_digest,issuerId:r.issuer_id,pharmacyId:r.pharmacy_id}),issuedAt:r.issued_at});
    }catch{/* No invalid or unauthenticated plaintext. */}
    return {id:r.locator_digest,savedAt:r.saved_at,status:card?'saved':r.status==='withdrawn'?'withdrawn':'unavailable',...(card?{card}:{})};
   });
   const last=rows.at(-1);
   return {items,nextCursor:rows.length===20?{before:last.saved_at,digest:last.locator_digest}:null};
  },
  async discard(client,actor,body){
   authorize(actor);
   if(!exactBodyFields(body,['id'])||typeof body.id!=='string'||!hex.test(body.id))throw new CareError(400,'INVALID_INPUT');
   const {rows:[r]}=await client.query('SELECT mano_care.discard_my_guest_history($1) AS ok',[body.id]);
   if(r?.ok!==true)throw new CareError(404,'GUEST_UNAVAILABLE');
   return {ok:true};
  }
 };
}
export async function prepareGuestFamilyHistory(pool,status,env){
 if(env.MANO_CARE_GUEST_ADOPTION_ENABLED!=='true'||env.MANO_CARE_GUEST_PREVIEW_ENABLED!=='true'||
 env.MANO_CARE_FAMILY_PHONE_ENABLED!=='true'||status?.databaseTls!==true||env.MANO_CARE_EDGE_CONFIRMED!=='true')return null;
 try{
  const {rows:[r]}=await pool.query(`WITH expected(signature) AS (VALUES ('adopt_guest_history(text,text,text)'),('list_my_guest_history(timestamptz,text)'),('discard_my_guest_history(text)'))
 SELECT current_database()='mano_care' AND current_user='mano_care_app'
 AND NOT has_table_privilege(current_user,'mano_care.guest_family_history','SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
 AND NOT has_any_column_privilege(current_user,'mano_care.guest_family_history','SELECT,INSERT,UPDATE,REFERENCES')
 AND (SELECT count(*)=3 AND bool_and(p.prosecdef AND p.proowner<>r.oid AND p.proconfig=ARRAY['search_path=pg_catalog']::text[]
 AND has_function_privilege(current_user,p.oid,'EXECUTE')
 AND NOT EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE a.grantee=0 AND a.privilege_type='EXECUTE'))
 FROM expected e JOIN pg_proc p ON p.oid=to_regprocedure('mano_care.'||e.signature) CROSS JOIN pg_roles r WHERE r.rolname=current_user) AS ok`);
  if(!r?.ok)return null;
  const {guestKey}=readGuestRuntimeKeys();
  return createGuestFamilyHistory(guestKey);
 }catch{return null;}
}
