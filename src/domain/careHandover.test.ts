import assert from 'node:assert/strict';
import { test } from 'node:test';
import { composeCareInstructions, LIQUID_DIRECTION_LIMIT } from './careHandover.ts';

test('liquid handover shows the pharmacist-entered amount plus directions, without computing a dose', () => {
  assert.equal(composeCareInstructions('liquid', 'راهنمای ساختگی', '٦', '2.50'),
    'مقدار هر نوبت: ۲٫۵۰ میلی‌لیتر (معادل ۶ میلی‌گرم)\nراهنمای ساختگی');
  assert.equal(composeCareInstructions('liquid', 'راهنمای اصلاحی', '۱۲', '۵'),
    'مقدار هر نوبت: ۵ میلی‌لیتر (معادل ۱۲ میلی‌گرم)\nراهنمای اصلاحی');
});

test('invalid or unreviewable instructions never produce a liquid preview', () => {
  for (const wrong of ['', '0', '-2', '1,00', '1E3', '2.0001', 'Infinity']) {
    assert.equal(composeCareInstructions('liquid', 'ساختگی', '6', wrong), null);
  }
  assert.equal(composeCareInstructions('liquid', ' ', '6', '2.5'), null);
  assert.equal(composeCareInstructions('liquid', 'a'.repeat(LIQUID_DIRECTION_LIMIT + 1), '6', '2.5'), null);
  assert.equal(composeCareInstructions('', 'ساختگی', '6', '2.5'), null);
});

test('non-liquid handovers use the pharmacist’s text without adding an amount', () => {
  assert.equal(composeCareInstructions('other', '  راهنمای ساختگی  ', null, null), 'راهنمای ساختگی');
});

test('synthetic reserved dose heading variants cannot enter liquid free text', () => {
  for (const text of [
    'مقدار هر نوبت: ۲۵ میلی‌لیتر',
    'دستور ساختگی\nمقدار هر نوبت : ۲۵ میلی‌لیتر',
    'دستور ساختگی؛ مقدار هر نوبت: ۲۵ میلی‌لیتر',
    'دستور ساختگی\nمقدار هر نوبت： ۲۵ میلی‌لیتر',
    'دستور ساختگی\u2028مقدار هر نوبت: ۲۵ میلی‌لیتر',
    'دستور ساختگی؛ مقدار\u200cهر\u200bنوبت: ۲۵ میلی‌لیتر',
    'دستور ساختگی؛ مقدارهرنوبت: ۲۵ میلی‌لیتر',
  ]) assert.equal(composeCareInstructions('liquid', text, '6', '2.5'), null);
});

test('explicit repeated liquid dose volumes in free text must be entered only in the reviewed fields', () => {
  for (const text of [
    'هر نوبت ۲۵ میلی‌لیتر',
    'حجم هر نوبت: ۲۵ mL',
    'در هر دفعه ٢٥ سی سی',
    '۲۵ میلی لیتر در هر نوبت',
    'دوز هر بار： ۲۵ ML',
  ]) assert.equal(composeCareInstructions('liquid', text, '6', '2.5'), null, text);
});

test('liquid preparation and device volumes remain unchanged in the handover', () => {
  for (const text of [
    'برای آماده‌سازی ۲۵ میلی‌لیتر آب اضافه شود.',
    'برای آماده‌سازی هر نوبت ۲۵ میلی‌لیتر آب اضافه شود.',
    'غلظت روی بسته: مقدار درج‌شده در ۵ میلی‌لیتر؛ سرنگ ۵ mL.',
    'در هر نوبت وسیله اندازه‌گیری را بشویید. ظرفیت سرنگ ۵ میلی لیتر است.',
  ]) assert.equal(composeCareInstructions('liquid', text, '6', '2.5')?.split('\n')[1], text);
  assert.equal(composeCareInstructions('other', 'هر نوبت ۲۵ میلی‌لیتر', null, null), 'هر نوبت ۲۵ میلی‌لیتر');
});
