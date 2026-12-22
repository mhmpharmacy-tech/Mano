import { createRequire } from 'node:module';
import { writeFileSync,rmSync } from 'node:fs';
const require=createRequire(new URL('../package.json',import.meta.url));

const step=process.argv[2];
if(!['prepare','finish'].includes(step)) throw Error('Unknown build step');
const outDir=process.env.MANO_CARE_BUILD_OUT_DIR??'dist';
if(!['dist','dist-care-review'].includes(outDir))throw Error('Invalid care build output directory');
const marker=new URL('../'+outDir+'/.mano-care-review.json',import.meta.url);
if(process.env.MANO_CARE_LIARA_REVIEW!=='true'){
  // Do not allow a stale marker to authorize a later review launch.
  if(step==='finish')rmSync(marker,{force:true});
} else {
  if(process.env.VITE_MANO_PRIVATE_CARE!=='true'||process.env.VITE_MANO_ONLINE_ENABLED==='true'){
    throw Error('Review build requires private care and excludes the legacy online account path');
  }
  if(step==='prepare'){
    // Liara preserves the root production node_modules, not necessarily a nested
    // npm installation. Verify the root dependencies installed by npm ci.
    for(const name of ['pg','@simplewebauthn/server'])require.resolve(name);
  } else {
    writeFileSync(marker,JSON.stringify({mode:'private-care-review',version:1}),{flag:'w'});
  }
}
