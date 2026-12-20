import assert from 'node:assert/strict';
import {practiceRoad,resolveStage,nextStage,respawn} from '../src/road-progress.js';
import {SYSTEMS,systemLevel,remainingPoints} from '../src/progression.js';
import {STAGES} from '../src/road-stages.js';
import {pendingTournamentMatch} from '../src/wood-tournament.js';

const loadout=['earth-reflect','wind-orb'];
const start=n=>practiceRoad('Practice',n,loadout,()=>.35);
for(const {n,village} of STAGES){
  const s=start(n),r=s.road;
  assert.equal(s.village,village);
  assert.equal(r.n,n);
  assert.equal(r.checkpoint,n);
  assert.equal(r.cleared.length,n-1);
  assert.ok(r.practice&&!r.drop&&!r.trail);
  assert.equal(new Set(s.learnedSpells).size,45);
  assert.deepEqual(s.fieldLoadout,loadout);
  for(const el of SYSTEMS)assert.equal(systemLevel(s.progression,el),10);
  assert.equal(remainingPoints(s.progression),108);
  if(n>=172&&n<=179)assert.ok(pendingTournamentMatch(s.arena),'Missing opponent at '+n);
  if(n===180)assert.equal(s.arena.status,'champion');
}
for(const n of [0,1.5,STAGES.length+1])assert.throws(()=>start(n),RangeError);
const s=start(1);
for(let i=0;i<2;i++){
  resolveStage(s,0);
  nextStage(s);
}
const gold=s.gold;
s.healthFraction=0;
respawn(s);
assert.equal(s.road.n,3);
assert.equal(s.gold,gold);
assert.equal(s.healthFraction,1);
assert.deepEqual(s.fieldLoadout,loadout);
assert.equal(remainingPoints(s.progression),108);
console.log('PASS practice entry at all',STAGES.length,'stages, tournament, progression and retry');
