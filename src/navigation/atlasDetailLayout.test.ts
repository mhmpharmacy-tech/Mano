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
  assert.match(source, /<AtlasDisclosure title="آموزش عمومی مصرف دارو" tone="guidance"><MedicationUseEducation \/><\/AtlasDisclosure>/);
});

test('mismatched and adult-identification references require disclosure scoped to the current product', () => {
  const source = readFileSync(new URL('../components/AtlasProductDetail.tsx', import.meta.url), 'utf8');
  assert.match(source, /<div id=\{panelId\} hidden=\{!open\}>\{open\?children:null\}<\/div>/);
  assert.match(source, /aria-expanded=\{open\} aria-controls=\{panelId\}/);
  const warning=source.indexOf('{residual.warning}');
  const disclosure=source.indexOf("residual.kind==='related_form'||residual.kind==='related_strength'||adultPack?<DifferentPackageDisclosure key={productKey} adultPack={adultPack}>");
  assert.match(source, /const adultPack=residual\?\.kind==='adult_pack'/);
  assert.match(source, /!regionalPack&&!adultPack&&photo\.kind==='different-strength'/);
  const recall=source.indexOf('{residual.noticeUrl',disclosure);
  assert.ok(warning>=0 && warning<disclosure && disclosure<recall);
});


test('product disclosures preserve visible identity and use accessible native controls', () => {
  const detail = readFileSync(new URL('../components/AtlasProductDetail.tsx', import.meta.url), 'utf8');
  const disclosure = readFileSync(new URL('../components/AtlasDisclosure.tsx', import.meta.url), 'utf8');
  const facts = readFileSync(new URL('../components/AtlasIntakePackageFacts.tsx', import.meta.url), 'utf8');
  assert.match(detail, /atlas-detail-key-strength/);
  assert.match(detail, /atlasReportedFacts\(product\?\.reportedIdentity,compositionEvidence,product\)/);
  assert.match(detail, /facts\.active \? <p/);
  assert.match(detail, /\{babyCare\.warning\}/);
  assert.match(disclosure, /<details /);
  assert.match(disclosure, /<summary /);
  assert.match(disclosure, /focus-visible:outline/);
  assert.match(facts, /\{warnings.length>0/);
  for (const tone of ['identity','composition','guidance']) assert.ok(facts.includes('tone="'+tone+'"'));
});

test('mismatched and adult-identification references require disclosure scoped to the current product', () => {
  const source = readFileSync(new URL('../components/AtlasProductDetail.tsx', import.meta.url), 'utf8');
  assert.match(source, /<div id=\{panelId\} hidden=\{!open\}>\{open\?children:null\}<\/div>/);
  assert.match(source, /aria-expanded=\{open\} aria-controls=\{panelId\}/);
  const warning=source.indexOf('{residual.warning}');
  const disclosure=source.indexOf("residual.kind==='related_form'||residual.kind==='related_strength'||adultPack?<DifferentPackageDisclosure key={productKey} adultPack={adultPack}>");
  assert.match(source, /const adultPack=residual\?\.kind==='adult_pack'/);
  assert.match(source, /!regionalPack&&!adultPack&&photo\.kind==='different-strength'/);
  const recall=source.indexOf('{residual.noticeUrl',disclosure);
  assert.ok(warning>=0 && warning<disclosure && disclosure<recall);
});
