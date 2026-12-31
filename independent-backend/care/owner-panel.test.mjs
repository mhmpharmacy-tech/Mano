import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createOwnerPanel } from './owner-panel.mjs';

test('private owner panel prioritizes pharmacist access and protects state changes', async () => {
  const calls = [];
  const {server, token} = createOwnerPanel({
    provision: async () => { throw Error('Not part of this test'); },
    staff: {access: async data => { calls.push(data); return {status:data.action}; }}
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const origin = 'http://127.0.0.1:' + server.address().port;
    const page = await fetch(origin);
    assert.equal(page.status, 200);
    assert.equal(page.headers.get('cache-control'), 'no-store');
    const html = await page.text();
    assert.match(html, /پنل ادمین مانوکید/);
    const staffSection = html.indexOf('<section id="staff"');
    const familySection = html.indexOf('<section id="families"');
    assert.ok(staffSection >= 0 && staffSection < familySection);
    assert.ok(html.indexOf('id="status" role="status"') < staffSection);
    assert.ok(!html.includes(token));

    const post = (path, data, owner=false) => fetch(origin + path, {
      method:'POST',
      headers:{'content-type':'application/json', origin, ...(owner ? {authorization:'Bearer '+token} : {})},
      body:JSON.stringify(data)
    });
    const data = {accountId:'00000000-0000-4000-8000-000000000001', confirmed:true};
    assert.equal((await post('/staff/access', {...data, action:'approve'})).status,403);
    assert.deepEqual(calls, []);
    const approved = {...data, action:'approve', verificationRef:'SYNTHETIC-TEST'};
    const suspended = {...data, action:'suspend', verificationRef:null};
    assert.equal((await post('/staff/access', approved, true)).status,200);
    assert.equal((await post('/staff/access', suspended, true)).status,200);
    assert.deepEqual(calls,[approved,suspended]);
    assert.equal((await post('/lock', {}, true)).status,200);
    assert.equal((await post('/staff/access', approved, true)).status,403);
    assert.deepEqual(calls,[approved,suspended]);
  } finally {
    server.close();
    await once(server,'close');
  }
});

test('remote owner profile renders only escaped identity and hides synthetic enrollment',async()=>{
 const {server}=createOwnerPanel({
  provision:async()=>{throw Error('Not called');},
  remote:true,ownerProfile:{username:'admin',displayName:'<script>synthetic</script>'}
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');
 try{
  const html=await (await fetch('http://127.0.0.1:'+server.address().port)).text();
  assert.match(html,/پروفایل مدیر داروساز/);
  assert.match(html,/<bdi>admin<\/bdi>/);
  assert.match(html,/&lt;script&gt;synthetic&lt;\/script&gt;/);
  assert.doesNotMatch(html,/<script>synthetic<\/script>/);
  assert.match(html,/<section id="families" hidden>/);
  assert.match(html,/خانواده واقعی فعال/);
 }finally{server.close();await once(server,'close');}
});
