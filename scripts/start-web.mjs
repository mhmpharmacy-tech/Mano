import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Existing website remains the default. No automatic fallback from a failed care launch.
if(process.env.MANO_CARE_LIARA_REVIEW==='true'){
  try {
    const {startLiaraReview}=await import('../independent-backend/care/liara-host.mjs');
    await startLiaraReview();
  } catch {
    console.error('MANO care review startup refused; verify build, private database and trusted ingress configuration.');
    process.exitCode=1;
  }
} else {
  const child=spawn(process.execPath,['--import','tsx',fileURLToPath(new URL('../server.ts',import.meta.url))],{stdio:'inherit'});
  for(const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>child.kill(signal));
  child.once('error',()=>{console.error('MANO website startup failed');process.exitCode=1;});
  child.once('exit',(code,signal)=>{process.exitCode=code??(signal==='SIGINT'?130:143);});
}
