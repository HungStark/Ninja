import assert from 'node:assert/strict';
import * as T from 'three';
import '../game-core.js';
import {campaignFixtures} from './campaign-fixtures.mjs';
import {createAdventureScene} from '../src/adventure-scene.js';
import {createCampaignAlly} from '../src/campaign-ally.js';
import {COMBAT_RING} from '../src/road-layout.js';
import {PLOT,WAR_VILLAGES} from '../src/campaign-plot.js';
import english from '../src/locales/campaign.en.json' with {type:'json'};
import {enterInterior} from '../src/adventure-interiors.js';
import {registerTournament,pendingTournamentMatch,resolveTournamentMatch} from '../src/wood-tournament.js';
globalThis.innerWidth=1280;globalThis.innerHeight=900;
const fixtures=campaignFixtures(),world=createAdventureScene();let count=0;
for(const [id,chapter] of Object.entries(PLOT.villages)){
  const first=fixtures[id+':0'];world.load(id,first);
  for(let step=0;step<chapter.stages.length;step++){
    const save=structuredClone(fixtures[id+':'+step]);if(chapter.stages[step].interior){if(chapter.stages[step].requiresTournament)registerTournament(save);while(pendingTournamentMatch(save.arena)){const m=pendingTournamentMatch(save.arena);resolveTournamentMatch(save,{tournamentRun:save.arena.run,tournamentMatch:m.id},true);}enterInterior(save,chapter.stages[step].interior,{position:[1,2.25],surface:'heart-tree',elevation:17});world.load(id,save);}else if(world.interior)world.load(id,save);else world.syncVillageEvents(save);const item=world.interactives.find(i=>i.kind==='village-event');assert.ok(item,id+' '+step);assert.ok(!world.blocked(item.x,item.z),id+' '+step+' event must be on reachable dry ground');
    assert.equal(world.storyState().recruited,save.story.companion.recruited&&save.story.companion.phase!=='separated');
    if(chapter.stages[step].sealTrace){assert.ok(world.senseSeal());assert.ok(world.storyState().sealSense);}
    if(chapter.stages[step].rally){const actors=[];world.scene.traverse(o=>{if(o.name.startsWith('coalition-'))actors.push(o);});assert.equal(actors.length,9);if(chapter.stages[step].style==='portal')assert.ok(world.scene.getObjectByName('campaign-portal'));}
    count++;
  }
}
const ally=createCampaignAlly(new T.Scene()),player=new SealGameCore.Fighter(300);
const foe={id:'primary',fighter:{hp:100},pos:[0,1.72,-10]};
const position=[0,1.72,7];
let throws=0;
ally.reset(true);
player.hp=20;
function fight(seconds){
  for(let i=0;i<seconds*60;i++){
    player.tick(1/60);
    ally.update(1/60,i/60,[foe],player,position,(target,origin)=>{
      assert.equal(target,foe);
      assert.deepEqual(origin,ally.actor().pos);
      throws++;
    });
  }
}
fight(1);assert.equal(player.shield,0);assert.equal(throws,0);
fight(1);assert.equal(throws,1);
player.hp=300;
fight(27);assert.equal(player.shield,0);
fight(1);assert.equal(throws,15);assert.equal(player.shield,30);
assert.equal(player.shieldTime,4);assert.equal(player.invulnerableTime,0);
assert.equal(player.receive(12).absorbed,12);
fight(5);assert.equal(player.shield,0);
fight(25);assert.equal(player.shield,30);assert.equal(throws,30);
assert.equal(ally.state().shields,2);
ally.reset(true);
for(let i=0;i<36;i++){
  const angle=i*Math.PI/18;
  const edge=[15.4*Math.cos(angle),1.72,COMBAT_RING.center[2]+15.4*Math.sin(angle)];
  for(let j=0;j<24;j++){
    const f=[Math.sin(j*Math.PI/12),0,-Math.cos(j*Math.PI/12)];
    ally.update(0,60,[foe],player,edge,null,true,{ring:COMBAT_RING,forward:f});
    const [x,,z]=ally.state().position;
    assert(Math.hypot(x,z-COMBAT_RING.center[2])<=COMBAT_RING.radius-.55+1e-6);
    assert(Math.abs((x-edge[0])*f[2]-(z-edge[2])*f[0])>1,'clear line of sight at the rim');
  }
}
ally.reset(false);assert.equal(ally.state().visible,false);
function checkTranslation(vi,en,path=''){
  if(Array.isArray(vi)){if(vi.every(v=>Array.isArray(v)&&v.length===2)){assert.equal(en?.length,vi.length,path);en.forEach(s=>assert.equal(typeof s,'string'));}else vi.forEach((v,i)=>checkTranslation(v,en?.[i],path+'.'+i));}
  else if(vi&&typeof vi==='object')Object.entries(vi).forEach(([key,v])=>checkTranslation(v,en?.[key],path+'.'+key));
  else if(typeof vi==='string'&&/\.(title|body|label|feedback|speaker)$/.test(path))assert.equal(typeof en,'string',path);
}
checkTranslation(PLOT,english);assert.deepEqual(WAR_VILLAGES,['water','fire','lightning']);
console.log('PASS: '+count+' event placements on dry unblocked ground, companion presence, seal VFX, nine-village rally and portal, companion attacks, periodic shields and reset, complete English story translation structure.');
