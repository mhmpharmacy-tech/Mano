import { bindFollowupSchedule } from './followup-schedule.mjs';
import { bindCareReminder } from './care-reminder-plan.mjs';
import { bindCareCardPhoto } from './card-photo.mjs';
import { prepareMultiMedicineCard } from './multi-medicine-draft.mjs';
import { uuidPattern } from '../policy.mjs';
import { requireValue } from './database.mjs';
import { validateCardReview, reviewedInstructionsMatch } from './card-review.mjs';

export function fields(body, names) {
  requireValue(body && typeof body === 'object' && !Array.isArray(body) &&
    Object.keys(body).length === names.length && names.every(key => Object.hasOwn(body,key)));
}
export function textField(value, max) {
  requireValue(typeof value === 'string' && value.trim().length > 0 && value.length <= max && !value.includes('\0'));
  return value.trim();
}
export function idField(value) {
  requireValue(typeof value === 'string' && uuidPattern.test(value));
  return value.toLowerCase();
}
async function matchesRetry(client, inserted, query, values) {
  if (!inserted.rowCount) {
    const result = await client.query(query, values);
    requireValue(result.rowCount === 1, 409, 'CONFLICT');
  }
}

export async function addChild(client, actor, body) {
  requireValue(actor.role === 'family', 403, 'NOT_ALLOWED');
  fields(body, ['id','alias','ageMonths']);
  requireValue(Number.isInteger(body.ageMonths) && body.ageMonths >= 0 && body.ageMonths <= 215);
  const values = [idField(body.id), actor.id, textField(body.alias, 80), body.ageMonths];
  const inserted = await client.query(`INSERT INTO mano_care.children(id,family_id,alias,age_months)
    VALUES ($1,$2,$3,$4) ON CONFLICT(id) DO NOTHING`, values);
  await matchesRetry(client, inserted, 'SELECT 1 FROM mano_care.children WHERE id=$1 AND family_id=$2 AND alias=$3 AND age_months=$4', values);
}
function optionalProfileDate(value) {
  if (value === null) return null;
  requireValue(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value));
  const date = new Date(value + 'T00:00:00Z');
  const parts = new Intl.DateTimeFormat('en-US', {timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const today = ['year','month','day'].map(k => parts.find(p => p.type===k).value).join('-');
  requireValue(Number.isFinite(date.getTime()) && date.toISOString().slice(0,10)===value && value >= '1900-01-01' && value <= today);
  return value;
}

export async function addChildProfileRevision(client, actor, body) {
  requireValue(actor.role === 'family', 403, 'NOT_ALLOWED');
  fields(body, ['id','childId','profileAlias','birthDate','exactAgeMonths','weightGrams','weightDate','allergyStatus','allergies','pastHistoryStatus','pastMedicalHistory']);
  const birth = optionalProfileDate(body.birthDate);
  if (body.exactAgeMonths !== null) {
    requireValue(Number.isInteger(body.exactAgeMonths) && body.exactAgeMonths >= 0 && body.exactAgeMonths <= 215);
  }
  const exactAgeMonths = body.exactAgeMonths;
  const measured = optionalProfileDate(body.weightDate);
  const grams = body.weightGrams;
  requireValue((grams === null && measured === null) ||
    (Number.isInteger(grams) && grams >= 1 && grams <= 300000 && measured !== null));
  requireValue(!birth || !measured || measured >= birth);
  requireValue(['unknown','none_reported','reported'].includes(body.allergyStatus));
  requireValue(Array.isArray(body.allergies) && (body.allergyStatus === 'reported' ? body.allergies.length >= 1 && body.allergies.length <= 20 : body.allergies.length === 0));
  const allergies = body.allergies.map(item=>{
    fields(item,['allergen','reaction']);
    return {allergen:textField(item.allergen,120),reaction:item.reaction === null ? null : textField(item.reaction,240)};
  });
  requireValue(new Set(allergies.map(item=>item.allergen.normalize('NFKC').toLocaleLowerCase('fa-IR'))).size===allergies.length);
  requireValue(['unknown','none_reported','reported'].includes(body.pastHistoryStatus));
  let pastMedicalHistory = null;
  if (body.pastHistoryStatus === 'reported') {
    pastMedicalHistory = textField(body.pastMedicalHistory, 600);
  } else {
    requireValue(body.pastMedicalHistory === null);
  }
  const allergen = allergies[0]?.allergen ?? null;
  const reaction = allergies[0]?.reaction ?? null;
  const values = [idField(body.id),idField(body.childId),actor.id,textField(body.profileAlias,80),birth,exactAgeMonths,grams,measured,body.allergyStatus,allergen,reaction,JSON.stringify(allergies),body.pastHistoryStatus,pastMedicalHistory];
  const inserted = await client.query(`INSERT INTO mano_care.child_profile_revisions
    (id,child_id,family_id,profile_alias,birth_date,exact_age_months,weight_grams,weight_date,allergy_status,allergen,reaction,allergies,past_history_status,past_medical_history)
    SELECT $1,c.id,c.family_id,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14 FROM mano_care.children c
    WHERE c.id=$2 AND c.family_id=$3 ON CONFLICT(id) DO NOTHING`, values);
  await matchesRetry(client,inserted,`SELECT 1 FROM mano_care.child_profile_revisions
    WHERE id=$1 AND child_id=$2 AND family_id=$3 AND profile_alias=$4
    AND birth_date IS NOT DISTINCT FROM $5::date AND exact_age_months IS NOT DISTINCT FROM $6::integer
    AND weight_grams IS NOT DISTINCT FROM $7::integer
    AND weight_date IS NOT DISTINCT FROM $8::date AND allergy_status=$9
    AND allergen IS NOT DISTINCT FROM $10::text AND reaction IS NOT DISTINCT FROM $11::text AND allergies=$12::jsonb
    AND past_history_status=$13 AND past_medical_history IS NOT DISTINCT FROM $14::text`,values);
}

export async function addChildTrackingRecord(client, actor, body) {
  requireValue(actor.role === 'family',403,'NOT_ALLOWED');
  fields(body,['id','childId','kind','eventDate','valueUnits','vaccineLabel']);
  requireValue(['weight','height','vaccine'].includes(body.kind));
  const eventDate=optionalProfileDate(body.eventDate);
  requireValue(eventDate!==null);
  const measurement=body.valueUnits;
  const vaccine=body.kind==='vaccine';
  requireValue(vaccine ? measurement===null : Number.isInteger(measurement) && measurement>=1 && measurement<=(body.kind==='weight'?300000:2500));
  requireValue(vaccine || body.vaccineLabel===null);
  const label=vaccine?textField(body.vaccineLabel,120):null;
  const values=[idField(body.id),idField(body.childId),actor.id,body.kind,eventDate,measurement,label];
  const inserted=await client.query(`INSERT INTO mano_care.child_tracking_records(id,child_id,family_id,kind,event_date,value_units,vaccine_label)
    SELECT $1,c.id,c.family_id,$4,$5,$6,$7 FROM mano_care.children c WHERE c.id=$2 AND c.family_id=$3
    ON CONFLICT(id) DO NOTHING`,values);
  await matchesRetry(client,inserted,`SELECT 1 FROM mano_care.child_tracking_records WHERE id=$1 AND child_id=$2 AND family_id=$3
    AND kind=$4 AND event_date=$5::date AND value_units IS NOT DISTINCT FROM $6::integer AND vaccine_label IS NOT DISTINCT FROM $7::text`,values);
}

export async function requestCare(client, actor, body) {
  requireValue(actor.role === 'family', 403, 'NOT_ALLOWED');
  fields(body, ['id','childId','pharmacyId','question','consent']);
  requireValue(body.consent === 'care-v1');
  const values = [idField(body.id), idField(body.childId), actor.id, idField(body.pharmacyId), textField(body.question, 600)];
  const insert = await client.query(`INSERT INTO mano_care.cases(id,child_id,family_id,pharmacy_id,question,consent_version)
    SELECT $1,c.id,c.family_id,p.id,$5,'care-v1' FROM mano_care.children c, mano_care.pharmacies p
    WHERE c.id=$2 AND c.family_id=$3 AND p.id=$4 AND p.active ON CONFLICT(id) DO NOTHING`, values);
  await matchesRetry(client, insert, `SELECT 1 FROM mano_care.cases
    WHERE id=$1 AND child_id=$2 AND family_id=$3 AND pharmacy_id=$4 AND question=$5 AND withdrawn_at IS NULL`, values);
}

export async function updateCase(client, actor, caseId, action, body) {
  caseId = idField(caseId);
  // Coordinate a withdrawal, issuance and messages on the same case across connections.
  await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,1))',[caseId]);
  const { rows: [row] } = await client.query('SELECT family_id,pharmacy_id,withdrawn_at FROM mano_care.cases WHERE id=$1',[caseId]);
  requireValue(row, 404, 'NOT_FOUND');
  if (action === 'withdraw') {
    requireValue(actor.role === 'family' && row.family_id === actor.id, 403, 'NOT_ALLOWED');
    fields(body, ['confirmed']);
    requireValue(body.confirmed === true);
    await client.query('UPDATE mano_care.cases SET withdrawn_at=now() WHERE id=$1 AND withdrawn_at IS NULL',[caseId]);
    return;
  }
  if (action === 'handover-consent') {
    fields(body,['id','decision','version']);
    requireValue(body.version==='handover-v1' && ['granted','revoked'].includes(body.decision));
    requireValue((actor.role==='family' && row.family_id===actor.id) ||
      (actor.role==='pharmacist' && row.pharmacy_id===actor.pharmacy_id && body.decision==='granted'),403,'NOT_ALLOWED');
    const eventId=idField(body.id);
    const {rows:[ready]}=await client.query("SELECT to_regclass('mano_care.handover_consent_events') IS NOT NULL AS ready");
    requireValue(ready.ready,409,'CONSENT_AUDIT_UNAVAILABLE');
    const values=[eventId,caseId,actor.id,actor.role,body.decision,body.version];
    const existing=await client.query('SELECT 1 FROM mano_care.handover_consent_events WHERE id=$1 AND case_id=$2 AND actor_id=$3 AND source=$4 AND decision=$5 AND version=$6',values);
    if(existing.rowCount===1)return;
    requireValue(!row.withdrawn_at,409,'CONFLICT');
    const issued=await client.query('SELECT 1 FROM mano_care.cards k WHERE k.case_id=$1 AND NOT EXISTS(SELECT 1 FROM mano_care.card_recalls r WHERE r.case_id=k.case_id)',[caseId]);
    requireValue(issued.rowCount===1,409,'CONFLICT');
    if(actor.role==='pharmacist'){
      const {rows:[latestFamily]}=await client.query("SELECT decision FROM mano_care.handover_consent_events WHERE case_id=$1 AND source='family' ORDER BY created_at DESC,id DESC LIMIT 1",[caseId]);
      requireValue(latestFamily?.decision!=='revoked',409,'CONSENT_REVOKED');
    }
    const inserted=await client.query('INSERT INTO mano_care.handover_consent_events(id,case_id,actor_id,source,decision,version) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(id) DO NOTHING',values);
    await matchesRetry(client,inserted,'SELECT 1 FROM mano_care.handover_consent_events WHERE id=$1 AND case_id=$2 AND actor_id=$3 AND source=$4 AND decision=$5 AND version=$6',values);
    return;
  }
  // Fresh consent opens a new case; it never restores the withdrawn predecessor.
  if (action === 'replacement') {
    requireValue(actor.role === 'family' && row.family_id === actor.id,403,'NOT_ALLOWED');
    fields(body,['id','question','consent']);
    requireValue(body.consent === 'care-v1');
    const nextId=idField(body.id),question=textField(body.question,600);
    requireValue(nextId !== caseId);
    const {rows:[existing]}=await client.query(`SELECT l.next_case_id,n.question FROM mano_care.case_replacements l
      JOIN mano_care.cases n ON n.id=l.next_case_id WHERE l.previous_case_id=$1`,[caseId]);
    if (existing) {
      requireValue(existing.next_case_id===nextId && existing.question===question,409,'CONFLICT');
      return;
    }
    const inserted=await client.query(`INSERT INTO mano_care.cases(id,child_id,family_id,pharmacy_id,question,consent_version)
      SELECT $2,p.child_id,p.family_id,p.pharmacy_id,$3,'care-v1'
      FROM mano_care.cases p JOIN mano_care.card_recalls r ON r.case_id=p.id
      JOIN mano_care.pharmacies f ON f.id=p.pharmacy_id AND f.active
      WHERE p.id=$1 AND p.family_id=$4
      ON CONFLICT(id) DO NOTHING`,[caseId,nextId,question,actor.id]);
    requireValue(inserted.rowCount===1,409,'CONFLICT');
    await client.query('INSERT INTO mano_care.case_replacements(previous_case_id,next_case_id) VALUES ($1,$2)',[caseId,nextId]);
    return;
  }
  // Families retain access to warnings already issued even after withdrawing sharing.
  if (action === 'ack-recall') {
    requireValue(actor.role === 'family' && row.family_id === actor.id,403,'NOT_ALLOWED');
    fields(body,['confirmed']);
    requireValue(body.confirmed === true);
    const values=[caseId,actor.id];
    const inserted=await client.query(`INSERT INTO mano_care.recall_receipts(case_id,family_id)
      SELECT case_id,$2 FROM mano_care.card_recalls WHERE case_id=$1 ON CONFLICT(case_id) DO NOTHING`,values);
    await matchesRetry(client,inserted,'SELECT 1 FROM mano_care.recall_receipts WHERE case_id=$1 AND family_id=$2',values);
    return;
  }
  requireValue(!row.withdrawn_at, 409, 'CLOSED');
  if (action === 'recall') {
    requireValue(actor.role === 'pharmacist' && row.pharmacy_id === actor.pharmacy_id, 403, 'NOT_ALLOWED');
    fields(body, ['reason','confirmed']);
    requireValue(body.confirmed === true);
    const values = [caseId,actor.id,textField(body.reason,600)];
    const inserted = await client.query(`INSERT INTO mano_care.card_recalls(case_id,author_id,reason)
      SELECT case_id,$2,$3 FROM mano_care.cards WHERE case_id=$1 ON CONFLICT(case_id) DO NOTHING`,values);
    await matchesRetry(client,inserted,'SELECT 1 FROM mano_care.card_recalls WHERE case_id=$1 AND author_id=$2 AND reason=$3',values);
    return;
  }
  // Multi-card uses the same case lock, authorization, immutable row and exact-retry contract.
  if (action === 'multi-card') {
    requireValue(actor.role === 'pharmacist' && row.pharmacy_id === actor.pharmacy_id,403,'NOT_ALLOWED');
    const recalled=await client.query('SELECT 1 FROM mano_care.card_recalls WHERE case_id=$1',[caseId]);
    requireValue(!recalled.rowCount,409,'CARD_RECALLED');
    fields(body,['draft','confirmed']);
    requireValue(body.confirmed===true,400,'REVIEW_INCOMPLETE');
    const prepared=prepareMultiMedicineCard(body.draft);
    requireValue(prepared.status==='recordable-card',400,prepared.status==='legacy-limit'?'MULTI_CARD_TOO_LONG':prepared.status==='liquid-mismatch'?'LIQUID_MISMATCH':prepared.status==='instruction-mismatch'?'INSTRUCTION_MISMATCH':'REVIEW_INCOMPLETE');
    const {medicine,strength,instructions,followUp,review}=prepared.card;
    const values=[caseId,actor.id,medicine,strength,instructions,followUp,JSON.stringify(review)];
    const inserted=await client.query(`INSERT INTO mano_care.cards(case_id,author_id,medicine,strength,instructions,follow_up,attested,review)
      VALUES($1,$2,$3,$4,$5,$6,true,$7::jsonb || jsonb_build_object('issuer',jsonb_build_object('version','issuer-v1','label',$8::text))) ON CONFLICT(case_id) DO NOTHING`,[...values,textField(actor.label,80)]);
    await matchesRetry(client,inserted,`SELECT 1 FROM mano_care.cards WHERE case_id=$1 AND author_id=$2 AND medicine=$3
      AND strength=$4 AND instructions=$5 AND follow_up=$6 AND (review-'issuer')=$7::jsonb`,values);
    return;
  }
  if (action === 'card') {
    const recalled = await client.query('SELECT 1 FROM mano_care.card_recalls WHERE case_id=$1',[caseId]);
    requireValue(!recalled.rowCount,409,'CARD_RECALLED');
    requireValue(actor.role === 'pharmacist' && row.pharmacy_id === actor.pharmacy_id, 403, 'NOT_ALLOWED');
    const hasPhoto=body&&Object.hasOwn(body,'photo');
    const hasReminder=body&&Object.hasOwn(body,'reminder');
    const hasSchedule=body&&Object.hasOwn(body,'followupSchedule');
    fields(body, ['medicine','strength','instructions','followUp','attested','review',...(hasPhoto?['photo']:[]),...(hasReminder?['reminder']:[]),...(hasSchedule?['followupSchedule']:[])]);
    requireValue(body.attested === true);
    const review=validateCardReview(body.review);
    requireValue(review.status==='recordable',400,review.status==='liquid-mismatch'?'LIQUID_MISMATCH':'REVIEW_INCOMPLETE');
    const medicine=textField(body.medicine,120),strength=textField(body.strength,100);
    const photo=hasPhoto?bindCareCardPhoto(body.photo,medicine,strength):null;
    requireValue(!hasPhoto||photo,400,'PHOTO_MISMATCH');
    const directions=textField(body.instructions,1500);
    requireValue(reviewedInstructionsMatch(review.review,directions),400,'INSTRUCTION_MISMATCH');
    const reminder=hasReminder?bindCareReminder(body.reminder,directions):null;
    requireValue(!hasReminder||reminder,400,'REMINDER_MISMATCH');
    const instructions=reminder?directions+'\n'+reminder.text:directions;
    requireValue(instructions.length<=1500,400,'REMINDER_TOO_LONG');
    const followupSchedule=hasSchedule?bindFollowupSchedule(body.followupSchedule):null;
    requireValue(!hasSchedule||followupSchedule,400,'FOLLOWUP_SCHEDULE_INVALID');
    const storedReview={...review.review,...(photo?{photo}:{}),...(reminder?{reminder:reminder.plan}:{}),...(followupSchedule?{followupSchedule}:{})};
    const values = [caseId, actor.id, medicine, strength,
      instructions, textField(body.followUp, 120),JSON.stringify(storedReview)];
    const inserted = await client.query(`INSERT INTO mano_care.cards(case_id,author_id,medicine,strength,instructions,follow_up,attested,review)
      VALUES ($1,$2,$3,$4,$5,$6,true,$7::jsonb || jsonb_build_object('issuer',jsonb_build_object('version','issuer-v1','label',$8::text))) ON CONFLICT(case_id) DO NOTHING`, [...values,textField(actor.label,80)]);
    await matchesRetry(client, inserted, `SELECT 1 FROM mano_care.cards WHERE case_id=$1 AND author_id=$2 AND medicine=$3
      AND strength=$4 AND instructions=$5 AND follow_up=$6 AND (review-'issuer')=$7::jsonb`, values);
    return;
  }
  if(action==='followup-reply'){
    requireValue(actor.role==='pharmacist'&&row.pharmacy_id===actor.pharmacy_id,403,'NOT_ALLOWED');
    fields(body,['id','followupId','text','confirmed']);
    requireValue(body.confirmed===true,400,'INVALID_INPUT');
    const {rows:[ready]}=await client.query("SELECT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='mano_care' AND table_name='messages' AND column_name='followup_id') AND to_regclass('mano_care.followup_review_receipts') IS NOT NULL AS ready");
    requireValue(ready.ready,503,'UNAVAILABLE');
    const values=[idField(body.id),caseId,actor.id,textField(body.text,1000),idField(body.followupId)];
    const eligible=await client.query(`SELECT 1 FROM mano_care.followup_records f JOIN mano_care.cases c
      ON c.id=f.case_id AND (c.child_id,c.family_id)=(f.child_id,f.family_id)
      JOIN mano_care.followup_review_receipts receipt ON receipt.followup_id=f.id
      JOIN mano_care.cards k ON k.case_id=c.id
      WHERE f.id=$1 AND c.id=$2 AND c.withdrawn_at IS NULL AND c.pharmacy_id=$3
      AND NOT EXISTS(SELECT 1 FROM mano_care.card_recalls r WHERE r.case_id=c.id)`,[values[4],caseId,actor.pharmacy_id]);
    requireValue(eligible.rowCount===1,409,'NOT_ALLOWED');
    const inserted=await client.query(`INSERT INTO mano_care.messages(id,case_id,author_id,author_role,body,followup_id)
      VALUES($1,$2,$3,'pharmacist',$4,$5) ON CONFLICT DO NOTHING`,values);
    await matchesRetry(client,inserted,`SELECT 1 FROM mano_care.messages WHERE id=$1 AND case_id=$2 AND author_id=$3
      AND author_role='pharmacist' AND body=$4 AND followup_id=$5`,values);
    return;
  }
  requireValue(action === 'message',404,'NOT_FOUND');
  fields(body, ['id','text']);
  const values = [idField(body.id), caseId, actor.id, actor.role, textField(body.text, 1000)];
  const inserted = await client.query(`INSERT INTO mano_care.messages(id,case_id,author_id,author_role,body)
    SELECT $1,case_id,$3,$4,$5 FROM mano_care.cards WHERE case_id=$2 ON CONFLICT(id) DO NOTHING`, values);
  await matchesRetry(client, inserted, `SELECT 1 FROM mano_care.messages
    WHERE id=$1 AND case_id=$2 AND author_id=$3 AND author_role=$4 AND body=$5`, values);
}

const LAB_PANELS = new Set(['cbc', 'crp', 'urine', 'electrolytes', 'bilirubin', 'thyroid', 'other']);
const LAB_URGENCIES = new Set(['routine', 'physician_review', 'urgent_115']);
const SYMPTOM_TRENDS = new Set(['improving', 'unchanged', 'worsening']);
const ADHERENCE_STATES = new Set(['as_directed', 'missed_or_partial', 'refused_or_vomited', 'not_started']);
const FOLLOWUP_LEVELS = new Set(['continue_home_monitoring', 'pharmacist_review', 'physician_today', 'emergency_115']);

export async function addLabRecord(client, actor, body) {
  requireValue(actor.role === 'family', 403, 'NOT_ALLOWED');
  fields(body, ['id', 'childId', 'panelId', 'panelLabel', 'summaryText', 'urgency', 'measuredDate']);
  requireValue(LAB_PANELS.has(body.panelId) && LAB_URGENCIES.has(body.urgency));
  const values = [idField(body.id), idField(body.childId), actor.id, body.panelId,
    textField(body.panelLabel, 120), textField(body.summaryText, 1200), body.urgency, textField(body.measuredDate, 40)];
  const inserted = await client.query(`INSERT INTO mano_care.lab_records
    (id, child_id, family_id, panel_id, panel_label, summary_text, urgency, measured_date)
    SELECT $1, c.id, c.family_id, $4, $5, $6, $7, $8 FROM mano_care.children c
    WHERE c.id=$2 AND c.family_id=$3 ON CONFLICT(id) DO NOTHING`, values);
  await matchesRetry(client, inserted, `SELECT 1 FROM mano_care.lab_records
    WHERE id=$1 AND child_id=$2 AND family_id=$3 AND panel_id=$4 AND panel_label=$5
      AND summary_text=$6 AND urgency=$7 AND measured_date=$8`, values);
}

export async function addFollowupRecord(client, actor, body) {
  requireValue(actor.role === 'family', 403, 'NOT_ALLOWED');
  fields(body, ['id', 'childId', 'caseId', 'symptomTrend', 'adherence', 'actionLevel', 'noteText', ...(body?.caseId !== null ? ['shareConsent'] : [])]);
  requireValue(SYMPTOM_TRENDS.has(body.symptomTrend) && ADHERENCE_STATES.has(body.adherence) && FOLLOWUP_LEVELS.has(body.actionLevel));
  const childId = idField(body.childId);
  const caseId = body.caseId === null ? null : idField(body.caseId);
  if (caseId) {
    requireValue(body.shareConsent === 'followup-share-v1', 400, 'FOLLOWUP_CONSENT_REQUIRED');
    requireValue(body.symptomTrend !== 'worsening' && !['physician_today','emergency_115'].includes(body.actionLevel), 400, 'FOLLOWUP_URGENT_PRIVATE_ONLY');
  }
  const values = [idField(body.id), childId, actor.id, caseId, body.symptomTrend, body.adherence,
    body.actionLevel, textField(body.noteText, 1000), caseId ? body.shareConsent : null];
  if (caseId) {
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,1))', [caseId]);
  }
  const inserted = await client.query(`INSERT INTO mano_care.followup_records
    (id, child_id, family_id, case_id, symptom_trend, adherence, action_level, note_text, share_consent_version)
    SELECT $1,c.id,c.family_id,$4,$5,$6,$7,$8,$9 FROM mano_care.children c
    WHERE c.id=$2 AND c.family_id=$3 AND ($4::uuid IS NULL OR EXISTS (
      SELECT 1 FROM mano_care.cases linked WHERE linked.id=$4 AND linked.child_id=c.id
        AND linked.family_id=c.family_id AND linked.withdrawn_at IS NULL
    )) ON CONFLICT(id) DO NOTHING`, values);
  await matchesRetry(client, inserted, `SELECT 1 FROM mano_care.followup_records
    WHERE id=$1 AND child_id=$2 AND family_id=$3 AND case_id IS NOT DISTINCT FROM $4
      AND symptom_trend=$5 AND adherence=$6 AND action_level=$7 AND note_text=$8 AND share_consent_version IS NOT DISTINCT FROM $9`, values);
}

export async function acknowledgeFollowupReview(client,actor,body){
  requireValue(actor.role==='pharmacist'&&actor.pharmacy_id,403,'NOT_ALLOWED');
  fields(body,['followupId','confirmed']);
  requireValue(body.confirmed===true,400,'INVALID_INPUT');
  const id=idField(body.followupId);
  const {rows:[schema]}=await client.query("SELECT to_regclass('mano_care.followup_review_receipts') IS NOT NULL AS ready");
  requireValue(schema.ready,503,'UNAVAILABLE');
  const {rows:[linked]}=await client.query(`SELECT c.id FROM mano_care.followup_records f JOIN mano_care.cases c
    ON c.id=f.case_id AND (c.child_id,c.family_id)=(f.child_id,f.family_id)
    WHERE f.id=$1 AND c.pharmacy_id=$2 AND c.withdrawn_at IS NULL`,[id,actor.pharmacy_id]);
  requireValue(linked,409,'NOT_ALLOWED');
  // Same lock used by withdrawal and case writes; recheck after acquiring it.
  await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,1))',[linked.id]);
  const {rowCount}=await client.query(`INSERT INTO mano_care.followup_review_receipts(followup_id,reviewer_id)
    SELECT f.id,$3 FROM mano_care.followup_records f JOIN mano_care.cases c
    ON c.id=f.case_id AND (c.child_id,c.family_id)=(f.child_id,f.family_id)
    WHERE f.id=$1 AND c.pharmacy_id=$2 AND c.withdrawn_at IS NULL
    ON CONFLICT(followup_id) DO NOTHING`,[id,actor.pharmacy_id,actor.id]);
  if(!rowCount){
    const existing=await client.query('SELECT 1 FROM mano_care.followup_review_receipts WHERE followup_id=$1',[id]);
    requireValue(existing.rowCount===1,409,'NOT_ALLOWED');
  }
}

export async function workspace(client, actor, followupReceiptsEnabled=false) {
  // Explicit application-level tenant scope in addition to PostgreSQL RLS.
  requireValue(actor?.role === 'family' || (actor?.role === 'pharmacist' && actor.pharmacy_id),403,'NOT_ALLOWED');
  const children = actor.role === 'family' ? (await client.query(`SELECT id,alias,age_months AS "ageMonths",created_at AS "ageRecordedAt"
    FROM mano_care.children WHERE family_id=$1 ORDER BY created_at DESC,id`,[actor.id])).rows : [];
  const pharmacies = actor.role === 'family' ? (await client.query('SELECT id,name FROM mano_care.pharmacies WHERE active ORDER BY name,id')).rows : [];
  const { rows: cases } = await client.query(`SELECT c.id, c.child_id AS "childId", p.name AS pharmacy, h.alias, h.age_months AS "ageMonths",h.created_at AS "ageRecordedAt",
    c.question,c.consent_at AS "sharedAt",c.withdrawn_at IS NOT NULL AS withdrawn,
    incoming.next_case_id IS NOT NULL AS "isReplacement",
    outgoing.previous_case_id IS NOT NULL AS "replacementRequested",
    CASE WHEN k.case_id IS NOT NULL AND r.case_id IS NULL AND c.withdrawn_at IS NULL THEN jsonb_build_object('medicine',k.medicine,'strength',k.strength,
      'instructions',k.instructions,'followUp',k.follow_up,'issuedAt',k.issued_at)
      || CASE WHEN k.review->'issuer'->>'version'='issuer-v1' AND jsonb_typeof(k.review->'issuer'->'label')='string'
        THEN jsonb_build_object('issuerLabel',k.review->'issuer'->>'label') ELSE '{}'::jsonb END
      || CASE WHEN k.review->>'version'='review-v1' AND jsonb_typeof(k.review->'patientSnapshot')='object'
        THEN jsonb_build_object('patientSnapshot',jsonb_build_object('ageMonths',k.review->'patientSnapshot'->'ageMonths','weightGrams',k.review->'patientSnapshot'->'weightGrams','weightDate',k.review->'patientSnapshot'->'weightDate','ageDate',k.review->'patientSnapshot'->'ageDate'))
        ELSE '{}'::jsonb END
      || CASE WHEN k.review->>'version'='review-v1' AND k.review->>'mode'='liquid' AND jsonb_typeof(k.review->'oralSyringe')='object'
        THEN jsonb_build_object('oralSyringe',jsonb_build_object('capacityUl',k.review->'oralSyringe'->'capacityUl','stepUl',k.review->'oralSyringe'->'stepUl','confirmed',k.review->'oralSyringe'->'confirmed'))
        ELSE '{}'::jsonb END
      || CASE WHEN k.review->>'version'='review-v1' AND k.review->>'mode'='liquid'
          AND jsonb_typeof(k.review->'liquid'->'enteredMl')='string' AND jsonb_typeof(k.review->'liquid'->'enteredMg')='string'
        THEN jsonb_build_object('liquidDose',jsonb_build_object('ml',k.review->'liquid'->>'enteredMl','mg',k.review->'liquid'->>'enteredMg'))
        ELSE '{}'::jsonb END
      || CASE WHEN jsonb_typeof(k.review->'photo')='object' THEN jsonb_build_object('photo',jsonb_build_object('key',k.review->'photo'->>'key','sha256',k.review->'photo'->>'sha256')) ELSE '{}'::jsonb END
      || CASE WHEN jsonb_typeof(k.review->'reminder')='object' THEN jsonb_build_object('reminder',k.review->'reminder') ELSE '{}'::jsonb END
      || CASE WHEN k.review->'followupSchedule'->>'version'='followup-v1'
          AND k.review->'followupSchedule'->>'days' ~ '^([1-9]|[12][0-9]|30)$'
        THEN jsonb_build_object('followupSchedule',(SELECT jsonb_build_object('dueDate',d.due::text,'status',
          CASE WHEN EXISTS(SELECT 1 FROM mano_care.followup_records f
              WHERE f.case_id=c.id AND f.child_id=c.child_id AND f.family_id=c.family_id
                AND f.created_at>=k.issued_at AND (f.created_at AT TIME ZONE 'Asia/Tehran')::date>=d.due)
            THEN 'reported'
            WHEN d.due<(CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Tehran')::date THEN 'overdue'
            WHEN d.due=(CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Tehran')::date THEN 'due'
            ELSE 'upcoming' END)
          FROM (SELECT (k.issued_at AT TIME ZONE 'Asia/Tehran')::date+(k.review->'followupSchedule'->>'days')::int AS due) d))
        ELSE '{}'::jsonb END
      || CASE WHEN k.review->'multiMedicine'->>'version'='multi-medicine-v1'
          AND jsonb_typeof(k.review->'multiMedicine'->'items')='array'
        THEN jsonb_build_object('items',(SELECT jsonb_agg(jsonb_build_object(
          'medicine',i.value->>'medicine','strength',i.value->>'strength',
          'instructions',i.value->>'instructions','followUp',i.value->>'followUp')
          || CASE WHEN (i.value->'review')->>'version'='review-v1' AND jsonb_typeof((i.value->'review')->'patientSnapshot')='object'
            THEN jsonb_build_object('patientSnapshot',jsonb_build_object('ageMonths',(i.value->'review')->'patientSnapshot'->'ageMonths','weightGrams',(i.value->'review')->'patientSnapshot'->'weightGrams','weightDate',(i.value->'review')->'patientSnapshot'->'weightDate','ageDate',(i.value->'review')->'patientSnapshot'->'ageDate'))
            ELSE '{}'::jsonb END
          || CASE WHEN (i.value->'review')->>'version'='review-v1' AND (i.value->'review')->>'mode'='liquid' AND jsonb_typeof((i.value->'review')->'oralSyringe')='object'
            THEN jsonb_build_object('oralSyringe',jsonb_build_object('capacityUl',(i.value->'review')->'oralSyringe'->'capacityUl','stepUl',(i.value->'review')->'oralSyringe'->'stepUl','confirmed',(i.value->'review')->'oralSyringe'->'confirmed'))
            ELSE '{}'::jsonb END
          || CASE WHEN (i.value->'review')->>'version'='review-v1' AND (i.value->'review')->>'mode'='liquid'
              AND jsonb_typeof((i.value->'review')->'liquid'->'enteredMl')='string' AND jsonb_typeof((i.value->'review')->'liquid'->'enteredMg')='string'
            THEN jsonb_build_object('liquidDose',jsonb_build_object('ml',(i.value->'review')->'liquid'->>'enteredMl','mg',(i.value->'review')->'liquid'->>'enteredMg'))
            ELSE '{}'::jsonb END
          || CASE WHEN jsonb_typeof(i.value->'photo')='object' THEN jsonb_build_object('photo',jsonb_build_object('key',i.value->'photo'->>'key','sha256',i.value->'photo'->>'sha256')) ELSE '{}'::jsonb END
          || CASE WHEN jsonb_typeof(i.value->'reminder')='object' THEN jsonb_build_object('reminder',i.value->'reminder') ELSE '{}'::jsonb END ORDER BY i.ordinality)
          FROM jsonb_array_elements(k.review->'multiMedicine'->'items') WITH ORDINALITY AS i(value,ordinality)))
        ELSE '{}'::jsonb END END AS card,
    CASE WHEN r.case_id IS NOT NULL THEN jsonb_build_object('reason',r.reason,'recalledAt',r.recalled_at,'acknowledgedAt',rr.acknowledged_at) END AS recall,
    coalesce((SELECT jsonb_agg(q ORDER BY q.at,q.id) FROM (
      SELECT m.id,m.author_role AS role,m.body AS text,m.created_at AS at FROM mano_care.messages m
      WHERE m.case_id=c.id ORDER BY m.created_at DESC,m.id DESC LIMIT 20) q),'[]'::jsonb) AS messages
    FROM mano_care.cases c JOIN mano_care.children h ON h.id=c.child_id
    JOIN mano_care.pharmacies p ON p.id=c.pharmacy_id LEFT JOIN mano_care.cards k ON k.case_id=c.id
    LEFT JOIN mano_care.card_recalls r ON r.case_id=c.id
    LEFT JOIN mano_care.recall_receipts rr ON rr.case_id=c.id
    LEFT JOIN mano_care.case_replacements incoming ON incoming.next_case_id=c.id
    LEFT JOIN mano_care.case_replacements outgoing ON outgoing.previous_case_id=c.id
    WHERE ($1::text='family' AND c.family_id=$2::uuid)
       OR ($1::text='pharmacist' AND c.pharmacy_id=$3::uuid AND c.withdrawn_at IS NULL)
    ORDER BY (r.case_id IS NOT NULL AND rr.case_id IS NULL) DESC,c.consent_at DESC,c.id DESC LIMIT 30`,
    [actor.role,actor.id,actor.pharmacy_id??null]);
  const labs = actor.role === 'family' ? (await client.query(`SELECT r.id, r.child_id AS "childId", c.alias,
    r.panel_id AS "panelId", r.panel_label AS "panelLabel", r.summary_text AS "summaryText", r.urgency,
    r.measured_date AS "measuredDate", r.created_at AS "createdAt"
    FROM mano_care.lab_records r JOIN mano_care.children c ON (c.id,c.family_id)=(r.child_id,r.family_id)
    WHERE r.family_id=$1 ORDER BY r.created_at DESC,r.id DESC LIMIT 40`, [actor.id])).rows : [];
  const followups = (await client.query(`SELECT r.id, r.child_id AS "childId", c.alias, r.case_id AS "caseId",
    r.symptom_trend AS "symptomTrend", r.adherence, r.action_level AS "actionLevel", r.note_text AS "noteText",
    r.share_consent_version AS "shareConsentVersion", r.created_at AS "createdAt"
    FROM mano_care.followup_records r JOIN mano_care.children c ON (c.id,c.family_id)=(r.child_id,r.family_id)
    LEFT JOIN mano_care.cases linked ON linked.id=r.case_id AND (linked.child_id,linked.family_id)=(r.child_id,r.family_id)
    WHERE ($1::text='family' AND r.family_id=$2::uuid)
       OR ($1::text='pharmacist' AND linked.pharmacy_id=$3::uuid AND linked.withdrawn_at IS NULL)
    ORDER BY r.created_at DESC,r.id DESC LIMIT 40`, [actor.role,actor.id,actor.pharmacy_id??null])).rows;
  const {rows:[receiptSchema]}=await client.query("SELECT to_regclass('mano_care.followup_review_receipts') IS NOT NULL AS ready");
  const followupReceiptsAvailable=followupReceiptsEnabled===true&&receiptSchema.ready;
  if(followupReceiptsAvailable&&followups.length){
    const {rows:receipts}=await client.query('SELECT followup_id AS id,created_at AS "acknowledgedAt" FROM mano_care.followup_review_receipts WHERE followup_id=ANY($1::uuid[])',[followups.map(r=>r.id)]);
    const byId=new Map(receipts.map(r=>[r.id,r.acknowledgedAt]));
    for(const report of followups)if(byId.has(report.id))report.acknowledgedAt=byId.get(report.id);
  }
  const {rows:[replySchema]}=await client.query("SELECT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='mano_care' AND table_name='messages' AND column_name='followup_id') AS ready");
  const followupRepliesAvailable=followupReceiptsAvailable&&replySchema.ready;
  if(followupRepliesAvailable&&followups.length){
    const {rows:replies}=await client.query(`SELECT m.followup_id AS id,m.id AS "messageId",m.body AS text,m.created_at AS at
      FROM mano_care.messages m JOIN mano_care.cases c ON c.id=m.case_id
      WHERE m.followup_id=ANY($1::uuid[]) AND m.author_role='pharmacist' AND c.withdrawn_at IS NULL`,[followups.map(r=>r.id)]);
    const byId=new Map(replies.map(({id,...reply})=>[id,reply]));
    for(const report of followups)if(byId.has(report.id))report.reply=byId.get(report.id);
  }
  const profileRevisions = actor.role === 'family' ? (await client.query(`SELECT id,"childId","profileAlias","birthDate","exactAgeMonths","weightGrams","weightDate","allergyStatus",allergen,reaction,allergies,"legacyAllergySnapshot","pastHistoryStatus","pastMedicalHistory","createdAt"
    FROM (SELECT id,child_id AS "childId",profile_alias AS "profileAlias",birth_date::text AS "birthDate",
      exact_age_months AS "exactAgeMonths",
      weight_grams AS "weightGrams",weight_date::text AS "weightDate",allergy_status AS "allergyStatus",allergen,reaction,
      COALESCE(allergies,CASE WHEN allergy_status='reported' THEN jsonb_build_array(jsonb_build_object('allergen',allergen,'reaction',reaction)) ELSE '[]'::jsonb END) AS allergies,
      allergies IS NULL AS "legacyAllergySnapshot",
      past_history_status AS "pastHistoryStatus",
      past_medical_history AS "pastMedicalHistory",
      created_at AS "createdAt",row_number() OVER(PARTITION BY child_id ORDER BY created_at DESC,id DESC) AS rank
      FROM mano_care.child_profile_revisions WHERE family_id=$1) recent
    WHERE rank<=5 ORDER BY "createdAt" DESC,id DESC`,[actor.id])).rows : [];
  const trackingRecords = actor.role==='family' ? (await client.query(`SELECT id,"childId",kind,"eventDate","valueUnits","vaccineLabel","createdAt"
    FROM (SELECT id,child_id AS "childId",kind,event_date::text AS "eventDate",value_units AS "valueUnits",vaccine_label AS "vaccineLabel",
      created_at AS "createdAt",row_number() OVER(PARTITION BY child_id ORDER BY created_at DESC,id DESC) AS rank
      FROM mano_care.child_tracking_records WHERE family_id=$1) recent
    WHERE rank<=30 ORDER BY "createdAt" DESC,id DESC`,[actor.id])).rows : [];
  const {rows:[audit]}=await client.query("SELECT to_regclass('mano_care.handover_consent_events') IS NOT NULL AS ready");
  const consentEvents=audit.ready&&cases.length?(await client.query(`SELECT "caseId",source,decision,version,"createdAt"
    FROM (SELECT case_id AS "caseId",source,decision,version,created_at AS "createdAt",
      row_number() OVER(PARTITION BY case_id ORDER BY created_at DESC,id DESC) AS rank
      FROM mano_care.handover_consent_events WHERE case_id=ANY($1::uuid[])) events
    WHERE rank<=20 ORDER BY "createdAt" DESC,rank ASC`,[cases.map(c=>c.id)])).rows:[];
  return { children, pharmacies, cases, labs, followups, followupReceiptsAvailable, followupRepliesAvailable, profileRevisions, trackingRecords, handoverAuditAvailable:audit.ready, handoverConsentEvents:consentEvents };
}
