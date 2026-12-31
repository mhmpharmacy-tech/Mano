import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const src = readFileSync(new URL('../public/pharmacist/portal.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../public/pharmacist/index.html', import.meta.url), 'utf8');

for (const [title, deliver, expected] of [
  ['unavailable', () => ({ok:false,status:503}), 'سرویس آنلاین مراقبت فعلاً در دسترس نیست.'],
  ['unverified TLS', () => ({ok:true,json:async()=>({ready:true,contract:'mano-care-v1',databaseTls:false})}), 'آمادگی سرویس آنلاین مراقبت تأیید نشد.'],
  ['different contract', () => ({ok:true,json:async()=>({ready:true,databaseTls:true})}), 'آمادگی سرویس آنلاین مراقبت تأیید نشد.'],
  ['ready', () => ({ok:true,json:async()=>({ready:true,contract:'mano-care-v1',databaseTls:true})}), 'سرویس مراقبت پاسخ می‌دهد؛ ورود به حساب جداگانه بررسی می‌شود.'],
  ['network failure', () => {throw new Error('network');}, 'آمادگی سرویس آنلاین مراقبت تأیید نشد.'],
]) {
  test('public web health does not stand in for Care: ' + title, async () => {
    const elements = { 'server-health-status': {}, 'care-readiness-status': {} };
    vm.runInNewContext(src, {
      document:{getElementById:(id)=>elements[id]??null,querySelectorAll:()=>[]},
      window:{location:{search:''}},
      URLSearchParams,AbortSignal,
      fetch:async(path)=>path==='/api/health'?{ok:true,json:async()=>({ok:true})}:deliver(),
    });
    await new Promise(setImmediate);
    assert.match(html,/id="care-readiness-status" role="status"/);
    assert.equal(elements['server-health-status'].textContent,'وب عمومی مانوکید در دسترس است');
    assert.equal(elements['care-readiness-status'].textContent,expected);
  });
}
