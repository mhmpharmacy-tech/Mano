import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=(path:string)=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');

test('staff draft integration retains account, tenant, case and submission boundary guards',()=>{
 const web=read('src/components/OnlineConsultationPanel.tsx');
 const native=read('app/src/main/java/com/example/ui/screens/PharmacistStaffPanel.kt');
 assert.ok(web.includes('operationInFlight.current || !isCurrent()'));
 assert.ok(web.includes('item.pharmacyId !== pharmacyId'));
 assert.ok(web.includes("selected !== item.caseId || !attested"));
 assert.ok(web.includes('session.generation,session.user.uid,session.user.pharmacyId'));
 assert.ok(web.includes('<fieldset disabled={busy}'));
 assert.ok(native.includes('it.pharmacyId == staffAccess.pharmacyId'));
 assert.ok(native.includes('key(currentUser.uid, item.pharmacyId, item.caseId, item.status, item.questionSummaryFa)'));
 assert.ok(native.includes('if (canSubmitReply) { attested = false; onSubmitReview'));
 assert.ok(native.includes('inFlightCaseId != null || isLoadingInbox'));
});

test('changing product identity invalidates dependent counseling evidence on both platforms',()=>{
 const web=read('src/components/CounselingReviewDesk.tsx');
 const native=read('app/src/main/java/com/example/ui/screens/CounselingReviewDeskNative.kt');
 assert.ok(web.includes('key={productName}'));
 assert.ok(web.includes("id==='product'?{identity:'',label:''}:id==='identity'?{label:''}:{}"));
 assert.ok(web.includes('sections:{}}));setConfirmed(false)'));
 assert.ok(native.includes('remember(productName)'));
 assert.ok(native.includes('product=it.take(1000),identity="",label="",sections=emptyMap()'));
 assert.ok(native.includes('identity=it.take(1000),label="",sections=emptyMap()'));
 assert.ok(native.includes('label=it.take(1000),sections=emptyMap()'));
});
