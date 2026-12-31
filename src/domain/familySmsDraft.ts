import { routeToHash } from '../navigation/routes.ts';

const origin = 'https://manokid.com';
const caseIdPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

// A public invitation or an opaque locator, never an access grant.
// No recipient, name, medication, dosage, token or free-text input.
export function familySmsDraft(kind: 'invite' | 'card', caseId?: string): string {
  if (kind === 'invite' && caseId === undefined) {
    return 'مانوکید | راهنمای مصرف و حساب خانواده: '+origin+'/#/care-cards?login=family';
  }
  if (kind !== 'card' || typeof caseId !== 'string' || !caseIdPattern.test(caseId)) {
    throw new Error('Invalid SMS target');
  }
  return 'مانوکید | مشاهده کارت مراقبت پس از ورود: '+origin+
    routeToHash({name:'care-cards',loginEntry:'family',linkedCaseId:caseId});
}
