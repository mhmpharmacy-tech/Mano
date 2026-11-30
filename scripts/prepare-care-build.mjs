import { spawnSync } from 'node:child_process';
import { writeFileSync,rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const step=process.argv[2];
if(!['prepare','finish'].includes(step)) throw Error('Unknown build step');
const marker=new URL('../dist/.mano-care-review.json',import.meta.url);
if(process.env.MANO_CARE_LIARA_REVIEW!=='true'){
  // Do not allow a stale marker to authorize a later review launch.
  if(step==='finish')rmSync(marker,{force:true});
} else {
  if(process.env.VITE_MANO_PRIVATE_CARE!=='true'||process.env.VITE_MANO_ONLINE_ENABLED==='true'){
    throw Error('Review build requires private care and excludes the legacy online account path');
  }
  if(step==='prepare'){
    const result=spawnSync(process.platform==='win32'?'npm.cmd':'npm',
      ['ci','--prefix','independent-backend','--omit=dev','--ignore-scripts','--no-audit','--no-fund'],
      {cwd:fileURLToPath(new URL('../',import.meta.url)),stdio:'inherit'});
    if(result.error||result.status!==0)throw Error('Care dependency installation failed');
  } else {
    writeFileSync(marker,JSON.stringify({mode:'private-care-review',version:1}),{flag:'w'});
  }
}
