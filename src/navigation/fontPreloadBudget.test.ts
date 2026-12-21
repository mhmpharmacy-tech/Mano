import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('initial font preloads are bounded while all five local weights remain available',()=>{
  const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
  const css=readFileSync(new URL('../index.css',import.meta.url),'utf8');
  const preloads=[...html.matchAll(/<link\s+rel="preload"\s+href="(\/fonts\/[^"]+)"[^>]*>/g)].map(m=>m[1]);
  assert.deepEqual(preloads,['/fonts/vazirmatn.ttf','/fonts/vazirmatn_bold.ttf']);
  for(const suffix of ['', '_medium','_semibold','_bold','_extrabold']){
    const path='/fonts/vazirmatn'+suffix+'.ttf';
    assert.ok(css.includes(path),'Local font declaration retained: '+path);
    assert.ok(readFileSync(new URL('../../public'+path,import.meta.url)).length>0,'Font remains in source');
  }
  assert.match(css,/font-display:\s*swap/);
});
