import assert from 'node:assert/strict';
import '../game-core.js';
import {campaignFixtures} from './campaign-fixtures.mjs';
import {campaignObjective,findPath,newJourney,readJourney,resolveBattle} from '../src/adventure-data.js';
import {chooseStarter,promiseMother} from '../src/journey-story.js';
import {currentVillageEvent,advanceVillageEvent,brewHongLienMedicine,lotusKeeperEncounter} from '../src/village-events.js';
import {bridgeMission,completeFieldTask,FIELD_ROUTE,FIELD_ROUTE_REVISION,fieldMission} from '../src/field-route.js';
import {encounterProfile} from '../src/progression.js';
import {configureOpponent} from '../src/opponent-balance.js';
import {createAdventureScene} from '../src/adventure-scene.js';

globalThis.innerWidth=1280;
globalThis.innerHeight=800;
const world=createAdventureScene(),fixtures=campaignFixtures();

function playTask(save){
  const state=world.fieldRoute.state();
  assert.ok(state,'field task exists at '+save.village);
  assert.equal(world.blocked(state.target[0],state.target[2]),false);
  const p=world.hero.root.position;
  p.fromArray(state.target);
  assert.ok(world.fieldRoute.start(state.entry));
  if(state.mode==='hold'){
    world.fieldRoute.update(.5,.5);
    const progress=world.fieldRoute.state().progress;
    p.x+=8;assert.equal(world.fieldRoute.update(.5,1),null);
    assert.equal(world.fieldRoute.state().progress,progress,'moving away pauses the action');
    p.fromArray(state.target);
  }
  if(state.mode==='escort'||state.mode==='chase')assert.ok(state.end,'a moving task has a walkable destination');
  if(state.mode==='escort'){
    assert.ok(state.destination?.label,'escort has a named destination');
    p.x+=10;world.fieldRoute.update(1,1);
    assert.deepEqual(world.fieldRoute.state().target,state.target,'escorted actor waits when the player leaves');
  }
  let done=null;
  for(let i=0;i<350&&!done;i++){
    const live=world.fieldRoute.state();
    if(state.mode!=='hold')p.fromArray(live.target);
    if(live.obstruction&&!live.obstruction.clearing){
      assert.equal(world.fieldRoute.update(.2,i*.1),null,'escort stops at the obstruction');
      assert.deepEqual(world.fieldRoute.state().target,live.target);
      assert.ok(world.fieldRoute.start(live.entry));
    }
    done=world.fieldRoute.update(.1,i*.1);
  }
  assert.ok(done,'task can finish');
  if(state.destination)assert.ok(Math.hypot(done.point[0]-state.destination.x,done.point[1]-state.destination.z)<.1,'escort finishes at the named place');
  assert.ok(completeFieldTask(save,done.key,done.step));
  assert.equal(completeFieldTask(save,done.key,done.step),null,'same completion cannot reward twice');
  world.syncVillageEvents(save);
}

let opening=newJourney();opening.story.fieldRouteRevision=FIELD_ROUTE_REVISION;
promiseMother(opening);chooseStarter(opening,'water-barrier');world.load('nameless',opening);
assert.equal(campaignObjective(opening).targetKind,'intro-guardian');
assert.equal(fieldMission(opening),null);
assert.equal(world.fieldRoute.state(),null,'the opening leads directly to the guardian');
opening.story.fieldMissions={'nameless:road':{step:FIELD_ROUTE.opening.steps.length}};
opening=readJourney({getItem:()=>JSON.stringify(opening)});world.load('nameless',opening);
assert.ok(bridgeMission(opening).complete);assert.ok(world.scene.getObjectByName('bridge-reinforced'));
assert.equal(world.fieldRoute.state(),null,'completed bridge scenery survives migration without a quest giver');
assert.deepEqual(world.residentRouteState(),[]);
assert.ok(world.residentsState().every(p=>p.id==='nameless-resident-war-cemetery'));

for(const key of Object.keys(FIELD_ROUTE.events)){
  const save=structuredClone(fixtures[key]);
  assert.ok(save,key);save.story.fieldRouteRevision=FIELD_ROUTE_REVISION;
  if(key==='fire:2')save.story.questItems=[];
  const event=currentVillageEvent(save);
  assert.equal(advanceVillageEvent(save,save.village,event.step,{victory:!!event.battle}).reason,'field');
  world.load(save.village,save);
  if(key==='fire:2'){
    assert.equal(campaignObjective(save).targetId,'ha-ly-wounded');
    assert.ok(!world.scene.getObjectByName('quest-item-lotus'));
    assert.ok(completeFieldTask(save,key,0));
    assert.equal(campaignObjective(save).targetId,'fire-ha-ly-mother');
    assert.ok(completeFieldTask(save,key,1));world.syncVillageEvents(save);
    assert.equal(world.fieldRoute.state().mode,'escort');
    const jail=world.scene.getObjectByName('fire-prison').position,escort=world.fieldRoute.state();
    assert.equal(escort.destination.label,'Lồng giam của Hạ Ly');
    assert.deepEqual(escort.end,[jail.x,jail.z+1.25]);
    playTask(save);
    assert.ok(!save.story.questItems.includes('fire:lotus-medicine'));
    assert.ok(completeFieldTask(save,key,3));world.syncSidequests(save);
    assert.equal(campaignObjective(save).targetId,'fire-resident-summit-lotus');
    assert.ok(world.scene.getObjectByName('quest-item-lotus'));
    const keeper=lotusKeeperEncounter(save,'Cụ Liên');
    const phase=configureOpponent({...encounterProfile(save,'boss','fire'),kind:'boss',village:'fire'});
    assert.equal(keeper.hp,phase.phaseHealth[0]);assert.equal(keeper.phases,1);
    assert.deepEqual(keeper.spellIds,phase.spellIds);assert.deepEqual(keeper.balanceStages,[phase.balanceStages[0]]);
    resolveBattle(save,keeper,false);assert.equal(fieldMission(save,event).task.action,'duel');
    resolveBattle(save,keeper,true);assert.equal(fieldMission(save,event).task.action,'grant');
    const wins=save.wins;resolveBattle(save,keeper,true);assert.equal(save.wins,wins);
    assert.equal(completeFieldTask(save,key,5),null);
    save.story.questItems.push('fire:hong-lien');assert.ok(completeFieldTask(save,key,5));
    assert.equal(completeFieldTask(save,key,6),null);assert.ok(brewHongLienMedicine(save));
    assert.ok(completeFieldTask(save,key,6)?.complete);
    assert.ok(advanceVillageEvent(save,'fire',2).ok);
    continue;
  }
  assert.equal(campaignObjective(save).targetKind,'field-task',key);
  for(const task of FIELD_ROUTE.events[key].steps){
    const start=world.fieldRoute.state()?.target;
    assert.ok(start,key+' '+task.mode);
    const p=world.hero.root.position;
    if(save.village!=='water')assert.ok(Math.hypot(p.x-start[0],p.z-start[2])<3||findPath([p.x,p.z],[start[0],start[2]],world.blocked).length,key+' '+task.mode+' is reachable');
    playTask(save);
  }
  const result=advanceVillageEvent(save,save.village,event.step,{choiceIndex:Math.max(0,event.choices?.findIndex(c=>c.correct)??0),victory:!!event.battle});
  assert.equal(result.ok,true,key);
}
console.log('PASS: Vô Danh rescue, mobile task paths, chase, hold and escort behavior, persistent progress, story cast, and field actions across all ten villages.');
