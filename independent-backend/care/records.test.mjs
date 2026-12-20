import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addFollowupRecord, addLabRecord, addChildProfileRevision, addChildTrackingRecord, workspace } from './records.mjs';
import { CareError } from './errors.mjs';

const familyActor = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', role: 'family' };
const pharmacistActor = { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', role: 'pharmacist', pharmacy_id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' };
const childId = '11111111-1111-4111-8111-111111111111';
const labId = '22222222-2222-4222-8222-222222222222';
const followupId = '33333333-3333-4333-8333-333333333333';
const caseId = '44444444-4444-4444-8444-444444444444';

describe('private care lab and followup records', () => {
  it('enforces family-only role and strict enums on lab records with idempotent retries', async () => {
    const validLab = {
      id: labId,
      childId,
      panelId: 'cbc',
      panelLabel: 'آزمایش خون CBC',
      summaryText: 'Hb 11.4 و WBC 8200 گزارش شده توسط آزمایشگاه',
      urgency: 'physician_review',
      measuredDate: '1404/01/20',
    };

    await assert.rejects(
      addLabRecord({ query: async () => ({ rowCount: 0, rows: [] }) }, pharmacistActor, validLab),
      (err) => err instanceof CareError && err.status === 403 && err.code === 'NOT_ALLOWED',
    );

    await assert.rejects(
      addLabRecord({ query: async () => ({ rowCount: 0, rows: [] }) }, familyActor, { ...validLab, panelId: 'invalid_panel' }),
      (err) => err instanceof CareError && err.status === 400,
    );

    await assert.rejects(
      addLabRecord({ query: async () => ({ rowCount: 0, rows: [] }) }, familyActor, { ...validLab, urgency: 'auto_prescribe' }),
      (err) => err instanceof CareError && err.status === 400,
    );

    const calls = [];
    const client = {
      async query(sql, params) {
        calls.push({ sql, params });
        if (calls.length === 1) return { rowCount: 1, rows: [] };
        if (calls.length === 2) return { rowCount: 0, rows: [] }; // simulate duplicate ID
        return { rowCount: 1, rows: [{}] }; // matchesRetry confirms identical payload
      },
    };
    await addLabRecord(client, familyActor, validLab);
    await addLabRecord(client, familyActor, validLab);
    assert.equal(calls.length, 3);
    assert.match(calls[0].sql, /INSERT INTO mano_care\.lab_records/);
    assert.ok(!calls[0].sql.includes(validLab.summaryText), 'SQL must remain parameterized');
    assert.deepEqual(calls[0].params, [
      labId, childId, familyActor.id, 'cbc', 'آزمایش خون CBC',
      'Hb 11.4 و WBC 8200 گزارش شده توسط آزمایشگاه', 'physician_review', '1404/01/20',
    ]);

    const mismatchClient = {
      async query() { return { rowCount: 0, rows: [] }; },
    };
    await assert.rejects(
      addLabRecord(mismatchClient, familyActor, validLab),
      (err) => err instanceof CareError && err.status === 409 && err.code === 'CONFLICT',
    );
  });

  it('enforces enums, parameterized queries, and caseId checks on followup records', async () => {
    const validFollowup = {
      id: followupId,
      childId,
      caseId,
      symptomTrend: 'improving',
      adherence: 'as_directed',
      actionLevel: 'continue_home_monitoring',
      noteText: 'تب کاهش یافته و مایعات را خوب می‌نوشد.',
    };

    await assert.rejects(
      addFollowupRecord({ query: async () => ({ rowCount: 0, rows: [] }) }, pharmacistActor, validFollowup),
      (err) => err instanceof CareError && err.status === 403,
    );

    await assert.rejects(
      addFollowupRecord({ query: async () => ({ rowCount: 0, rows: [] }) }, familyActor, { ...validFollowup, symptomTrend: 'cured' }),
      (err) => err instanceof CareError && err.status === 400,
    );

    const noQuery = { query: async () => { throw new Error('must reject before database access'); } };
    for (const patch of [{}, {shareConsent:'invalid'}, {shareConsent:'followup-share-v1',symptomTrend:'worsening'}, {shareConsent:'followup-share-v1',actionLevel:'physician_today'}, {shareConsent:'followup-share-v1',actionLevel:'emergency_115'}]) {
      await assert.rejects(addFollowupRecord(noQuery,familyActor,{...validFollowup,...patch}),err=>err instanceof CareError && err.status===400);
    }
    const sharedCalls = [];
    await addFollowupRecord({query:async(sql,params)=>{sharedCalls.push({sql,params});return {rowCount:1,rows:[]};}},familyActor,{...validFollowup,shareConsent:'followup-share-v1'});
    assert.equal(sharedCalls.length,2);
    assert.equal(sharedCalls[1].params[3],caseId);
    assert.equal(sharedCalls[1].params[8],'followup-share-v1');
    assert.match(sharedCalls[1].sql,/share_consent_version/);
    const calls = [];
    await addFollowupRecord({
      async query(sql, params) {
        calls.push({ sql, params });
        return { rowCount: 1, rows: [] };
      },
    }, familyActor, { ...validFollowup, caseId: null });
    assert.equal(calls.length, 1);
    assert.match(calls[0].sql, /INSERT INTO mano_care\.followup_records/);
    assert.equal(calls[0].params[3], null);
    assert.equal(calls[0].params[8], null);
  });

  it('includes labs and followups in workspace result', async () => {
    const queries = [];
    const client = {
      async query(sql) {
        queries.push(sql);
        if (sql.includes('FROM mano_care.children')) return { rows: [{ id: childId, alias: 'کودک نمونه', ageMonths: 14 }] };
        if (sql.includes('FROM mano_care.pharmacies')) return { rows: [] };
        if (sql.includes('FROM mano_care.cases')) return { rows: [] };
        if (sql.includes('FROM mano_care.lab_records')) return { rows: [{ id: labId, childId, alias: 'کودک نمونه', panelId: 'cbc' }] };
        if (sql.includes('FROM mano_care.followup_records')) return { rows: [{ id: followupId, childId, alias: 'کودک نمونه', symptomTrend: 'improving' }] };
        return { rows: [] };
      },
    };
    const ws = await workspace(client, familyActor);
    assert.equal(ws.labs.length, 1);
    assert.equal(ws.followups.length, 1);
    assert.ok(queries.some((q) => q.includes('FROM mano_care.lab_records')));
    assert.ok(queries.some((q) => q.includes('FROM mano_care.followup_records')));
  });

  it('keeps laboratory records private and scopes shared followups to their active case', () => {
    const schema = readFileSync(new URL('./history-records.sql', import.meta.url), 'utf8');
    const labPolicy = schema.split('CREATE POLICY lab_read')[1].split('DROP POLICY')[0];
    assert.match(labPolicy, /role='family'/);
    assert.doesNotMatch(labPolicy, /pharmacist/);
    assert.match(schema, /CREATE POLICY followup_read ON followup_records FOR SELECT[\s\S]*c\.id=followup_records\.case_id[\s\S]*c\.withdrawn_at IS NULL[\s\S]*c\.pharmacy_id IN \(SELECT pharmacy_id FROM actor\(\) WHERE role='pharmacist'\)/);
  });
});

describe('private child profile revisions', () => {
  const valid = {
    id: labId, childId, profileAlias: 'Synthetic child', birthDate: '2020-01-01', exactAgeMonths: 18,
    weightGrams: 12345, weightDate: '2021-01-01', allergyStatus: 'reported',
    allergies: [{ allergen: 'Synthetic allergen', reaction: 'Synthetic reaction' }, { allergen: 'Second synthetic allergen', reaction: null }],
    pastHistoryStatus: 'reported', pastMedicalHistory: 'سابقه تشنج تب‌دار آزمایشی',
  };
  it('rejects unauthorized roles and inconsistent date, age, weight, allergy or past history inputs before SQL', async () => {
    const client = {query:async()=>{throw Error('unexpected query');}};
    await assert.rejects(addChildProfileRevision(client,pharmacistActor,valid),e=>e.status===403);
    for (const patch of [
      {birthDate:'2020-02-30'},{birthDate:'2999-01-01'},{exactAgeMonths:-1},{exactAgeMonths:216},{exactAgeMonths:12.5},{exactAgeMonths:'18'},
      {weightDate:'2019-12-31'},{weightGrams:null},{weightGrams:123.5},{weightGrams:0},{allergyStatus:'none_reported'},
      {allergies:[]},{allergies:[{allergen:' ',reaction:null}]},{allergies:[{allergen:'A',reaction:null},{allergen:'a',reaction:null}]},{allergies:Array(21).fill({allergen:'A',reaction:null})},{allergies:[{allergen:'A',reaction:null,unexpected:true}]},{allergyStatus:'other'},
      {pastHistoryStatus:'other'},{pastHistoryStatus:'none_reported'},{pastHistoryStatus:'unknown'},{pastMedicalHistory:null},{pastMedicalHistory:' '},{pastMedicalHistory:'x'.repeat(601)},{familyId:familyActor.id},
    ]) await assert.rejects(addChildProfileRevision(client,familyActor,{...valid,...patch}),e=>e instanceof CareError&&e.status===400);
  });
  it('preserves old rows and checks identical idempotent retries within family and child scope', async () => {
    const calls=[];
    const client={query:async(sql,params)=>{calls.push({sql,params});return {rowCount:calls.length===2?0:1,rows:[]};}};
    await addChildProfileRevision(client,familyActor,valid);
    await addChildProfileRevision(client,familyActor,valid);
    assert.equal(calls.length,3);
    assert.match(calls[0].sql,/INSERT INTO mano_care\.child_profile_revisions/);
    assert.match(calls[0].sql,/c\.id=\$2 AND c\.family_id=\$3/);
    assert.deepEqual(calls[0].params,[labId,childId,familyActor.id,'Synthetic child','2020-01-01',18,12345,'2021-01-01','reported','Synthetic allergen','Synthetic reaction',JSON.stringify(valid.allergies),'reported','سابقه تشنج تب‌دار آزمایشی']);
    assert.match(calls[2].sql,/allergies=\$12::jsonb/);
    assert.match(calls[2].sql,/past_history_status=\$13/);
    await assert.rejects(addChildProfileRevision({query:async()=>({rowCount:0,rows:[]})},familyActor,valid),e=>e.status===409);
  });
  it('never queries private revisions for a pharmacist', async () => {
    const queries=[];
    const ws=await workspace({query:async(sql)=>{queries.push(sql);return {rows:[]};}},pharmacistActor);
    assert.deepEqual(ws.profileRevisions,[]);
    assert.equal(queries.some(q=>q.includes('child_profile_revisions')),false);
  });
});

describe('private raw child tracking events', () => {
  const valid={id:labId,childId,kind:'weight',eventDate:'2025-01-01',valueUnits:12345,vaccineLabel:null};
  it('rejects wrong roles, invalid dates, units and mixed event fields before SQL',async()=>{
    const client={query:async()=>{throw Error('unexpected query');}};
    await assert.rejects(addChildTrackingRecord(client,pharmacistActor,valid),e=>e.status===403);
    for(const patch of [{eventDate:null},{eventDate:'2025-02-30'},{eventDate:'2999-01-01'},{valueUnits:0},{valueUnits:1.1},{kind:'height',valueUnits:2501},{kind:'vaccine'},{vaccineLabel:'unexpected'},{kind:'unknown'},{familyId:familyActor.id},{kind:'vaccine',valueUnits:null,vaccineLabel:' '}]) {
      await assert.rejects(addChildTrackingRecord(client,familyActor,{...valid,...patch}),e=>e instanceof CareError&&e.status===400);
    }
  });
  it('uses authenticated family and child, exact retry and isolated pharmacist workspace',async()=>{
    const calls=[];
    const client={query:async(sql,params)=>{calls.push({sql,params});return {rowCount:calls.length===1?0:1,rows:[]};}};
    await addChildTrackingRecord(client,familyActor,valid);
    assert.deepEqual(calls[0].params,[labId,childId,familyActor.id,'weight','2025-01-01',12345,null]);
    assert.ok(calls[0].sql.includes('c.id=$2 AND c.family_id=$3'));
    assert.ok(calls[1].sql.includes('value_units IS NOT DISTINCT FROM $6::integer'));
    await assert.rejects(addChildTrackingRecord({query:async()=>({rowCount:0,rows:[]})},familyActor,valid),e=>e.status===409);
    const queries=[];
    const ws=await workspace({query:async(sql)=>{queries.push(sql);return {rows:[]};}},pharmacistActor);
    assert.deepEqual(ws.trackingRecords,[]);
    assert.equal(queries.some(q=>q.includes('child_tracking_records')),false);
  });
});
