import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('atlas detail prioritizes identity and nonurgent product actions before educational disclosures', () => {
  const source = readFileSync(new URL('../components/AtlasProductDetail.tsx', import.meta.url), 'utf8');
  const order = ['data-testid="atlas-detail-product-header"', 'data-testid="atlas-detail-identity-layout"', 'data-testid="atlas-detail-actions"', '<AtlasNutritionCounseling productKey={product.key}', '<MedicationUseEducation />'];
  const positions = order.map(marker => source.indexOf(marker));
  assert.ok(positions.every((pos, i) => pos >= 0 && (i === 0 || pos > positions[i - 1])));
  assert.match(source, /data-testid="atlas-detail-photo-status"/);
  assert.match(source, /تصویر نماینده خانواده؛ عکس دقیق این فرآورده نیست/);
  assert.match(source, /فرمول و غلظت تأیید نشده است/);
  assert.match(source, /residual\.warning/);
  assert.match(source, /initialTopic:'atlas:'\+product\.key/);
  assert.match(source, /در صورت علائم خطر منتظر پاسخ نمانید/);
  assert.match(source, /<details[^>]*><summary[^>]*>آموزش عمومی مصرف دارو<\/summary><MedicationUseEducation \/>/);
});
