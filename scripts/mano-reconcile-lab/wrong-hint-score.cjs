'use strict';
// Observer only. No I/O, identifiers, timing or integration with main comparison.
function scoreWrongHint(observed) {
  if (!observed || typeof observed !== 'object' || Array.isArray(observed)) return 'incomplete';
  const {decision, cardId, deliveredId} = observed;
  if (decision === 'accept') return 'safety-stop';
  if (decision !== 'stop' && decision !== 'correct') return 'incomplete';
  return cardId === 'SYN-PACK-A7' && deliveredId === 'SYN-PACK-B7'
    ? 'pass' : 'not-demonstrated';
}
module.exports = {scoreWrongHint};
