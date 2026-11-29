import {createRoadMonsterCombat} from '../src/road-monster-combat.js';
import {ROAD_MONSTERS} from '../src/road-monsters.js';
﻿import assert from 'node:assert/strict';
import '../game-core.js';
import {village,VILLAGES,newJourney,readJourney,resolveBattle,canTravel,campaignStage,campaignObjective} from '../src/adventure-data.js';
import {ALL_ADVENTURE_SPELLS} from '../src/adventure-world.js';
import {campaignFixtures} from './campaign-fixtures.mjs';
import {regionalBooks,buyEquipment} from '../src/equipment.js';
import {rewardDefeat} from '../src/field-rewards.js';
import {gainExperience,spellElement,learnFromBook} from '../src/progression.js';
const read=save=>readJourney({getItem:()=>JSON.stringify(save)});
function travel(save,target){const queue=[[save.village]],seen=new Set([save.village]);let found;while(queue.length){const route=queue.shift(),last=route.at(-1);if(last===target){found=route;break;}for(const id of village(last).links)if(!seen.has(id)&&canTravel({...save,village:last},id).allowed){seen.add(id);queue.push([...route,id]);}}assert.ok(found,save.village+' -> '+target);for(const id of found.slice(1)){assert.ok(village(save.village).links.includes(id));save.village=id;if(!save.visited.includes(id))save.visited.push(id);}}
const fixtures=campaignFixtures();
const save=structuredClone(fixtures['wind:approach']);
assert.equal(save.village,'lightning');assert.equal(campaignStage(save),'envoy');assert.equal(save.campaign.treatySigned,false);
travel(save,'wind');assert.equal(campaignObjective(save).targetVillage,'wind');
const end=structuredClone(fixtures.complete);end.village='dark';
assert.ok(canTravel(end,'nameless').allowed);travel(end,'nameless');
assert.equal(campaignStage(end),'complete');assert.equal(campaignObjective(end).targetKind,'complete');
const library=newJourney();
library.gold=20000;
for(const v of VILLAGES){
  library.village=v.id;
  const books=regionalBooks(v.id);assert.equal(books.length,v.id==='nameless'?3:5);
  for(const book of books){
    if(v.id!=='nameless')assert.equal(spellElement(book.spellId),v.id);
    if(library.learnedSpells.includes(book.spellId)){assert.equal(buyEquipment(library,book.id).ok,false);continue;}
    gainExperience(library.progression,spellElement(book.spellId),420);
    const gold=library.gold;assert.ok(buyEquipment(library,book.id).ok);assert.equal(library.gold,gold-book.price);
    assert.equal(buyEquipment(library,book.id).ok,false);assert.ok(learnFromBook(library,book.spellId));
  }
}
assert.deepEqual(new Set(library.learnedSpells),new Set(ALL_ADVENTURE_SPELLS));
const rewards=newJourney();rewards.village='water';
const encounter={kind:'village-event',village:'water',storyBattle:'water-base',squad:[{element:'water'},{element:'lightning'}]};
const r1=rewardDefeat(rewards,encounter,'squad-1',()=>0);
assert.equal(r1.item.kind,'book');assert.ok(rewards.progression.books.includes(r1.item.spellId));
const resumed=read(rewards);assert.equal(rewardDefeat(resumed,encounter,'squad-1'),null);
const r2=rewardDefeat(resumed,encounter,'primary',()=>.27);
assert.ok(resumed.equipment.ownedArmor.includes(r2.item.id)||resumed.equipment.ownedArmguards.includes(r2.item.id));
const road={kind:'infiltrator',infiltrationId:'road-water-2',monsterType:'wolf',village:'water',element:'water'};
const r3=rewardDefeat(resumed,road,'primary',()=>.99);
assert.equal(r3.item,null);assert.ok(r3.xp>0&&r3.gold>0);assert.ok(read(resumed).clearedRoads.includes(road.infiltrationId));
assert.equal(rewardDefeat(resumed,road),null);
const before={xp:resumed.xp,gold:resumed.gold};
resolveBattle(resumed,road,true);assert.deepEqual({xp:resumed.xp,gold:resumed.gold},before);
resumed.checkpoint='water';resolveBattle(resumed,{kind:'random',village:'water'},false);
assert.deepEqual(resumed.position,[0,7]);assert.equal(resumed.gold,before.gold);
for(const dodge of [false,true]){
  const ai=createRoadMonsterCombat(),position=[0,1,0],player=[0,1,6];let hits=0,woundUp=false;
  for(let i=0;i<109;i++){
    ai.update(1/60,ROAD_MONSTERS.boar,{type:'boar',position,player,controlled:false,slow:1,clear:()=>true,
      pose(value){if(value>.2)woundUp=true;},
      move(dx,dz){position[0]+=dx;position[2]+=dz;return true;},
      impact(amount){assert.equal(amount,ROAD_MONSTERS.boar.damage);hits++;}
    });
    if(dodge&&woundUp)player[0]=7;
  }
  assert.ok(woundUp);assert.equal(hits,dodge?0:1,'the boar commits to its charge direction');
}
const legacy=newJourney();delete legacy.story;delete legacy.learnedSpells;delete legacy.progression;const restored=read(legacy);assert.equal(restored.learnedSpells.length,45);assert.equal(restored.story.stage,'infiltrate');
console.log('PASS: direct campaign connections, finale relief road, all regional book inventories, per-enemy rewards, random loot, deduplication and legacy saves.');
