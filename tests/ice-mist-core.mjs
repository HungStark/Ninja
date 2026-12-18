import assert from 'node:assert/strict';
import * as T from 'three';
import '../game-core.js';
import {NatureArts} from '../src/nature-arts.js';
import {COMBAT_RING} from '../src/road-layout.js';
import {insideSpellZone,projectIntoSpellZone} from '../src/field-spell-zones.js';

const {spells,Fighter}=globalThis.SealGameCore;
const spell=spells.find(s=>s.id==='ice-volley');
const scene=new T.Scene();
const arts=new NatureArts(scene,()=>0,{},undefined,8,{
  mistPoint:(_,from,p)=>projectIntoSpellZone(COMBAT_RING,p,.65)
});
for(const owner of ['player','enemy']){
  const fighter=new Fighter(80),actor={owner,fighter,pos:[0,1.72,owner==='player'?7:-20]};
  const actors=[actor],advance=t=>{fighter.tick(t);arts.advance(t,actors);};
  function cast(region){
    assert.ok(arts.cast(owner,spell,actor.pos,[0,0,1],actors,[],[],null,null,region));
    return arts.fogs[0];
  }
  const fog=cast();
  advance(.3);
  assert.equal(fog.decoy,null);
  assert.equal(arts.hidden(owner),false);
  fighter.shield=20;fighter.shieldTime=2;fighter.reflect=1;
  assert.equal(fighter.receive(60).reflected,true);
  assert.equal(fighter.receive(0).damage,0);
  assert.equal(fighter.receive(15).absorbed,15);
  assert.equal(fog.substitutions,0);
  actor.pos[0]=1;
  const old=[...actor.pos],hit=fighter.receive(105);
  assert.equal(hit.decoyDamage,100);
  assert.equal(hit.damage,0);
  assert.equal(fighter.hp,80);
  assert.equal(fighter.invulnerableTime,.25);
  assert.deepEqual(fog.hitPosition,old);
  assert.deepEqual(fog.decoy.position.toArray(),[old[0],0,old[2]]);
  assert.ok(insideSpellZone(COMBAT_RING,actor.pos));
  const next=[...actor.pos];
  assert.notDeepEqual(next,old);
  advance(.249);
  assert.ok(fighter.receive(500).immune);
  assert.equal(fog.substitutions,1);
  assert.deepEqual(actor.pos,next);
  advance(.001);
  assert.equal(fog.decoy,null);
  assert.equal(fighter.invulnerableTime,0);
  assert.equal(fighter.receive(40).substituted,true);
  assert.equal(fog.substitutions,2);
  assert.deepEqual(fog.hitPosition,next);
  advance(spell.duration);
  assert.equal(fighter.receive(10).damage,10);
  assert.equal(fighter.mistSubstitution,undefined);
  const region={center:[0,0,-7],radius:8,life:spell.duration};
  actor.pos=[0,1.72,-14.5];
  const field=cast(region);
  assert.ok(fighter.receive(12).substituted);
  assert.ok(insideSpellZone(region,actor.pos));
  arts.removeFog(field);
  assert.equal(fighter.mistSubstitution,undefined);
  assert.equal(region.life,0);
  advance(.25);
  assert.equal(fighter.receive(10).damage,10);
  cast();arts.reset();
  assert.equal(fighter.receive(10).damage,10);
}
console.log('PASS: both casters, initial silence, shields, lethal hits, repeated substitution at 250 ms, ring bounds, expiry, dispel and reset.');
