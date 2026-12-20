import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {formatConcentrationDisplay,reconcileEditableSyrup} from './syrupConcentrationMatcher.ts';

const webScannerSource = readFileSync(
  new URL('../screens/SyrupScannerScreen.tsx', import.meta.url),
  'utf8',
);
const featureCatalogSource = readFileSync(
  new URL('../navigation/featureCatalog.ts', import.meta.url),
  'utf8',
);
const androidManifestSource = readFileSync(
  new URL('../../app/src/main/AndroidManifest.xml', import.meta.url),
  'utf8',
);
const androidFilePathsSource = readFileSync(
  new URL('../../app/src/main/res/xml/file_paths.xml', import.meta.url),
  'utf8',
);

describe('Medication label scanner cross-platform contract', () => {
  it('starts in focused camera-first idle state with collapsible manual fallback on Web', () => {
    assert.match(webScannerSource, /useState\(false\);\s*\/\/|const \[hasActiveReview, setHasActiveReview\] = useState\(false\)/);
    assert.match(webScannerSource, /const \[showManualFallback, setShowManualFallback\] = useState\(false\)/);
    assert.doesNotMatch(webScannerSource, /اسکنر هوشمند/);
    assert.doesNotMatch(webScannerSource, /تحلیل با هوش مصنوعی/);
  });

  it('keeps a single file input element and all required Playwright test IDs on Web', () => {
    const fileInputs = webScannerSource.match(/type="file"/g) ?? [];
    assert.equal(fileInputs.length, 1, 'Playwright tests expect exactly one file input on syrup-scanner-screen');

    for (const testId of [
      'syrup-scanner-screen',
      'scanner-camera-capture-btn',
      'scanner-pick-photo-btn',
      'scanner-manual-fallback-toggle',
      'scanner-manual-btn',
      'scanner-preset-',
      'scanner-parent-verify-checkbox',
      'scanner-forward-calculator-btn',
    ]) {
      assert.ok(webScannerSource.includes(testId), `Missing testId: ${testId}`);
    }
  });

  it('keeps Web feature catalog description truthful and aligned with policy tests', () => {
    const scannerBlock = featureCatalogSource.slice(
      featureCatalogSource.indexOf("'syrup-scanner':"),
      featureCatalogSource.indexOf('growth:'),
    );
    assert.match(scannerBlock, /دستی/);
    assert.doesNotMatch(scannerBlock, /هوشمند|پیشگیری خطا|محاسبه‌گر ایمن|\bAI\b/);
  });

  it('uses zero-permission FileProvider camera capture on Android without CAMERA or storage permissions', () => {
    assert.match(androidFilePathsSource, /name="scanner_captures"\s+path="scanner_captures\/"/);
    assert.doesNotMatch(androidManifestSource, /android\.permission\.CAMERA/);
    assert.doesNotMatch(androidManifestSource, /READ_EXTERNAL_STORAGE|READ_MEDIA_IMAGES|WRITE_EXTERNAL_STORAGE/);
  });
});


describe('Label display preserves entered concentration without invented identity',()=>{
  it('does not round a decimal label or display zero as a known strength',()=>{
    assert.equal(formatConcentrationDisplay(0.125,0.05),'0.125 mg / 0.05 mL');
    assert.equal(formatConcentrationDisplay(0,5),'نامشخص');
    assert.equal(formatConcentrationDisplay(NaN,5),'نامشخص');
  });
  it('does not assert a specific concentration for an unmatched concentrated product',()=>{
    const r=reconcileEditableSyrup({drugNameFa:'Synthetic',ingredientKey:'ACETAMINOPHEN',dosageForm:'DROPS',mgAmount:90,perMlAmount:1});
    assert.equal(r.matchedFormulation,null);
    assert.equal(r.concentrationDisplayFa,'90 mg / 1 mL');
    assert.doesNotMatch(r.mixUpWarningFa??'',/۱۰۰|۱۲۰|۱ تا ۳/);
  });
  it('shows the written numerator and denominator for a calibrated equivalent ratio',()=>{
    const r=reconcileEditableSyrup({drugNameFa:'Synthetic',ingredientKey:'ACETAMINOPHEN',dosageForm:'SYRUP',mgAmount:320,perMlAmount:10});
    assert.equal(r.matchedFormulation?.key,'ACETAMINOPHEN_SYRUP_160_5');
    assert.equal(r.concentrationDisplayFa,'320 mg / 10 mL');
    assert.match(r.mixUpWarningFa??'',/عدد و واحد/);
    assert.doesNotMatch(r.mixUpWarningFa??'',/۱۶۰|۱۲۰|این بطری/);
  });
  it('does not assign a universal shaking duration',()=>{
    const r=reconcileEditableSyrup({drugNameFa:'Synthetic',ingredientKey:'ACETAMINOPHEN',dosageForm:'SUSPENSION',mgAmount:120,perMlAmount:5});
    assert.doesNotMatch(r.mixUpWarningFa??'',/۲۰ ثانیه/);
    assert.match(r.mixUpWarningFa??'',/همان فرآورده/);
  });
});
