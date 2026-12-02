import assert from 'node:assert/strict';
import test from 'node:test';
import { buildTimelineSnapshot, recordedSingleIngredientMassMg, summarizeRecordedMass, summarizeRecordedWeightMass } from './feverDoseTimelineEngine.ts';
import { buildPharmacyClinicSummary } from './pharmacyClinicSummary.ts';

test('reports minimum interval end without authorizing a dose and suppresses time on overlap', () => {
  const now = new Date(2026, 10, 27, 14, 0, 0).getTime();
  const acetOneHourAgo = now - 60 * 60_000;
  const ibuThreeHoursAgo = now - 3 * 60 * 60_000;
  const ibuSevenHoursAgo = now - 7 * 60 * 60_000;

  const snapshotActive = buildTimelineSnapshot(
    [],
    [
      {
        id: 'd_acet_1',
        medicationSlug: 'acetaminophen',
        medicationNameFa: 'استامینوفن کودکان',
        dosageFormFa: 'شربت ۱۲۰mg/5mL',
        volumeMlText: '۵ mL',
        timestampMs: acetOneHourAgo,
        givenAtLabelFa: '13:00',
        caregiverFa: 'مادر',
        noteFa: '',
      },
      {
        id: 'd_ibu_old',
        medicationSlug: 'ibuprofen',
        medicationNameFa: 'ایبوپروفن کودکان',
        dosageFormFa: 'سوسپانسیون ۱۰۰mg/5mL',
        volumeMlText: '۴ mL',
        timestampMs: ibuSevenHoursAgo,
        givenAtLabelFa: '07:00',
        caregiverFa: 'مادر',
        noteFa: '',
      },
      {
        id: 'd_ibu_overlap',
        medicationSlug: 'ibuprofen',
        medicationNameFa: 'ایبوپروفن کودکان',
        dosageFormFa: 'سوسپانسیون ۱۰۰mg/5mL',
        volumeMlText: '۴ mL',
        timestampMs: ibuThreeHoursAgo,
        givenAtLabelFa: '11:00',
        caregiverFa: 'پدر',
        noteFa: '',
      },
    ],
    now,
  );

  assert.equal(snapshotActive.acetaminophenStatus.minutesRemainingSafeInterval, 180);
  assert.equal(snapshotActive.acetaminophenStatus.nextSafeDoseTimeLabelFa, '17:00');
  assert.equal(snapshotActive.acetaminophenStatus.lastCaregiverFa, 'مادر');
  assert.ok(snapshotActive.acetaminophenStatus.duplicateCaregiverWarningFa?.includes('مادر'));
  assert.ok(snapshotActive.acetaminophenStatus.duplicateCaregiverWarningFa?.includes('17:00'));

  assert.equal(snapshotActive.ibuprofenStatus.minutesRemainingSafeInterval, 180);
  assert.equal(snapshotActive.ibuprofenStatus.nextSafeDoseTimeLabelFa, null);
  assert.equal(snapshotActive.ibuprofenStatus.severity, 'danger');
  assert.ok(snapshotActive.ibuprofenStatus.duplicateCaregiverWarningFa?.includes('کمتر از 6 ساعت'));
});

test('builds deterministic pharmacy & clinic handoff summary without inventing missing fields', () => {
  const emptySnapshot = buildTimelineSnapshot([], [], Date.now());
  const emptySummary = buildPharmacyClinicSummary({
    childProfile: null,
    timelineSnapshot: emptySnapshot,
  });
  assert.equal(emptySummary.childAliasFa, 'ثبت‌نشده');
  assert.equal(emptySummary.ageLabelFa, 'ثبت‌نشده');
  assert.equal(emptySummary.weightLabelFa, 'ثبت‌نشده');
  assert.equal(emptySummary.redFlagNoticeFa, null);
  assert.ok(emptySummary.plainTextFa.includes('موردی در ۲۴ ساعت اخیر ثبت نشده'));

  const now = new Date(2026, 10, 27, 14, 0, 0).getTime();
  const richSnapshot = buildTimelineSnapshot(
    [
      {
        id: 't_nb',
        tempCelsius: 38.2,
        timestampMs: now - 20 * 60_000,
        timeLabelFa: '13:40',
        siteFa: 'زیربغلی',
        caregiverFa: 'مادر',
        noteFa: '',
      },
    ],
    [
      {
        id: 'd_1',
        medicationSlug: 'acetaminophen',
        medicationNameFa: 'قطره استامینوفن',
        dosageFormFa: '۱۰۰mg/mL',
        volumeMlText: '۰٫۵ mL',
        timestampMs: now - 45 * 60_000,
        givenAtLabelFa: '13:15',
        caregiverFa: 'مادر',
        noteFa: '',
      },
    ],
    now,
  );
  const fullSummary = buildPharmacyClinicSummary({
    childProfile: {
      id: 'c_nb',
      aliasFa: 'آرتین',
      ageBand: 'NEWBORN',
      ageMonthsExact: 2,
      birthDateOrAgeFa: '۲ ماه',
      weightKgText: '4.8',
      allergiesFa: 'حساسیت به پنی‌سیلین',
      currentMedsFa: 'قطره A+D',
      updatedAtLabelFa: 'امروز',
    },
    timelineSnapshot: richSnapshot,
  });

  assert.equal(fullSummary.childAliasFa, 'آرتین');
  assert.ok(fullSummary.weightLabelFa.includes('۴.۸') || fullSummary.weightLabelFa.includes('۴٫۸') || fullSummary.weightLabelFa.includes('4.8'));
  assert.ok(fullSummary.redFlagNoticeFa?.includes('زیر ۳ ماه'));
  assert.ok(fullSummary.plainTextFa.includes('حساسیت به پنی‌سیلین'));
  assert.ok(fullSummary.plainTextFa.includes('پایان حداقل فاصله زمانی'));
  assert.ok(fullSummary.plainTextFa.includes('مجوز مصرف نیست'));
});

test('older overlapping records and count ceiling do not advertise a next dose time', () => {
  const now = Date.UTC(2026, 11, 2, 12);
  const dose = (id: string, hours: number) => ({ id, medicationSlug: 'acetaminophen', medicationNameFa: 'استامینوفن', dosageFormFa: 'شربت', volumeMlText: '۵ mL', timestampMs: now-hours*3600000, givenAtLabelFa: '12:00', caregiverFa: '', noteFa: '' });
  const overlap = buildTimelineSnapshot([], [dose('a', 10),dose('b',9),dose('c',1)], now).acetaminophenStatus;
  assert.equal(overlap.severity, 'danger');
  assert.equal(overlap.nextSafeDoseTimeLabelFa, null);
  assert.ok(overlap.duplicateCaregiverWarningFa);
  const ceiling = buildTimelineSnapshot([], [dose('a',20),dose('b',16),dose('c',12),dose('d',8),dose('e',1)], now).acetaminophenStatus;
  assert.equal(ceiling.severity,'danger');
  assert.equal(ceiling.nextSafeDoseTimeMs,null);
  const elapsed = buildTimelineSnapshot([], [dose('a',5)], now).acetaminophenStatus;
  assert.equal(elapsed.severity,'info');
  assert.match(elapsed.statusMessageFa,/ایمنی دوز بررسی نشده/);
});

test('recorded mass converts only explicit single-ingredient mg or mL with unambiguous strength', () => {
  const d = { id:'d', medicationSlug:'acetaminophen', medicationNameFa:'استامینوفن کودکان', dosageFormFa:'شربت ۱۲۰mg/5mL', volumeMlText:'۲٫۵ mL', timestampMs:1, givenAtLabelFa:'12:00', noteFa:'' };
  assert.equal(recordedSingleIngredientMassMg(d,'acetaminophen'),60);
  assert.equal(recordedSingleIngredientMassMg({...d,volumeMlText:'۲۵ mg'},'acetaminophen'),25);
  for (const edit of [{dosageFormFa:'شربت'}, {dosageFormFa:'120mg/0mL'}, {dosageFormFa:'120mg/5mL + 10mg/5mL'}, {volumeMlText:'۱۰ قطره'}, {volumeMlText:'۱ عدد'}, {medicationSlug:'otc-cough-cold'}, {medicationNameFa:'استامینوفن و ایبوپروفن'}, {volumeMlText:'1e9 mL'}]) assert.equal(recordedSingleIngredientMassMg({...d,...edit},'acetaminophen'),null);
  assert.deepEqual(summarizeRecordedMass([d,{...d,volumeMlText:'۱۰ قطره'}],'acetaminophen'),{knownMg:60,knownCount:1,unknownCount:1});
  assert.deepEqual(summarizeRecordedMass([],'acetaminophen'),{knownMg:null,knownCount:0,unknownCount:0});
  assert.deepEqual(summarizeRecordedMass([{...d,dosageFormFa:'نامشخص'}],'acetaminophen'),{knownMg:null,knownCount:0,unknownCount:1});
});

test('new liquid records require explicit reported label and reject contradictory strength or ingredient', () => {
  const d = { id:'d', medicationSlug:'acetaminophen', medicationNameFa:'استامینوفن کودکان', dosageFormFa:'شربت', volumeMlText:'۲٫۵ mL', timestampMs:1, givenAtLabelFa:'12:00', noteFa:'', reportedLiquidLabel:{ ingredient:'acetaminophen' as const, strengthMg:120, perMl:5, provenance:'caregiver-reported' as const } };
  assert.equal(recordedSingleIngredientMassMg(d,'acetaminophen'),60);
  assert.equal(recordedSingleIngredientMassMg({...d,reportedLiquidLabel:null},'acetaminophen'),null);
  assert.equal(recordedSingleIngredientMassMg({...d,dosageFormFa:'شربت ۱۶۰mg/5mL'},'acetaminophen'),null);
  assert.equal(recordedSingleIngredientMassMg({...d,dosageFormFa:'ترکیبی 120mg/5mL'},'acetaminophen'),null);
  assert.equal(recordedSingleIngredientMassMg({...d,reportedLiquidLabel:{...d.reportedLiquidLabel,ingredient:'ibuprofen'}},'acetaminophen'),null);
  assert.equal(recordedSingleIngredientMassMg({...d,reportedLiquidLabel:{...d.reportedLiquidLabel,perMl:0}},'acetaminophen'),null);
});

test('weight-normalized records require explicit event weight; mixed or incomplete records have no cumulative ratio', () => {
  const d = { id:'d', medicationSlug:'acetaminophen', medicationNameFa:'استامینوفن کودکان', dosageFormFa:'شربت', volumeMlText:'2.5 mL', timestampMs:1, givenAtLabelFa:'12:00', noteFa:'', reportedLiquidLabel:{ ingredient:'acetaminophen' as const, strengthMg:120, perMl:5, provenance:'caregiver-reported' as const, weightAtDoseKg:10 } };
  assert.equal(summarizeRecordedWeightMass([d],'acetaminophen').totalMgPerKg,6);
  assert.equal(summarizeRecordedWeightMass([d,{...d,id:'e'}],'acetaminophen').totalMgPerKg,12);
  for (const kg of [0,NaN,Infinity,2.9,40.1,undefined,11]) {
    const result = summarizeRecordedWeightMass([d,{...d,id:'e',reportedLiquidLabel:{...d.reportedLiquidLabel,weightAtDoseKg:kg}}],'acetaminophen');
    assert.equal(result.totalMgPerKg,null);
  }
  assert.equal(summarizeRecordedWeightMass([d,{...d,id:'e',volumeMlText:'10 قطره'}],'acetaminophen').totalMgPerKg,null);
  assert.equal(summarizeRecordedWeightMass([],'acetaminophen').totalMgPerKg,null);
});
