import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareGuestCard,sealGuestHandoff,openGuestCard,openGuestPhone,newGuestLocator,guestDigest} from './guest-card-envelope.mjs';
import {composeCareInstructions} from '../../src/domain/careHandover.ts';
const key=Buffer.alloc(32,8),phone='+989121234567';
const context={locatorDigest:guestDigest(newGuestLocator()),issuerId:'20000000-0000-0000-0000-000000000001',pharmacyId:'10000000-0000-0000-0000-000000000001'};
const review={mode:'liquid',source:'Synthetic test only',patientReviewed:true,productReviewed:true,regimenReviewed:true,riskReviewed:true,liquid:{weightKg:'10',labelMg:'10',labelMl:'1',enteredMg:'5',enteredMl:'0.5'},patientSnapshot:{ageMonths:36,weightGrams:10000,weightDate:'2026-01-01',ageDate:'2026-01-01'}};
const card={medicine:'Synthetic medication fixture',strength:'Synthetic strength',instructions:composeCareInstructions('liquid','Synthetic fixture directions only','5','0.5'),followUp:'Synthetic test only',attested:true,review};
test('guest draft retains exactly reviewed instruction and dated child snapshot',()=>{
 const prepared=prepareGuestCard(card);assert.equal(prepared.instructions,card.instructions);assert.equal(prepared.review.patientSnapshot.weightGrams,10000);
 assert.throws(()=>prepareGuestCard({...card,attested:false}));
 assert.throws(()=>prepareGuestCard({...card,instructions:'Inconsistent synthetic direction'}));
 assert.throws(()=>prepareGuestCard({...card,review:{...review,liquid:{...review.liquid,enteredMl:'1'}}}));
 const {patientSnapshot,...missing}=review;assert.throws(()=>prepareGuestCard({...card,review:missing}));
});
test('encrypted phone/card scoped to issuer, pharmacy and invite; independent consent',()=>{
 const input={phone,card,context,key,consent:'guest-sms-v1',role:'pharmacist',issuerLabel:'Synthetic pharmacist'};
 assert.throws(()=>sealGuestHandoff({...input,role:'family'}));
 assert.throws(()=>sealGuestHandoff({...input,consent:'other'}));
 const sealed=sealGuestHandoff(input);assert.ok(!JSON.stringify(sealed).includes(phone)&&!JSON.stringify(sealed).includes('Synthetic medication fixture'));
 assert.equal(openGuestPhone(sealed.phoneCipher,key,context),phone);
 assert.equal(openGuestCard(sealed.cardCipher,key,context).instructions,card.instructions);
 assert.equal(openGuestCard(sealed.cardCipher,key,context).issuerLabel,'Synthetic pharmacist');
 for(const wrong of [{...context,locatorDigest:guestDigest(newGuestLocator())},{...context,issuerId:'20000000-0000-0000-0000-000000000002'},{...context,pharmacyId:'10000000-0000-0000-0000-000000000002'}])assert.throws(()=>openGuestCard(sealed.cardCipher,key,wrong));
 assert.throws(()=>openGuestCard(sealed.phoneCipher,key,context));assert.throws(()=>openGuestCard(sealed.cardCipher,Buffer.alloc(32,9),context));
});
