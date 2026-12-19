import * as T from 'three';
import {firstWindContact} from './wind-current.js';
import {AIR_SWORD_HITS} from './air-sword.js';
import {addSpellModel} from './spell-models.js';
import { vfxToon } from './vfx-materials.js';
import { WindSpiritModel } from './wind-spirit.js';

const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v);};
const forward=new T.Vector3(0,0,1);
const ribbon=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,side:T.DoubleSide,depthWrite:opacity===1});

// Taper both ends so the rotating gusts read as moving wisps.
function gustGeometry(){
  const g=new T.TorusGeometry(1,.012,5,48,Math.PI*1.35);
  const {position,uv}=g.attributes,colors=[];
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i),angle=u*Math.PI*1.35;
    const width=Math.sin(Math.PI*u)**.7;
    const x=Math.cos(angle),y=Math.sin(angle);
    position.setXYZ(i,x+(position.getX(i)-x)*width,y+(position.getY(i)-y)*width,position.getZ(i)*width);
    colors.push(1,1,1,width);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  return g;
}

function spiralGeometry(){
  const positions=[],indices=[],n=180;
  for(let i=0;i<=n;i++){
    const t=i/n,a=t*Math.PI*6,y=t*5.4,r=.26+t*1.4;
    for(const edge of [-1,1])positions.push(Math.cos(a)*r,y+edge*.10,Math.sin(a)*r);
    if(i<n){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
}

export class WindArts {
  constructor(scene,{onSlash=()=>{},onFlight=()=>[0,0,1],onLand=()=>{},spellModels}={}){
    this.onSlash=onSlash;
    this.onFlight=onFlight;this.onLand=onLand;this.comboSerial=0;
    this.spellModels=spellModels;
    this.scene=scene;this.spiritModel=new WindSpiritModel(spellModels);this.shots=new Map();this.walls=new Map();this.airborne=[];this.recoveries=[];this.spirits=[];this.cuts=[];this.reflections=0;
    this.mint=ribbon('#b8f6df',.8);this.white=ribbon('#effff6');this.soft=ribbon('#73c4ac',.16);
    this.gustMaterial=ribbon('#b8f6df',.28);this.gustMaterial.vertexColors=true;
    this.body=vfxToon('#9bdfc5',{emissive:'#276553',emissiveIntensity:.18});
    this.hair=vfxToon('#408c79');this.face=vfxToon('#f2ddbf',{emissive:'#9e8060',emissiveIntensity:.3});this.eye=ribbon('#234c46');
    this.geo={sphere:new T.SphereGeometry(1,16,12),cone:new T.ConeGeometry(1,1,16),ring:new T.TorusGeometry(1,.027,6,48),gust:gustGeometry(),spiral:spiralGeometry(),funnel:new T.ConeGeometry(1.65,5.4,24,1,true)};
    const s=new T.Shape();s.moveTo(-1.45,-.30);s.quadraticCurveTo(0,1.0,1.45,-.30);s.quadraticCurveTo(.12,.45,-1.45,-.30);
    this.geo.slash=new T.ExtrudeGeometry(s,{depth:.075,bevelEnabled:false,curveSegments:28});
  }
  mesh(parent,geometry,material,p=[0,0,0],scale=[1,1,1]){
    const m=new T.Mesh(this.geo[geometry],material);m.position.fromArray(p);m.scale.fromArray(scale);parent.add(m);return m;
  }
  group(){const g=new T.Group();this.scene.add(g);return g;}
  lift(owner,victim,duration=2){
    for(const a of [...this.airborne])if(a.victim===victim.owner)this.release(a,false);
    this.recoveries=this.recoveries.filter(r=>r.owner!==victim.owner);
    const a={owner,victim:victim.owner,victimId:victim.id??victim.owner,fighter:victim.fighter,life:duration,age:0,height:0,extended:false,combo:null};
    this.airborne.push(a);victim.fighter.windControlTime=duration;return a;
  }
  canCombo(owner){return !!this.comboTarget(owner);}
  comboTarget(owner,targetId){
    const targets=this.airborne.filter(a=>a.owner===owner&&a.life>1e-6&&!a.extended&&a.fighter.invulnerableTime<=0&&!a.fighter.lightningBird);
    return targets.find(a=>a.victimId===targetId)||targets[0];
  }
  combo(owner,spell,targetId,caster=null,forward=[0,0,1]){
    const a=this.comboTarget(owner,targetId);if(!a)return false;
    a.extended=true;a.life=spell.duration;a.fighter.windControlTime=a.life;
    a.combo={owner,caster,forward,from:caster&&[...caster.pos],serial:++this.comboSerial,age:0,ticks:0,duration:spell.duration,damage:spell.damage};
    return true;
  }
  height(owner){return Math.max(0,...this.airborne.filter(a=>a.victim===owner).map(a=>a.height),...this.recoveries.filter(r=>r.owner===owner).map(r=>r.height*(1-ease(r.age/.35))));}
  heightFor(id){
    const active=this.airborne.find(a=>a.victimId===id),landing=this.recoveries.find(r=>r.id===id);
    return active?.height??(landing?landing.height*(1-ease(landing.age/.35)):0);
  }
  release(a,recover=true){
    if(a.combo)this.onLand(a.combo);
    a.fighter.windControlTime=0;this.airborne.splice(this.airborne.indexOf(a),1);
    if(recover)this.recoveries.push({owner:a.victim,id:a.victimId,height:a.height,age:0});
  }
  summon(owner,spell,pos,dir,casterId,formedModel){
    for(const s of [...this.spirits])if(s.owner===owner){s.root.removeFromParent();this.spirits.splice(this.spirits.indexOf(s),1);}
    const root=this.group(),model=formedModel||this.spiritModel.create(),body=model.body;root.add(body);
    body.position.set(0,0,0);
    const gusts=new T.Group();root.add(gusts);
    for(let i=0;i<9;i++)this.mesh(gusts,'gust',this.gustMaterial,[0,0,0],[1,1,1]);
    const facing=new T.Vector3(dir[0],0,dir[2]).normalize();
    const s={owner,casterId,root,body,model,gusts,formed:!!formedModel,turned:new WeakSet(),age:0,life:spell.duration+spell.formation,duration:spell.duration,formation:spell.formation,normal:facing.lengthSq()?facing.toArray():[0,0,1],position:[...pos],width:spell.guardWidth,range:spell.guardRange,height:spell.guardHeight,reflections:0};
    this.spirits.push(s);this.placeSpirit(s);return s;
  }
  placeSpirit(s){
    // Keep the guardian in front at eye level, to the right of the aiming ray.
    const ahead=3.7,side=1.15;
    s.root.position.set(s.position[0]+s.normal[0]*ahead-s.normal[2]*side,s.position[1]+.20,s.position[2]+s.normal[2]*ahead+s.normal[0]*side);
    s.root.rotation.y=Math.atan2(s.normal[0],s.normal[2]);
    s.gusts.position.set(side,-.20,-ahead);
  }
  advance(dt,actors,damage){
    for(const a of [...this.airborne]){
      const oldHeight=a.height;
      a.age+=dt;a.life=Math.max(0,a.life-dt);a.height=3.1*ease(a.age/.28);
      if(a.combo){
        const c=a.combo;c.age=Math.min(c.duration,c.age+dt);
        const victim=actors.find(f=>(f.id??f.owner)===a.victimId&&f.fighter.hp>0);
        if(victim&&c.caster?.fighter.hp!==0){
          const pos=[victim.pos[0],victim.pos[1]+a.height-oldHeight,victim.pos[2]];
          while(c.ticks<AIR_SWORD_HITS.length&&c.age+1e-7>=AIR_SWORD_HITS[c.ticks]*c.duration&&victim.fighter.hp>0){
            const frame=AIR_SWORD_HITS[c.ticks++]*c.duration;
            const direction=c.caster?this.onFlight(c,pos,frame,true):[0,0,1];
            if(!direction)continue;
            this.onSlash(a.owner,c.ticks);
            damage({owner:a.owner,damage:c.damage/AIR_SWORD_HITS.length,element:'wind',color:'#9fe9ce',style:'aircut',victimId:victim.id,v:direction,unreflectable:true},pos);
          }
          if(c.caster&&c.age<c.duration&&victim.fighter.hp>0)this.onFlight(c,pos,c.age,false);
        }
        if(!victim||victim.fighter.hp<=0||c.age>=c.duration-1e-7||c.caster?.fighter.hp===0){this.onLand(c);a.combo=null;}
      }
      if(a.life<=1e-6)this.release(a);
    }
    for(const r of [...this.recoveries]){r.age+=dt;if(r.age>=.35)this.recoveries.splice(this.recoveries.indexOf(r),1);}
    for(const s of [...this.spirits]){
      s.age+=dt;s.life-=dt;const actor=actors.find(f=>s.casterId?f.id===s.casterId:f.owner===s.owner);
      if(actor){s.position=[...actor.pos];const n=new T.Vector3(actor.dir?.[0]||0,0,actor.dir?.[2]||0);if(n.lengthSq()>1e-6)s.normal=n.normalize().toArray();}
      this.placeSpirit(s);
      if(s.life<=1e-6){s.root.removeFromParent();this.spirits.splice(this.spirits.indexOf(s),1);}
    }
  }
  // Find the earliest contact on the entire swept segment. A projectile
  // spawned within the ring can also be turned back before its first hit.
  contact(owner,from,to,radius=0,shot=null){
    return firstWindContact(this.spirits,owner,from,to,radius,shot);
  }
  deflect({s,point},shot){
    if(shot)s.turned.add(shot);
    s.reflections++;this.reflections++;this.cut(point,s.reflections);
  }
  redirect(shot,actors){
    if(!this.spirits.length||!shot.v||!shot.p||!shot.old||['thunder','jacob','tsunami','snowball'].includes(shot.style)||
      ['forming','staged','emerging','gathering','lightcharging','blooming'].includes(shot.phase))return false;
    const speed=Math.hypot(...shot.v);
    if(speed<1e-6||shot.old.every((x,i)=>x===shot.p[i]))return false;
    const hit=this.contact(shot.owner,shot.old,shot.p,shot.size||0,shot);
    if(!hit)return false;
    const {point,s}=hit;
    const source=actors.find(a=>a.owner===shot.owner&&a.fighter.hp>0);
    // Reverse the incoming direction, including its vertical component.
    // Holding the original speed also preserves the projectile's launch curve.
    const distance=source?Math.hypot(...source.pos.map((x,i)=>x-point[i])):s.range*2;
    shot.v=shot.v.map(x=>-x);
    shot.target=point.map((x,i)=>x+shot.v[i]*Math.max(1,distance)/speed);
    shot.windTimeLeft??=Math.max(1,shot.life||4);
    shot.owner=s.owner;shot.reflected=true;shot.windReflected=true;
    shot.p=[...point];shot.old=[...point];
    shot.homingOwner=s.owner;shot.homingTargetId=null;shot.aimedTargetId=null;
    delete shot.victimId;delete shot.seekerId;
    if(Number.isFinite(shot.fieldRange))shot.fieldRange=Math.max(shot.fieldRange,(shot.motionDistance||0)+distance+1);
    if(shot.style==='boat'){
      shot.origin=[...point];shot.flightAge=0;shot.travelTime=Math.max(1,distance)/speed;
    }
    if(shot.style==='meteor'){
      shot.skyStart=[...point];shot.travelAge=shot.age=0;
      shot.totalTime=Math.max(1,distance)/speed;shot.skyTime=shot.returnTime=0;shot.fallTime=shot.totalTime;
    }
    this.deflect(hit,shot);
    return true;
  }
  cut(pos,index=0){const root=this.group();root.position.fromArray(pos);root.rotation.set(.2*index,0,index*.83);this.mesh(root,'slash',this.white);this.cuts.push({root,age:0});}
  makeTornado(){
    const root=this.group();
    if(!addSpellModel(root,this.spellModels,'JadeCyclone')){
      for(let i=0;i<3;i++){const m=this.mesh(root,'spiral',i===0?this.white:this.mint);m.rotation.y=i*Math.PI*2/3;}
    }
    const core=this.mesh(root,'funnel',this.soft,[0,2.7,0]);core.rotation.x=Math.PI;return root;
  }
  makeWall(){
    const root=this.group();
    for(let i=0;i<7;i++){const m=this.mesh(root,'slash',i%2?this.mint:this.white,[0,.45+i*.65,0],[2.1,.6,1]);m.rotation.z=i%2?Math.PI:0;}
    this.mesh(root,'sphere',this.soft,[0,2.5,0],[3.5,2.5,.16]);return root;
  }
  visuals(dt,time,shots,walls){
    const living=new Set(shots.filter(s=>s.element==='wind'));
    for(const [s,g] of this.shots)if(!living.has(s)){g.removeFromParent();this.shots.delete(s);}
    for(const s of living){
      let g=this.shots.get(s);if(!g){g=s.style==='tornado'?this.makeTornado():this.group();if(s.style!=='tornado'&&!addSpellModel(g,this.spellModels,'JadeWindEdge')){this.mesh(g,'slash',this.body);this.mesh(g,'slash',this.white,[0,.055,-.07],[.92,.78,1]);}this.shots.set(s,g);}
      g.position.fromArray(s.p);
      if(s.style==='tornado'){g.position.y-=1.72;g.rotation.y=time*7;}
      else{if(s.style==='windslash')g.scale.setScalar(Math.min(3,s.size/.55));g.quaternion.setFromUnitVectors(forward,new T.Vector3(...s.v).normalize());g.rotateZ(.3+Math.sin(time*5)*.08);}
    }
    const wallSet=new Set(walls.filter(w=>w.element==='wind'&&w.hp>0));
    for(const [w,g] of this.walls)if(!wallSet.has(w)){g.removeFromParent();this.walls.delete(w);}
    for(const w of wallSet){let g=this.walls.get(w);if(!g){g=this.makeWall();this.walls.set(w,g);}g.position.fromArray(w.p);g.rotation.y=Math.atan2(w.normal[0],w.normal[2]);for(let i=0;i<7;i++)g.children[i].position.x=Math.sin(time*5+i)*.25;}
    for(const s of this.spirits){
      s.body.position.y=Math.sin(time*3)*.055;s.body.scale.setScalar(.32*(s.formed?1:ease(s.age/.85)));
      // Greet the caster, then turn toward incoming attacks without a camera cut.
      s.body.rotation.y=Math.PI*(1-ease((s.age-1.1)/.7));
      this.spiritModel.update(s.model,time,s.age+1e-6>=s.formation);
      s.gusts.visible=s.age+1e-6>=s.formation;
      for(let i=0;i<s.gusts.children.length;i++){
        const m=s.gusts.children[i],level=i%3,band=Math.floor(i/3);
        const radius=s.range*(band===2?1:band===1?.65:.36);
        m.position.set(0,-1.46+level*1.43+.17*Math.sin(time*3+i),0);
        m.scale.set(radius,radius,1.25);
        m.rotation.set(Math.PI/2+.04*Math.sin(time+i),.055*Math.cos(time+i),time*(1.9-.3*band)+i*2.4);
      }
    }
    for(const c of [...this.cuts]){c.age+=dt;c.root.scale.setScalar(1+c.age*2);c.root.visible=c.age<.22;if(c.age>=.3){c.root.removeFromParent();this.cuts.splice(this.cuts.indexOf(c),1);}}
  }
  setInkViewport(width,height){this.spiritModel.setInkViewport(width,height);}
  reset(){
    for(const a of [...this.airborne])this.release(a,false);this.recoveries=[];
    for(const g of [...this.shots.values(),...this.walls.values(),...this.spirits.map(s=>s.root),...this.cuts.map(c=>c.root)])g.removeFromParent();
    this.shots.clear();this.walls.clear();this.spirits=[];this.cuts=[];this.reflections=0;
  }
  state(){return {airborne:this.airborne.map(a=>({owner:a.owner,victim:a.victim,life:a.life,age:a.age,height:a.height,extended:a.extended,comboTicks:a.combo?.ticks||0})),height:{player:this.height('player'),enemy:this.height('enemy')},spirits:this.spirits.map(s=>({owner:s.owner,age:s.age,life:s.life,model:'toon-butterfly-spirit',bodyRotation:s.body.rotation.toArray(),phase:s.age<s.formation?'forming':'blowing',center:[...s.position],radius:s.range,position:s.root.position.toArray(),normal:[...s.normal],reflections:s.reflections,gusts:s.gusts.visible})),projectiles:this.shots.size,walls:this.walls.size,reflections:this.reflections};}
}
