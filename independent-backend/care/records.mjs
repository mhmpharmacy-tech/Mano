import { uuidPattern } from '../policy.mjs';
import { requireValue } from './database.mjs';
import { validateCardReview } from './card-review.mjs';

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
  if (action === 'card') {
    const recalled = await client.query('SELECT 1 FROM mano_care.card_recalls WHERE case_id=$1',[caseId]);
    requireValue(!recalled.rowCount,409,'CARD_RECALLED');
    requireValue(actor.role === 'pharmacist' && row.pharmacy_id === actor.pharmacy_id, 403, 'NOT_ALLOWED');
    fields(body, ['medicine','strength','instructions','followUp','attested','review']);
    requireValue(body.attested === true);
    const review=validateCardReview(body.review);
    requireValue(review.status==='recordable',400,review.status==='liquid-mismatch'?'LIQUID_MISMATCH':'REVIEW_INCOMPLETE');
    const values = [caseId, actor.id, textField(body.medicine, 120), textField(body.strength, 100),
      textField(body.instructions, 1500), textField(body.followUp, 120),JSON.stringify(review.review)];
    const inserted = await client.query(`INSERT INTO mano_care.cards(case_id,author_id,medicine,strength,instructions,follow_up,attested,review)
      VALUES ($1,$2,$3,$4,$5,$6,true,$7::jsonb) ON CONFLICT(case_id) DO NOTHING`, values);
    await matchesRetry(client, inserted, `SELECT 1 FROM mano_care.cards WHERE case_id=$1 AND author_id=$2 AND medicine=$3
      AND strength=$4 AND instructions=$5 AND follow_up=$6 AND review=$7::jsonb`, values);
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

const LAB_PANELS = new Set(['cbc', 'urinalysis', 'inflammation', 'iron_vitd', 'neonatal_bilirubin_tsh']);
const LAB_URGENCIES = new Set(['URGENT_PHYSICIAN_OR_115', 'PHYSICIAN_REVIEW_RECOMMENDED', 'NEEDS_REFERENCE_RANGE', 'DISCUSS_WITH_CLINICIAN']);
const SYMPTOM_TRENDS = new Set(['IMPROVING', 'UNCHANGED', 'WORSENING']);
const ADHERENCE_STATES = new Set(['TAKEN_AS_DIRECTED', 'REFUSAL_OR_MISSED', 'STOPPED_EARLY']);
const FOLLOWUP_LEVELS = new Set(['URGENT_ESCALATION', 'PHARMACIST_REVIEW', 'CONTINUE_HOME_MONITORING']);

function optionalTextField(value, max) {
  requireValue(typeof value === 'string' && value.length <= max && !value.includes('\0'));
  return value.trim();
}

function stringArrayField(value, maxItems, maxItemLen) {
  requireValue(Array.isArray(value) && value.length <= maxItems);
  return value.map((item) => textField(item, maxItemLen));
}

export async function addLabReview(client, actor, body) {
  requireValue(actor.role === 'family', 403, 'NOT_ALLOWED');
  fields(body, ['id', 'childId', 'panelId', 'urgency', 'headlineFa', 'labDateFa', 'summaryTextFa', 'redFlags']);
  requireValue(LAB_PANELS.has(body.panelId) && LAB_URGENCIES.has(body.urgency));
  const values = [
    idField(body.id),
    idField(body.childId),
    actor.id,
    body.panelId,
    body.urgency,
    textField(body.headlineFa, 300),
    optionalTextField(body.labDateFa, 64),
    textField(body.summaryTextFa, 4000),
    JSON.stringify(stringArrayField(body.redFlags, 10, 200)),
  ];
  const inserted = await client.query(
    `INSERT INTO mano_care.child_lab_reviews
      (id, child_id, family_id, panel_id, urgency, headline_fa, lab_date_fa, summary_text_fa, red_flags)
     SELECT $1, c.id, c.family_id, $4, $5, $6, $7, $8, $9::jsonb
     FROM mano_care.children c
     WHERE c.id = $2 AND c.family_id = $3
     ON CONFLICT (id) DO NOTHING`,
    values,
  );
  await matchesRetry(
    client,
    inserted,
    `SELECT 1 FROM mano_care.child_lab_reviews
     WHERE id=$1 AND child_id=$2 AND family_id=$3 AND panel_id=$4 AND urgency=$5
       AND headline_fa=$6 AND lab_date_fa=$7 AND summary_text_fa=$8 AND red_flags=$9::jsonb`,
    values,
  );
}

export async function addCareFollowUp(client, actor, body) {
  requireValue(actor.role === 'family', 403, 'NOT_ALLOWED');
  fields(body, ['id', 'childId', 'caseId', 'careCardTitleFa', 'symptomTrend', 'adherence', 'actionLevel', 'adverseFlags', 'parentNoteFa', 'handoffSummaryFa']);
  requireValue(
    SYMPTOM_TRENDS.has(body.symptomTrend) &&
      ADHERENCE_STATES.has(body.adherence) &&
      FOLLOWUP_LEVELS.has(body.actionLevel),
  );
  const caseId = body.caseId === null ? null : idField(body.caseId);
  if (caseId) {
    const owned = await client.query(
      'SELECT 1 FROM mano_care.cases WHERE id=$1 AND child_id=$2 AND family_id=$3 AND withdrawn_at IS NULL',
      [caseId, idField(body.childId), actor.id],
    );
    requireValue(owned.rowCount === 1, 404, 'NOT_FOUND');
  }
  const values = [
    idField(body.id),
    idField(body.childId),
    actor.id,
    caseId,
    textField(body.careCardTitleFa, 300),
    body.symptomTrend,
    body.adherence,
    body.actionLevel,
    JSON.stringify(stringArrayField(body.adverseFlags, 10, 200)),
    optionalTextField(body.parentNoteFa, 1200),
    textField(body.handoffSummaryFa, 4000),
  ];
  const inserted = await client.query(
    `INSERT INTO mano_care.care_follow_ups
      (id, child_id, family_id, case_id, care_card_title_fa, symptom_trend, adherence, action_level, adverse_flags, parent_note_fa, handoff_summary_fa)
     SELECT $1, c.id, c.family_id, $4, $5, $6, $7, $8, $9::jsonb, $10, $11
     FROM mano_care.children c
     WHERE c.id = $2 AND c.family_id = $3
     ON CONFLICT (id) DO NOTHING`,
    values,
  );
  await matchesRetry(
    client,
    inserted,
    `SELECT 1 FROM mano_care.care_follow_ups
     WHERE id=$1 AND child_id=$2 AND family_id=$3 AND case_id IS NOT DISTINCT FROM $4
       AND care_card_title_fa=$5 AND symptom_trend=$6 AND adherence=$7 AND action_level=$8
       AND adverse_flags=$9::jsonb AND parent_note_fa=$10 AND handoff_summary_fa=$11`,
    values,
  );
}

export async function workspace(client, actor) {
  const children = actor.role === 'family' ? (await client.query(`SELECT id,alias,age_months AS "ageMonths"
    FROM mano_care.children WHERE family_id=$1 ORDER BY created_at DESC,id`,[actor.id])).rows : [];
  const pharmacies = actor.role === 'family' ? (await client.query('SELECT id,name FROM mano_care.pharmacies WHERE active ORDER BY name,id')).rows : [];
  const { rows: cases } = await client.query(`SELECT c.id, p.name AS pharmacy, h.alias, h.age_months AS "ageMonths",
    c.question,c.consent_at AS "sharedAt",c.withdrawn_at IS NOT NULL AS withdrawn,
    incoming.next_case_id IS NOT NULL AS "isReplacement",
    outgoing.previous_case_id IS NOT NULL AS "replacementRequested",
    CASE WHEN k.case_id IS NOT NULL AND r.case_id IS NULL AND c.withdrawn_at IS NULL THEN jsonb_build_object('medicine',k.medicine,'strength',k.strength,
      'instructions',k.instructions,'followUp',k.follow_up,'issuedAt',k.issued_at) END AS card,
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
    ORDER BY (r.case_id IS NOT NULL AND rr.case_id IS NULL) DESC,c.consent_at DESC,c.id DESC LIMIT 30`);
  const { rows: [tables] } = await client.query(
    `SELECT to_regclass('mano_care.child_lab_reviews') IS NOT NULL AS labs,
            to_regclass('mano_care.care_follow_ups') IS NOT NULL AS followups`,
  );
  const labReviews = tables?.labs
    ? (await client.query(`SELECT id, child_id AS "childId", panel_id AS "panelId", urgency,
        headline_fa AS "headlineFa", lab_date_fa AS "labDateFa", summary_text_fa AS "summaryTextFa",
        red_flags AS "redFlags", recorded_at AS "recordedAt"
        FROM mano_care.child_lab_reviews ORDER BY recorded_at DESC, id DESC LIMIT 40`)).rows
    : [];
  const followUps = tables?.followups
    ? (await client.query(`SELECT id, child_id AS "childId", case_id AS "caseId",
        care_card_title_fa AS "careCardTitleFa", symptom_trend AS "symptomTrend", adherence,
        action_level AS "actionLevel", adverse_flags AS "adverseFlags", parent_note_fa AS "parentNoteFa",
        handoff_summary_fa AS "handoffSummaryFa", recorded_at AS "recordedAt"
        FROM mano_care.care_follow_ups ORDER BY recorded_at DESC, id DESC LIMIT 40`)).rows
    : [];
  return { children, pharmacies, cases, labReviews, followUps };
}
