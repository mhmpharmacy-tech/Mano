// Offline, pharmacist-only evidence review. No patient input or runtime import.
// node scripts/outpatient-product-review.mjs "بکلکس"
// node scripts/outpatient-product-review.mjs --conflicts
import { readFileSync } from 'node:fs';

function read(file) {
  return JSON.parse(readFileSync(new URL('../docs/review/' + file, import.meta.url), 'utf8'));
}

const bank = read('outpatient-product-identities-804.json');
const snapshot = JSON.parse(readFileSync(new URL('../src/data/clinical-rules/outpatient-review.json', import.meta.url), 'utf8'));
const original = read('outpatient-review-rules-804.json');
const expected = [...bank.entries.map(e => e.drug), ...Object.keys(original.safetyReferences)];
if (snapshot.status !== 'REVIEW_ONLY' || snapshot.doseCalculationEligible !== false ||
    JSON.stringify(snapshot.rules) !== JSON.stringify(original.rules) ||
    JSON.stringify(snapshot.drugs) !== JSON.stringify(expected)) {
  throw new Error('Review snapshot drift. Reconcile the clinical sources before use.');
}
const index = read('outpatient-medication-gap-804.json');
const switches = ['runtimeEnabled', 'clinicalApproved', 'iranLabelVerified', 'doseCalculationEligible'];
if ([bank, index].some(doc => doc.status !== 'REVIEW_ONLY' || switches.some(k => doc[k] !== false))) {
  throw new Error('Review release state changed. Reconcile this offline tool before use.');
}

// Keep punctuation and units intact. Search retrieves the whole family so that
// a brand shared across routes never hides alternative or conflicting forms.
const normalize = value => String(value ?? '').normalize('NFKC').toLowerCase()
  .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/آ/g, 'ا')
  .replace(/[۰-۹]/g, digit => '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit))
  .replace(/[٠-٩]/g, digit => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit))
  .replace(/[\s\u200c\u200d]+/gu, '');

const args = process.argv.slice(2);
const conflictsOnly = args[0] === '--conflicts';
const query = normalize((conflictsOnly ? args.slice(1) : args).join(' '));
const rows = [];
for (const entry of bank.entries) {
  const candidate = index.entries.find(item => item.id === entry.drug);
  if (!candidate || switches.some(key => candidate[key] !== false)) {
    throw new Error('Unreconciled candidate ' + entry.drug);
  }
  const terms = [entry.listingReview.source, entry.listingReview.finding, entry.nameFa, entry.drug, entry.drug.replaceAll('-', ' '), ...entry.aliases];
  for (const group of entry.groups) {
    for (const source of group.records) {
      terms.push(source.name, source.listedCompany, source.manufacturer, source.source);
    }
  }
  for (const conflict of entry.conflicts ?? []) {
    if (conflict.allowImport !== false || !conflict.disposition) throw new Error('Conflict not isolated');
    terms.push(conflict.genericField, conflict.source, conflict.listedCompany, conflict.nameField, conflict.otherField);
  }
  if (query && !terms.some(term => normalize(term).includes(query))) continue;
  if (conflictsOnly && !entry.conflicts?.length) continue;
  // Do not infer identity or compute equivalence from similar names or strengths.
  rows.push({
    drug: entry.drug, nameFa: entry.nameFa, noteFa: entry.noteFa,
    listingReview: entry.listingReview,
    conflicts: entry.conflicts ?? [],
    groups: conflictsOnly ? [] : entry.groups,
  });
}
console.log(JSON.stringify({
  status: 'REVIEW_ONLY', runtimeEnabled: false, doseCalculationEligible: false,
  clinicalApproved: false, iranLabelVerified: false, currentAvailabilityVerified: false,
  decision: rows.length ? 'HOLD_FOR_PRODUCT_REVIEW' : 'NO_EVIDENCE_MATCH',
  results: rows,
}, null, 2));
