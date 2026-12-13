import {readFileSync} from 'node:fs';
// Photo selection never grants clinical approval. The list is validated against
// the publication and identity registries during the normal web prebuild.
export function bindCareCardPhoto(input,medicine,strength){
  if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length!==2||
    typeof input.key!=='string'||input.confirmed!==true)return null;
  let registry;
  try{registry=JSON.parse(readFileSync(new URL('../../src/data/catalog-review/care-card-photo-options.json',import.meta.url),'utf8'));}catch{return null;}
  if(registry.schemaVersion!==1||registry.scope!=='pharmacist_attested_visual_reference_only'||!Array.isArray(registry.entries))return null;
  const photo=registry.entries.find(p=>p.key===input.key);
  if(!photo||photo.name!==medicine||photo.identity?.strength!==strength||!/^[a-f0-9]{64}$/.test(photo.sha256))return null;
  return {key:photo.key,sha256:photo.sha256};
}
