import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('category and product share the compact hero and retain navigation and warning targets',()=>{
  const page=readFileSync(new URL('../components/CategoryScienceAndHubSections.tsx',import.meta.url),'utf8');
  assert.match(page,/kind="product"[\s\S]*?title=\{selectedVariant.nameFa\}[\s\S]*?backTestId="supplement-variant-back"[\s\S]*?onBack=\{onBackToProducts \?\? onBack\}/);
  assert.match(page,/kind="category"[\s\S]*?title=\{guide.titleFa\}[\s\S]*?backTestId="category-hub-back-btn"[\s\S]*?category-hub-ask-pharmacist-btn/);
  assert.match(page,/ref=\{backRef\}[\s\S]*?min-h-\[44px\]/);
  assert.match(page,/شناسایی شیرخشک، نه توصیه تغییر/);
  assert.match(page,/محدودیت سنی؛ مصرف خودسرانه مجاز نیست/);
});
