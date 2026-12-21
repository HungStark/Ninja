import {firstWindContact,cancelWind} from './wind-current.js';
import {actorHitRadius} from './combat-size.js';
import {crossWalls} from './combat.js';
import * as T from 'three';
import {addSpellModel} from './spell-models.js';
import { clone as cloneActor } from 'three/addons/utils/SkeletonUtils.js';
import { vfxToon } from './vfx-materials.js';
import { WoodGarden } from './wood-garden.js';
import { IceSupportVfx } from './ice-support-vfx.js';
import { SnowfallVfx } from './snowfall-vfx.js';
import {cancelSpellDamage,waveContactTime} from './spell-clashes.js';
import {insideSpellZone,insideDomain} from './field-spell-zones.js';
const clamp=v=>Math.max(0,Math.min(1,v)),add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),length=v=>Math.hypot(...v),unit=v=>mul(v,1/(length(v)||1));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const hash=i=>{const v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v);};

// Match state lives here; rendering never advances snow, growth or combat damage.
export class NatureArts {
  constructor(scene,floor=()=>0,avatars={},intersect=()=>null,gateHeight=8,options={}){
    this.scene=scene;this.floor=floor;this.intersect=intersect;this.avatars=avatars;this.time=0;this.trees=[];this.snow=[];this.fogs=[];this.balls=[];this.bindings=[];this.shots=new Map();this.shields=new Map();
    this.wood=new WoodGarden(scene,floor,intersect,gateHeight,options);this.trees=this.wood.gardens;
    this.spellModels=options.spellModels;
    this.mistActors=options.mistActors;this.mistPoint=options.mistPoint;this.mistMove=options.mistMove;this.mistAvatar=options.mistAvatar;
    this.iceSupport=new IceSupportVfx(options.spellModels);this.iceWalls=[];this.blizzards=[];this.snowBursts=[];this.snowfallTime=0;this.snowWindTime=0;
    this.geo={sphere:new T.IcosahedronGeometry(1,1),snow:new T.IcosahedronGeometry(1,2),cone:new T.ConeGeometry(1,1,6),box:new T.BoxGeometry(1,1,1),trunk:new T.CylinderGeometry(.65,1,1,9),leaf:new T.OctahedronGeometry(1)};
    this.bark=vfxToon('#765235');this.woodMat=vfxToon('#ae8252');this.leaf=vfxToon('#54944b');this.bright=vfxToon('#9ad36d');this.white=vfxToon('#edf7ff');this.blue=vfxToon('#aacfe7');
    this.ice=new T.MeshBasicMaterial({color:'#c0edff',transparent:true,opacity:.48,depthWrite:false});
    this.snowfall=new SnowfallVfx(scene,floor,options);this.environment=this.snowfall.root;this.cover=this.snowfall.cover;this.flakes=this.snowfall.flakes;this.drifts=this.snowfall.drifts;
    this.haze=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vUv;void main(){float r=length(vUv-.5);gl_FragColor=vec4(.77,.89,.94,smoothstep(.16,.67,r)*.23);}'}));this.haze.visible=false;this.haze.renderOrder=30;scene.add(this.haze);
  }
  group(){const g=new T.Group();this.scene.add(g);return g;}
  mesh(root,kind,material,p=[0,0,0],scale=[1,1,1]){const m=new T.Mesh(this.geo[kind],material);m.position.fromArray(p);m.scale.fromArray(scale);m.castShadow=m.receiveShadow=true;root.add(m);return m;}
  tree(owner){return this.trees.find(t=>t.owner===owner);}
  weather(owner){return this.snow.find(s=>s.owner===owner);}
  growth(owner){return this.wood.growth(owner);}
  multiplier(owner){return 1+this.growth(owner)*2;}
  inSnow(owner,pos){const snow=this.weather(owner);return !!snow&&(!pos||insideDomain(snow.region,pos));}
  snowAmount(owner,pos){return this.inSnow(owner,pos)?this.weather(owner).amount:0;}
  snowReady(owner,pos){return !!this.weather(owner)&&this.snowAmount(owner,pos)+1e-6>=(globalThis.SealGameCore?.spells.find(s=>s.style==='snowball')?.snowCost??35);}
  blizzard(owner){return this.blizzards.find(b=>b.owner===owner&&b.life>1e-7);}
  snowRate(owner){return this.blizzard(owner)?.multiplier??1;}
  slowAt(owner,pos){return 1-Math.min(.45,Math.max(0,...this.snow.filter(s=>s.owner!==owner&&insideDomain(s.region,pos)).map(s=>s.amount*(s.spell.slowPerSnow??.005))));}
  canCast(owner,spell,pos){
    if(spell.element==='wood')return this.wood.canCast(owner,spell,pos);
    const snow=this.weather(owner),inside=this.inSnow(owner,pos);
    if(spell.style==='snowstorm'&&snow)return false;
    if(spell.requiresSnow&&!inside)return false;
    if(spell.snowCost&&(!inside||this.snowAmount(owner,pos)+1e-6<spell.snowCost))return false;
    return !spell.requiresSnowFull||this.snowReady(owner,pos);
  }
  empower(owner,spell){return this.wood.empower(owner,spell);}
  hidden(owner){return this.fogs.some(f=>f.owner===owner&&f.decoy&&f.fighter.invulnerableTime>0)||!!this.buried(owner);}
  buried(){return null;}
  perceivedPosition(observer,actors){
    const victim=actors.find(a=>a.owner!==observer&&a.fighter.hp>0)||actors.find(a=>a.owner!==observer);
    const fog=this.fogs.find(f=>f.decoy&&f.fighter===victim?.fighter&&f.fighter.invulnerableTime>0);
    return fog?fog.hitPosition:victim?.pos;
  }
  clearDecoy(f){
    if(!f.decoy)return;
    f.decoy.removeFromParent();
    // A snapshot owns its skeletons, but shares the source geometry and textures.
    const skeletons=new Set();
    f.decoy.traverse(o=>{if(o.skeleton)skeletons.add(o.skeleton);});
    skeletons.forEach(s=>s.dispose());
    f.iceTint.dispose();
    f.decoy=null;
  }
  removeFog(f){
    if(f.region)f.region.life=0;
    if(f.fighter.mistSubstitution===f.trigger)delete f.fighter.mistSubstitution;
    this.clearDecoy(f);
    this.iceSupport.dispose(f.root);
    this.fogs.splice(this.fogs.indexOf(f),1);
  }
  substitute(f,damage){
    if(f.life<=0||f.region?.life<=0)return false;
    const actors=this.mistActors?.()||f.actors;
    const actor=actors.find(a=>a.fighter===f.fighter);
    if(!actor)return false;
    const from=[...actor.pos],b=f.bounds;
    const center=f.region?.center||[(b.minX+b.maxX)/2,0,(b.minZ+b.maxZ)/2];
    const angle=Math.random()*Math.PI*2;
    let destination;
    // Try nearby points first. A caster who crossed the field may be outside the mist.
    for(let i=0;i<36;i++){
      const a=angle+i*2.39996,r=i<16?5:i<28?3:1.5,origin=i<16?from:center;
      let p=[origin[0]+Math.cos(a)*r,from[1],origin[2]+Math.sin(a)*r];
      if(this.mistPoint)p=this.mistPoint(f.owner,from,p);
      if(!p||Math.hypot(p[0]-from[0],p[2]-from[2])<1)continue;
      if(b?(p[0]<b.minX+.5||p[0]>b.maxX-.5||p[2]<b.minZ+.5||p[2]>b.maxZ-.5):!insideSpellZone(f.region,p))continue;
      if(actors.some(other=>other!==actor&&other.fighter.hp>0&&Math.hypot(p[0]-other.pos[0],p[2]-other.pos[2])<1.6))continue;
      destination=p;break;
    }
    if(!destination)return false;
    this.clearDecoy(f);
    const source=this.mistAvatar?.(f.owner)||this.avatars[f.owner];
    const decoy=source?cloneActor(source):new T.Group();
    f.iceTint=new T.MeshBasicMaterial({color:0xb3edff,transparent:true,opacity:.84,depthWrite:false});
    decoy.traverse(o=>{
      if(!o.isMesh)return;
      if(o.userData.inkOutline)o.visible=false;
      else o.material=f.iceTint;
      o.castShadow=false;
    });
    decoy.visible=true;decoy.name='ice-mist-substitute';
    decoy.position.set(from[0],from[1]-1.72,from[2]);
    f.root.add(decoy);f.decoy=decoy;f.hitPosition=from;f.hitAge=f.age;f.decoyDamage=damage;f.substitutions++;
    if(this.mistMove)this.mistMove(f.owner,destination);
    else actor.pos.splice(0,3,...destination);
    return true;
  }
  cast(owner,spell,pos,dir,actors,walls=[],shots=[],aimPoint,targetId,region){
    if(!this.canCast(owner,spell,pos))return false;
    if(spell.element==='wood')return this.wood.cast(owner,spell,pos,dir,actors,walls,shots,aimPoint,region);
    const target=spell.style==='snowball'?actors.find(a=>a.owner!==owner&&a.fighter.hp>0&&(targetId===undefined||(a.id??a.owner)===targetId)):null;
    if(spell.style==='snowball'&&!target&&!aimPoint)return false;
    if(spell.snowCost)this.weather(owner).amount=Math.max(0,this.weather(owner).amount-spell.snowCost);
    if(spell.style==='snowstorm'){this.snow.push({owner,spell,region,age:0,amount:0,consumed:false});return true;}
    if(spell.style==='blizzard'){
      const previous=this.blizzards.find(b=>b.owner===owner);if(previous)this.blizzards.splice(this.blizzards.indexOf(previous),1);
      this.blizzards.push({owner,life:spell.duration,duration:spell.duration,multiplier:spell.snowMultiplier,age:0});return true;
    }
    if(spell.style==='icebind'){
      const side=unit([-dir[2],0,dir[0]]),p=add(add(pos,mul(dir,2.2)),mul(side,.4));p[1]-=.25;
      const target=aimPoint||add(pos,mul(dir,31)),v=mul(unit(sub(target,p)),spell.speed);
      shots.push({owner,element:'ice',style:'icebind',phase:'flying',releaseAt:0,releaseAge:0,p,old:[...p],origin:[...p],v,target,size:spell.size,color:spell.color,damage:spell.damage,controlDuration:spell.controlDuration,life:4,age:0,flightAge:0,trail:0,reflected:false});return true;
    }
    if(spell.style==='icefog'){
      const actor=actors.find(a=>a.owner===owner);
      if(!actor)return false;
      for(const old of [...this.fogs])if(old.owner===owner)this.removeFog(old);
      const mist=region?{root:new T.Group(),region}:this.iceSupport.createMist(owner,(actor.height||3.01)/2);
      this.scene.add(mist.root);
      const f={...mist,owner,actors,fighter:actor.fighter,decoy:null,substitutions:0,age:0,life:spell.duration};
      f.trigger=damage=>this.substitute(f,damage);
      f.fighter.mistSubstitution=f.trigger;
      this.fogs.push(f);
      return true;
    }
    if(spell.style==='snowball'){
      const point=target?.pos||aimPoint;
      let axis=unit([point[0]-pos[0],0,point[2]-pos[2]]);if(length(axis)<.5)axis=[0,0,-1];
      const p=add(pos,mul(axis,8)),root=this.group(),spin=new T.Group();root.add(spin);
      const material=this.white.clone(),sculpt=addSpellModel(spin,this.spellModels,'SnowdriftBoulder');
      if(sculpt)sculpt.scale.setScalar(spell.radius);
      else{
        this.mesh(spin,'snow',material,[0,0,0],[spell.radius,spell.radius,spell.radius]);
        for(let i=0;i<24;i++){const a=i*2.399,y=1-2*(i+.5)/24,r=Math.sqrt(1-y*y);this.mesh(spin,'sphere',i%3?material:this.blue,[Math.cos(a)*r*spell.radius*.94,y*spell.radius*.94,Math.sin(a)*r*spell.radius*.94],[.45,.35,.45]);}
      }
      p[1]=this.floor(p[0],p[2])+spell.radius;root.position.fromArray(p);
      const gather=this.group(),chunks=[];
      // Gather loose clumps nearby; the ground cover, drifts and falling flakes remain.
      for(let i=0;i<60;i++){const a=i*2.399,r=2+hash(i+70)*6,origin=[p[0]+Math.cos(a)*r,0,p[2]+Math.sin(a)*r];origin[1]=this.floor(origin[0],origin[2])+.1;const m=this.mesh(gather,'snow',i%4?this.white:this.blue,origin,[.12,.12,.12]);chunks.push({m,origin,delay:hash(i+260)*.3});}
      spin.scale.setScalar(.04);
      this.balls.push({owner,element:'ice',style:'snowball',spell,damage:spell.damage,targetId:target?(target.id??target.owner):null,root,spin,material,p,axis,gather,chunks,gatherTime:1,phase:'gathering',age:0,travel:0,range:spell.range??64});return true;
    }
    return null;
  }
  intercept(shot,damageScale=()=>1,spirits=[]){
    const start=shot.old||shot.p,end=shot.p;if(!start||!end)return false;
    if(shot.style==='tsunami'){
      if(shot.phase!=='flying'||shot.life<=0||shot.consumedByDefense)return false;
      const gust=firstWindContact(spirits,shot.owner,start,end,0,shot);
      const contacts=this.balls.filter(b=>b.owner!==shot.owner&&b.phase==='rolling').map(ball=>({ball,time:waveContactTime(shot,start,end,ball.p,ball.p,ball.spell.radius)})).filter(c=>c.time!==null).sort((a,b)=>a.time-b.time);
      for(const {ball,time} of contacts){
        // Earlier snowball contacts still subtract damage normally.
        if(gust&&gust.t<=time)break;
        const result=cancelSpellDamage(shot,ball,damageScale);if(result.bDestroyed)this.shatter(ball);
        if(result.aDestroyed){shot.p=start.map((v,i)=>v+(end[i]-v)*time);shot.life=0;shot.consumedByDefense=true;return true;}
      }
      if(!gust)return false;
      cancelWind(gust.s,spirits);
      // Keep only the sinking visual. No swept volume or subsequent hits.
      shot.p=gust.point;shot.v=[0,0,0];shot.damage=shot.motionSpeed=0;
      shot.phase=shot.introStage='sinking';shot.sinkAge=0;
      return true;
    }
    const delta=sub(end,start),a=delta.reduce((n,v)=>n+v*v,0);let first=null;
    for(const b of this.balls){
      if(b.owner===shot.owner||b.phase!=='rolling')continue;
      const radius=b.spell.radius+(shot.style==='tsunami'?(shot.width||0)/2:shot.size||0),offset=sub(start,b.p),c=offset.reduce((n,v)=>n+v*v,0)-radius*radius;
      let t=0;if(c>0){if(a<1e-12)continue;const projection=offset.reduce((n,v,i)=>n+v*delta[i],0),disc=projection*projection-a*c;if(disc<0)continue;t=(-projection-Math.sqrt(disc))/a;if(t<0||t>1)continue;}
      if(!first||t<first.t)first={t,point:add(start,mul(delta,t))};
    }
    if(!first)return false;shot.p=first.point;shot.life=0;shot.consumedByDefense=true;return true;
  }
  freeze(owner,actor,duration){
    actor.fighter.iceControlTime=Math.max(actor.fighter.iceControlTime||0,duration);
    let b=this.bindings.find(b=>b.owner===actor.owner);if(!b){const root=this.group();for(let i=0;i<8;i++){const a=i*Math.PI/4;this.mesh(root,'cone',this.ice,[Math.cos(a)*.65,1.25,Math.sin(a)*.65],[.32,2.7,.32]);}b={owner:actor.owner,root,fighter:actor.fighter};this.bindings.push(b);}return b;
  }
  removeIceWall(effect,walls){const i=walls.indexOf(effect.wall);if(i>=0)walls.splice(i,1);this.iceSupport.dispose(effect.root);this.iceWalls.splice(this.iceWalls.indexOf(effect),1);}
  pruneDomains(walls=[]){
    this.wood.pruneDomains(walls);
    this.snow=this.snow.filter(s=>s.region?s.region.life>0:s.age<(s.spell.duration??Infinity));
    this.blizzards=this.blizzards.filter(b=>this.weather(b.owner));
  }
  removeBall(ball){ball.root.removeFromParent();ball.gather.removeFromParent();ball.material.dispose();this.balls.splice(this.balls.indexOf(ball),1);}
  shatter(ball){
    if(!this.balls.includes(ball))return;
    const root=this.group(),material=this.white.clone();root.position.fromArray(ball.p);material.transparent=true;
    const chunks=new T.InstancedMesh(this.geo.snow,material,48);chunks.instanceMatrix.setUsage(T.DynamicDrawUsage);chunks.frustumCulled=false;root.add(chunks);
    const fragments=Array.from({length:48},(_,i)=>{const a=i*2.399,y=hash(i+98)*2-1,r=Math.sqrt(1-y*y),axis=[Math.cos(a)*r,y,Math.sin(a)*r];return {origin:mul(axis,ball.spell.radius*.6),v:add(mul(axis,3+hash(i+43)*5),[0,2,0]),scale:.15+hash(i+52)*.5};});
    this.snowBursts.push({owner:ball.owner,root,material,chunks,fragments,age:0,life:1.2});this.removeBall(ball);
  }
  advance(dt,actors,setPosition=()=>{},walls=[],impact,onWallHit=()=>{},intercept=null,sweep=null,spirits=[]){
    if(dt<=0)return null;this.time+=dt;
    this.wood.advance(dt,actors,walls,impact,spirits);
    const windyTime=Math.max(0,...this.blizzards.map(b=>Math.min(dt,b.life)));this.snowfallTime+=dt+windyTime*.8;this.snowWindTime+=windyTime*1.1;
    for(const s of this.snow){const boost=this.blizzard(s.owner),boostedTime=boost?Math.min(dt,boost.life):0;s.age+=dt;s.amount=Math.min(s.spell.snowTime,s.amount+dt+boostedTime*((boost?.multiplier??1)-1));if(s.region)s.region.density=clamp(s.amount/s.spell.snowTime);}
    this.pruneDomains(walls);
    for(const b of [...this.blizzards]){b.age+=dt;b.life=Math.max(0,b.life-dt);if(b.life<=1e-7)this.blizzards.splice(this.blizzards.indexOf(b),1);}
    for(const b of [...this.snowBursts]){b.age+=dt;b.life-=dt;if(b.life<=0){b.root.removeFromParent();b.material.dispose();this.snowBursts.splice(this.snowBursts.indexOf(b),1);}}
    for(const f of [...this.fogs]){
      f.age+=dt;f.life-=dt;f.actors=actors;
      if(f.life<=1e-6||f.region?.life<=0)this.removeFog(f);
      else if(f.decoy&&(f.fighter.invulnerableTime<=0||f.age-f.hitAge>=.25))this.clearDecoy(f);
    }
    for(const e of [...this.iceWalls]){e.age+=dt;e.wall.height=e.height*ease(e.age/e.formation);if(!walls.includes(e.wall)||e.wall.hp<=0||e.wall.life<=0)this.removeIceWall(e,walls);}
    for(const b of [...this.bindings])if(b.fighter.iceControlTime<=0){b.root.removeFromParent();this.bindings.splice(this.bindings.indexOf(b),1);}
    for(const b of [...this.balls]){
      if(!this.balls.includes(b))continue;
      const target=actors.find(a=>(a.id??a.owner)===b.targetId&&a.owner!==b.owner&&a.fighter.hp>0);
      if(!target&&b.targetId!==null){this.removeBall(b);continue;}
      b.age+=dt;let motionDt=dt;
      if(b.phase==='gathering'){
        if(b.age+1e-6<b.gatherTime)continue;
        b.phase='rolling';b.gather.removeFromParent();motionDt=Math.max(0,b.age-b.gatherTime);
      }
      const distanceToTarget=target?Math.hypot(target.pos[0]-b.p[0],target.pos[2]-b.p[2]):Infinity;
      if(target&&distanceToTarget>.5)b.axis=[(target.pos[0]-b.p[0])/distanceToTarget,0,(target.pos[2]-b.p[2])/distanceToTarget];
      const before=[...b.p],step=Math.min(b.spell.speed*motionDt,b.range-b.travel,distanceToTarget);b.old=before;b.travel+=step;b.p[0]+=b.axis[0]*step;b.p[2]+=b.axis[2]*step;b.p[1]=this.floor(b.p[0],b.p[2])+b.spell.radius;b.spin.rotation.x+=b.axis[2]*step/b.spell.radius;b.spin.rotation.z-=b.axis[0]*step/b.spell.radius;
      const delta=sub(b.p,before),length2=delta.reduce((n,v)=>n+v*v,0);let first=null;
      for(const victim of actors){
        if(victim.owner===b.owner||victim.fighter.hp<=0)continue;
        const offset=sub(before,victim.pos),radius=b.spell.radius+actorHitRadius(victim,.45),c=length(offset)**2-radius*radius;
        let t=0;if(c>0){if(length2<1e-12)continue;const projection=offset.reduce((n,v,i)=>n+v*delta[i],0),disc=projection*projection-length2*c;if(disc<0)continue;t=(-projection-Math.sqrt(disc))/length2;if(t<0||t>1)continue;}
        if(!first||t<first.t)first={victim,t};
      }
      const attack={owner:b.owner,element:'ice',style:'snowball',old:before,p:first?add(before,mul(delta,first.t)):[...b.p],size:b.spell.radius,damage:b.damage,color:b.spell.color,unreflectable:true,unstoppable:true,ignoreShield:true,v:[...b.axis]};
      const gust=firstWindContact(spirits,b.owner,before,attack.p,b.spell.radius);
      if(gust)attack.p=gust.point;
      const blocked=crossWalls(attack,walls,this.intersect,(w,p,r)=>{if(r.remaining<=1e-7)b.p=[...p];onWallHit(w,p,r,attack);});
      b.damage=attack.damage;
      if(blocked){this.shatter(b);continue;}
      sweep?.(attack);
      b.damage=attack.damage;
      if(b.damage<=1e-7){b.p=[...attack.p];this.shatter(b);continue;}
      if(!attack.unstoppable&&intercept?.(attack)){b.p=[...attack.p];this.shatter(b);continue;}
      if(gust){
        cancelWind(gust.s,spirits);
        b.p=gust.point;this.shatter(b);continue;
      }
      if(first){
        const {victim,t}=first;b.p=add(before,mul(delta,t));
        const hit={...attack,victimId:victim.id};
        victim.fighter.shield=victim.fighter.shieldTime=victim.fighter.reflect=0;
        if(impact)impact(hit,victim.pos);else victim.fighter.receive(hit.damage,true,true,'ice');
        this.shatter(b);
      }else if(b.travel>=b.range)this.removeBall(b);
    }
    return null;
  }
  shotModel(shot){
    if(shot.style==='icebind'){const root=this.iceSupport.createBind();this.scene.add(root);this.shots.set(shot,root);return root;}
    const root=this.group(),wood=shot.element==='wood',mat=wood?this.woodMat:this.ice;
    if(shot.style==='bambooleaf'){
      if(!addSpellModel(root,this.spellModels,'BambooSpear')){this.mesh(root,'leaf',this.leaf,[0,0,0],[.45,2,.1]);this.mesh(root,'cone',this.bright,[0,0,0],[.045,3,.045]);}
    }
    else if(wood&&shot.style==='orb'){this.mesh(root,'sphere',this.bark,[0,0,0],[.7,.8,.7]);for(let i=0;i<8;i++){const a=i*Math.PI/4,m=this.mesh(root,'cone',this.bright,[Math.cos(a)*.6,0,Math.sin(a)*.6],[.22,.8,.22]);m.rotation.z=Math.PI/2;}}
    else{this.mesh(root,'cone',mat,[0,0,0],[.6,wood?3:2.8,.6]);for(let i=0;i<5;i++){const a=i*2.399,m=this.mesh(root,wood?'leaf':'cone',wood?this.leaf:this.ice,[Math.cos(a)*.4,-.4+i*.2,Math.sin(a)*.4],[.35,.8,.22]);m.rotation.z=.7;}}
    this.shots.set(shot,root);return root;
  }
  visuals(shots,actors,camera,quality=1,reducedMotion=false){
    this.wood.visuals(actors,reducedMotion,camera,quality);
    const arenaSnow=this.snow.filter(s=>!s.region),snow=Math.max(0,...arenaSnow.map(s=>clamp(s.amount/s.spell.snowTime))),snowing=arenaSnow.length>0,boosted=this.blizzards.length>0;
    this.snowfall.update({snowing,amount:snow,time:this.time,fallTime:this.snowfallTime,boosted,quality,reducedMotion,camera});
    for(const f of this.fogs){
      const actor=actors.find(a=>a.owner===f.owner);
      if(f.decoy)f.iceTint.opacity=.86*ease(f.fighter.invulnerableTime/.25);
      if(!f.region&&actor)this.iceSupport.updateMist(f,actor,camera,this.time,reducedMotion,this.floor);
    }
    for(const e of this.iceWalls)this.iceSupport.updateWall(e,this.time,reducedMotion);
    this.haze.visible=false;
    for(const b of this.balls){b.root.position.fromArray(b.p);b.spin.scale.setScalar(b.phase==='gathering'?.04+.96*Math.pow(clamp(b.age/b.gatherTime),.72):1);if(b.phase==='gathering')for(const c of b.chunks){const t=clamp((b.age-c.delay)/(b.gatherTime-c.delay)),pull=t*t*t,v=add(c.origin,mul(sub(b.p,c.origin),pull));v[1]+=Math.sin(t*Math.PI)*(.7+Math.hypot(c.origin[0]-b.p[0],c.origin[2]-b.p[2])*.15);c.m.position.fromArray(v);c.m.scale.setScalar((.15+.4*Math.sin(t*Math.PI))*(1-.7*t));c.m.visible=t<1&&length(sub(v,camera?camera.position.toArray():actors[0].pos))>3.2;c.m.rotation.x=reducedMotion?0:b.age*3;}}
    const dummy=this.iceSupport.dummy;
    for(const burst of this.snowBursts){burst.material.opacity=clamp(burst.life/.6);for(let i=0;i<burst.fragments.length;i++){const c=burst.fragments[i],v=add(c.origin,mul(c.v,burst.age));v[1]-=4*burst.age*burst.age;dummy.position.fromArray(v);dummy.rotation.set(reducedMotion?0:burst.age*2,i,burst.age);dummy.scale.setScalar(c.scale*(.4+.6*clamp(burst.life)));dummy.updateMatrix();burst.chunks.setMatrixAt(i,dummy.matrix);}burst.chunks.instanceMatrix.needsUpdate=true;}
    for(const b of this.bindings){const a=actors.find(a=>a.owner===b.owner);if(a)b.root.position.set(a.pos[0],this.floor(a.pos[0],a.pos[2]),a.pos[2]);}
    for(const [shot,root] of this.shots)if(!shots.includes(shot)){this.iceSupport.dispose(root);this.shots.delete(shot);}
    for(const shot of shots.filter(s=>s.element==='wood'||s.element==='ice')){const root=this.shots.get(shot)||this.shotModel(shot);if(shot.style==='icebind'){this.iceSupport.updateBind(root,shot,this.time,reducedMotion);continue;}root.visible=shot.phase!=='blooming';root.position.fromArray(shot.p);root.scale.setScalar(shot.size);root.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...unit(shot.v)));if(shot.style==='bambooleaf'&&!reducedMotion)root.rotateY(shot.age*9);}
  }
  status(owner){
    const t=this.tree(owner),s=this.weather(owner),fog=this.fogs.find(f=>f.owner===owner),nut=this.wood.walnuts.find(w=>w.owner===owner),boost=this.blizzard(owner),slow=this.slowAt(owner);
    return [t?`Vườn ${Math.round(this.growth(owner)*100)}% · Mộc ×${this.multiplier(owner).toFixed(2)}${this.wood.ready(owner)?'':' · hạt đang nảy mầm'}`:'',nut?nut.added?`Óc chó ${Math.ceil(nut.wall.hp)} · ${nut.wall.life.toFixed(1)}s`:'Óc chó đang rơi và hóa lớn':'',this.wood.poisoned(owner)?'Trúng độc · Hồi máu −50%':'',s?`Tuyết ${Math.min(s.spell.snowTime,s.amount).toFixed(1)}/${s.spell.snowTime} tuyết${this.snowReady(owner)?' · Z X: Tuyết táng':''}`:'',boost?`Bão Tuyết ×${boost.multiplier} · ${boost.life.toFixed(1)}s`:'',slow<1?`Chậm ${Math.round((1-slow)*1000)/10}%`:'',fog?`Huyễn Sương Vô Ảnh ${fog.life.toFixed(1)}s`:''].filter(Boolean).join(' · ');
  }
  state(){return {
    wood:this.wood.state(),trees:this.trees.map(t=>({owner:t.owner,age:t.age,growth:this.growth(t.owner),multiplier:this.multiplier(t.owner),position:[...t.p]})),
    snow:this.snow.map(s=>({owner:s.owner,age:s.age,amount:s.amount,remaining:Math.max(0,s.spell.snowTime-s.amount),ready:this.snowReady(s.owner),consumed:false,density:clamp(s.amount/s.spell.snowTime),rate:this.snowRate(s.owner)})),
    blizzards:this.blizzards.map(b=>({...b})),snowMovement:{player:this.slowAt('player'),enemy:this.slowAt('enemy')},
    snowVisual:{flakes:this.environment.visible?this.flakes.geometry.drawRange.count:0,boosted:this.blizzards.length>0,fallSpeed:this.blizzards.length?1.8:1,wind:this.blizzards.length?1.1:0,groundOpacity:this.cover.material.opacity,drifts:this.environment.visible?this.drifts.filter(d=>d.m.visible).length:0,...this.snowfall.state()},
    snowBursts:this.snowBursts.map(b=>({owner:b.owner,age:b.age,life:b.life,position:b.root.position.toArray(),fragments:b.fragments.length})),iceWalls:[],
    iceGather:[...this.shots].filter(([s])=>s.style==='icebind'&&s.phase==='blooming').map(([s,r])=>({owner:s.owner,progress:clamp(s.releaseAge/s.releaseAt),flakes:r.userData.bind.flakes.count,crystalScale:r.userData.bind.core.scale.x})),
    fogs:this.fogs.map(f=>({owner:f.owner,life:f.life,position:f.decoy?[...f.hitPosition]:null,substitutions:f.substitutions,decoyDamage:f.decoyDamage||0,coverPosition:f.cover?.position.toArray()||[...f.region.center],insideView:f.owner==='player',decoyVisible:!!f.decoy,cloudCount:f.clouds?.count||f.region.root.children.length,field:f.region?{center:[...f.region.center],radius:f.region.radius}:{...f.bounds,height:f.height}})),
    balls:this.balls.map(b=>({owner:b.owner,targetId:b.targetId,phase:b.phase,position:[...b.p],direction:[...b.axis],travel:b.travel,range:b.range,age:b.age,gatherTime:b.gatherTime,gatherProgress:clamp(b.age/b.gatherTime),gatherChunks:b.phase==='gathering'?b.chunks.filter(c=>c.m.visible).length:0,radius:b.spell.radius,damage:b.damage,snowCost:b.spell.snowCost})),
    bindings:this.bindings.map(b=>b.owner),hidden:{player:this.hidden('player'),enemy:this.hidden('enemy')},snowVisible:this.environment.visible
  };}
  resetForPhase(walls=[]){
    // Once-per-match preparations belong to the whole encounter, not one HP bar.
    const gardens=this.wood.gardens.filter(g=>g.owner==='player'),snow=this.snow.filter(s=>s.owner==='player'),blizzards=this.blizzards.filter(b=>b.owner==='player'),time=this.time,serial=this.wood.serial,snowfallTime=this.snowfallTime,snowWindTime=this.snowWindTime;
    for(const g of gardens)this.wood.gardens.splice(this.wood.gardens.indexOf(g),1);
    this.reset(walls);this.wood.gardens.push(...gardens);this.snow.push(...snow);this.blizzards.push(...blizzards);this.time=time;this.wood.serial=serial;this.snowfallTime=snowfallTime;this.snowWindTime=snowWindTime;
  }
  reset(walls=[]){this.wood.reset(walls);for(const e of [...this.iceWalls])this.removeIceWall(e,walls);for(const f of [...this.fogs])this.removeFog(f);for(const list of [this.balls,this.bindings]){for(const e of list){this.iceSupport.dispose(e.root);e.gather?.removeFromParent();e.material?.dispose();if(e.fighter){e.fighter.iceControlTime=0;e.fighter.snowBuried=false;}}list.length=0;}for(const map of [this.shots,this.shields]){for(const root of map.values())this.iceSupport.dispose(root);map.clear();}for(const b of this.snowBursts){b.root.removeFromParent();b.material.dispose();}this.snowBursts=[];this.blizzards=[];this.snow=[];this.time=0;this.snowfallTime=0;this.snowWindTime=0;this.snowfall.reset();this.environment.visible=this.haze.visible=false;if(this.avatars.enemy)this.avatars.enemy.visible=true;}
}
