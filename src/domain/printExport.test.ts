import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openSafePrintableClinicalSheet } from './printExport.ts';

const model = {titleFa:'گزارش ساختگی', subtitleFa:'فقط تست', generatedAtFa:'زمان ساختگی', sections:[], disclaimerFa:'آزمایشی'};

test('blocked or inaccessible print popup never prints the current workspace', t => {
  const prevWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const prevDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  t.after(() => {
    if (prevWindow) Object.defineProperty(globalThis, 'window', prevWindow);
    else Reflect.deleteProperty(globalThis, 'window');
    if (prevDocument) Object.defineProperty(globalThis, 'document', prevDocument);
    else Reflect.deleteProperty(globalThis, 'document');
  });
  let mainPrintCalls = 0;
  Object.defineProperty(globalThis, 'document', {value:{}, configurable:true});
  for (const open of [
    () => null,
    () => { throw Error('popup unavailable'); },
    () => ({ get document() { throw Error('document unavailable'); }, opener: {} }),
  ]) {
    Object.defineProperty(globalThis, 'window', {value:{open, print: () => { mainPrintCalls += 1; }}, configurable:true});
    assert.equal(openSafePrintableClinicalSheet(model), false);
  }
  assert.equal(mainPrintCalls, 0);
});
