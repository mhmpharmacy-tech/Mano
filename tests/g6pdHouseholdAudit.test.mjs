import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  G6PD_HOME_AUDIT_CHECKLIST,
  G6PD_HOUSEHOLD_CATEGORIES,
  evaluateHomeReadiness,
  getHouseholdEntriesForCategory,
  scanHouseholdTriggerQuery,
} from '../src/domain/g6pdHouseholdAudit.ts';

const ROOT = process.cwd();

test('all four household categories have entries and 8 checklist items exist', () => {
  assert.equal(G6PD_HOUSEHOLD_CATEGORIES.length, 4);
  for (const cat of G6PD_HOUSEHOLD_CATEGORIES) {
    const entries = getHouseholdEntriesForCategory(cat.id);
    assert.ok(entries.length >= 2, `Category ${cat.id} should have entries`);
  }
  assert.equal(G6PD_HOME_AUDIT_CHECKLIST.length, 8);
});

test('scanHouseholdTriggerQuery evaluates foods, chemicals, cosmetics, herbals, and fails closed on unknowns', () => {
  assert.equal(scanHouseholdTriggerQuery('باقلاپلو').riskLevel, 'STRICT_AVOID');
  assert.equal(scanHouseholdTriggerQuery('فلافل').riskLevel, 'CAUTION_VERIFY');
  assert.equal(scanHouseholdTriggerQuery('عدس').riskLevel, 'USUALLY_TOLERATED');
  assert.equal(scanHouseholdTriggerQuery('نفتالین').riskLevel, 'STRICT_AVOID');
  assert.equal(scanHouseholdTriggerQuery('بوگیر سرویس').riskLevel, 'STRICT_AVOID');
  assert.equal(scanHouseholdTriggerQuery('حنا').riskLevel, 'STRICT_AVOID');
  assert.equal(scanHouseholdTriggerQuery('پماد ویکس').riskLevel, 'CAUTION_VERIFY');
  assert.equal(scanHouseholdTriggerQuery('menthol').riskLevel, 'CAUTION_VERIFY');
  assert.equal(scanHouseholdTriggerQuery('دمنوش عطاری').riskLevel, 'STRICT_AVOID');

  const unknown = scanHouseholdTriggerQuery('شربت خانگی ناشناخته');
  assert.equal(unknown.riskLevel, 'UNKNOWN_REQUIRE_REVIEW');
  assert.equal(unknown.matchedEntries.length, 0);
  assert.ok(unknown.headlineFa.includes('نیازمند بررسی'));
});

test('evaluateHomeReadiness computes UNAUDITED, IN_PROGRESS, READY, and ACTION_REQUIRED accurately', () => {
  const unaudited = evaluateHomeReadiness({});
  assert.equal(unaudited.status, 'UNAUDITED');
  assert.equal(unaudited.clearedCount, 0);
  assert.equal(unaudited.unauditedCount, 8);

  const inProgress = evaluateHomeReadiness({
    kitchen_fava_free: 'cleared',
    closet_no_naphthalene: 'cleared',
  });
  assert.equal(inProgress.status, 'IN_PROGRESS');
  assert.equal(inProgress.clearedCount, 2);
  assert.equal(inProgress.unauditedCount, 6);

  const allCleared = Object.fromEntries(
    G6PD_HOME_AUDIT_CHECKLIST.map((item) => [item.id, 'cleared']),
  );
  const ready = evaluateHomeReadiness(allCleared);
  assert.equal(ready.status, 'READY');
  assert.equal(ready.progressPercent, 100);

  const actionRequired = evaluateHomeReadiness({
    ...allCleared,
    skin_no_henna: 'trigger_present',
  });
  assert.equal(actionRequired.status, 'ACTION_REQUIRED');
  assert.equal(actionRequired.presentTriggerCount, 1);
  assert.ok(actionRequired.heroBadgeLabelFa.includes('نیازمند حذف'));
});

test('Web and Android My Child + Household Audit Modal wiring contracts are present and removed from Home', () => {
  const webStrip = fs.readFileSync(path.join(ROOT, 'src/components/HeroG6pdShieldStrip.tsx'), 'utf8');
  const webModal = fs.readFileSync(path.join(ROOT, 'src/components/G6pdHouseholdAuditModal.tsx'), 'utf8');
  const webHome = fs.readFileSync(path.join(ROOT, 'src/screens/HomeScreen.tsx'), 'utf8');
  const webChild = fs.readFileSync(path.join(ROOT, 'src/screens/MyChildScreen.tsx'), 'utf8');

  assert.ok(webStrip.includes('hero-g6pd-household-audit-btn'));
  assert.ok(webStrip.includes('hero-g6pd-home-readiness-badge'));
  assert.ok(webModal.includes('g6pd-household-audit-modal'));
  assert.ok(webChild.includes('G6pdHouseholdAuditModal'));
  assert.ok(!webHome.includes('G6pdHouseholdAuditModal'));

  const androidStrip = fs.readFileSync(
    path.join(ROOT, 'app/src/main/java/com/example/ui/components/G6pdHeroShieldAndModal.kt'),
    'utf8',
  );
  const androidModal = fs.readFileSync(
    path.join(ROOT, 'app/src/main/java/com/example/ui/components/G6pdHouseholdAuditModal.kt'),
    'utf8',
  );
  const androidHome = fs.readFileSync(
    path.join(ROOT, 'app/src/main/java/com/example/ui/screens/ManoCareHomeScreen.kt'),
    'utf8',
  );
  const androidChild = fs.readFileSync(
    path.join(ROOT, 'app/src/main/java/com/example/ui/screens/PharmacistAndChildScreens.kt'),
    'utf8',
  );

  assert.ok(androidStrip.includes('hero_g6pd_household_audit_btn'));
  assert.ok(androidStrip.includes('hero_g6pd_home_readiness_badge'));
  assert.ok(androidModal.includes('g6pd_household_audit_modal'));
  assert.ok(androidChild.includes('G6pdHouseholdAuditModal'));
  assert.ok(!androidHome.includes('G6pdHouseholdAuditModal'));
});
