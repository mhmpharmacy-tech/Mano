import test from 'node:test';
import assert from 'node:assert/strict';
import {listStaffGuestCards,revokeStaffGuestCard} from './guest-directory-route.mjs';
const staff={role:'pharmacist',pharmacy_id:'synthetic'},id='a'.repeat(64),client={};
test('guest directory is disabled without store and refuses family or malformed input',async()=>{
 const config={store:{listMine:async()=>({items:[],nextCursor:null}),revokeMine:async()=>true}};
 await assert.rejects(listStaffGuestCards(client,{role:'family'},{cursor:null},config),e=>e.status===403);
 await assert.rejects(listStaffGuestCards(client,staff,{cursor:null},null),e=>e.status===404);
 await assert.rejects(listStaffGuestCards(client,staff,{cursor:null,phone:'extra'},config),e=>e.status===400);
 await assert.rejects(listStaffGuestCards(client,staff,{cursor:{before:'invalid',digest:id}},config),e=>e.status===400);
 await assert.rejects(revokeStaffGuestCard(client,staff,{id:'bad'},config),e=>e.status===400);
});
test('directory forwards only scoped cursor and cancellation fails closed',async()=>{
 const cursor={before:'2026-12-30 12:00:00.123456+00',digest:id};
 let calls=[];
 const config={store:{listMine:async(c,x)=>{calls.push([c,x]);return {items:[],nextCursor:null};},revokeMine:async(c,x)=>{calls.push([c,x]);return false;}}};
 assert.deepEqual(await listStaffGuestCards(client,staff,{cursor},config),{items:[],nextCursor:null});
 await assert.rejects(revokeStaffGuestCard(client,staff,{id},config),e=>e.status===404);
 assert.deepEqual(calls,[[client,cursor],[client,id]]);
 config.store.revokeMine=async()=>true;
 assert.deepEqual(await revokeStaffGuestCard(client,staff,{id},config),{ok:true});
});
