import assert from 'node:assert/strict';
import {createAdventureScene} from '../src/adventure-scene.js';
import {newJourney} from '../src/adventure-data.js';
import {VILLAGES} from '../src/adventure-data.js';
import {FIELD_PATIENCE_SECONDS,beginPursuitReturn,createFieldPursuit,engagePursuit,healRetreatingEnemy,resetPursuit,updatePursuit} from '../src/field-pursuit.js';
import {isMajorBattle} from '../src/cinematic-route.js';
import {chooseStarter,promiseMother} from '../src/journey-story.js';
import {roadSites} from '../src/road-encounters.js';

const point=(x,z=0)=>({x,y:0,z});
const pursuit=createFieldPursuit(point(0),10);
assert.ok(engagePursuit(pursuit));
assert.ok(updatePursuit(pursuit,1,point(11),point(21),true));
assert.equal(pursuit.left,FIELD_PATIENCE_SECONDS,'the old boundary is inside the expanded pursuit range');
assert.ok(updatePursuit(pursuit,2,point(22),point(30),true),'the enemy keeps chasing outside its home range');
assert.equal(pursuit.left,4);
assert.ok(updatePursuit(pursuit,.5,point(9),point(12),true));
assert.ok(pursuit.left>4,'patience recovers after contact in range');
assert.equal(updatePursuit(pursuit,6,point(22),point(30),true),false);
assert.equal(pursuit.left,0);
assert.ok(pursuit.returning);
assert.equal(engagePursuit(pursuit),false,'a returning enemy cannot immediately engage again');
const fighter={hp:30,maxHp:100};
beginPursuitReturn(pursuit,fighter);
healRetreatingEnemy(pursuit,.5);
assert.equal(fighter.hp,36);
assert.equal(engagePursuit(pursuit,true),true,'a damaging hit provokes an enemy that is returning');
assert.equal(pursuit.left,FIELD_PATIENCE_SECONDS);
assert.equal(pursuit.returning,false);
healRetreatingEnemy(pursuit,1);
assert.equal(fighter.hp,36,'re-engagement stops recovery');
resetPursuit(pursuit);
assert.equal(pursuit.left,FIELD_PATIENCE_SECONDS);
assert.ok(engagePursuit(pursuit));
assert.equal(updatePursuit(pursuit,6,point(3),point(5),false),false,'a wall breaks contact while the enemy pursues');

assert.equal(isMajorBattle({kind:'village-event',storyBattle:'ice-coast'}),true);
assert.equal(isMajorBattle({kind:'village-guard',guardianChain:true}),true);
assert.equal(isMajorBattle({kind:'village-guard',guardRole:'patrol'}),false);
assert.equal(isMajorBattle({kind:'infiltrator'}),false);

const sites=roadSites('nameless',[{id:'north',x:0,z:60},{id:'south',x:0,z:-60}],
  [{id:'east',x:32,z:0},{id:'west',x:-55,z:0}],()=>false);
assert.ok(sites.length>8);
assert.ok(sites.some(s=>s.id==='road-nameless-0'),'original road IDs remain valid for saved kills');
assert.ok(sites.some(s=>Number(s.id.split('-').at(-1))>=40));
assert.equal(new Set(sites.map(s=>s.id)).size,sites.length);

globalThis.innerWidth=1200;
globalThis.innerHeight=750;
const world=createAdventureScene();
for(const {id} of VILLAGES){
  const save=newJourney();
  promiseMother(save);chooseStarter(save,'fire-volley');
  save.story.stage='infiltrate';save.story.guardianRestored=true;
  save.village=id;save.position=[0,7];
  world.load(id,save);
  const patrols=world.guardsState().filter(g=>g.fieldPatrol);
  assert.equal(patrols.length,6,id);
  assert.ok(patrols.every(g=>g.patience&&!world.blocked(g.x,g.z)||g.disguiseVisible),id);
  assert.equal(patrols.filter(g=>g.guardRole==='hidden').length,3,id);
  assert.ok(world.guardsState().filter(g=>g.guardRole==='guardian').every(g=>g.patience===null),id);
  const enemies=world.infiltrationState();
  assert.ok(enemies.some(e=>!e.monsterType)&&enemies.some(e=>e.monsterType),id);
  assert.ok(enemies.some(e=>Number(e.id.split('-').at(-1))>=40),id);
  assert.equal(world.caughtGuard(),null,id);
  console.log(id, patrols.length+' additional village guards,',enemies.length+' Crescent and monster sites');
}
