import assert from 'node:assert/strict';
import * as T from 'three';
import '../game-core.js';
import {WoodGarden} from '../src/wood-garden.js';
import {useFlask} from '../src/healing-flask.js';
import {createGuardianArsenalCombat} from '../src/guardian-arsenal-combat.js';
import {drainGrove} from '../src/guardian-links.js';
import {createGuardianCombatDirector} from '../src/guardian-combat-director.js';
import {GUARDIAN_ARSENAL_DESIGNS} from '../src/guardian-arsenal-data.js';

const g=createGuardianArsenalCombat(new T.Scene()),f={hp:400,maxHp:1000};
const boss=[0,0,-12],player=[0,1.72,3],hits=[],bounds={minX:-15,minZ:-20,maxX:15,maxZ:12};
const options={bounds,attackBounds:bounds,aiEnabled:false};
function step(seconds){
 for(let i=0;i<Math.round(seconds*60);i++)g.update(1/60,f,player,boss,shot=>{
  assert.ok(Number.isFinite(shot.damage));hits.push(shot);return {damage:shot.damage};
 },options);
}
function reset(id){
 player[0]=0;f.hp=400;hits.length=0;g.reset(id);step(.1);
}
const cast=type=>assert.ok(g.trigger(GUARDIAN_ARSENAL_DESIGNS[g.arena.id].skills.findIndex(s=>s.type===type),player,boss,f));
try{
 reset('wood');
 const c=g.arena,wood=new WoodGarden(new T.Scene(),()=>0);
 const victim={owner:'enemy',id:'primary',fighter:f,pos:[0,1.72,0]};
 const other={owner:'enemy',id:'squad-1',fighter:{hp:500},pos:[10,1.72,0]};
 const smoke=dt=>wood.advance(dt,[victim,other],[],()=>{});
 const flower=()=>wood.emitCloud('player',{damage:30,growth:0,poisonRadius:2},{p:[0,0,0]});
 const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' vs '+b);
 for(let i=0;i<7;i++)c.object('spirit',[i,0,0],20,.7,8,{plant:'grass',healRate:.002});
 step(.65);f.hp=400;step(1);near(f.hp,414);
 flower();flower();smoke(1);
 assert.equal(f.flowerHealScale,.5);
 assert.equal(other.fighter.flowerHealScale,undefined);
 step(1);near(f.hp,421);
 cast('stag-transfer');step(1.3);
 assert.equal(c.all('spirit').length,0);
 near(f.hp,421+7*53/60+7*12.5);
 const a={plants:[{severed:true},{dead:true},c.object('spirit',[1,0,0],20,.7,8,{healRate:0})]};
 const before=f.hp;drainGrove(c,a);drainGrove(c,a);
 near(f.hp,before+12.5);
 victim.pos[0]=5;smoke(.1);
 assert.equal(f.flowerHealScale,1);
 const hp=f.hp;c.healFraction(.025);near(f.hp,hp+25);
 victim.pos[0]=0;smoke(.1);assert.equal(f.flowerHealScale,.5);
 smoke(5);assert.equal(f.flowerHealScale,1);
 flower();smoke(1);
 const fighter=new SealGameCore.Fighter(1000);fighter.hp=500;fighter.flowerHealScale=f.flowerHealScale;
 fighter.defend({heal:100});near(fighter.hp,550);
 const flask={owned:true,charges:1,upgrades:0};
 near(useFlask({flask},400,1000,f.flowerHealScale).heal,125);
 wood.reset();assert.equal(f.flowerHealScale,1);
 reset('wood');cast('stag-bloom');step(3.6);
 assert.equal(hits.filter(s=>s.damage>5).length,6);
 reset('wood');cast('stag-chase-vines');step(4);
 assert.equal(hits.length,2);
 for(const scale of [1,.5]){
  reset('wood');f.flowerHealScale=scale;
  for(let i=0;i<8;i++)g.arena.object('rock',player,20,.5,5,{plant:'ironwood'});
  step(.65);cast('stag-sacrifice');step(1.2);
  assert.equal(hits.length,8);near(f.hp,400+96*scale);
 }
 f.flowerHealScale=1;
 reset('earth');cast('turtle-rockfall');step(.55);player[0]=7;step(1.4);
 assert.equal(hits.length,1,'dodge first wave, second wave targets new position');
 assert.equal(hits[0].damage,22);
 const d=createGuardianCombatDirector(),design=GUARDIAN_ARSENAL_DESIGNS.earth;
 d.observe(0,[{id:'player',pos:player}]);d.finish({index:1,role:'pursuit'},true);
 const pick=armor=>d.select({design,available:[3,5],stage:2,body:boss,resources:{count:0,armor},random:()=>.5});
 assert.equal(design.skills[pick(0)].type,'turtle-fortify');
 assert.equal(design.skills[pick(50)].type,'turtle-rockfall');
 console.log('PASS: restoration, per-target poison, overlapping smoke, interrupted links, staggered rocks and armor selection');
}finally{g.dispose();}
