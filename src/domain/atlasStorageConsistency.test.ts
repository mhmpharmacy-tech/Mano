import { readFileSync } from 'node:fs';
import { getCatalogReferenceProfile } from './catalogReferenceProfiles.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AtlasIntakePackageFacts } from '../components/AtlasIntakePackageFacts.tsx';
import { AtlasReferenceProfileSections } from '../components/AtlasReferenceProfileSections.tsx';

test('FaceDoux 5% and 10%: missing intake text does not deny the reviewed PAO', () => {
  for (const strength of [5, 10]) {
    const productKey = `pack:facedoux-keratosome-urea-${strength}-75`;
    const intake = renderToStaticMarkup(createElement(AtlasIntakePackageFacts, { productKey }));
    const profile = renderToStaticMarkup(createElement(AtlasReferenceProfileSections, { productKey }));
    assert.match(intake, /بخش «شرایط نگهداری»/);
    assert.doesNotMatch(intake, /نگهداری پیش و پس از بازکردن برای همین بسته هنوز تأیید نشده/);
    assert.match(profile, /۶ ماه/);
    assert.match(profile, /راهنمای عمومی بر اساس منبع ثانویه/);
  }
});

test('Majan plain wheat 135 g: unresolved honey panel rules out a six-month suggestion', () => {
  const view = (productKey: string) => renderToStaticMarkup(createElement(AtlasReferenceProfileSections, { productKey }));
  const plain = view('family:majan-wheat-135');
  assert.ok(plain.includes('تا وقتی مطمئن نیستید محصول فاقد عسل است، به کودک زیر ۱۲ ماه ندهید.'));
  assert.doesNotMatch(plain, /(?:۶|6)\s*ماه/);
  assert.match(plain, /حداکثر تا ۲ ساعت/);
  assert.match(view('family:majan-wheat-honey-135'), /مصرف زیر یک سال مجاز نیست/);
});

test('Hydroderm Baby 75 g: reviewed weight must also replace the conflicting seller text in the indication', () => {
  const view = renderToStaticMarkup(createElement(AtlasReferenceProfileSections, { productKey: 'family:hydroderm-diaper-75' }));
  assert.match(view, /محافظت از پوست ناحیهٔ پوشک/);
  assert.match(view, /۷۵ گرمی هیدرودرم بیبی حاوی ۱۰٪ زینک اکساید/);
  assert.doesNotMatch(view, /نامک ۷۵ گرم|عنوان ۷۵ میلی‌لیتر/);
});

test('foreign-only reference temperatures and opening periods stay off family cards', () => {
  for (const productKey of ["base:biomil-plus-1", "base:biomil-2", "base:biomil-soy", "family:ketof-behestan", "pack:nutricia-nutrinidrink-vanilla-400", "pack:neo-peques-probiotic-eight-vials", "pack:drasanvi-sananitos-appetite-150"]) {
    const html = renderToStaticMarkup(createElement(AtlasReferenceProfileSections, { productKey }));
    assert.match(html, /برای شرایط اختصاصی نگهداری با داروساز مشورت کنید/, productKey);
    assert.doesNotMatch(html, /مرجع خارجی؛ نه تأیید بستهٔ ایران/, productKey);
  }
});

test('five reviewed storage notes are edition-specific, not transferable', () => {
  const render = (productKey:string) => renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey}));
  assert.ok(render('family:cerelac-almond-puree').includes('فقط قوطی قدیمی سرلاک حریره بادام ۴۰۰ گرمی با همین برچسب: پودر خشک را در جای خشک و خنک نگه دارید و درِ قوطی را محکم ببندید. پس از بازکردن تا ۳۰ روز و فقط پیش از تاریخ انقضا مصرف کنید. این مهلت برای غذای آماده نیست؛ باقی‌ماندهٔ غذای آماده را دور بریزید.'));
  assert.ok(render('pack:facedoux-keratosome-urea-15-75').includes('فقط کراتوزوم اوره ۱۵٪ فیس‌دوکس ۷۵ میلی‌لیتری با نشان 6M: مهلت مصرف پس از بازکردن ۶ ماه است.'));
  assert.ok(render('pack:baby-first-detangling-150').includes('فقط اسپری گره‌بازکن بیبی‌فرست آووکادو و B5، ۱۵۰ میلی‌لیتری با نشان 6M: مهلت مصرف پس از بازکردن ۶ ماه است.'));
  assert.ok(render('family:salbudic-caspian-120').includes('فقط شربت سالبودیک کاسپین ۲ میلی‌گرم در ۵ میلی‌لیتر، بطری ۱۲۰ میلی‌لیتری: زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور و یخ‌زدگی نگهداری شود.'));
  assert.ok(render('base:razak-zinc-sulfate-5').includes('فقط شربت زینک سولفات رازک ۵ میلی‌گرم در ۵ میلی‌لیتر، بطری ۱۲۰ میلی‌لیتری: زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور و دسترس کودکان نگهداری شود. از یخ‌زدگی محافظت کنید و درِ بطری را محکم ببندید.'));
  assert.ok(!render('base:razak-zinc-sulfate-10').includes('فقط شربت زینک سولفات رازک ۵'));
});

test('family comparison fixtures: foreign-only notes stay private and matching editions remain distinct', () => {
  const data = JSON.parse(readFileSync(new URL('../data/clinical-rules/catalog-reference-profiles.json', import.meta.url), 'utf8'));
  let foreign = 0, editions = 0;
  for (const record of data.profiles) {
    const restricted = record.storageReview147?.scope === 'foreign_label_only';
    const note = record.packageStorageReview20270101;
    if (!restricted && !note) continue;
    const productKey = record.key;
    const row = getCatalogReferenceProfile(productKey);
    assert.ok(row, productKey);
    const html = renderToStaticMarkup(createElement(AtlasReferenceProfileSections, { productKey }));
    if (restricted) {
      foreign++;
      assert.equal(row.foreignLabelOnly, true, productKey);
      assert.ok(!html.includes(record.storageFa), productKey);
      if (record.storageReview147.afterOpening) {
        assert.ok(!html.includes(record.storageReview147.afterOpening), productKey);
      }
    }
    if (note) {
      editions++;
      assert.equal(note.key, productKey);
      assert.equal(note.pack, record.reportedPackFa, productKey);
      assert.equal(note.strength, record.reportedStrengthFa, productKey);
      assert.equal(row.packageStorageFa, note.text, productKey);
      assert.ok(html.includes(note.text), productKey);
    }
  }
  assert.ok(foreign >= 7 && editions >= 5);
});
