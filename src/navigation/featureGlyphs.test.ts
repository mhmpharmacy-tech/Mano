import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FEATURES } from './featureCatalog.ts';

test('shared feature and navigation glyphs cover every destination consistently', () => {
  const spec = JSON.parse(readFileSync(new URL('../data/feature-glyphs/feature-glyphs.json', import.meta.url), 'utf8'));
  assert.equal(spec.schemaVersion, 1);
  assert.equal(spec.viewBox, 24);
  assert.equal(spec.strokeWidth, 1.75);
  const keys = Object.values(FEATURES).map(f => f.iconKey);
  assert.deepEqual(Object.keys(spec.icons).sort(), [...new Set([...keys, 'Home', 'GridView'])].sort());
  const paths = Object.values(spec.icons) as string[][];
  assert.equal(new Set(paths.map(p => p.join('|'))).size, paths.length);
  for (const glyph of paths) {
    assert.ok(glyph.length > 0);
    for (const path of glyph) assert.match(path, /^M[0-9A-Za-z. ,-]+$/);
  }
  const androidHome = readFileSync(new URL('../../app/src/main/java/com/example/ui/screens/ManoCareHomeScreen.kt', import.meta.url), 'utf8');
  const androidKeys = [...androidHome.matchAll(/glyphKey = "([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(androidKeys.slice().sort(), ['NotebookPen', 'Stethoscope', 'Calculator', 'ScanLine', 'Pill', 'ClipboardList', 'Syringe', 'Scale', 'Droplets', 'Utensils', 'Sparkles', 'FileText', 'HelpCircle'].sort());
  assert.ok(androidKeys.every(k => Object.hasOwn(spec.icons,k)));
  assert.match(androidHome, /CoreCareToolList\(coreTools, glyphs\)/);
  assert.match(androidHome, /MoreToolsExpandableSection\(/);
  assert.match(androidHome, /SupplementsHygieneRecommendedCard\(/);
  assert.match(androidHome, /testTag\("supplements_home_card"\)/);
  assert.match(androidHome, /testTag = "home_ask_pharmacist"/);
  assert.doesNotMatch(androidHome, /ارسال پرسش غیرفوری دارویی و پیگیری با داروساز تاییدشده|محاسبه دقیق دوز بر اساس وزن/);
  const app = readFileSync(new URL('../../app/src/main/java/com/example/ui/ManoApp.kt', import.meta.url), 'utf8');
  const navKeys = [...app.matchAll(/NavTab\("[^"]+", "([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(navKeys, ['Home', 'Stethoscope', 'Calculator', 'Scale', 'GridView']);
  assert.match(app, /CatalogCategoryIcon\(glyph, Modifier\.size\(24\.dp\)/);
  assert.match(app, /CatalogCategoryIcon\(glyph, Modifier\.size\(22\.dp\)/);
  const web = readFileSync(new URL('../components/AppShell.tsx', import.meta.url), 'utf8');
  for (const key of navKeys) {
    if (key === 'GridView') assert.match(web, /ManoFeatureGlyph iconKey="GridView"/);
    else assert.ok(web.includes(`iconKey: '${key}'`), `Web bottom nav missing ${key}`);
  }
  assert.match(web, /ManoFeatureGlyph iconKey=\{tab.iconKey\}/);
});

test('home copy reflects current educational functionality without unsupported clinical claims', () => {
  const web = readFileSync(new URL('../screens/HomeScreen.tsx', import.meta.url), 'utf8');
  const android = readFileSync(new URL('../../app/src/main/java/com/example/ui/screens/ManoCareHomeScreen.kt', import.meta.url), 'utf8');
  for (const source of [web, android]) {
    assert.match(source, /مراقبت آرام‌تر کودک با اطلاعات روشن و ثبت‌های منظم/);
    assert.match(source, /نمایش حجم تب‌بر/);
    assert.doesNotMatch(source, /محاسبه‌گر ایمن دوز تب‌بر|بر پایه شواهد بالینی|شواهد‌محور کودک/);
  }
});

test('five supplement artworks share one production asset without replacing detail photos', () => {
  const spec = JSON.parse(readFileSync(new URL('../data/feature-glyphs/supplement-glyphs.json', import.meta.url), 'utf8'));
  const ids = ['rec_vit_d3', 'rec_iron_drops', 'rec_zinc_multi', 'rec_probiotic', 'rec_omega3'];
  assert.equal(spec.schemaVersion, 2);
  assert.equal(spec.viewBox, 48);
  assert.deepEqual(Object.keys(spec.icons).sort(), ids.sort());
  assert.equal(new Set(Object.values(spec.icons).map(p => JSON.stringify(p))).size, 5);
  for (const layers of Object.values(spec.icons) as {d: string; colors: string[]}[][]) {
    assert.ok(layers.length >= 6 && layers.length <= 10);
    for (const layer of layers) {
      assert.match(layer.d, /^M[0-9A-Za-z. ,-]+$/);
      assert.ok(layer.d.endsWith('Z'), 'Filled silhouettes are closed');
      assert.equal(layer.colors.length, 2);
      for (const color of layer.colors) assert.match(color, /^#[0-9A-F]{6}$/);
    }
    assert.ok(layers.some(l => l.colors[0] !== l.colors[1]));
  }
  const home = readFileSync(new URL('../screens/HomeScreen.tsx', import.meta.url), 'utf8');
  assert.match(home, /ManoSupplementGlyph productId=\{item.id\}/);
  const web = readFileSync(new URL('../components/ManoSupplementGlyph.tsx', import.meta.url), 'utf8');
  assert.match(web, /supplement-glyphs\.json\?raw/);
  assert.match(web, /useId\(\)/);
  assert.match(web, /linearGradient/);
  const android = readFileSync(new URL('../../app/src/main/java/com/example/ui/components/CatalogCategoryIcon.kt', import.meta.url), 'utf8');
  assert.match(android, /assets\.open\("supplement-glyphs\.json"\)/);
  assert.match(android, /Brush\.linearGradient/);
  const card = readFileSync(new URL('../../app/src/main/java/com/example/ui/components/SupplementsHygieneRecommendedCard.kt', import.meta.url), 'utf8');
  assert.match(card, /supplementGlyphs\[product.id\]/);
  assert.match(card, /recommended_sheet_photo_/);
  const webCard = readFileSync(new URL('../components/SupplementsHygieneRecommendedCard.tsx', import.meta.url), 'utf8');
  assert.match(webCard, /selectedProduct\.photoPath/);
});

test('home and supplement lists use open flow sections and preserve emergency and detail paths', () => {
  const home = readFileSync(new URL('../screens/HomeScreen.tsx', import.meta.url), 'utf8');
  const guides = readFileSync(new URL('../screens/SupplementsHygieneScreen.tsx', import.meta.url), 'utf8');
  assert.match(home, /mano-editorial-open/);
  const styles = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
  assert.match(styles, /\.mano-editorial-open\s*\{/);
  assert.match(home, /aria-labelledby="home-daily-tools-heading"/);
  assert.match(home, /PRACTICAL_TOOL_IDS\.map\(renderFeature\)/);
  assert.match(home, /open-offline-emergency-btn/);
  assert.match(home, /mano-orbit-transparent\.png/);
  assert.match(guides, /src=\{guide\.photoPath\}/);
  assert.doesNotMatch(guides, /GUIDE_ARTWORK/);
  assert.match(home, /ManoSupplementGlyph productId=\{item.id\}/);
  assert.match(guides, /selectedGuide\.photoPath/);
  assert.match(guides, /mano-flow-section/);
});

test('editorial finish preserves original brand assets and clinical actions', () => {
  const home = readFileSync(new URL('../screens/HomeScreen.tsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
  const toolButton = home.match(/data-testid=\{\x60home-tool-\$\{id\}\x60\}\s+className="([^"]+)"/);
  assert.ok(toolButton, 'Practical tool button must retain its dedicated style');
  const minimumHeight = toolButton[1].match(/min-h-\[(\d+)px\]/);
  assert.ok(minimumHeight && Number(minimumHeight[1]) >= 62, 'Preserve at least the previous 62px touch target');
  assert.match(home, /home-cta-symptoms/);
  assert.match(home, /home-cta-fever-dose/);
  assert.match(home, /home-child-profile-btn/);
  assert.match(home, /open-offline-emergency-btn/);
  assert.equal((home.match(/mano-orbit-transparent\.png/g) || []).length, 3);
  assert.match(css, /\.mano-compact-summary/);
  for (const name of ['MyChildScreen','GrowthScreen','MedicineDetailScreen','AskPharmacistScreen','CareCardsScreen','SkinScreen','FaqScreen','DevicesScreen']) {
    assert.match(readFileSync(new URL('../screens/' + name + '.tsx', import.meta.url), 'utf8'), /mano-page-intro/);
  }
});
