import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {buildCarePhotoOptions,findCarePhoto} from '../../src/domain/careCardPhotoOptions.ts';

// Never accept a URL, a family representative, an unverified reconstruction,
// or a client-supplied clinical identity. Recheck the live publication registry
// and actual bytes before attaching a visual to an immutable care card.
function registry(){
  const read=path=>JSON.parse(readFileSync(new URL('../../src/data/'+path,import.meta.url),'utf8'));
  return buildCarePhotoOptions(read('catalog-review/published-product-photos.json'),
    read('clinical-rules/unified-product-review.json'),read('clinical-rules/owner-catalog-scope-v71.json'),
    read('clinical-rules/catalog-storage-brand-review.json'));
}
function validBytes(option){
  for(const root of ['dist','public']){
    try{
      const data=readFileSync(new URL('../../'+root+option.path,import.meta.url));
      return createHash('sha256').update(data).digest('hex')===option.sha256;
    }catch{/* fall back to source asset when there is no built copy */}
  }
  return false;
}
export function bindCareCardPhoto(input,medicine,strength){
  if(!input||typeof input!=='object'||Array.isArray(input)||
    Object.keys(input).length!==3||!['key','sha256','confirmed'].every(k=>Object.hasOwn(input,k))||input.confirmed!==true)return null;
  try{
    const option=findCarePhoto(registry(),input,medicine,strength);
    return option&&validBytes(option)?{key:option.key,sha256:option.sha256}:null;
  }catch{return null;}
}
// Recheck the current registry for display after later removals/replacements.
// Do not replace a historical photo with a new hash or change card instructions.
export function currentCareCardPhoto(binding,medicine,strength){
  try{
    const option=findCarePhoto(registry(),binding,medicine,strength);
    return option?{key:option.key,sha256:option.sha256}:undefined;
  }catch{return undefined;}
}
