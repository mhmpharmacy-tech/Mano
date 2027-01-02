import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const master = JSON.parse(readFileSync(join(here, 'records.json'), 'utf8'));
const records = Object.entries(master.records);
const errors = [];
let amountProfiles = 0, amountEntries = 0;
for (const [key, record] of records) {
  if (!record.nameFa || !record.group) errors.push(key + ': missing identity');
  if (!Array.isArray(record.amountsByServing)) {
    errors.push(key + ': missing amounts array');
    continue;
  }
  if (record.amountsByServing.length) amountProfiles++;
  for (const entry of record.amountsByServing) {
    amountEntries++;
    if (Array.isArray(entry) && (entry[2] === 'طبق برچسب' || String(entry[1]).includes('گزارش تعارض'))) {
      errors.push(key + ': unresolved amount belongs in servingBasisReview');
    }
    if (!Array.isArray(entry) || entry.length !== 3 ||
        entry.some(value => typeof value !== 'string' || !value.trim())) {
      errors.push(key + ': invalid amount tuple');
    }
  }
  if (record.amountReview?.approvalGranted || record.sourceReview?.approvalGranted)
    errors.push(key + ': review cannot grant approval');
}
const sources = new Map();
for (const file of readdirSync(here)) {
  if (!file.endsWith('.json') || file === 'records.json') continue;
  const id = file.slice(0, -5);
  const source = JSON.parse(readFileSync(join(here, file), 'utf8'));
  sources.set(id, source);
  if (source.evidenceType === 'protocol_only' &&
      (source.resultsAvailable !== false || source.effect !== null)) {
    errors.push(id + ': a protocol cannot supply clinical results');
  }
  // Older reviews only have forward references.
  if (!Object.hasOwn(source, 'linkedProfileKeys')) continue;
  const keys = source.linkedProfileKeys;
  if (!Array.isArray(keys) || !keys.length || new Set(keys).size !== keys.length) {
    errors.push(id + ': invalid linkedProfileKeys');
    continue;
  }
  for (const key of keys) {
    const ids = master.records[key]?.evidenceIds;
    if (!Array.isArray(ids) || !ids.includes(id)) errors.push(id + ': missing reference from ' + key);
  }
}
for (const [key, record] of records) {
  const ids = record.evidenceIds;
  if (!Array.isArray(ids) || new Set(ids).size !== ids.length) {
    errors.push(key + ': invalid or duplicate evidenceIds');
    continue;
  }
  for (const id of ids) {
    if (!sources.has(id)) errors.push(key + ': unknown evidence ' + id);
    const keys = sources.get(id)?.linkedProfileKeys;
    if (Array.isArray(keys) && !keys.includes(key)) errors.push(key + ': absent from ' + id);
  }
}
if (process.argv[2]) {
  const baseline = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  const active = new Set(baseline.profiles.filter(p => p.catalogScope === 'active').map(p => p.key));
  for (const key of active) if (!Object.hasOwn(master.records, key)) errors.push(key + ': absent from master');
  for (const [key] of records) if (!active.has(key)) errors.push(key + ': not active in baseline');
}
const medicines = records.filter(([, r]) => r.group === 'medicine');
const unlinked = medicines.filter(([, r]) => !r.evidenceIds?.length).map(([key]) => key);
const protocolOnly = medicines.filter(([, r]) => Array.isArray(r.evidenceIds) &&
  r.evidenceIds.length && r.evidenceIds.every(id => sources.get(id)?.evidenceType === 'protocol_only')
).map(([key]) => key);
const medicineCoverage = { total: medicines.length, unlinked, protocolOnly };
console.log(JSON.stringify({ profiles: records.length, amountProfiles, amountEntries, medicineCoverage, errors }, null, 2));
if (errors.length) process.exitCode = 1;
