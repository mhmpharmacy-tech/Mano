import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Web clinic visit sheet builder and summary card expose G6PD and allergy warning badges', async () => {
  const builderSource = await readFile(new URL('../src/domain/clinicVisitSheetBuilder.ts', import.meta.url), 'utf8');
  const cardSource = await readFile(new URL('../src/components/PharmacyClinicSummaryCard.tsx', import.meta.url), 'utf8');

  assert.match(builderSource, /export function classifyAllergyWarningBadge\b/);
  assert.match(builderSource, /export function resolveG6pdWarningBadge\b/);
  assert.match(builderSource, /G6PD ALERT/);
  assert.match(builderSource, /ALLERGY ALERT/);
  assert.match(builderSource, /ALLERGY UNKNOWN/);
  assert.match(builderSource, /NKDA SELF-REPORT/);
  assert.match(builderSource, /class="badges-grid"/);

  assert.match(cardSource, /data-testid=\{testId\}/);
  assert.match(cardSource, /pharmacy-clinic-g6pd-alert/);
  assert.match(cardSource, /pharmacy-clinic-allergy-badge/);
  assert.match(cardSource, /pharmacy-clinic-print-btn/);
});
