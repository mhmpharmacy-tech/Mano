import {test} from 'node:test';
import assert from 'node:assert/strict';
import {familyEntryQr} from './familyEntryQr.ts';
import {routeToHash,parseHashToRoute} from '../navigation/routes.ts';

test('QRs correspond only to the six explicit HTTPS family-entry destinations',()=>{
  const route=routeToHash({name:'care-cards',loginEntry:'family'});
  assert.equal(route,'#/care-cards?login=family');
  assert.deepEqual(parseHashToRoute(route),{name:'care-cards',loginEntry:'family'});
  const hosts=['care.manokid.com','care.manokid.ir','manokid.com','www.manokid.com','manokid.ir','www.manokid.ir'];
  const patterns=new Set<string>();
  for(const host of hosts){
    const rows=familyEntryQr('https://'+host+'/'+route);
    assert.ok(rows);
    assert.equal(rows.length,41);
    assert.ok(rows.every(row=>/^[01]{41}$/.test(row)&&row.startsWith('0000')&&row.endsWith('0000')));
    assert.ok(rows.slice(0,4).concat(rows.slice(-4)).every(row=>!row.includes('1')));
    assert.equal(rows[4].slice(4,11),'1111111');
    assert.equal(rows[4].slice(30,37),'1111111');
    patterns.add(rows.join(''));
  }
  assert.equal(patterns.size,hosts.length);
});

test('rejects unknown environments, wrong role, identifiers, query changes and insecure URLs',()=>{
  for(const link of [
    'http://manokid.com/#/care-cards?login=family',
    'https://manokid.com.evil.example/#/care-cards?login=family',
    'https://manokid.com/#/care-cards?login=professional',
    'https://manokid.com/#/care-cards?login=family&case=secret',
    'https://manokid.com/?token=secret#/care-cards?login=family',
    'https://localhost/#/care-cards?login=family',
    'https://manokid.com:8443/#/care-cards?login=family',
  ])assert.equal(familyEntryQr(link),null);
});
