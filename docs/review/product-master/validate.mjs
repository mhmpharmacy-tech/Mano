import { readFileSync } from 'node:fs';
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
    if (!Array.isArray(entry) || entry.length !== 3 ||
        entry.some(value => typeof value !== 'string' || !value.trim())) {
      errors.push(key + ': invalid amount tuple');
    }
  }
  if (record.amountReview?.approvalGranted || record.sourceReview?.approvalGranted)
    errors.push(key + ': review cannot grant approval');
}
if (process.argv[2]) {
  const baseline = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  const active = new Set(baseline.profiles.filter(p => p.catalogScope === 'active').map(p => p.key));
  for (const key of active) if (!Object.hasOwn(master.records, key)) errors.push(key + ': absent from master');
  for (const [key] of records) if (!active.has(key)) errors.push(key + ': not active in baseline');
}
console.log(JSON.stringify({ profiles: records.length, amountProfiles, amountEntries, errors }, null, 2));
if (errors.length) process.exitCode = 1;
