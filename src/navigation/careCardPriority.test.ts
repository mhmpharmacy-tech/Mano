import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('care surfaces prioritize actual records and case-bound follow-up over general education and optional handover', () => {
  const panel = readFileSync(new URL('../components/PrivateCarePanel.tsx', import.meta.url), 'utf8');
  const account = readFileSync(new URL('../screens/IndependentAccount.tsx', import.meta.url), 'utf8');
  const legacy = readFileSync(new URL('../screens/CareCardsScreen.tsx', import.meta.url), 'utf8');
  assert.ok(panel.indexOf('<PrivateCarePanel surface={surface}') < panel.indexOf('data-testid="care-general-education"'));
  assert.match(panel, /<details[^>]*data-testid="care-general-education"/);
  assert.ok(account.indexOf('data-testid="family-card-quick-followup"') < account.indexOf('data-testid="family-handover-consent"'));
  assert.match(account, /familyCards && c\.card && !c\.recall && !c\.withdrawn && <div[^>]*data-testid="family-card-quick-followup"/);
  assert.match(account, /setFollowupTarget\(\{childId:c\.childId,caseId:c\.id\}\)/);
  assert.match(account, /c\.recall \? <div role="alert"/);
  assert.match(account, /c\.withdrawn \? <div role="note"/);
  assert.match(legacy, /دستور صادرشده یا تأییدشده داروساز نیستند/);
  assert.match(legacy, /aria-pressed=\{cardType === opt.id\}/);
  assert.ok(legacy.indexOf('کارت‌های مراقبت ذخیره‌شده') < legacy.indexOf('data-testid="care-general-education"'));
});
