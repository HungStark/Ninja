import assert from 'node:assert/strict';
import {STAGES,routeBattle,SHOPS,CLINICS,regions,zones} from '../src/road-stages.js';
import {ROAD_KEY,newRoad,readRoad,resolveStage,respawn,nextStage,currentPath,collectDrop} from '../src/road-progress.js';
import {configureOpponent,createOpponentRules} from '../src/opponent-balance.js';
import {buyEquipment} from '../src/equipment.js';
import {useFlask} from '../src/healing-flask.js';
import {SEGMENT_LENGTH,ARENA_HALF_WIDTH,ARENA_RANGE,PLAYER_Z,ENEMY_Z,roadLayout} from '../src/road-layout.js';
import '../game-core.js';

assert.equal(PLAYER_Z-ENEMY_Z,27);
assert.ok(ARENA_RANGE>=2*ARENA_HALF_WIDTH);
for(const stage of STAGES){
  const layout=roadLayout(STAGES,stage.n),next=roadLayout(STAGES,stage.n+1);
  for(let d=0;d<=SEGMENT_LENGTH;d+=.5){
    // The same stretch must keep its shape after the origin moves to the next stop.
    assert.equal(layout.spread(d),next.spread(d-SEGMENT_LENGTH));
    assert.equal(layout.halfWidth(d),next.halfWidth(d-SEGMENT_LENGTH));
    if(stage.kind==='fight'&&d<=29.5)assert.ok(layout.halfWidth(d)>=Math.sqrt(ARENA_HALF_WIDTH**2-(d-13.5)**2));
  }
  if(stage.kind==='fork'){
    assert.equal(layout.spread(0),0);
    assert.ok(layout.spread(15)>layout.halfWidth(15));
    assert.equal(layout.spread(30),0);
    assert.equal(layout.spread(SEGMENT_LENGTH),0);
  }
}

// Pin each reward roll so inventory changes can be checked independently of RNG.
for(const [roll,kind] of [[.87,'book'],[.93,'armor'],[.96,'armguard'],[.99,'jade']]){
  const s=newRoad('Loot');
  s.village='water';s.road.n=12;
  const old=structuredClone(s);
  resolveStage(s,null,()=>roll,{x:-9,z:-20,startX:7,startZ:7});
  const drop=s.road.drop,item=drop.items[1];
  assert.equal(item.kind,kind);
  assert.equal(drop.x,-9);
  assert.deepEqual(s.equipment,old.equipment);
  assert.deepEqual(s.progression.books,old.progression.books);
  assert.deepEqual(s.learnedSpells,old.learnedSpells);
  assert.equal(s.gold,old.gold);
  const saved=readRoad({getItem:()=>JSON.stringify(s)});
  collectDrop(saved);
  assert.equal(saved.gold,old.gold+(kind==='jade'?72:22));
  assert.deepEqual(saved.road.trail,{n:12,x:-9,z:-20});
  if(kind==='book')assert.ok(saved.progression.books.includes(item.id)||saved.learnedSpells.includes(item.id));
  if(kind==='armor'||kind==='armguard')assert.equal(saved.equipment[kind],item.id);
  nextStage(saved);assert.equal(saved.road.n,13);
  assert.equal(collectDrop(saved),'');
}
{
  const s=newRoad('Boss');s.village='water';s.road.n=40;
  resolveStage(s,null,()=>.4);
  const ids=s.road.drop.items.filter(i=>i.kind==='armor').map(i=>i.id);
  assert.equal(new Set(ids).size,2);
  assert.ok(!s.learnedSpells.includes('water-tsunami')&&!s.progression.books.includes('water-tsunami'));
  nextStage(s);assert.ok(!s.road.done);
  collectDrop(s);s.road.done=true;
  const legacy=readRoad({getItem:()=>JSON.stringify(s)});
  assert.ok(!legacy.road.done);nextStage(legacy);
  assert.equal(legacy.road.n,41);assert.equal(legacy.village,'fire');
  assert.ok(s.learnedSpells.includes('water-tsunami')||s.progression.books.includes('water-tsunami'));
}

assert.equal(STAGES.length,280);
assert.equal(zones.length,28);
assert.deepEqual(SHOPS,Array.from({length:56},(_,i)=>4+5*i));
assert.deepEqual(CLINICS,[7,17,23,28,37,...Array.from({length:24},(_,i)=>47+i*10).flatMap(n=>n===177?[176,178]:[n])]);
for(const [index,id] of regions.entries()){
  const stages=STAGES.filter(s=>s.village===id);
  assert.equal(stages.length,30);
  assert.equal(stages.filter(s=>s.rank).length,13+Math.floor(index/2)-(id==='wood'?2:0));
  assert.equal(stages.filter(s=>s.kind==='fork').length,id==='wood'?2:3);
  assert.equal(stages.filter(s=>s.rank==='mini').length,2);
  assert.equal(stages.at(-1).rank,'boss');
  for(const st of stages)assert.ok(st.title&&st.text&&st.text!=='undefined');
}
assert.equal(readRoad({getItem:()=>'{'}),null);
for(const path of [0,1]){
  const s=newRoad('Test');
  for(const stage of STAGES){
    const {n}=stage;
    assert.equal(s.road.n,n);
    assert.equal(s.village,stage.village);
    const before=s.gold;
    if(stage.rank){
      const profile=configureOpponent(routeBattle(stage,currentPath(s),s));
      assert.ok(profile.hp>0);
      for(let i=1;i<=(profile.phases||1);i++){
        const rules=createOpponentRules(globalThis.SealGameCore.GameRules,profile,i);
        assert.ok(rules.spells.length);
      }
    }
    resolveStage(s,path,()=>0);
    const copy=structuredClone(s);
    resolveStage(s,path,()=>.99);
    assert.deepEqual(s,copy,'Cannot collect a second time');
    if(stage.rank){
      assert.equal(s.gold,before);
      assert.equal(s.road.drop.n,n);
      nextStage(s);
      assert.equal(s.road.n,n);
      const saved=readRoad({getItem:()=>JSON.stringify(s)});
      assert.equal(collectDrop(s),collectDrop(saved));
      assert.deepEqual(saved.road,s.road);
      const collected=structuredClone(s);
      assert.equal(collectDrop(s),'');
      assert.deepEqual(s,collected);
    }
    if(n===2){
      assert.deepEqual(s.learnedSpells,['fire-volley','lightning-lance','water-barrier']);
      assert.deepEqual(s.fieldLoadout,s.learnedSpells);
      assert.ok(useFlask(s,.25,1).ok);
    }
    if(n===4){
      const price=s.gold;assert.equal(buyEquipment(s,'pouch-60').ok,false);assert.equal(s.gold,price);
    }
    if(n===6)assert.equal(s.gold-before,path?33:22);
    if(n===7)assert.equal(s.flask.charges,1);
    if(n===16){
      const test=structuredClone(s);test.healthFraction=0;test.road.mana=0;respawn(test);
      assert.equal(test.road.n,10);assert.equal(test.village,'nameless');
      assert.equal(test.healthFraction,1);assert.equal(test.road.mana,1);
      nextStage(test);assert.equal(test.village,'water');
    }
    if(n===20)assert.ok(buyEquipment(s,'pouch-60').ok);
    nextStage(s);
    const stored=readRoad({getItem:key=>key===ROAD_KEY?JSON.stringify(s):null});
    assert.deepEqual(stored.road,s.road);
  }
  assert.ok(s.road.done&&s.bosses.water);
  assert.ok(s.learnedSpells.includes('water-tsunami'));
  assert.equal(s.road.cleared.length,280);
  assert.ok(regions.every(id=>s.bosses[id]));
  assert.equal(s.road.n,280);
}
console.log('PASS road progression, battles, supplies, saves, both paths, checkpoints and one-time rewards');
