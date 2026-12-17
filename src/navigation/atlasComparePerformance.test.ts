import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('comparison defers picker work until opened and retains mounted choices',()=>{
  const source=readFileSync(new URL('../components/AtlasCompare.tsx',import.meta.url),'utf8');
  assert.match(source,/const \[hasOpened, setHasOpened\] = useState\(false\)/);
  assert.match(source,/if\(event.currentTarget.open\)setHasOpened\(true\)/);
  assert.ok(source.indexOf('{hasOpened && <>')<source.indexOf('<ProductPicker label="محصول اول"'));
  assert.doesNotMatch(source,/setHasOpened\(false\)/);
  assert.match(source,/src=\{normalizedPackshotPath\(entry.visual.path\)\} decoding="async"/);
  assert.match(source,/معادل‌بودن یا مجوز جایگزینی نیست/);
});
