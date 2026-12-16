export type HistoryCase = {
  id:string; childId:string; sharedAt:string; withdrawn:boolean;
  isReplacement:boolean; replacementRequested:boolean;
  card:{issuedAt:string}|null;
  recall:{recalledAt:string;acknowledgedAt:string|null}|null;
};
export type HistoryFollowup = {id:string;childId:string;caseId:string|null;createdAt:string};
export type HistoryEvent = {key:string;at:string;kind:'request'|'replacement-request'|'issued'|'recalled'|'recall-ack'|'followup'};

export function careCaseHistory(row:HistoryCase, followups:readonly HistoryFollowup[]):HistoryEvent[] {
  const events:HistoryEvent[]=[];
  function add(key:string,at:string|undefined|null,kind:HistoryEvent['kind']){
    if(typeof at==='string'&&Number.isFinite(Date.parse(at)))events.push({key,at,kind});
  }
  add('request',row.sharedAt,row.isReplacement?'replacement-request':'request');
  // The backend deliberately removes revoked or recalled directions. Never
  // reconstruct them or invent their issuance timestamp from another event.
  if(!row.withdrawn&&!row.recall)add('issued',row.card?.issuedAt,'issued');
  if(row.recall){
    add('recalled',row.recall.recalledAt,'recalled');
    add('recall-ack',row.recall.acknowledgedAt,'recall-ack');
  }
  const seen=new Set<string>();
  for(const record of followups){
    if(record.caseId!==row.id||record.childId!==row.childId||seen.has(record.id))continue;
    seen.add(record.id);
    add('followup:'+record.id,record.createdAt,'followup');
  }
  return events.sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.key.localeCompare(b.key));
}
