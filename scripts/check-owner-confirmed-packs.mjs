import fs from 'node:fs';
const profiles = JSON.parse(fs.readFileSync('src/data/clinical-rules/catalog-reference-profiles.json', 'utf8')).profiles;
const confirmations = JSON.parse(fs.readFileSync('src/data/clinical-rules/catalog-owner-confirmed-packs.json', 'utf8'));
const runtime = fs.readFileSync('src/domain/catalogReferenceProfiles.ts', 'utf8');
let failures = 0;
if (!runtime.includes('confirmedPack?.pack') || !runtime.includes("field !== 'pack'")) {
  console.error('OWNER CONFIRMATION RUNTIME OVERRIDE MISSING'); failures++;
}
if (confirmations.scope !== 'package_size_only' || confirmations.clinicalApprovalGranted !== false || confirmations.labelVerificationGranted !== false) {
  console.error('OWNER PACK SCOPE OR CLINICAL GATES INVALID'); failures++;
}
const exactOwnerPacks = new Map([
  ['family:truvital-ar', '400 گرم'],
  ['base:aptamil-pepti-2', '400 گرم'],
  ['family:nystatin-kimazi', '12 میلی‌لیتر'],
]);
const seen = new Set();
for (const item of confirmations.entries) {
  if (seen.has(item.key)) { console.error('DUPLICATE OWNER KEY', item.key); failures++; }
  seen.add(item.key);
  const profile = profiles.find(p => p.key === item.key);
  if (!profile) { console.error('MISSING PROFILE', item.key); failures++; continue; }
  if (!item.pack?.trim()) { console.error('EMPTY PACK', item.key); failures++; }
  if (!['resolved_owner_confirmed', 'resolved_prior_review'].includes(item.status)) {
    console.error('UNSUPPORTED PACK REVIEW STATUS', item.key); failures++;
  }
  if (item.status === 'resolved_owner_confirmed' && item.pack !== exactOwnerPacks.get(item.key)) {
    console.error('OWNER CONFIRMED PACK VALUE DRIFT', item.key); failures++;
  }
  if (item.status === 'resolved_owner_confirmed' && !['family:truvital-ar','base:aptamil-pepti-2','family:nystatin-kimazi'].includes(item.key)) {
    console.error('UNEXPECTED OWNER CONFIRMATION', item.key); failures++;
  }
}
for (const key of exactOwnerPacks.keys()) {
  if (!seen.has(key)) { console.error('MISSING OWNER CONFIRMED PACK', key); failures++; }
}
if (failures) { console.error(failures + ' owner-confirmation integrity errors'); process.exitCode = 1; }
else console.log('Owner-confirmed pack source and runtime override integrity OK');
