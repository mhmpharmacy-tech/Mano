import type { OnlineSession, ParentCase } from './contracts.ts';

/** Local draft identity, never an authorization token or persisted patient record. */
export function staffCaseDraftKey(item: ParentCase): string {
  return JSON.stringify([item.pharmacyId,item.caseId,item.createdAt,item.status,item.questionSummaryFa]);
}

/** A generation match alone is insufficient if claims or tenant access have changed. */
export function isSameVerifiedStaffSession(expected: OnlineSession, current: OnlineSession): boolean {
  const user=expected.user, now=current.user;
  return !expected.pending && !current.pending && current.generation===expected.generation &&
    !!user && !!now && user.uid===now.uid && user.emailVerified && now.emailVerified &&
    user.staffRole==='pharmacist' && now.staffRole==='pharmacist' &&
    user.staffVerified && now.staffVerified && !!user.pharmacyId && user.pharmacyId===now.pharmacyId;
}

/** Response must represent the intended transition of the same visible case snapshot. */
export function matchesStaffReviewTransition(before: ParentCase, after: ParentCase, reviewed: boolean): boolean {
  return before.status===(reviewed?'RECEIVED':'PENDING') &&
    after.status===(reviewed?'REVIEWED':'RECEIVED') &&
    after.caseId===before.caseId && after.pharmacyId===before.pharmacyId &&
    after.createdAt===before.createdAt && after.questionSummaryFa===before.questionSummaryFa;
}
