import assert from 'node:assert/strict';
import '../game-core.js';
import {newRoad,readRoad,skipTournament,resolveStage,collectDrop,respawn,nextStage} from '../src/road-progress.js';
import {STAGES,routeBattle} from '../src/road-stages.js';
import {pendingTournamentMatch,TOURNAMENT_PLAYER} from '../src/wood-tournament.js';
import {TOURNAMENT_ARMOR,TOURNAMENT_ARMGUARD} from '../src/equipment.js';

let seed=9;
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const read=s=>readRoad({getItem:()=>JSON.stringify(s)});
const fresh=()=>{
  const s=newRoad('Test');
  s.road.n=171;s.road.checkpoint=170;s.village='wood';s.story.companion.recruited=true;
  return s;
};
const checkSave=s=>assert.deepEqual(read(s),s);
function advance(s){
  resolveStage(s,null,rng);
  checkSave(s);
  if(s.road.drop)collectDrop(s);
  nextStage(s);
  checkSave(s);
}
const opponents=new Set();
for(const line of ['LL','LWL','WLL','WWL','WWWL','WWWW','WLWWW','LWWWW']){
  for(let run=0;run<10;run++){
    const s=fresh();
    assert.equal(skipTournament(s),false);
    let wins=0;
    for(const result of line){
      const n=[172,174,177,179][wins];
      while(s.road.n<n){
        const step=s.road.n;
        if([176,178].includes(step)){s.healthFraction=.3;s.road.mana=0;}
        advance(s);
        assert.equal(s.road.n,step+1);
        if([176,178].includes(step)){assert.equal(s.healthFraction,.7);assert.equal(s.road.mana,1);}
      }
      assert.equal(s.road.n,n);
      assert.equal(s.story.companion.phase,'separated');
      const m=pendingTournamentMatch(s.arena),rival=m.a===TOURNAMENT_PLAYER?m.b:m.a;
      const enemy=routeBattle(STAGES[n-1],null,s);
      opponents.add(rival);
      assert.ok(enemy.roadTournament);
      assert.equal(enemy.element,rival);
      assert.ok(enemy.spellIds.some(id=>SealGameCore.spells.find(sp=>sp.id===id)?.element===rival));
      if(result==='W'){advance(s);wins++;}
      else{
        const gold=s.gold;
        s.healthFraction=0;respawn(s,rng);
        assert.equal(s.gold,gold);
        assert.equal(s.healthFraction,1);
        assert.equal(s.road.n,s.arena.status==='eliminated'?171:n-1);
        checkSave(s);
      }
      assert.equal(s.wins,wins);
      assert.equal(s.arena.rewardClaimed,false);
      assert.ok(!s.equipment.ownedArmor.includes(TOURNAMENT_ARMOR));
      assert.ok(!s.equipment.ownedArmguards.includes(TOURNAMENT_ARMGUARD));
    }
    assert.equal(s.arena.matches.length,13);
    if(wins===4){
      assert.equal(s.road.n,180);assert.equal(s.arena.status,'champion');
      resolveStage(s);checkSave(s);resolveStage(s);
      assert.equal(s.equipment.ownedArmor.filter(id=>id===TOURNAMENT_ARMOR).length,1);
      assert.equal(s.equipment.ownedArmguards.filter(id=>id===TOURNAMENT_ARMGUARD).length,1);
      nextStage(s);
    }else{
      assert.equal(s.arena.status,'eliminated');
      const retry=read(s);advance(retry);
      assert.equal(retry.arena.run,2);assert.equal(retry.road.n,172);
      assert.ok(!retry.road.rested.includes(176)&&!retry.road.rested.includes(178));
      assert.ok(skipTournament(s));assert.equal(s.road.checkpoint,181);
      assert.equal(skipTournament(s),false);
    }
    assert.equal(s.road.n,181);advance(s);
    assert.equal(s.story.companion.phase,'with-party');
    respawn(s);
    assert.equal(s.road.n,wins===4?180:181);
    assert.equal(s.arena.rewardClaimed,wins===4);
  }
}
assert.equal(opponents.size,7);
const old=fresh();
Object.assign(old.road,{n:175,cleared:[170,171,172,173,174,175],paths:{173:1},drop:{n:175,items:[{kind:'coins',count:22}]}});
const migrated=read(old);
assert.equal(migrated.gold,22);assert.equal(migrated.road.n,171);
assert.deepEqual(migrated.road.cleared,[170]);assert.equal(migrated.road.paths[173],undefined);
console.log('PASS 80 road tournaments, all rivals, clinics, elimination, retry, skipping, prizes, migration and reloads.');
