import { test } from 'node:test';
import assert from 'node:assert/strict';
import { productCriteria } from '../components/ProductCriteria.tsx';

test('family criteria distinguish preparation from dose, foreign sources and package editions', () => {
  const field = (key:string, i:number) => productCriteria(key,i).map(pair=>pair[1]).join(' ');
  assert.match(field('family:nystatin-kimazi',4), /دو مرحله.*۷ روز/);
  assert.match(field('family:cerelac-almond-puree',4), /پودر خشک.*۳۰ روز/);
  assert.doesNotMatch(field('base:biomil-2',4),/بلژیک|مرجع خارجی/);
  assert.match(field('base:razak-zinc-sulfate-5',4),/زیر ۳۰ درجه/);
  assert.doesNotMatch(field('base:razak-zinc-sulfate-10',4),/فقط شربت زینک سولفات رازک ۵/);
  assert.match(field('family:matilda-atopic-200',1),/فرانسه/);
  assert.match(field('family:colicez-vitane',1),/احراز نشده/);
  assert.match(field('family:acetaminophen-soha',5),/درجه‌بندی نشده/);
});
