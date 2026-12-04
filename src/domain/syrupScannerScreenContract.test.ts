import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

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
