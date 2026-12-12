import http from 'node:http';
import { once } from 'node:events';
import { resolveReviewBuild, safeCareStartupCode } from './care-review-build.mjs';

// Route only the care API to the independently verified handler.
// Never fall through to the public app for an unavailable care request.
export function createSharedReviewRouter(publicApp){
  let care=null;
  return {
    enable(handler){if(typeof handler!=='function')throw Error('Invalid care handler');care=handler;},
    disable(){care=null;},
    handler(req,res){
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
  let reviewDist;
  try { reviewDist=resolveReviewBuild(); } catch { /* public fallback stays online */ }
  const publicApp=await createApp({runtimeState,productionDistDir:reviewDist,env:{...env,MANO_CLINICAL_SERVICE_ENABLED:'false',VITE_MANO_ONLINE_ENABLED:'false'}});
  const router=createSharedReviewRouter(publicApp);
  const server=http.createServer(router.handler);
  server.listen(port,'0.0.0.0');
  await once(server,'listening');
  console.log(JSON.stringify({publicWeb:true,careReview:'initializing',port}));
  let care;
  const initialization=(async()=>{
    try {
      const {prepareLiaraReview}=await import('../independent-backend/care/liara-host.mjs');
      care=await prepareLiaraReview(env);
      if(!runtimeState.shuttingDown){
        router.enable(care.handler);
        console.log(JSON.stringify({careReview:true,databaseTls:care.databaseTls}));
      }
    } catch(error) {
      console.error(JSON.stringify({careReview:false,publicWeb:true,code:safeCareStartupCode(error)}));
    }
  })();
  const stop=async()=>{
    if(runtimeState.shuttingDown)return;
    runtimeState.shuttingDown=true;
    router.disable();
    try {
      const result=await closeHttpServer(server);
      await initialization;
      await care?.close();
      if(result.forced)process.exitCode=1;
    } catch {process.exitCode=1;}
  };
  process.once('SIGINT',stop);
  process.once('SIGTERM',stop);
  return server;
}
