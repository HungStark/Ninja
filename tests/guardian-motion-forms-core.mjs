import assert from 'node:assert/strict';
import * as T from 'three';
import '../game-core.js';
import {createEncounterCreature} from '../src/encounter-appearance.js';
import {createGuardianArsenalCombat} from '../src/guardian-arsenal-combat.js';
import {raisePillar,sheltered} from '../src/guardian-terrain.js';
const scene=new T.Scene(),g=createGuardianArsenalCombat(scene),dragon=createEncounterCreature('water');
const hero=[0,1.72,-9],boss=[0,0,-18],f={hp:1000,maxHp:1000};
const bounds={key:'ring',minX:-13.6,maxX:13.6,minZ:-20.1,maxZ:7.1};
const interaction={earthArts:{effects:[]},spell:id=>SealGameCore.spells.find(x=>x.id===id),walls:[],playerPos:()=>hero,shots:[]};
let hit=0;
const options={bounds,attackBounds:bounds,aiEnabled:false,interaction,quality:2};
const advance=frames=>{for(let i=0;i<frames;i++)g.update(1/60,f,hero,boss,s=>{hit+=s.damage;return {damage:s.damage};},options);};
try{
 for(const cover of [true,false]){
  g.reset('earth');hit=0;advance(1);
  if(cover)raisePillar(g.arena,[0,0,-14]);
  g.trigger(0,hero,boss,f);advance(127);
  const ring=g.arena.all('arsenal-ring')[0],rock=scene.getObjectByName('moving-scree');
  assert.ok(ring&&rock.count>0);
  assert.equal(sheltered(g.arena,ring,hero),cover);
  assert.equal(hit===0,cover);
  const m=new T.Matrix4();
  for(let i=0;i<rock.count;i++){
   rock.getMatrixAt(i,m);
   const p=[m.elements[12]+ring.p[0],0,m.elements[14]+ring.p[2]];
   assert.ok(p.every(Number.isFinite));
   assert.ok(!sheltered(g.arena,ring,p),'no slab inside safe sector');
  }
 }
 g.reset('water');options.aiEnabled=true;
 for(let i=0;i<38;i++){
  advance(1);const state=g.state(),path=state.mechanics.swimPath;
  assert.equal(path.length,33);
  let length=0;
  for(let k=1;k<path.length;k++)length+=Math.hypot(...path[k].map((v,j)=>v-path[k-1][j]));
  assert.ok(Math.abs(length-8.25)<1e-5);
  if(i===37)assert.ok(g.arena.distance(path[0],path[32])>5,'cruising dragon is not curled');
  dragon.setCombatState(state);dragon.update(i/60,true,false);
 }
 const tube=dragon.root.getObjectByName('TideSpine');
 assert.ok(tube.visible&&tube.geometry.attributes.position.array.every(Number.isFinite));
 assert.ok(!dragon.root.getObjectByName('serpentine-dragon').visible);
 dragon.setCombatState({});dragon.update(2,false,false);
 assert.ok(!tube.visible&&dragon.root.getObjectByName('serpentine-dragon').visible);
 console.log('PASS: pillar creates matching safe area in geometry and combat, 32-link swim length, turn and model reset');
}finally{g.dispose();dragon.dispose();}
