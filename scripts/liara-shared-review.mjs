import http from 'node:http';
import { once } from 'node:events';
import { safeCareStartupCode } from './care-review-build.mjs';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCareMountedSecrets } from '../independent-backend/care/mounted-runtime-secrets.mjs';
import { loadEdgeProbe } from '../independent-backend/care/edge-probe.mjs';

// Serve the validated public bundle while keeping the separately guarded care API.
export function resolvePublicWebBuild(root = fileURLToPath(new URL('../', import.meta.url))) {
  const dist = join(root, 'dist');
  const marker = JSON.parse(readFileSync(join(dist, 'mano-release.json'), 'utf8'));
  const index = readFileSync(join(dist, 'index.html'));
  if (marker.schemaVersion !== 1 || marker.buildKind !== 'public' ||
      createHash('sha256').update(index).digest('hex') !== marker.indexSha256) {
    throw new Error('PUBLIC_BUILD_INVALID');
  }
  return dist;
}

// Route only the care API to the independently verified handler.
// Never fall through to the public app for an unavailable care request.
export function createSharedReviewRouter(publicApp,edgeProbe=null){
  let care=null,owner=null;
  return {
    enable(handler){if(typeof handler!=='function')throw Error('Invalid care handler');care=handler;},
    disable(){care=null;},
    enableOwner(handler){if(typeof handler!=='function')throw Error('Invalid owner handler');owner=handler;},
    disableOwner(){owner=null;},
    handler(req,res){
      if(edgeProbe?.(req,res))return;
      if(/^\/admin(?:\/|\?|$)/i.test(req.url??'')){
        if(owner)return owner(req,res);
        res.writeHead(503,{'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'});
        res.end(JSON.stringify({code:'OWNER_UNAVAILABLE'}));return;
      }
      if(!/^\/api\/care(?:\/|\?|$)/i.test(req.url??''))return publicApp(req,res);
      if(care)return care(req,res);
      res.writeHead(503,{'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8',
        'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'});
      res.end(JSON.stringify({code:'CARE_UNAVAILABLE'}));
    },
  };
}

// The public listener starts before any care dependency import or DB connection.
// This remains review-only; no permission, origin, TLS or credential check is relaxed.
export async function startSharedLiaraReview(env=process.env){
  const {createApp}=await import('../server.ts');
  const {closeHttpServer}=await import('../server/webRuntime.ts');
  const port=Number(env.PORT??'3000');
  if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid application port');
  const runtimeState={shuttingDown:false};
  const publicDist=resolvePublicWebBuild();
  const publicApp=await createApp({runtimeState,productionDistDir:publicDist,env:{...env,MANO_CLINICAL_SERVICE_ENABLED:'false',VITE_MANO_ONLINE_ENABLED:'false'}});
  const router=createSharedReviewRouter(publicApp,loadEdgeProbe(env));
  const server=http.createServer(router.handler);
  server.listen(port,'0.0.0.0');
  await once(server,'listening');
  console.log(JSON.stringify({publicWeb:true,careReview:'initializing',port}));
  let care,owner;
  const initialization=(async()=>{
    try {
      const {prepareLiaraReview,readLiaraReviewConfig}=await import('../independent-backend/care/liara-host.mjs');
      const runtimeEnv=loadCareMountedSecrets(env);
      care=await prepareLiaraReview(runtimeEnv);
      if(!runtimeState.shuttingDown){
        router.enable(care.handler);
        console.log(JSON.stringify({careReview:true,databaseTls:care.databaseTls}));
      }
      if(runtimeEnv.MANO_CARE_OWNER_WEB_ENABLED==='true'&&!runtimeState.shuttingDown){
        try{
          const {site,peers}=readLiaraReviewConfig(runtimeEnv);
          const {prepareOwnerWeb}=await import('../independent-backend/care/owner-web-runtime.mjs');
          owner=await prepareOwnerWeb(runtimeEnv,site,peers);
          if(!runtimeState.shuttingDown){router.enableOwner(owner.handler);console.log('MANO limited owner route ready');}
        }catch{console.error('MANO limited owner route unavailable');}
      }
    } catch(error) {
      console.error(JSON.stringify({careReview:false,publicWeb:true,code:safeCareStartupCode(error)}));
    }
  })();
  const stop=async()=>{
    if(runtimeState.shuttingDown)return;
    runtimeState.shuttingDown=true;
    router.disable();router.disableOwner();
    try {
      const result=await closeHttpServer(server);
      await initialization;
      await owner?.close();await care?.close();
      if(result.forced)process.exitCode=1;
    } catch {process.exitCode=1;}
  };
  process.once('SIGINT',stop);
  process.once('SIGTERM',stop);
  return server;
}
