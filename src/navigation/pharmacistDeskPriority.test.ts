import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('pharmacist workspace prioritizes the guarded desk and does not mistake local summaries for issuance', () => {
  const source = readFileSync(new URL('../screens/PharmacistPortalScreen.tsx', import.meta.url), 'utf8');
  const order = ['data-testid="pharmacist-authorized-desk"', '<SeverityAlert', '<PrivateCarePanel surface="desk"', 'data-testid="pharmacist-portal-banner"'];
  const positions = order.map(marker => source.indexOf(marker));
  assert.ok(positions.every((pos, i) => pos >= 0 && (i === 0 || pos > positions[i - 1])));
  assert.match(source, /if \(!privateCareEnabled\) \{ navigate\(\{ name: 'care-cards' \}\); return; \}/);
  assert.match(source, /desk\?\.focus\(\)/);
  assert.match(source, /نه دستور تأییدشده داروساز/);
  assert.match(source, /تابع احراز هویت و مجوز سرور/);
  assert.match(source, /<OnlineConsultationPanel \/>/);
});
