import assert from 'node:assert/strict';
import * as T from 'three';
import {guardianDisplacement,createGuardianPhases} from '../src/guardian-phases.js';
import {GUARDIAN_ARSENAL_DESIGNS} from '../src/guardian-arsenal-data.js';
import {createEncounterCreature} from '../src/encounter-appearance.js';

const phases=createGuardianPhases(new T.Scene()),f={hp:1000,maxHp:1000};
const boss=[0,2.42,-12],player=[0,1.72,6],point=[2,0,-9];
const gravity={baseHeight:0,chargeTime:1,capture:{from:boss,height:5},age:5,holdEnd:6,spell:{liftHeight:5,fallTime:.6}};
const step=displacement=>{
  phases.update(1/60,f,player,boss,()=>({damage:0}),{aiEnabled:false,controlled:!!displacement,displacement,parasitized:true});
  const s=phases.state();
  assert.deepEqual(s.offset,phases.offset);
  return s;
};
const close=(a,b,tol=.001)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
try{
 for(const village of ['nameless',...Object.keys(GUARDIAN_ARSENAL_DESIGNS)]){
  phases.reset({village,hp:1000,beastOnly:true,thirdPerson:true},f);
  const creature=createEncounterCreature(village);
  try{
   const idle=step(null);
   const lifted=step(guardianDisplacement(null,3.1,boss[1]));
   if(village==='water')assert.ok(idle.offset.y<-5);
   close(lifted.offset.y,(village==='water'?-.87:idle.offset.y)+3.1,.1);
   creature.setCombatState(lifted);creature.update(.1,false);
   assert.ok(creature.animationState().airborne,village);
   const held=step(guardianDisplacement(gravity,0,boss[1],point));
   close(held.offset.y,5);
   if(village!=='nameless')assert.deepEqual(held.bossPosition,point);
   if(village==='wood')close(held.mechanics.focus[1],held.offset.y+2.35);
   const down=step(guardianDisplacement({...gravity,age:6.3},0,boss[1],point));
   assert.ok(down.offset.y>0&&down.offset.y<held.offset.y);
   const landed=step(null);
   close(landed.offset.y,idle.offset.y,.1);
   assert.equal(landed.offset.controlLift,undefined);
   assert.equal(landed.returning??null,null);
   creature.setCombatState(landed);creature.update(.2,false);
   if(!['wind','light'].includes(village))assert.equal(creature.animationState().airborne,false,village);
  }finally{creature.dispose();}
 }
 console.log('PASS all ten beasts: wind lift, gravity, fall, animation and native height recovery');
}finally{phases.dispose();}
