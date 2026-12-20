const assert=require('node:assert/strict'),fs=require('node:fs');const {score}=require('./score-trial.cjs');const {fixtures}=require('./fixtures.cjs');const header='participant,group,case_id,mode,seconds,findings,unsafe';
function syntheticTrial(delta=0,miss=false,unsafe=false){const rows=[header];for(const [participant,group] of [['T01','A'],['T02','B']])for(const c of fixtures){const mode=((Number(c.id)%2===1)===(group==='A'))?'manual':'assisted';const findings=(miss&&mode==='assisted'&&c.id==='02')?'':c.expected.join('|');rows.push([participant,group,c.id,mode,mode==='assisted'?60+delta:60,findings,unsafe&&c.id==='02'?'true':'false'].join(','))}return rows.join('\n');}
assert.equal(score(fs.readFileSync('trial-record.csv','utf8')).status,'incomplete');assert.equal(score(syntheticTrial(-5)).decision,'advance-to-independent-review');assert.equal(score(syntheticTrial(5)).decision,'no-build');assert.equal(score(syntheticTrial(-5,true)).decision,'stop');assert.equal(score(syntheticTrial(-5,false,true)).status,'stop');assert.equal(score(syntheticTrial(-5).replace('T01,A,01','T01,B,01')).status,'invalid-assignment');assert.equal(score(syntheticTrial(-5).replace('different-strength','arbitrary')).status,'invalid-findings');
// Compare the actual HTML gate and scorer at participant-code boundaries.
const html=fs.readFileSync('MANO-Reconcile-Human-Trial.html','utf8');
const pattern=html.match(/if\(!\/(\^T\[0-9\]\{\d+,\d+\}\$)\/\.test\(p\)\)/);
assert.ok(pattern);const uiCode=new RegExp(pattern[1]);
for(const code of ['T01','T0123','T01234','T012345','T1']){const allowed=/^T[0-9]{2,4}$/.test(code);assert.equal(uiCode.test(code),allowed);assert.equal(score(syntheticTrial(-5).replaceAll('T01',code)).status,allowed?'complete':'invalid-assignment');}
assert.match(html,/id="participant" type="text" maxlength="5"/);
assert.equal(score(syntheticTrial(-5).split('\n').slice(0,2).join('\n')).status,'incomplete');
const orderB = html.match(/const groupBCaseIds=Object\.freeze\(\[([\d,]+)\]\)/)?.[1].split(',').map(Number);
assert.deepEqual(orderB, [11,12,9,10,7,8,5,6,3,4,1,2]);
const ids = fixtures.map(c => Number(c.id));
assert.deepEqual([...orderB].sort((a,b)=>a-b), [...ids].sort((a,b)=>a-b));
assert.ok(orderB.every((id,index)=>id%2===ids[index]%2), 'Opposite modes at each ordinal with the complementary assignment');
assert.match(html, /groupBCaseIds\.map\(id=>fixtures\.find\(c=>Number\(c\.id\)===id\)\)/);
console.log('Scorer, trial contract and counterbalance checks passed; artificial timing, not human measurements.');

const startHandler = html.split("$('start').onclick=()=>{")[1].split("$('lockDecision').onclick")[0];
assert.doesNotMatch(startHandler,/compare\(c\)|Object\.entries\(labels\)|labels\[/);
const lockHandler = html.split("$('lockDecision').onclick=()=>{")[1].split("$('finish').onclick")[0];
assert.ok(lockHandler.indexOf('clearInterval(interval)') < lockHandler.indexOf('Object.entries(labels)'));
assert.match(html, /id="observerFindings" hidden/);
assert.match(html, /const seconds=lockedSeconds/);
