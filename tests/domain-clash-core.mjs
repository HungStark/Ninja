import assert from 'node:assert/strict';
import * as T from 'three';
import '../game-core.js';
import {COMBAT_RING} from '../src/road-layout.js';
import {createFieldSpellZones,duelAxis,insideDomain} from '../src/field-spell-zones.js';
import {LightArts} from '../src/light-arts.js';
import {splitMirrors} from '../src/mirror-ring.js';
import {DarkDomain} from '../src/dark-domain.js';
import {NatureArts} from '../src/nature-arts.js';

const scene=new T.Scene(),zones=createFieldSpellZones(scene,()=>0);
const center=COMBAT_RING.center;
const spell=id=>SealGameCore.spells.find(s=>s.id===id);
const p=[6,1.72,-.5],e=[-6,1.72,-12.5],axis=duelAxis(p,e);
for(const [a,b] of [['woodseed','domain'],['domain','snowstorm'],['snowstorm','woodseed']]){
  for(const first of ['player','enemy']){
    const second=first==='player'?'enemy':'player';
    const left=zones.open(a,first,center,4,axis);
    zones.advance(1);
    const right=zones.open(b,second,center,4,axis);
    zones.render(false);
    assert.equal(zones.state().length,2);
    for(const z of [left,right]){
      assert.ok(insideDomain(z,p)&&insideDomain(z,e));
      assert.ok(!insideDomain(z,[center[0]+17,0,center[2]]));
      const playerSide=(p[0]-center[0])*z.split.x+(p[2]-center[2])*z.split.z;
      assert.equal(playerSide>0,z.owner==='player');
      assert.deepEqual(z.root.getObjectByName('ArenaFloor').material.uniforms.split.value.toArray(),
        [z.split.x,z.split.z,0]);
    }
    assert.deepEqual(zones.limit('player',p,e),e);
    zones.advance(3);zones.render(false);
    assert.equal(zones.arena(),right);
    assert.equal(right.life,1);
    assert.ok(right.split.recovering);
    zones.advance(.33);assert.ok(right.split.offset>7&&right.split.offset<9);
    zones.advance(.33);assert.equal(right.split,null);
    assert.ok(insideDomain(right,p)&&insideDomain(right,e));
    zones.reset();
    assert.equal(scene.children.length,0);
  }
}
// Use the real spell lifetimes here. The short timers above only exercise
// the generic recovery animation when one side of a split disappears.
for(const woodOwner of ['player','enemy']){
  const nature=new NatureArts(scene,()=>0);
  const iceOwner=woodOwner==='player'?'enemy':'player';
  const open=(owner,id)=>{
    const s=spell(id),pos=owner==='player'?p:e;
    const zone=zones.open(s.style,owner,center,s.duration,axis);
    assert.ok(nature.cast(owner,s,pos,[0,0,-1],[],[],[],undefined,undefined,zone));
    return zone;
  };
  const garden=open(woodOwner,'wood-reflect');
  const snow=open(iceOwner,'ice-reflect');
  for(const dt of [74,1,15,210]){
    zones.advance(dt);nature.advance(dt,[]);zones.render(false);
    assert.equal(nature.tree(woodOwner)?.region,garden);
    assert.equal(nature.weather(iceOwner)?.region,snow);
    assert.equal(nature.growth(woodOwner),1);
    assert.equal(nature.snowAmount(iceOwner),Math.min(90,snow.age));
    assert.ok(garden.split&&snow.split);
    for(const pos of [p,e]){
      assert.ok(nature.canCast(woodOwner,spell('wood-orb'),pos));
      assert.ok(nature.canCast(iceOwner,spell('ice-orb'),pos));
      assert.equal(nature.slowAt(woodOwner,pos),1-nature.snowAmount(iceOwner)*.005);
      assert.equal(nature.slowAt(iceOwner,pos),1);
    }
    assert.equal(nature.canCast(woodOwner,spell('wood-reflect')),false);
    assert.equal(nature.canCast(iceOwner,spell('ice-reflect')),false);
  }
  zones.reset();nature.reset();
  assert.equal(garden.life,0);assert.equal(snow.life,0);
  assert.equal(nature.tree(woodOwner),undefined);
  assert.equal(nature.weather(iceOwner),undefined);
  assert.ok(nature.canCast(woodOwner,spell('wood-reflect')));
  assert.ok(nature.canCast(iceOwner,spell('ice-reflect')));
}
const g=zones.open('woodseed','player',center,8,axis);
const nature=new NatureArts(scene,()=>0);
nature.cast('player',spell('wood-reflect'),p,[0,0,-1],[],[],[],e,undefined,g);
const garden=nature.wood.garden('player'),original=garden.plants.map(a=>[...a.p]);
const frost=zones.open('snowstorm','enemy',center,3,axis);
nature.cast('enemy',spell('ice-reflect'),e,[0,0,1],[],[],[],p,undefined,frost);
nature.advance(2,[]);
assert.deepEqual(garden.plants.map(a=>a.p),original);
assert.equal(nature.inSnow('enemy',p),true);
assert.ok(nature.inSnow('enemy',e));
assert.equal(nature.slowAt('player',p),nature.slowAt('player',e));assert.ok(nature.slowAt('player',e)<1);
assert.ok(nature.wood.ready('player',p));assert.ok(nature.wood.ready('player',e));
zones.advance(3);zones.advance(.7);nature.advance(.1,[]);
assert.deepEqual(garden.plants.map(a=>a.p),original);
const replacement=zones.open('woodseed','enemy',center,6,axis);
assert.equal(g.life,0);assert.equal(replacement.split,undefined);
nature.reset();zones.reset();

// A dive, an elephant binding, and passive summons can all cross the visual seam.
{
  const overlay={style:{setProperty(){}},classList:{toggle(){},remove(){}}};
  globalThis.document={getElementById:()=>overlay,querySelector:()=>overlay,body:overlay};
  const dark=new DarkDomain({scene,environment:[]});
  const ink=zones.open('domain','player',center,30,axis);
  zones.open('woodseed','enemy',center,Infinity,axis);
  dark.beginRegional(ink);
  const hero={owner:'player',pos:p,fighter:new SealGameCore.Fighter(500)};
  const rival={owner:'enemy',pos:e,fighter:new SealGameCore.Fighter(500)};
  const actors=[hero,rival],dir=[0,0,-1];
  assert.ok(dark.usableAt(p)&&dark.usableAt(e));
  assert.ok(!dark.usableAt([center[0]+18,0,center[2]]));
  assert.ok(dark.cast(spell('dark-reflect'),'player',p,dir,e,hero.fighter,rival));
  hero.pos=e;
  dark.updateDomainArts(.1,actors);
  assert.equal(dark.dives.length,1);
  assert.ok(dark.cast(spell('dark-volley'),'player',e,dir,e,hero.fighter,rival));
  dark.updateDomainArts(spell('dark-volley').fallTime,actors);
  assert.ok(rival.fighter.darkControlTime>0);
  rival.pos=p;dark.updateDomainArts(.1,actors);
  assert.equal(dark.bindings[0].victim,rival);
  dark.startSummoning('player',hero.fighter,spell('dark-orb'),e,ink);
  const random=Math.random;
  try{
    Math.random=()=>.5;
    dark.advanceSummoning(3,actors);
    assert.ok(dark.clones[0].p[0]<center[0],'shadow on the opposite side');
  }finally{Math.random=random;dark.reset();zones.reset();delete globalThis.document;}
}

for(let i=0;i<360;i++){
  const a=i*Math.PI/180;
  const owners=splitMirrors([Math.sin(a),Math.cos(a)]);
  assert.equal(owners.filter(o=>o==='player').length,12);
  for(let j=0;j<12;j++)assert.notEqual(owners[j],owners[j+12]);
}
for(const first of ['player','enemy']){
  const light=new LightArts(scene,()=>null,null,null,null,()=>.5);
  const actors=[{owner:'player',pos:[0,1.72,1],fighter:{hp:100}},{owner:'enemy',pos:[0,1.72,-14],fighter:{hp:100}}];
  const place=owner=>light.place(owner,spell('light-lance'),actors[0].pos,[0,0,-1],actors);
  const hits=[],tick=t=>{for(let i=0;i<Math.round(60*t);i++)light.advance(1/60,actors,[],s=>hits.push(s.owner));};
  const a=place(first);tick(1.5);
  const second=first==='enemy'?'player':'enemy',b=place(second);
  tick(.5);assert.equal(a.owners,null);
  tick(.5);assert.equal(a.owners[0],'player');assert.equal(a.owners[12],'enemy');
  assert.equal(light.optics.filter(o=>o.root.visible).length,1);
  actors[0].pos[2]=-1;actors[1].pos[2]=-12;
  assert.ok(light.catchShot({owner:'enemy',element:'light',damage:15,v:[0,0,32],old:[0,1.72,9],p:[0,1.72,10]}));
  const ray=a.rays[0];assert.equal(ray.owner,'player');
  tick(1.1);assert.equal(ray.owner,'enemy');tick(1.1);assert.equal(ray.owner,'player');
  assert.deepEqual(hits.slice(0,2),['player','enemy']);
  tick(2.3);assert.equal(light.activeRing(),b);
  assert.equal(b.owners,null);assert.equal(b.rays[0],ray);
  tick(1.1);assert.equal(ray.owner,second);
  tick(.4);assert.equal(light.activeRing(),undefined);
  light.reset();
}
console.log('PASS: visual domain halves with full-disk effects, recovery, forest and snow, 12/12 mirror ownership, ray handoff, staggered timers.');
