import { test } from 'node:test';
import assert from 'node:assert/strict';
import { issuedLiquidDoseDisplay } from './issuedLiquidDose.ts';

const dose={ml:'2.5',mg:'6'};
const directions='مقدار هر نوبت: ۲٫۵ میلی‌لیتر (معادل ۶ میلی‌گرم)\nدستور آزمایشی';
test('shows exact issued values without computing or rounding',()=>{
  assert.deepEqual(issuedLiquidDoseDisplay(dose,directions),{ml:'۲٫۵',mg:'۶'});
  assert.deepEqual(issuedLiquidDoseDisplay({ml:'۲٫۵',mg:'۶'},directions),{ml:'۲٫۵',mg:'۶'});
});
test('fails closed on missing, conflicting or invalid data',()=>{
  assert.equal(issuedLiquidDoseDisplay(undefined,directions),null);
  assert.equal(issuedLiquidDoseDisplay({...dose,ml:'25'},directions),null);
  assert.equal(issuedLiquidDoseDisplay({...dose,mg:'0'},directions),null);
  assert.equal(issuedLiquidDoseDisplay(dose,'دستور آزمایشی'),null);
  assert.equal(issuedLiquidDoseDisplay(dose,directions+'\n مقدار هر نوبت: ۲۵ میلی‌لیتر'),null);
});

test('synthetic reserved dose heading variants suppress conflicting issued visual amount',()=>{
  for(const suffix of [
    '\nمقدار هر نوبت: ۲۵ میلی‌لیتر',
    '\nمقدار هر نوبت : ۲۵ میلی‌لیتر',
    '؛ مقدار هر نوبت: ۲۵ میلی‌لیتر',
    '\nمقدار هر نوبت： ۲۵ میلی‌لیتر',
    '\u2028مقدار هر نوبت: ۲۵ میلی‌لیتر',
    '؛ مقدار\u200cهر\u200bنوبت: ۲۵ میلی‌لیتر',
    '؛ مقدارهرنوبت: ۲۵ میلی‌لیتر',
  ]) assert.equal(issuedLiquidDoseDisplay(dose,directions+suffix),null);
});
