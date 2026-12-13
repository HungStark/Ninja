import * as T from 'three';
import {createFireballVisual,poseOrbitDragon} from './fire-orbit-visuals.js';
import {poseWindWard} from './wind-ward-visual.js';

const TAU=Math.PI*2;
const rangeXZ=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const delta=(a,b)=>a.map((v,i)=>v-b[i]);
const flatUnit=v=>{const length=Math.hypot(v[0],v[2])||1;return [v[0]/length,0,v[2]/length];};
const polar=(p,r,a,y=0)=>[p[0]+Math.sin(a)*r,p[1]+y,p[2]+Math.cos(a)*r];
const schedules={'fire-volley':4,'fire-lance':2.4,'water-lance':.5,'lightning-volley':2,'lightning-thunder':6,'wind-barrier':5,'wood-barrier':8};


export function createReworkedSpells(scene,{models,actors,ground,canReach,hit,fireOrb,releaseBoat,swordWave,strike,heading,arenaRange=base=>base}){
  const active=[],edges=new Map(),reusable=new Map();
  const bolts=[];
  const ringGeometry=new T.TorusGeometry(1,.045,5,32);
  const volumeGeometry=new T.SphereGeometry(1,12,8);
  const actorFor=(id,fighter)=>actors().find(a=>a.id===id&&a.fighter===fighter&&a.fighter.hp>0);
  const effectFor=(id,fighter)=>active.find(effect=>effect.spell.id===id&&effect.fighter===fighter);
  function mesh(root,geometry,color,opacity){
    const material=new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false});
    const object=new T.Mesh(geometry,material);root.add(object);return object;
  }
  function ring(root,color,radius,y=.06){
    const object=mesh(root,ringGeometry,color,.57);
    object.rotation.x=Math.PI/2;object.position.y=y;object.scale.setScalar(radius);return object;
  }
  function visual(id,color){
    const cached=reusable.get(id)?.pop();
    if(cached){
      cached.rotation.set(0,0,0);
      for(const child of cached.children)child.visible=true;
      scene.add(cached);return cached;
    }
    const root=new T.Group();root.name='reworked-'+id;
    switch(id){
      case 'fire-volley':
        for(let i=0;i<3;i++)root.add(createFireballVisual(true));
        break;
      case 'fire-lance':root.add(models.dragon());break;
      case 'water-lance':{
        ring(root,color,2.2);
        const water=mesh(root,volumeGeometry,color,.23);water.scale.set(2.2,.13,2.2);break;
      }
      case 'water-volley':{
        const boat=models.boat();boat.scale.setScalar(.48);root.add(boat);break;
      }
      case 'lightning-volley':{
        const bird=models.bird();bird.scale.setScalar(.62);root.add(bird);break;
      }
      case 'lightning-thunder':{
        for(let i=0;i<5;i++){
          const cloud=mesh(root,volumeGeometry,i%2?'#4a466c':'#5f547e',.78);
          cloud.position.set(Math.sin(i*2.4)*1.45,Math.cos(i*2.9)*.22,Math.cos(i*2.4)*1.15);cloud.scale.set(1.65,.62,1.34);
        }break;
      }
      case 'wind-barrier':
        root.add(models.windWard());
        break;
      case 'wood-barrier':{
        const shell=mesh(root,volumeGeometry,'#d5945d',.28);
        shell.scale.set(.92,1.46,.82);shell.position.y=1.17;
        const rim=ring(root,'#ffc788',.8,1.15);rim.scale.x=1.12;break;
      }
    }
    scene.add(root);return root;
  }
  function remove(effect){
    const index=active.indexOf(effect);if(index<0)return;
    active.splice(index,1);
    if(effect.spell.id==='wind-barrier')effect.fighter.windWard=false;
    if(effect.spell.id==='lightning-volley')effect.fighter.lightningBird=false;
    effect.root.removeFromParent();
    if(!reusable.has(effect.spell.id))reusable.set(effect.spell.id,[]);
    reusable.get(effect.spell.id).push(effect.root);
  }
  function create(spell,actor,point,dir){
    const id=spell.id;
    if(id==='wind-orb'){edges.set(actor.fighter,{remaining:3,spell});return true;}
    if(!(id in schedules)&&id!=='water-volley')return null;
    if(id==='water-volley'||id==='lightning-volley')
      for(const motion of [...active])if(motion.fighter===actor.fighter&&['water-volley','lightning-volley'].includes(motion.spell.id))remove(motion);
    const previous=effectFor(id,actor.fighter);if(previous)remove(previous);
    if(id==='wood-barrier')spell={...spell,duration:8};
    const effect={spell,actorId:actor.id,owner:actor.owner,fighter:actor.fighter,root:visual(id,spell.color),age:0,ticks:0,
      lifetime:schedules[id]??(actor.owner==='player'?Infinity:1.65),origin:[...actor.pos],point:[...point()],dir,
      hit:new Set(),nextOrb:.25,launched:0};
    if(id==='lightning-volley')actor.fighter.lightningBird=true;
    if(id==='wind-barrier')actor.fighter.windWard=true;
    if(id==='wood-barrier')actor.fighter.defend(spell);
    active.push(effect);
    updateVisual(effect,actor);
    return true;
  }
  const opponents=effect=>actors().filter(actor=>actor.owner!==effect.owner&&actor.fighter.hp>0);
  function radiusTargets(effect,point,radius,height=3.2){
    return opponents(effect).filter(a=>rangeXZ(a.pos,point)<=radius&&Math.abs(a.pos[1]-point[1])<=height&&canReach(point,a.pos))
      .sort((a,b)=>rangeXZ(a.pos,point)-rangeXZ(b.pos,point));
  }
  function ride(fighter,direction){
    const effect=effectFor('water-volley',fighter);if(!effect)return false;
    const actor=actorFor(effect.actorId,fighter);remove(effect);
    if(!actor)return false;
    const forward=[direction,heading(actor),effect.dir,[0,0,-1]].find(v=>v&&Math.hypot(v[0],v[2])>.001);
    releaseBoat(effect,actor,flatUnit(forward));return true;
  }
  function updateVisual(effect,actor){
    const {spell,root,age,point}=effect,id=spell.id;
    if(id==='water-lance'){
      root.position.set(point[0],ground(point[0],point[2])+.05,point[2]);
      root.children[1].scale.y=.13+Math.min(1,age/.5)*.55;return;
    }
    if(id==='lightning-thunder'){
      const cloudPoint=effect.cloudPoint||point;
      root.position.set(cloudPoint[0],ground(cloudPoint[0],cloudPoint[2])+6.7,cloudPoint[2]);return;
    }
    if(id==='fire-volley'){
      root.position.fromArray(actor.pos);
      root.children.forEach((orb,i)=>{
        const angle=age*4+i*TAU/3;
        orb.position.fromArray(polar([0,0,0],1.4,angle,.2+Math.sin(angle)*.06));
        orb.rotation.y=angle;
      });
      return;
    }
    if(id==='fire-lance'){
      const angle=age*TAU*2/effect.lifetime;
      root.position.fromArray(polar(actor.pos,4,angle,.42+Math.sin(angle)*.17));
      root.rotation.set(0,angle-Math.PI/2,.065+Math.sin(angle)*.035);
      poseOrbitDragon(root.children[0],age,effect.lifetime);return;
    }
    root.position.set(actor.pos[0],ground(actor.pos[0],actor.pos[2]),actor.pos[2]);
    if(id==='lightning-volley'){
      root.position.y=actor.pos[1]-.72+Math.sin(age*12)*.13;
      root.rotation.y=Math.atan2(effect.dir[0],effect.dir[2]);
      root.children[0].userData.wings.forEach((wing,i)=>{wing.rotation.z=(i===0?-1:1)*Math.sin(age*19)*.46;});
    }
    if(id==='water-volley'){root.position.y+=.1;root.rotation.y=Math.atan2(effect.dir[0],effect.dir[2]);}
    if(id==='wind-barrier'){
      root.position.y=Math.max(root.position.y,actor.pos[1]-1.72);
      poseWindWard(root.children[0],age,effect.lifetime);
    }
  }
  const nearSegment=(point,from,to,radius)=>{
    const dx=to[0]-from[0],dz=to[2]-from[2];
    const t=Math.max(0,Math.min(1,((point[0]-from[0])*dx+(point[2]-from[2])*dz)/(dx*dx+dz*dz||1)));
    return Math.hypot(point[0]-from[0]-t*dx,point[2]-from[2]-t*dz)<=radius;
  };
  function orbit(effect,actor,oldAge){
    const budget=TAU*2/effect.lifetime;
    const start=polar(effect.origin,4,oldAge*budget,.1),end=polar(actor.pos,4,effect.age*budget,.1);
    const lap=Math.min(1,Math.floor(effect.age/(effect.lifetime/2)));
    for(const victim of opponents(effect)){
      const key=lap+':'+victim.id;
      if(effect.hit.has(key)||Math.abs(victim.pos[1]-end[1])>2.5||
        !nearSegment(victim.pos,start,end,1.2)||!canReach(actor.pos,victim.pos))continue;
      effect.hit.add(key);hit(effect,victim,effect.spell.damage/2);
    }
  }
  function lightningPulse(effect){
    const marked=opponents(effect).filter(a=>a.fighter.magneticActive)
      .sort((a,b)=>rangeXZ(a.pos,effect.point)-rangeXZ(b.pos,effect.point))[0];
    const point=marked?.pos||effect.point,y=ground(point[0],point[2]);
    effect.cloudPoint=point;
    effect.root.position.set(point[0],y+6.7,point[2]);
    const vertices=Array.from({length:10},(_,i)=>new T.Vector3(
      i&&i<9?Math.sin(i*4.1)*.28:0,6.7*(1-i/9),i&&i<9?Math.cos(i*3.7)*.27:0));
    const path=new T.CurvePath();
    for(let i=1;i<vertices.length;i++)path.add(new T.LineCurve3(vertices[i-1],vertices[i]));
    const flash=new T.Mesh(new T.TubeGeometry(path,27,.10,5,false),
      new T.MeshBasicMaterial({color:'#e9dbff',transparent:true,depthWrite:false,toneMapped:false}));
    flash.name='thunder-strike-bolt';flash.position.set(point[0],y,point[2]);
    scene.add(flash);bolts.push({flash,life:.22});strike([point[0],y,point[2]]);
    if(marked)hit(effect,marked,effect.spell.damage);
    else{
      for(const victim of radiusTargets(effect,[point[0],y+1.25,point[2]],effect.spell.blastRadius))hit(effect,victim,effect.spell.damage);
    }
  }
  function clearBolt(bolt){
    bolt.flash.removeFromParent();bolt.flash.geometry.dispose();bolt.flash.material.dispose();
    bolts.splice(bolts.indexOf(bolt),1);
  }
  function advance(dt){
    for(const bolt of [...bolts]){bolt.life-=dt;if(bolt.life<=0)clearBolt(bolt);else bolt.flash.material.opacity=bolt.life/.22;}
    for(const effect of [...active]){
      const actor=actorFor(effect.actorId,effect.fighter);if(!actor){remove(effect);continue;}
      const id=effect.spell.id,oldAge=effect.age;
      effect.age=Math.min(effect.lifetime,effect.age+dt);
      if(id==='water-volley'||id==='lightning-volley'){
        if(rangeXZ(actor.pos,effect.origin)>.001)effect.dir=flatUnit(delta(actor.pos,effect.origin));
      }
      updateVisual(effect,actor);
      if(id==='fire-volley'&&effect.launched<3&&effect.age>=effect.nextOrb){
        const victim=radiusTargets(effect,actor.pos,arenaRange(12))[0];
        if(victim){
          const orb=effect.root.children[effect.launched++];
          fireOrb(effect,orb.getWorldPosition(new T.Vector3()).toArray(),victim);
          orb.visible=false;effect.nextOrb=effect.age+.17;
        }
      }else if(id==='fire-lance')orbit(effect,actor,oldAge);
      else if(id==='lightning-volley'){
        for(const victim of opponents(effect))if(!effect.hit.has(victim.id)&&Math.abs(victim.pos[1]-actor.pos[1])<2.1&&
          nearSegment(victim.pos,effect.origin,actor.pos,1.5)&&canReach(actor.pos,victim.pos)){
          effect.hit.add(victim.id);hit(effect,victim,effect.spell.damage);
        }
      }else if(id==='lightning-thunder'||id==='wind-barrier'){
        const ticks=Math.floor(effect.age+1e-6);
        while(effect.ticks<ticks){
          effect.ticks++;
          if(id==='lightning-thunder')lightningPulse(effect);
          else for(const victim of radiusTargets(effect,actor.pos,2.15))hit(effect,victim,effect.spell.damage);
        }
      }
      effect.origin=[...actor.pos];
      if(effect.age+1e-7<effect.lifetime&&!(id==='fire-volley'&&effect.launched===3)&&!(id==='wood-barrier'&&actor.fighter.shield<=0))continue;
      if(id==='water-lance'){
        const p=effect.root.position.toArray();p[1]+=1.25;
        const victim=radiusTargets(effect,p,2.2)[0];if(victim)hit(effect,victim,effect.spell.damage);
      }
      if(id==='water-volley')ride(effect.fighter,heading(actor));
      else remove(effect);
    }
    if(edges.size){
      const living=new Set(actors().map(a=>a.fighter));
      for(const fighter of edges.keys())if(!living.has(fighter)||fighter.hp<=0)edges.delete(fighter);
    }
  }
  return {create,advance,ride,get swordRange(){return arenaRange(18);},
    mounted:fighter=>!!effectFor('water-volley',fighter),
    bird:fighter=>!!effectFor('lightning-volley',fighter),
    speed:(fighter,base)=>effectFor('water-volley',fighter)||effectFor('lightning-volley',fighter)?10:base,
    charges:fighter=>edges.get(fighter)?.remaining||0,
    useSword(fighter,actor,direction){
      const edge=edges.get(fighter);if(!edge)return false;
      if(--edge.remaining===0)edges.delete(fighter);
      swordWave(edge.spell,actor,direction);return true;
    },
    reset(){for(const effect of [...active])remove(effect);for(const bolt of [...bolts])clearBolt(bolt);edges.clear();},
    state:()=>active.map(a=>({id:a.spell.id,actorId:a.actorId,age:a.age,ticks:a.ticks,launched:a.launched,point:a.root.position.toArray()}))
  };
}
