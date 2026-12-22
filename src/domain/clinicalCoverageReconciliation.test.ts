import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {unifiedProductReview,validateUnifiedProductReview,ownerCatalogVisibleProducts,ownerScopedClinicalCoverage} from './unifiedProductReview.ts';
import {ingredientReviewRegistry,ingredientReviewFor} from './ingredientClinicalReview.ts';

test('coverage reconciliation queue exactly matches unlinked medicine, supplement and cough products',()=>{
 const q=JSON.parse(readFileSync(new URL('../../docs/review/clinical-coverage-reconciliation-20261203.json',import.meta.url),'utf8')) as {
  mode:string;counts:{catalog:number;profiles:number;linked:number;pending:number};
  items:Array<{productKey:string;group:string;name:string;reportedIdentity:unknown;reportedIngredients:string[];sourceStatus:string;sourceUrls:string[];duplicateCandidates:string[];status:string;clinicalApproved:boolean;labelVerified:boolean;dose:unknown;identityEvidenceReview?:{status?:string;note?:string;clinicalReferences?:string[];integrationBlocker?:string}}>;
  completedIdentityLinks:Array<{productKey:string;profileId?:string;linkedProfileId?:string}>;
 };
 assert.equal(q.mode,'coverage_reconciliation_review_only');
 assert.equal(validateUnifiedProductReview(),true);
 const catalog=unifiedProductReview.items;
 const profiles=ingredientReviewRegistry.profiles;
 const links=profiles.flatMap(p=>p.productKeys);
 assert.equal(links.length,new Set(links).size);
 const byKey=new Map(catalog.map(p=>[p.key,p]));
 for(const p of profiles){
  assert.equal(p.clinicalApproved,false,p.id);
  assert.equal(p.labelVerified,false,p.id);
  assert.equal(p.dose,null,p.id);
  for(const key of p.productKeys){
   const product=byKey.get(key);
   assert.ok(product,key);
   assert.equal(ingredientReviewFor(product)?.id,p.id,key);
  }
 }
 const linked=new Set(links);
 const expected=catalog.filter(p=>['medicine','supplement','cough'].includes(p.group)&&!linked.has(p.key)).map(p=>p.key).sort();
 assert.equal(new Set(q.items.map(p=>p.productKey)).size,q.items.length);
 assert.deepEqual(q.items.map(p=>p.productKey).sort(),expected);
 assert.deepEqual(q.counts,{catalog:catalog.length,profiles:profiles.length,linked:linked.size,pending:expected.length});
 for(const p of q.items){
  const row=byKey.get(p.productKey);
  assert.ok(row,p.productKey);
  assert.equal(p.group,row.group,p.productKey);
  assert.equal(p.name,row.name,p.productKey);
  assert.deepEqual(p.reportedIdentity,row.reportedIdentity,p.productKey);
  assert.deepEqual(p.reportedIngredients,row.ingredients,p.productKey);
  assert.equal(p.sourceStatus,row.sourceStatus,p.productKey);
  assert.deepEqual(p.sourceUrls,row.sources,p.productKey);
  assert.deepEqual(p.duplicateCandidates,row.duplicateCandidates,p.productKey);
  assert.ok(['NEEDS_STRUCTURED_IDENTITY','SOURCE_CONFLICT','NEEDS_FORMULATION_RECONCILIATION','REPORTED_IDENTITY_PENDING_LOCAL_LABEL','CARTON_TRANSCRIBED_PENDING_PROFILE_REVIEW'].includes(p.status),p.productKey);
  if (p.status === 'REPORTED_IDENTITY_PENDING_LOCAL_LABEL') {
   assert.equal(row.sourceStatus, 'manufacturer_reference', p.productKey);
   assert.ok(row.reportedIdentity, p.productKey);
   assert.ok(row.reportedIdentity.active && row.reportedIdentity.form, p.productKey);
   assert.equal(row.reportedIdentity.strength, null, p.productKey);
  }
  assert.equal(ingredientReviewFor(row),null,p.productKey);
  assert.equal(p.clinicalApproved,false,p.productKey);
  assert.equal(p.labelVerified,false,p.productKey);
  assert.equal(p.dose,null,p.productKey);
 }
 const completedKeys=new Set<string>();
 for(const row of q.completedIdentityLinks){
  assert.equal(completedKeys.has(row.productKey),false,row.productKey);
  completedKeys.add(row.productKey);
  const profileId=row.profileId??row.linkedProfileId;
  assert.ok(profileId,row.productKey);
  assert.equal(profiles.find(p=>p.productKeys.includes(row.productKey))?.id,profileId,row.productKey);
  assert.ok(!q.items.some(p=>p.productKey===row.productKey),row.productKey);
 }
});

test('pediatric sleep products remain evidence-reviewed, non-executable and unlinked',()=>{
 const q=JSON.parse(readFileSync(new URL('../../docs/review/clinical-coverage-reconciliation-20261203.json',import.meta.url),'utf8')) as {
  items:Array<{productKey:string;group:string;status:string;clinicalApproved:boolean;labelVerified:boolean;dose:unknown;identityEvidenceReview?:{status?:string;note?:string;clinicalReferences?:string[];integrationBlocker?:string}}>;
 };
 const expected:Record<string,string>={
  'base:pediabest-sleep':'SOURCE_CONFLICT',
  'base:arsham-baby-sleep':'NEEDS_FORMULATION_RECONCILIATION',
  'base:kharazmi-meldox':'NEEDS_STRUCTURED_IDENTITY',
  'base:amivital-melatonin-25':'NEEDS_STRUCTURED_IDENTITY',
  'base:vitaviva-melatonight':'NEEDS_STRUCTURED_IDENTITY',
  'family:aras-co-night-60':'NEEDS_FORMULATION_RECONCILIATION'
 };
 for(const [key,status] of Object.entries(expected)){
  const row=q.items.find(x=>x.productKey===key);
  assert.ok(row,key);
  assert.equal(row.status,status,key);
  assert.equal(row.clinicalApproved,false,key);
  assert.equal(row.labelVerified,false,key);
  assert.equal(row.dose,null,key);
  assert.equal(row.identityEvidenceReview?.status,'REPORTED_NOT_VERIFIED',key);
  assert.ok((row.identityEvidenceReview?.clinicalReferences?.length??0)>=4,key);
  assert.ok(row.identityEvidenceReview?.integrationBlocker,key);
 }
 const coNight=q.items.find(x=>x.productKey==='family:aras-co-night-60');
 assert.equal(coNight?.group,'cough');
 assert.ok(coNight?.identityEvidenceReview?.note?.includes('not a melatonin sleep product'));
});

test('Iranian market worksheet retains source attribution and disputed identity fields', () => {
 type MarketDraft = {
  reportedComponents: string[];
  reportedForm: string;
  reportedPack: {value: number; unit: string} | null;
  sources: string[];
 };
 const queue = JSON.parse(readFileSync(new URL('../../docs/review/clinical-coverage-reconciliation-20261203.json', import.meta.url), 'utf8')) as {
  items: Array<{productKey: string; identityEvidenceReview: {iranMarketDraft?: MarketDraft}}>;
 };
 const drafts = new Map(queue.items.map(row => [row.productKey, row.identityEvidenceReview.iranMarketDraft]));
 for (const draft of drafts.values()) {
  if (!draft) continue;
  assert.deepEqual(Object.keys(draft).sort(), ['reportedComponents', 'reportedForm', 'reportedPack', 'sources']);
  assert.ok(Array.isArray(draft.reportedComponents) && draft.reportedComponents.every(s => s.trim()));
  assert.ok(draft.reportedForm.trim());
  if (draft.reportedPack) {
   assert.ok(draft.reportedPack.value > 0 && Number.isFinite(draft.reportedPack.value));
   assert.ok(['mL', 'sachet', 'capsule'].includes(draft.reportedPack.unit));
  }
  assert.ok(draft.sources.length && draft.sources.every(s => new URL(s).protocol === 'https:'));
 }
 assert.equal(drafts.get('family:bb-cold-goldaru')?.reportedPack, null);
 assert.deepEqual(drafts.get('family:pediabest-cough')?.reportedComponents, []);
 const fefol = unifiedProductReview.items.find(p => p.key === 'base:intrapharm-fefol-kids');
 assert.equal(fefol?.reportedIdentity?.strength, null);
 assert.equal(fefol?.reportedIdentity?.pack, '15 mL');
});

test('Sanostol carton variants retain distinct nutrient panels per 5 mL', () => {
 const variants = [
  {id: 'multi-sanostol', d3: 800, b12: 5, mineral: null},
  {id: 'sanostol-plus-iron', d3: 400, b12: 5, mineral: {name: 'iron', value: 10, salt: 86.4}},
  {id: 'sanostol-plus-zinc', d3: 400, b12: 0.5, mineral: {name: 'zinc', value: 5, salt: 35}},
 ];
 for (const {id, d3, b12, mineral} of variants) {
  const panel = JSON.parse(readFileSync(new URL(`../../docs/review/iran-cartons-20261203/${id}.json`, import.meta.url), 'utf8')) as {
   productKey: string; compositionBasis: {value: number; unit: string};
   composition: Array<{nutrient: string; amount: number; unit: string; labelForm?: {amount?: number}}>;
  };
  assert.equal(panel.productKey, 'base:' + id);
  assert.deepEqual(panel.compositionBasis, {value: 5, unit: 'mL'});
  const product = unifiedProductReview.items.find(p => p.key === panel.productKey);
  assert.ok(product, panel.productKey);
  assert.ok(product.reportedIdentity, panel.productKey);
  assert.equal(product.pack, '155 mL');
  assert.equal(product.reportedIdentity.pack, product.pack);
  assert.equal(product.ingredients.length, panel.composition.length);
  assert.equal(product.clinicalApproved, false);
  assert.equal(product.labelVerified, false);
  const profile = ingredientReviewFor(product);
  assert.ok(profile, panel.productKey);
  assert.equal(profile.dose, null);
  assert.equal(profile.clinicalApproved, false);
  assert.equal(profile.labelVerified, false);
  const nutrient = (key: string) => panel.composition.find(row => row.nutrient === key);
  assert.equal(nutrient('D3')?.amount, d3);
  assert.equal(nutrient('D3')?.unit, 'IU');
  assert.equal(nutrient('B12')?.amount, b12);
  assert.equal(nutrient('B12')?.unit, 'mcg');
  assert.deepEqual(panel.composition.filter(row => row.nutrient === 'calcium').map(row => row.amount),
   id === 'sanostol-plus-iron' ? [5, 2.3] : []);
  assert.deepEqual(panel.composition.filter(row => ['iron', 'zinc'].includes(row.nutrient)).map(row => row.nutrient),
   mineral ? [mineral.name] : []);
  if (mineral) {
   assert.equal(nutrient(mineral.name)?.amount, mineral.value);
   assert.equal(nutrient(mineral.name)?.unit, 'mg');
   assert.equal(nutrient(mineral.name)?.labelForm?.amount, mineral.salt);
  }
  assert.deepEqual(product.ingredients.map(value => value.split(' — ')[1]),
   panel.composition.map(row => `${row.amount} ${row.unit} / 5 mL`));
 }
});

test('Fefol Kids flavors share a catalog record while strength stays presentation-specific', () => {
 const panel = JSON.parse(readFileSync(new URL('../../docs/review/iran-cartons-20261203/intrapharm-fefol-kids.json', import.meta.url), 'utf8'));
 const rows = unifiedProductReview.items.filter(p => p.id === 'intrapharm-fefol-kids');
 assert.equal(rows.length, 1);
 assert.equal(rows[0].reportedIdentity?.strength, null);
 assert.equal(panel.productKey, rows[0].key);
 assert.deepEqual(panel.picturedPanel.compositionBasis, {value: 1, unit: 'mL'});
 assert.equal(panel.picturedPanel.amount, 7);
 assert.equal(panel.picturedPanel.unit, 'mg');
 assert.equal(panel.picturedPanel.servingsPerContainer, 15);
 assert.equal(panel.picturedPanel.flavor, null);
 const [seven, fourteen] = panel.brandPresentations;
 assert.equal(seven.amount, 7);
 assert.equal(new Set(seven.flavorsFa).size, 7);
 assert.equal(fourteen.amount, 14);
 assert.equal(fourteen.volumeBasisFromPicturedPanelMl, null);
 assert.ok(fourteen.flavorsFa.includes('پرتقال') && seven.flavorsFa.includes('پرتقال'));
 assert.ok(rows[0].note?.includes('۷ میلی‌گرم در هر ۱ میلی‌لیتر'));
});


test('supplementary source reviews cannot authorize local labels, clinical mapping or doses',()=>{
 type SupplementaryReview={status:unknown;verifiedLocalLabel:unknown;eligibleForClinicalMapping:unknown;clinicalApproved:unknown;labelVerified:unknown;dose:unknown};
 const q=JSON.parse(readFileSync(new URL('../../docs/review/clinical-coverage-reconciliation-20261203.json',import.meta.url),'utf8')) as {
  items:Array<{productKey:string;identityEvidenceReview?:Record<string,unknown>}>;
 };
 let count=0;
 for(const product of q.items){
  for(const [key,value] of Object.entries(product.identityEvidenceReview??{})){
   if(!key.startsWith('supplementarySourceReview'))continue;
   count++;
   assert.ok(value&&typeof value==='object',product.productKey);
   const review=value as SupplementaryReview;
   assert.equal(review.status,'REPORTED_NOT_VERIFIED',product.productKey);
   assert.equal(review.verifiedLocalLabel,false,product.productKey);
   assert.equal(review.eligibleForClinicalMapping,false,product.productKey);
   assert.equal(review.clinicalApproved,false,product.productKey);
   assert.equal(review.labelVerified,false,product.productKey);
   assert.equal(review.dose,null,product.productKey);
  }
 }
 assert.ok(count>=41,'Existing supplementary reviews must remain covered');
});


test('release blocker snapshot reconciles exact product keys across clinical, identity and preparation storage queues',()=>{
 const doc=(name:string)=>JSON.parse(readFileSync(new URL('../../docs/review/'+name+'.json',import.meta.url),'utf8'));
 const ledger=doc('release-blocker-reconciliation-20261205');
 const pending=doc('clinical-coverage-reconciliation-20261203');
 const prep=doc('oral-preparation-coverage-20261205');
 const registry=JSON.parse(readFileSync(new URL('../data/clinical-rules/catalog-storage-brand-review.json',import.meta.url),'utf8'));
 const dossiers=JSON.parse(readFileSync(new URL('../data/clinical-rules/international-clinical-dossiers.json',import.meta.url),'utf8'));
 const expected=new Map<string,Set<string>>();
 const add=(key:string,reason:string)=>{if(!expected.has(key))expected.set(key,new Set());expected.get(key)!.add(reason);};
 for(const row of pending.items)add(row.productKey,row.status);
 for(const row of registry.identityConflicts){assert.equal(row.status,'unresolved');add(row.key,'UNRESOLVED_PRODUCT_IDENTITY');assert.ok(!registry.brandGroups.some((g:{keys:string[]})=>g.keys.includes(row.key)));}
 const states:Record<string,string>={NO_EXACT_STORAGE_RECORD:'NO_EXACT_STORAGE_RECORD',PROVISIONAL_OR_COMPARATOR_ONLY:'COMPARATOR_STORAGE_ONLY',MANUFACTURER_PUBLISHED_PREPARATION_LIMIT_PHYSICAL_PACK_PENDING:'PHYSICAL_PACK_STORAGE_PENDING'};
 for(const row of prep.items){assert.ok(states[row.evidenceStatus],row.productKey);add(row.productKey,states[row.evidenceStatus]);}
 const catalog=unifiedProductReview.items;
 const byKey=new Map(catalog.map(p=>[p.key,p]));
 assert.equal(ledger.mode,'internal_release_blocker_snapshot');assert.equal(ledger.queue.length,expected.size);assert.equal(new Set(ledger.queue.map((r:{productKey:string})=>r.productKey)).size,expected.size);
 for(const row of ledger.queue){const p=byKey.get(row.productKey);assert.ok(p,row.productKey);assert.equal(row.group,p.group);assert.deepEqual(row.reasons,[...(expected.get(row.productKey)??[])].sort());assert.equal(row.priority,row.reasons.includes('UNRESOLVED_PRODUCT_IDENTITY')||row.reasons.includes('NO_EXACT_STORAGE_RECORD')?'P0_EXACT_IDENTITY_OR_STORAGE':'P1_RECONCILE_EVIDENCE');assert.equal(row.clinicalApproved,false);assert.equal(row.labelVerified,false);assert.equal(row.doseCalculationEligible,false);assert.equal(p.clinicalApproved,false);assert.equal(p.labelVerified,false);}
 assert.equal(ledger.counts.catalog,catalog.length);assert.equal(ledger.counts.priorityQueueUnique,expected.size);assert.equal(ledger.counts.ingredientLinked,ingredientReviewRegistry.profiles.flatMap(p=>p.productKeys).length);assert.equal(ledger.counts.dossierOnly,dossiers.dossiers.flatMap((p:{productKeys:string[]})=>p.productKeys).length);assert.equal(ledger.counts.clinicalReferenceCoverage,ledger.counts.ingredientLinked+ledger.counts.dossierOnly);assert.equal(ledger.counts.outsideIngredientDossierScope,catalog.length-ledger.counts.clinicalReferenceCoverage);assert.equal(ledger.counts.unresolvedIdentity,registry.identityConflicts.length);assert.equal(ledger.counts.storageRecords,registry.storage.length);assert.equal(ledger.counts.storageNoExactRecord,prep.items.filter((p:{evidenceStatus:string})=>p.evidenceStatus==='NO_EXACT_STORAGE_RECORD').length);assert.equal(ledger.counts.catalogClinicalApproved,catalog.filter(p=>p.clinicalApproved).length);assert.equal(ledger.counts.catalogLabelVerified,catalog.filter(p=>p.labelVerified).length);assert.equal(ledger.counts.catalogPhotoApproved,catalog.filter(p=>p.photoApproved).length);
});


test('owner-visible clinical coverage excludes hidden records without destroying source evidence',()=>{
 const all=unifiedProductReview.items;
 const visible=ownerCatalogVisibleProducts(all);
 assert.equal(all.length,550);
 assert.equal(visible.length,530);
 const removedKeys=['family:acetaminophen-daroupakhsh-rectal-325','family:salbutamol-daroupakhsh-120'];
 const removedLinked=all.filter(p=>removedKeys.includes(p.key)&&ingredientReviewFor(p)!==null).length;
 assert.deepEqual(ownerScopedClinicalCoverage(),{sourceRecords:550,visibleRecords:530,excludedRecords:20,eligible:392,linked:314-removedLinked,pending:78+removedLinked,excludedLinked:13+removedLinked,excludedPending:6-removedLinked});
 assert.equal(all.filter(p=>p.clinicalApproved||p.labelVerified||p.photoApproved).length,0);
});
