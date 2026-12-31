import test from 'node:test';
import assert from 'node:assert/strict';
import {isGuestPreviewHash,guestPreviewLocator} from './guestPreviewRoute.ts';
const id='A'.repeat(43);
test('guest invite route accepts one opaque locator and no additional fields',()=>{
 assert.equal(isGuestPreviewHash('#/guest-care?invite='+id),true);
 assert.equal(guestPreviewLocator('#/guest-care?invite='+id),id);
 for(const hash of ['#/guest-care?invite='+id+'&token=x','#/guest-care?invite='+id+'&invite='+id,'#/guest-care?invite=https://example.invalid','#/guest-care?invite=bad','#/guest-care?invite='+id+'?x'])assert.equal(guestPreviewLocator(hash),null);
 assert.equal(isGuestPreviewHash('#/guest-care-extra'),false);
});
