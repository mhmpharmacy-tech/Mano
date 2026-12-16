/**
 * Operational ordering only: not clinical triage and not a claim that a
 * request has been read or a treatment is active.
 */
export type PharmacistQueueCase = {
  withdrawn: boolean;
  recall: { acknowledgedAt: string | null } | null;
  card: unknown | null;
};
export type PharmacistQueueGroup = 'recall-unacknowledged' | 'awaiting-card' | 'issued' | 'history';

export function pharmacistQueueGroup(row: PharmacistQueueCase): PharmacistQueueGroup {
  if (row.withdrawn) return 'history';
  if (row.recall) return row.recall.acknowledgedAt ? 'history' : 'recall-unacknowledged';
  return row.card ? 'issued' : 'awaiting-card';
}

export function groupPharmacistQueue<T extends PharmacistQueueCase>(rows: readonly T[]) {
  const groups: Record<PharmacistQueueGroup, T[]> = {
    'recall-unacknowledged': [],
    'awaiting-card': [],
    issued: [],
    history: [],
  };
  for (const row of rows) groups[pharmacistQueueGroup(row)].push(row);
  return groups;
}
