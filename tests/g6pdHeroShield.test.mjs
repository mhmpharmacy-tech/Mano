import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  auditSavedMedicationsForG6pd,
  detectG6pdProfileHint,
  evaluateG6pdQuery,
} from '../src/domain/g6pdActiveShield.ts';

const ROOT = process.cwd();

test('detectG6pdProfileHint detects Persian and English favism/G6PD hints cleanly', () => {
  assert.equal(detectG6pdProfileHint('حساسیت به باقلا و فاویسم', ''), true);
  assert.equal(detectG6pdProfileHint('', 'سابقه G6PD'), true);
  assert.equal(detectG6pdProfileHint('Favism', null), true);
  assert.equal(detectG6pdProfileHint('پنی‌سیلین', 'استامینوفن'), false);
  assert.equal(detectG6pdProfileHint('', 'ندارد'), false);
});

test('auditSavedMedicationsForG6pd scans cabinet, treatment plan, and profile meds fail-closed with priority ordering', () => {
  const audited = auditSavedMedicationsForG6pd({
    cabinetItems: [
      {
        id: 'cab1',
        productNameFa: 'استامینوفن کودکان',
        ingredientGroup: 'acetaminophen',
        expiryJalaliYear: 1406,
        expiryJalaliMonth: 6,
        isOpened: false,
        openedAtEpochMs: null,
        paoDaysAfterOpening: null,
        labelConfirmed: true,
      },
      {
        id: 'cab2',
        productNameFa: 'شربت سرماخوردگی اطفال کلداکس',
        ingredientGroup: 'cold_combination',
        expiryJalaliYear: 1406,
        expiryJalaliMonth: 6,
        isOpened: false,
        openedAtEpochMs: null,
        paoDaysAfterOpening: null,
        labelConfirmed: true,
      },
      {
        id: 'cab3',
        productNameFa: 'داپسون',
        ingredientGroup: 'other',
        expiryJalaliYear: 1406,
        expiryJalaliMonth: 6,
        isOpened: false,
        openedAtEpochMs: null,
        paoDaysAfterOpening: null,
        labelConfirmed: true,
      },
    ],
    treatmentMedNamesFa: ['کوتریموکسازول', 'داپسون', 'داروی ناشناخته تستی'],
    currentMedsFa: 'ندارد، ثبت نشده، نیتروفورانتوئین',
  });

  assert.equal(audited.length, 6);
  assert.equal(audited[0].severity, 'critical');
  assert.equal(audited[0].medicationLabelFa, 'داپسون');

  const caution = audited.filter((item) => item.severity === 'caution');
  assert.equal(caution.length, 2);
  assert.ok(caution.some((item) => item.medicationLabelFa.includes('کلداکس')));
  assert.ok(caution.some((item) => item.medicationLabelFa === 'نیتروفورانتوئین'));

  const unknown = audited.find((item) => item.severity === 'unknown');
  assert.ok(unknown);
  assert.equal(unknown.tier, 'UNKNOWN_REQUIRE_REVIEW');
  assert.equal(unknown.medicationLabelFa, 'داروی ناشناخته تستی');

  assert.equal(audited[audited.length - 1].severity, 'standard');
});

test('evaluateG6pdQuery classifies household triggers and fails closed for unknown names', () => {
  assert.equal(evaluateG6pdQuery('باقلا').tier, 'HOUSEHOLD_TRIGGER_AVOID');
  assert.equal(evaluateG6pdQuery('نفتالین').tier, 'HOUSEHOLD_TRIGGER_AVOID');
  assert.equal(evaluateG6pdQuery('حنا').tier, 'HOUSEHOLD_TRIGGER_AVOID');
  assert.equal(evaluateG6pdQuery('داروی ناشناخته').tier, 'UNKNOWN_REQUIRE_REVIEW');
});

test('Web and Android My Child screens host G6PD shield and quick-check modal while Home stays decluttered', () => {
  const webHome = fs.readFileSync(path.join(ROOT, 'src/screens/HomeScreen.tsx'), 'utf8');
  const webChild = fs.readFileSync(path.join(ROOT, 'src/screens/MyChildScreen.tsx'), 'utf8');
  const webStrip = fs.readFileSync(path.join(ROOT, 'src/components/HeroG6pdShieldStrip.tsx'), 'utf8');
  const webModal = fs.readFileSync(path.join(ROOT, 'src/components/G6pdQuickCheckModal.tsx'), 'utf8');
  const androidHome = fs.readFileSync(
    path.join(ROOT, 'app/src/main/java/com/example/ui/screens/ManoCareHomeScreen.kt'),
    'utf8',
  );
  const androidChild = fs.readFileSync(
    path.join(ROOT, 'app/src/main/java/com/example/ui/screens/PharmacistAndChildScreens.kt'),
    'utf8',
  );
  const androidComp = fs.readFileSync(
    path.join(ROOT, 'app/src/main/java/com/example/ui/components/G6pdHeroShieldAndModal.kt'),
    'utf8',
  );

  assert.doesNotMatch(webHome, /HeroG6pdShieldStrip/);
  assert.doesNotMatch(webHome, /G6pdQuickCheckModal/);
  assert.doesNotMatch(webHome, /home-more-tools-toggle/);
  assert.doesNotMatch(webHome, /home-child-g6pd-indicator/);

  assert.match(webChild, /child-g6pd-safety-hub/);
  assert.match(webChild, /HeroG6pdShieldStrip/);
  assert.match(webChild, /G6pdQuickCheckModal/);
  assert.match(webStrip, /hero-g6pd-active-banner/);
  assert.match(webStrip, /hero-g6pd-compact-pill/);
  assert.match(webStrip, /hero-g6pd-toggle/);
  assert.match(webStrip, /hero-g6pd-quick-check-btn/);
  assert.match(webModal, /g6pd-modal-saved-meds-section/);
  assert.match(webModal, /g6pd-modal-red-flags/);
  assert.match(webModal, /tel:115/);

  assert.doesNotMatch(androidHome, /HeroG6pdShieldStrip/);
  assert.doesNotMatch(androidHome, /G6pdQuickCheckModal/);
  assert.match(androidHome, /home_more_tools_toggle/);
  assert.doesNotMatch(androidHome, /home_child_g6pd_indicator/);

  assert.match(androidChild, /child_g6pd_safety_hub/);
  assert.match(androidChild, /HeroG6pdShieldStrip/);
  assert.match(androidChild, /G6pdQuickCheckModal/);
  assert.match(androidComp, /hero_g6pd_active_banner/);
  assert.match(androidComp, /hero_g6pd_compact_pill/);
  assert.match(androidComp, /hero_g6pd_toggle_switch/);
  assert.match(androidComp, /hero_g6pd_quick_check_btn/);
  assert.match(androidComp, /g6pd_modal_saved_meds_section/);
  assert.match(androidComp, /g6pd_modal_call_115_btn/);
});
