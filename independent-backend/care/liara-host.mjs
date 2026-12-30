import {careRuntimeOptions} from './runtime-options.mjs';
import { prepareConsultationNotifications } from './consultation-notifications.mjs';
import http from 'node:http';
import { isIP } from 'node:net';
import { once } from 'node:events';
import { resolveReviewBuild } from '../../scripts/care-review-build.mjs';
import { careApp } from './host.mjs';
import { checkedOrigin } from './connection-preflight.mjs';
import { connectDatabase,verifyDatabase } from './database.mjs';
import { closeHttpServer } from '../../server/webRuntime.ts';
import { prepareFamilyAuth } from './family-auth.mjs';
import { prepareStaffAuth } from './staff-auth.mjs';
import { prepareGuestRuntime } from './guest-runtime.mjs';
import { prepareFamilyPhone } from './family-phone.mjs';
import { prepareSmsNoticeWorker } from './sms-notice-worker.mjs';
import {prepareSmsNoticeConsent,createSmsNoticeConsent} from './sms-notice-consent.mjs';
import {prepareGuestInviteQueue} from './guest-invite-delivery.mjs';
import {prepareGuestFamilyHistory} from './guest-family-history.mjs';
import {prepareFamilyDualSignup} from './family-dual-signup.mjs';

function peerAddress(value){
  const address=String(value??'').trim();
  return address.startsWith('::ffff:')&&isIP(address.slice(7))===4?address.slice(7):address;
}
export function trustedPeers(value){
  const addresses=String(value??'').split(',').map(peerAddress);
  if(!addresses.length||addresses.some(a=>!isIP(a)||a==='0.0.0.0'||a==='::'))throw Error('Exact trusted proxy addresses required');
  return new Set(addresses);
}

export function readLiaraReviewConfig(env=process.env){
  if(env.MANO_CARE_ENABLED!=='true'||env.MANO_CARE_LIARA_REVIEW!=='true'||
    env.MANO_CARE_EDGE_CONFIRMED!=='true'||env.MANO_CARE_OPERATOR_URL||
    env.MANO_CARE_TEST_DISPOSABLE==='true')throw Error('Private review configuration required');
  const site=checkedOrigin(env.MANO_CARE_ORIGIN,false,true);
  if(site.port)throw Error('Standard HTTPS origin required');
  const peers=trustedPeers(env.MANO_CARE_EDGE_PROXY_IPS);
  const port=Number(env.PORT??'3000');
  if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid application port');
  return {site,peers,port};
}

// The edge must have been verified to terminate HTTPS and overwrite forwarded
// scheme headers. Never trust a header from a peer outside the exact allowlist.
export function createLiaraReviewHandler(pool,site,dist,peers,familyAuth=null,staffAuth=null,notifications=null,options={}){
  const app=careApp(pool,site,dist,familyAuth,staffAuth,notifications,options);
  return (req,res)=>{
    if(!peers.has(peerAddress(req.socket.remoteAddress))||
      req.headers.host!==site.host||req.headers['x-forwarded-proto']!=='https'){
      res.writeHead(403,{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'});
      res.end('Forbidden');return;
    }
    app(req,res);
  };
}

export function createLiaraReviewServer(pool,site,dist,peers,familyAuth=null,staffAuth=null,notifications=null,options={}){
  return http.createServer(createLiaraReviewHandler(pool,site,dist,peers,familyAuth,staffAuth,notifications,options));
}

// Optional guest startup may fail closed without taking existing Care offline.
async function reviewOptions(pool,status,env,options,familyAuth){
  let configured=options;
  try{
    const guest=await prepareGuestRuntime(pool,status,env);
    if(guest)configured={...configured,guestPreview:guest};
  }catch{console.error('Optional Care guest preview unavailable');}
  const familyPhone=await prepareFamilyPhone(pool,status,env);
  if(!familyPhone)return configured;
  configured={...configured,familyPhone};
  const familyDualSignup=await prepareFamilyDualSignup(pool,status,env,Boolean(familyAuth?.signup&&familyPhone.recoveryEnabled));
  if(familyDualSignup)configured={...configured,familyDualSignup};
  if(configured.guestPreview){const history=await prepareGuestFamilyHistory(pool,status,env);if(history)configured={...configured,guestPreview:{...configured.guestPreview,history}};}
  const consent=await prepareSmsNoticeConsent(pool,false);
  if(!consent)return configured;
  const worker=await prepareSmsNoticeWorker(env);
  if(worker?.guestInviteReady&&configured.guestPreview?.issueEnabled===true){
    const queueInvite=await prepareGuestInviteQueue(pool,true);
    if(queueInvite)configured={...configured,guestPreview:{...configured.guestPreview,queueInvite}};
  }
  return {...configured,smsNoticeConsent:worker?createSmsNoticeConsent(pool,true):consent,smsNoticeWorker:worker};
}
async function pruneReview(pool,options){
  await pool.query('SELECT mano_care.prune_expired()');
  await options.guestPreview?.prune();
  if(options.familyPhone&&!options.guestPreview)await pool.query('SELECT mano_care.purge_expired_family_sms()');
}

// Initialize only the guarded care request handler, never a second public listener.
export async function prepareLiaraReview(env=process.env){
  const {site,peers}=readLiaraReviewConfig(env);
  const dist=resolveReviewBuild();
  const pool=connectDatabase(env.MANO_CARE_DATABASE_URL,env.MANO_CARE_DB_CA_FILE,false,env);
  let options;
  try {
    const status=await verifyDatabase(pool);
    const familyAuth=await prepareFamilyAuth(pool,env);
    const staffAuth=await prepareStaffAuth(pool,env);
    const notifications=await prepareConsultationNotifications(pool,env);
    options=await reviewOptions(pool,status,env,careRuntimeOptions(env),familyAuth);
    const handler=createLiaraReviewHandler(pool,site,dist,peers,familyAuth,staffAuth,notifications,options);
    const timer=setInterval(()=>pruneReview(pool,options).catch(()=>console.error('Pruning unavailable')),60000);
    timer.unref();
    return {handler,databaseTls:status.databaseTls,close:async()=>{clearInterval(timer);notifications?.close();await options?.smsNoticeWorker?.close();await pool.end();}};
  } catch(error){
    await options?.smsNoticeWorker?.close().catch(()=>{});
    await pool.end().catch(()=>{});
    throw error;
  }
}

export async function startLiaraReview(env=process.env){
  const {site,peers,port}=readLiaraReviewConfig(env);
  const dist=resolveReviewBuild();
  const pool=connectDatabase(env.MANO_CARE_DATABASE_URL,env.MANO_CARE_DB_CA_FILE,false,env);
  let server,timer,stopping=false,options;
  try {
    const status=await verifyDatabase(pool);
    const familyAuth=await prepareFamilyAuth(pool,env);
    const staffAuth=await prepareStaffAuth(pool,env);
    const notifications=await prepareConsultationNotifications(pool,env);
    options=await reviewOptions(pool,status,env,careRuntimeOptions(env),familyAuth);
    server=createLiaraReviewServer(pool,site,dist,peers,familyAuth,staffAuth,notifications,options);
    server.listen(port,'0.0.0.0');
    await once(server,'listening');
    console.log(JSON.stringify({careReview:true,databaseTls:status.databaseTls,port}));
    timer=setInterval(()=>pruneReview(pool,options).catch(()=>console.error('Pruning unavailable')),60000);
    const stop=async()=>{
      if(stopping)return;stopping=true;clearInterval(timer);notifications?.close();
      try {await closeHttpServer(server);await options?.smsNoticeWorker?.close();await pool.end();}
      catch {process.exitCode=1;}
    };
    process.once('SIGINT',stop);process.once('SIGTERM',stop);
  } catch(error) {
    clearInterval(timer);
    await options?.smsNoticeWorker?.close().catch(()=>{});
    if(server?.listening)await closeHttpServer(server);
    await pool.end().catch(()=>{});
    throw error;
  }
}
