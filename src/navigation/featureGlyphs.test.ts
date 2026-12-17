import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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
  assert.deepEqual(androidKeys.slice().sort(), ['NotebookPen', 'Stethoscope', 'Calculator', 'ScanLine', 'Pill', 'ClipboardList', 'Syringe', 'Scale', 'Droplets', 'Utensils', 'Shield', 'FileText', 'HelpCircle'].sort());
  assert.ok(androidKeys.every(k => Object.hasOwn(spec.icons,k)));
  assert.match(androidHome, /CoreCareToolList\(coreTools, glyphs\)/);
  assert.match(androidHome, /MoreToolsExpandableSection\(/);
  assert.match(androidHome, /SupplementsHygieneRecommendedCard\(/);
  assert.match(androidHome, /testTag\("supplements_home_card"\)/);
  assert.match(androidHome, /testTag = "home_ask_pharmacist"/);
  assert.doesNotMatch(androidHome, /ارسال پرسش غیرفوری دارویی و پیگیری با داروساز تاییدشده|محاسبه دقیق دوز بر اساس وزن/);
  const app = readFileSync(new URL('../../app/src/main/java/com/example/ui/ManoApp.kt', import.meta.url), 'utf8');
  const navKeys = [...app.matchAll(/NavTab\("[^"]+", "([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(navKeys, ['Home', 'Stethoscope', 'Calculator', 'Baby', 'GridView']);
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
  assert.match(home, /دستگاه به شبکه متصل است؛ دسترسی به خدمات آنلاین تأیید نشده است/);
  assert.match(home, /دستگاه آفلاین است؛ راهنمای اورژانس همچنان در دسترس است/);
  const networkStatus = home.slice(home.indexOf('data-testid="hero-emergency-status"'), home.indexOf('data-testid="hero-quick-emergency-btn"'));
  assert.doesNotMatch(networkStatus, /۱۱۵|آماده‌باش/, 'Connectivity cannot establish emergency readiness');
  assert.doesNotMatch(home, /آماده‌باش اورژانس ۲۴ ساعته|پاسخگویی سریع ۱۱۵/);
  assert.match(home, /data-testid="hero-quick-emergency-btn"/);
  assert.match(home, /href="tel:115"/);
  assert.match(home, /data-testid="home-continue-care"/);
  assert.match(home, /home-cta-fever-dose/);
  assert.match(home, /home-child-profile-btn/);
  assert.match(home, /home-child-age/);
  assert.match(home, /home-vaccine-next-summary/);
  assert.match(home, /home-follow-up-safety/);
  assert.doesNotMatch(home, /OrbitCareSidebarCard/);
  assert.match(home, /open-offline-emergency-btn/);
  assert.equal((home.match(/mano-orbit-transparent\.png/g) || []).length, 2);
  const myChild = readFileSync(new URL('../screens/MyChildScreen.tsx', import.meta.url), 'utf8');
  assert.match(myChild, /HomeActiveSafetyDigestCard/);
  assert.match(myChild, /FeverDoseTimelineCard/);
  assert.match(myChild, /PharmacyClinicSummaryCard/);
  assert.match(css, /\.mano-compact-summary/);
  for (const name of ['MyChildScreen','GrowthScreen','MedicineDetailScreen','AskPharmacistScreen','PharmacistPortalScreen','CareCardsScreen','SkinScreen','FaqScreen','DevicesScreen']) {
    assert.match(readFileSync(new URL('../screens/' + name + '.tsx', import.meta.url), 'utf8'), /mano-page-intro/);
  }
});

test('family and pharmacist workspaces stay cleanly separated alongside 3-drawer apothecary toolbox', () => {
  const androidApp = readFileSync(new URL('../../app/src/main/java/com/example/ui/ManoApp.kt', import.meta.url), 'utf8');
  const androidHome = readFileSync(new URL('../../app/src/main/java/com/example/ui/screens/ManoCareHomeScreen.kt', import.meta.url), 'utf8');
  const webShell = readFileSync(new URL('../components/AppShell.tsx', import.meta.url), 'utf8');
  const webHome = readFileSync(new URL('../screens/HomeScreen.tsx', import.meta.url), 'utf8');

  // Android workspace switching & dedicated pharmacist navigation
  assert.match(androidApp, /enum class ManoWorkspaceRole/);
  assert.match(androidApp, /topbar_pharmacist_portal_btn/);
  assert.match(androidApp, /topbar_return_family_btn/);
  assert.match(androidApp, /nav_ph_desk/);
  assert.match(androidApp, /nav_ph_exit_family/);

  // Web workspace switching & dedicated pharmacist navigation
  assert.match(webShell, /header-pharmacist-portal-btn/);
  assert.match(webShell, /header-return-family-btn/);
  assert.match(webShell, /mobile-nav-pharmacist/);
  assert.match(webShell, /mobile-nav-family/);

  // Signature 3-drawer Apothecary Toolbox on both platforms
  assert.match(androidHome, /home_apothecary_toolbox/);
  assert.match(androidHome, /home_drawer_core_toggle/);
  assert.match(androidHome, /home_drawer_supplements_toggle/);
  assert.match(webHome, /home-apothecary-toolbox/);
  assert.match(webHome, /home-drawer-core-toggle/);
  assert.match(webHome, /home-drawer-supplements-toggle/);
  assert.match(webHome, /toolbox-chip-supplements/);
});

test('toolbox bars start closed, open dedicated sheets, and render 5 bespoke Soft-3D supplement artworks', () => {
  const assetFiles = [
    'img_supp_3d_vit_d3.jpg',
    'img_supp_3d_iron.jpg',
    'img_supp_3d_zinc_multi.jpg',
    'img_supp_3d_probiotic.jpg',
    'img_supp_3d_omega3.jpg',
  ];
  for (const file of assetFiles) {
    assert.ok(
      existsSync(new URL(`../../app/src/main/res/drawable/${file}`, import.meta.url)),
      `Android drawable missing ${file}`
    );
    assert.ok(
      existsSync(new URL(`../../public/assets/images/${file}`, import.meta.url)),
      `Web public image missing ${file}`
    );
  }

  const androidHome = readFileSync(new URL('../../app/src/main/java/com/example/ui/screens/ManoCareHomeScreen.kt', import.meta.url), 'utf8');
  assert.match(androidHome, /mutableStateOf<HomeToolboxSheet\?>\(null\)/);
  assert.match(androidHome, /ModalBottomSheet\(/);
  assert.match(androidHome, /SUPPLEMENT_3D_PREVIEW_RES_IDS/);
  assert.match(androidHome, /toolbox_sheet_close_btn/);

  const androidSuppCard = readFileSync(new URL('../../app/src/main/java/com/example/ui/components/SupplementsHygieneRecommendedCard.kt', import.meta.url), 'utf8');
  assert.match(androidSuppCard, /R\.drawable\.img_supp_3d_vit_d3/);
  assert.match(androidSuppCard, /R\.drawable\.img_supp_3d_omega3/);

  const webHome = readFileSync(new URL('../screens/HomeScreen.tsx', import.meta.url), 'utf8');
  assert.match(webHome, /useState<ToolboxSheetKey \| null>\(null\)/);
  assert.match(webHome, /AccessibleDialog/);
  assert.match(webHome, /toolbox-sheet-close-btn/);
  assert.match(webHome, /SUPPLEMENT_3D_ICON_PATHS/);

  const webGlyph = readFileSync(new URL('../components/ManoSupplementGlyph.tsx', import.meta.url), 'utf8');
  assert.match(webGlyph, /img_supp_3d_vit_d3\.jpg/);
  assert.match(webGlyph, /img_supp_3d_omega3\.jpg/);
});

test('all 7 category character mascots, scientific banners, scoped brand comparators, and formula/cerelac hubs exist in both Supplements and Nutrition on Android and Web', () => {
  const allSevenMascots = [
    'img_supp_3d_vit_d3.jpg',
    'img_supp_3d_iron.jpg',
    'img_supp_3d_zinc_multi.jpg',
    'img_supp_3d_probiotic.jpg',
    'img_supp_3d_omega3.jpg',
    'img_supp_3d_food_cereal.jpg',
    'img_supp_3d_formula.jpg',
  ];
  for (const file of allSevenMascots) {
    assert.ok(
      existsSync(new URL(`../../app/src/main/res/drawable/${file}`, import.meta.url)),
      `Android drawable missing character mascot ${file}`
    );
    assert.ok(
      existsSync(new URL(`../../public/assets/images/${file}`, import.meta.url)),
      `Web public image missing character mascot ${file}`
    );
  }

  // Android Supplements + Nutrition hubs
  const androidSupp = readFileSync(new URL('../../app/src/main/java/com/example/ui/screens/SupplementsHygieneScreen.kt', import.meta.url), 'utf8');
  const androidNutr = readFileSync(new URL('../../app/src/main/java/com/example/ui/screens/NutritionAdvisorScreen.kt', import.meta.url), 'utf8');
  const androidHub = readFileSync(new URL('../../app/src/main/java/com/example/ui/components/PediatricCategoryHubComponents.kt', import.meta.url), 'utf8');
  const androidComp = readFileSync(new URL('../../app/src/main/java/com/example/ui/components/IranianBrandComparatorCard.kt', import.meta.url), 'utf8');
  assert.match(androidHub, /fun CategoryScienceBannerCard\(/);
  assert.match(androidHub, /fun DedicatedSupplementCategoryHubView\(/);
  assert.match(androidHub, /fun FoodSupplementsHubSection\(/);
  assert.match(androidHub, /fun InfantFormulaHubAndComparatorSection\(/);
  assert.match(androidComp, /lockedCategoryId: String\? = null/);
  assert.match(androidSupp, /DedicatedSupplementCategoryHubView\(/);
  assert.match(androidSupp, /FoodSupplementsHubSection\(/);
  assert.match(androidSupp, /InfantFormulaHubAndComparatorSection\(/);
  assert.match(androidNutr, /FoodSupplementsHubSection\(/);
  assert.match(androidNutr, /InfantFormulaHubAndComparatorSection\(/);

  // Web Supplements + Nutrition hubs
  const webSupp = readFileSync(new URL('../screens/SupplementsHygieneScreen.tsx', import.meta.url), 'utf8');
  const webNutr = readFileSync(new URL('../screens/NutritionAdvisorScreen.tsx', import.meta.url), 'utf8');
  const webHub = readFileSync(new URL('../components/CategoryScienceAndHubSections.tsx', import.meta.url), 'utf8');
  const webComp = readFileSync(new URL('../components/IranianBrandComparator.tsx', import.meta.url), 'utf8');
  assert.match(webHub, /export const CategoryScienceBanner/);
  assert.match(webHub, /export const DedicatedSupplementCategoryHub/);
  assert.match(webHub, /export const FoodSupplementsHubSection/);
  assert.match(webHub, /export const InfantFormulaHubAndComparatorSection/);
  assert.match(webComp, /lockedCategoryId\?: string \| null/);
  assert.match(webSupp, /DedicatedSupplementCategoryHub/);
  assert.match(webSupp, /FoodSupplementsHubSection/);
  assert.match(webSupp, /InfantFormulaHubAndComparatorSection/);
  assert.match(webNutr, /FoodSupplementsHubSection/);
  assert.match(webNutr, /InfantFormulaHubAndComparatorSection/);
});

test('main Supplements screen includes quick popular supplements showcase with inline brand comparison on Android and Web', () => {
  const androidSupp = readFileSync(new URL('../../app/src/main/java/com/example/ui/screens/SupplementsHygieneScreen.kt', import.meta.url), 'utf8');
  const androidQuick = readFileSync(new URL('../../app/src/main/java/com/example/ui/components/PopularSupplementsQuickShowcase.kt', import.meta.url), 'utf8');
  assert.match(androidSupp, /PopularSupplementsQuickShowcase\(/);
  assert.match(androidQuick, /popular_supplements_quick_showcase/);
  assert.match(androidQuick, /quick_compare_btn_/);
  assert.match(androidQuick, /quick_popular_comparator_panel/);
  assert.match(androidQuick, /IranianBrandComparatorCard\(/);

  const webSupp = readFileSync(new URL('../screens/SupplementsHygieneScreen.tsx', import.meta.url), 'utf8');
  const webQuick = readFileSync(new URL('../components/PopularSupplementsQuickShowcase.tsx', import.meta.url), 'utf8');
  assert.match(webSupp, /<PopularSupplementsQuickShowcase/);
  assert.match(webQuick, /popular-supplements-quick-showcase/);
  assert.match(webQuick, /quick-compare-btn-/);
  assert.match(webQuick, /quick-popular-comparator-panel/);
  assert.match(webQuick, /<IranianBrandComparator/);

  const androidHub = readFileSync(new URL('../../app/src/main/java/com/example/ui/components/PediatricCategoryHubComponents.kt', import.meta.url), 'utf8');
  const webHub = readFileSync(new URL('../components/CategoryScienceAndHubSections.tsx', import.meta.url), 'utf8');
  assert.match(androidHub, /data class UnifiedSupplementGuideDetails/);
  assert.match(androidHub, /private fun SoftGlassScienceTile\(/);
  assert.match(androidHub, /\.drawBehind \{/);
  assert.match(webHub, /unifiedGuide\?: SupplementOrHygieneGuide/);
  assert.match(webHub, /backdrop-blur-xl/);
});

test('supplement category sliding bars, disclosures, and sheets use smooth framework open/close motion on Android and Web', () => {
  const androidMotion = readFileSync(new URL('../../app/src/main/java/com/example/ui/theme/ManoMotion.kt', import.meta.url), 'utf8');
  assert.match(androidMotion, /val DrawerSizeSpring/);
  assert.match(androidMotion, /fun drawerExpandEnter\(\)/);
  assert.match(androidMotion, /fun drawerCollapseExit\(\)/);
  assert.match(androidMotion, /fun categoryHubEnter\(\)/);
  assert.match(androidMotion, /fun categoryHubExit\(\)/);

  const androidHome = readFileSync(new URL('../../app/src/main/java/com/example/ui/screens/ManoCareHomeScreen.kt', import.meta.url), 'utf8');
  assert.match(androidHome, /ManoMotion\.TactilePressSpring/);
  assert.match(androidHome, /ManoMotion\.DrawerColorSpec/);
  assert.match(androidHome, /ManoMotion\.DrawerSizeSpring/);
  assert.match(androidHome, /ManoMotion\.DrawerFloatSpring/);

  const androidQuick = readFileSync(new URL('../../app/src/main/java/com/example/ui/components/PopularSupplementsQuickShowcase.kt', import.meta.url), 'utf8');
  assert.match(androidQuick, /ManoMotion\.drawerExpandEnter\(\)/);
  assert.match(androidQuick, /ManoMotion\.drawerCollapseExit\(\)/);

  const androidSupp = readFileSync(new URL('../../app/src/main/java/com/example/ui/screens/SupplementsHygieneScreen.kt', import.meta.url), 'utf8');
  assert.match(androidSupp, /ManoMotion\.categoryHubEnter\(\)/);
  assert.match(androidSupp, /ManoMotion\.categoryHubExit\(\)/);

  const webCss = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
  assert.match(webCss, /@keyframes mano-sheet-slide-up/);
  assert.match(webCss, /\.mano-disclosure-collapse/);
  assert.match(webCss, /grid-template-rows: 1fr/);
  assert.match(webCss, /prefers-reduced-motion: reduce/);

  const webDisclosure = readFileSync(new URL('../components/DisclosureSection.tsx', import.meta.url), 'utf8');
  assert.match(webDisclosure, /mano-disclosure-collapse/);
  assert.match(webDisclosure, /aria-expanded=\{open\}/);

  const webHome = readFileSync(new URL('../screens/HomeScreen.tsx', import.meta.url), 'utf8');
  assert.match(webHome, /mano-sheet-slide-up/);
  assert.match(webHome, /mano-backdrop-fade/);

  const webQuick = readFileSync(new URL('../components/PopularSupplementsQuickShowcase.tsx', import.meta.url), 'utf8');
  assert.match(webQuick, /mano-drawer-panel-in/);
});


test('shared web controls preserve the MANO touch target and keyboard focus', () => {
  const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
  assert.match(css, /--mano-touch-min:\s*48px/);
  assert.match(css, /\.mano-btn-danger\s*\{\s*display:\s*inline-flex;\s*min-height:\s*var\(--mano-touch-min\)/);
  assert.match(css, /\.mano-input:focus-visible\s*\{\s*outline:\s*3px solid var\(--mano-primary\)/);
  assert.match(css, /scroll-behavior:\s*auto !important/);
});
