import {arc} from './guardian-links.js';
import * as T from 'three';
import {createFireballVisual,poseOrbitDragon} from './fire-orbit-visuals.js';
import {poseWindWard} from './wind-ward-visual.js';

const TAU=Math.PI*2;
const rangeXZ=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const delta=(a,b)=>a.map((v,i)=>v-b[i]);
const flatUnit=v=>{const length=Math.hypot(v[0],v[2])||1;return [v[0]/length,0,v[2]/length];};
const polar=(p,r,a,y=0)=>[p[0]+Math.sin(a)*r,p[1]+y,p[2]+Math.cos(a)*r];
export const BIRD_WINDUP=.4, BIRD_SPEED=16, BOAT_DURATION=5, BOAT_SPEED=10;
const schedules={'fire-volley':4,'fire-lance':1.2,'water-lance':.5,'water-volley':BOAT_DURATION,'lightning-volley':BIRD_WINDUP+2,'lightning-thunder':6,'wind-barrier':5,'wood-barrier':8};


export function createReworkedSpells(scene,{arena=()=>null,wind,models,actors,ground,canReach,hit,fireOrb,releaseDragon,swordWave,strike,heading,splash=()=>{},launchBoat,flightInput=()=>null,moveBird=()=>{},transform=()=>{},flightPoint=(owner,p)=>p,arenaRange=base=>base}){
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
        const water=mesh(root,volumeGeometry,color,.23);water.scale.set(2.2,.13,2.2);
        const orb=models.waterOrb();orb.scale.setScalar(.6);root.add(orb);
        for(let i=0;i<8;i++)mesh(root,volumeGeometry,i%2?'#69d6ff':'#d8faff',.78-i*.07);
        break;
      }
      case 'water-volley':{
        const boat=models.boat();
        boat.scale.setScalar(.72);
        root.add(boat);
        const ripple=ring(root,'#92efff',1.4);
        ripple.scale.y=1.95;
        break;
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
    if(effect.spell.id==='lightning-volley'){
      effect.fighter.birdCasting=false;
      effect.fighter.lightningBird=false;
      delete effect.fighter.birdPosition;
    }
    effect.root.removeFromParent();
    if(!reusable.has(effect.spell.id))reusable.set(effect.spell.id,[]);
    reusable.get(effect.spell.id).push(effect.root);
  }
  function create(spell,actor,point,dir){
    const id=spell.id;
    if(id==='wind-orb'){edges.set(actor.fighter,{remaining:3,spell});return true;}
    if(!(id in schedules))return null;
    if(id==='lightning-volley')releaseBoat(actor.fighter);
    const previous=effectFor(id,actor.fighter);if(previous)remove(previous);
    if(id==='wood-barrier')spell={...spell,duration:8};
    const effect={spell,actorId:actor.id,owner:actor.owner,fighter:actor.fighter,root:visual(id,spell.color),age:0,ticks:0,
      lifetime:schedules[id],origin:[...actor.pos],point:[...point()],dir:[...dir],
      hit:new Set(),nextOrb:.25,launched:0};
    if(id==='water-lance'){
      effect.point[1]=ground(effect.point[0],effect.point[2])+.05;
      const distance=rangeXZ(actor.pos,effect.point);
      effect.flight=Math.min(.95,Math.max(.25,distance/40));
      effect.arc=Math.min(6,distance*.21);
      effect.lifetime=effect.flight+(spell.lake?3:.5);
    }
    if(id==='lightning-volley'){
      effect.dir=flatUnit(dir);
      if(!effect.dir[0]&&!effect.dir[2])effect.dir=actor.owner==='player'?[0,0,-1]:[0,0,1];
      effect.facing=effect.dir;
      actor.fighter.birdCasting=true;
    }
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
  function releaseBoat(fighter){
    const ride=effectFor('water-volley',fighter);
    if(!ride)return false;
    const actor=actorFor(ride.actorId,fighter);
    remove(ride);
    if(!actor)return false;
    launchBoat(ride.spell,actor,heading(actor));
    return true;
  }
  function followBird(camera,fighter){
    const flight=effectFor('lightning-volley',fighter);
    if(!flight)return;
    // Keep the control axes stable even when crossing the locked target.
    const {dir,root}=flight;
    const distance=3.8/Math.min(1,camera.aspect),p=root.position;
    const lift=2.1+(distance-2.1)*T.MathUtils.smoothstep(flight.age,BIRD_WINDUP,BIRD_WINDUP+.23);
    camera.position.set(p.x-dir[0]*distance,p.y+lift,p.z-dir[2]*distance);
    const lead=T.MathUtils.smoothstep(flight.age,BIRD_WINDUP,BIRD_WINDUP+.23)*2.3;
    camera.lookAt(p.x+dir[0]*lead,p.y,p.z+dir[2]*lead);
  }
  function fly(effect,actor,oldAge){
    const fighter=effect.fighter;
    if(oldAge<.29&&effect.age>=.29)transform(actor);
    if(effect.age+1e-8<BIRD_WINDUP)return;
    if(!fighter.lightningBird){
      fighter.birdCasting=false;
      fighter.lightningBird=true;
      fighter.birdPosition=[...actor.pos];
    }
    const from=fighter.birdPosition,dt=Math.max(0,effect.age-Math.max(oldAge,BIRD_WINDUP));
    // Commit to the pass near contact, otherwise the AI reverses every frame
    // as soon as it crosses the player. Human steering stays independent.
    let input;
    if(effect.owner==='player')input=flightInput(effect.dir);
    else{
      if(!effect.committed&&opponents(effect).some(t=>t.id==='player'&&rangeXZ(from,t.pos)<2.3))effect.committed=true;
      input=effect.committed?effect.facing:flatUnit(heading(actor));
    }
    const goal=[...from];
    if(input){
      effect.facing=flatUnit(input);
      goal[0]+=input[0]*dt*BIRD_SPEED;
      goal[2]+=input[2]*dt*BIRD_SPEED;
    }
    const to=flightPoint(effect.owner,goal);
    fighter.birdPosition=to;
    moveBird(actor,to);
    for(const victim of opponents(effect)){
      if(effect.hit.has(victim.fighter)||Math.abs(victim.pos[1]-to[1])>2.4||
        !nearSegment(victim.pos,from,to,1.5))continue;
      effect.hit.add(victim.fighter);
      hit(effect,victim,effect.spell.damage);
    }
  }
  function updateVisual(effect,actor){
    const {spell,root,age,point}=effect,id=spell.id;
    if(id==='water-lance'){
      const [rim,pool,orb]=root.children,t=Math.min(1,age/effect.flight);
      root.position.fromArray(point);
      orb.visible=t<1;
      rim.visible=pool.visible=!orb.visible;
      const offset=delta(effect.origin,point);
      // Sample the same parabola for the ball and the trailing droplets.
      for(let i=2;i<root.children.length;i++){
        const part=root.children[i],u=t-(i-2)*.024;
        part.visible=t<1&&u>=0;
        if(!part.visible)continue;
        part.position.fromArray(offset).multiplyScalar(1-u);
        part.position.y+=4*effect.arc*u*(1-u);
        if(i>2){
          part.scale.setScalar(.045+.012*(10-i));
          part.position.x+=.15*Math.sin(i*2);
        }
      }
      if(orb.visible){
        orb.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(...delta(point,effect.origin)).add(new T.Vector3(0,4*effect.arc*(1-2*t),0)).normalize());
        orb.rotateZ(age*7);
      }else{
        const growth=Math.min(1,(age-effect.flight)/.5);
        const radius=spell.lake ? .6+2.9*growth : 2.2;
        rim.scale.setScalar(radius/2.2);
        pool.scale.set(radius,spell.lake?radius:.13+growth*.55,radius);
      }
      return;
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
      const angle=Math.atan2(effect.dir[0],effect.dir[2])+Math.PI+age*TAU/effect.lifetime;
      root.position.fromArray(polar(actor.pos,4,angle,.42+Math.sin(angle)*.17));
      root.rotation.set(0,angle-Math.PI/2,.065+Math.sin(angle)*.035);
      poseOrbitDragon(root.children[0],age,effect.lifetime);return;
    }
    root.position.set(actor.pos[0],ground(actor.pos[0],actor.pos[2]),actor.pos[2]);
    if(id==='lightning-volley'){
      const p=actor.fighter.birdPosition||actor.pos;
      root.position.fromArray(p);
      root.children[0].visible=!!actor.fighter.lightningBird;
      root.rotation.set(0,Math.atan2(effect.facing[0],effect.facing[2]),0);
      if(!actor.fighter.lightningBird)return;
      root.position.y+=.12*Math.sin((age-BIRD_WINDUP)*9);
      root.children[0].userData.wings.forEach((wing,i)=>{wing.rotation.z=(i===0?-1:1)*Math.sin(age*19)*.46;});
    }
    if(id==='water-volley'){
      const d=heading(actor),[boat,ripple]=root.children;
      root.rotation.y=Math.atan2(d[0],d[2]);
      const rise=T.MathUtils.smoothstep(age,0,.28);
      // Seat the caster on the aft deck, behind both sails.
      boat.position.set(0,-1.1+1.72*rise+(effect.crest>age?Math.sin((effect.crest-age)*Math.PI/1.2):0),1.36);
      ripple.position.set(0,.06,1.36);
      ripple.material.opacity=.34+.17*Math.sin(age*8);
      boat.userData.wake.userData.ribbonMaterial.uniforms.uTime.value=age;
    }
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
  function lightningPulse(effect){
    const marked=opponents(effect).filter(a=>a.fighter.magneticActive)
      .sort((a,b)=>rangeXZ(a.pos,effect.point)-rangeXZ(b.pos,effect.point))[0];
    const point=marked?.pos||effect.point,y=ground(point[0],point[2]);
    effect.cloudPoint=point;
    effect.root.position.set(point[0],y+6.7,point[2]);
    const gust=wind?.contact(effect.owner,effect.root.position.toArray(),point,.1);
    if(gust)wind.deflect(gust);
    const vertices=Array.from({length:10},(_,i)=>new T.Vector3(
      i&&i<9?Math.sin(i*4.1)*.28:0,6.7*(1-i/9),i&&i<9?Math.cos(i*3.7)*.27:0));
    const path=new T.CurvePath();
    for(let i=1;i<vertices.length;i++)path.add(new T.LineCurve3(vertices[i-1],vertices[i]));
    const flash=new T.Mesh(new T.TubeGeometry(path,27,.10,5,false),
      new T.MeshBasicMaterial({color:'#e9dbff',transparent:true,depthWrite:false,toneMapped:false}));
    flash.name='thunder-strike-bolt';flash.position.set(point[0],y,point[2]);
    scene.add(flash);bolts.push({flash,life:.22});
    if(gust){
      flash.position.y=gust.point[1];
      return;
    }
    strike([point[0],y,point[2]]);
    const victims=marked?[marked]:radiusTargets(effect,[point[0],y+1.25,point[2]],effect.spell.blastRadius);
    for(const victim of victims)hit(effect,victim,effect.spell.damage);
    if(effect.owner==='player')arc(arena(),point,victims.some(v=>v.id==='primary'));

  }
  function clearBolt(bolt){
    bolt.flash.removeFromParent();bolt.flash.geometry.dispose();bolt.flash.material.dispose();
    bolts.splice(bolts.indexOf(bolt),1);
  }
  function repelWaterOrb(effect,oldAge){
    const {point,origin,flight,arc,age}=effect;
    const at=time=>{
      const t=Math.min(1,time/flight);
      return origin.map((x,i)=>x+(point[i]-x)*t+(i===1?4*arc*t*(1-t):0));
    };
    const gust=wind.contact(effect.owner,at(oldAge),at(age),.36,effect);
    if(!gust)return;
    wind.deflect(gust,effect);
    effect.owner=gust.s.owner;
    effect.origin=gust.point;
    effect.point=[origin[0],ground(origin[0],origin[2])+.05,origin[2]];
    const elapsed=oldAge+(Math.min(age,flight)-oldAge)*gust.t;
    effect.age=age-elapsed;
    effect.flight=Math.max(.1,elapsed);
    effect.arc=arc*(elapsed/flight)**2;
    effect.lifetime=effect.flight+schedules['water-lance'];
  }
  function advance(dt){
    for(const bolt of [...bolts]){bolt.life-=dt;if(bolt.life<=0)clearBolt(bolt);else bolt.flash.material.opacity=bolt.life/.22;}
    for(const effect of [...active]){
      const actor=actorFor(effect.actorId,effect.fighter);if(!actor){remove(effect);continue;}
      const id=effect.spell.id,oldAge=effect.age;
      effect.age=Math.min(effect.lifetime,effect.age+dt);
      if(id==='lightning-volley')fly(effect,actor,oldAge);
      if(id==='water-lance'&&oldAge<effect.flight){
        if(wind?.spirits.length)repelWaterOrb(effect,oldAge);
        const lake=effect.spell.lake&&arena();
        if(lake?.id==='water'&&lake.memory.altitude>=-2.8&&effect.age<effect.flight){
          const u=effect.age/effect.flight,at=effect.origin.map((x,i)=>x+(effect.point[i]-x)*u);
          at[1]+=4*effect.arc*u*(1-u);
          if(lake.distance(at,lake.body)<=1.35&&Math.abs(at[1]-lake.bridge.enemyPos()[1])<1.8){
            effect.point=[at[0],ground(at[0],at[2])+.05,at[2]];
            effect.flight=effect.age;effect.lifetime=effect.flight+3;
          }
        }
        if(effect.age>=effect.flight)splash(effect.point);
      }
      updateVisual(effect,actor);
      if(id==='water-lance'&&effect.spell.lake&&!effect.captured&&effect.age>=effect.flight+.5){
        const c=arena();
        if(c?.id==='water'&&c.distance(c.body,effect.point)<=3.5&&c.memory.altitude<3.5){
          effect.captured=true;effect.lifetime=effect.age+2;
          c.interrupt();c.memory.trappedUntil=c.clock+2;
          c.bridge.hit('water',15,{style:'prison',controlDuration:2});
          c.flash(effect.point,3.5);
        }
      }
      if(id==='fire-volley'&&effect.launched<3&&effect.age>=effect.nextOrb){
        const victim=radiusTargets(effect,actor.pos,arenaRange(12))[0];
        if(victim){
          const orb=effect.root.children[effect.launched++];
          fireOrb(effect,orb.getWorldPosition(new T.Vector3()).toArray(),victim);
          orb.visible=false;effect.nextOrb=effect.age+.17;
        }
      }else if(id==='lightning-thunder'){
        const ticks=Math.floor(effect.age+1e-6);
        while(effect.ticks<ticks){effect.ticks++;lightningPulse(effect);}
      }
      if(effect.age+1e-7<effect.lifetime&&!(id==='fire-volley'&&effect.launched===3)&&!(id==='wood-barrier'&&actor.fighter.shield<=0))continue;
      if(id==='water-lance'&&!effect.spell.lake){
        const p=effect.root.position.toArray();p[1]+=1.25;
        const victim=radiusTargets(effect,p,2.2)[0];if(victim)hit(effect,victim,effect.spell.damage);
      }
      if(id==='water-volley'){releaseBoat(effect.fighter);continue;}
      if(id==='fire-lance')releaseDragon(effect,actor,heading(actor));
      if(id==='wind-barrier')swordWave(effect.spell,actor,heading(actor),2.15);
      remove(effect);
    }
    if(edges.size){
      const living=new Set(actors().map(a=>a.fighter));
      for(const fighter of edges.keys())if(!living.has(fighter)||fighter.hp<=0)edges.delete(fighter);
    }
  }
  return {create,advance,followBird,get active(){return active;},get swordRange(){return arenaRange(18);},
    releaseBoat,
    boatTime(fighter){
      const ride=effectFor('water-volley',fighter);
      return ride?ride.lifetime-ride.age:0;
    },
    deckHeight(fighter){
      const ride=effectFor('water-volley',fighter);
      return ride ? .98*T.MathUtils.smoothstep(ride.age,0,.28) : 0;
    },
    flightDirection:fighter=>effectFor('lightning-volley',fighter)?.dir,
    bird:fighter=>!!fighter.lightningBird,
    speed:(fighter,base)=>fighter.birdCasting?0:fighter.lightningBird?BIRD_SPEED:effectFor('water-volley',fighter)?BOAT_SPEED:base,
    charges:fighter=>edges.get(fighter)?.remaining||0,
    useSword(fighter,actor,direction){
      const edge=edges.get(fighter);if(!edge)return false;
      if(--edge.remaining===0)edges.delete(fighter);
      swordWave(edge.spell,actor,direction,edge.remaining===0?1.1:.55);return true;
    },
    reset(){for(const effect of [...active])remove(effect);for(const bolt of [...bolts])clearBolt(bolt);edges.clear();},
    state:()=>active.map(a=>({id:a.spell.id,actorId:a.actorId,age:a.age,ticks:a.ticks,launched:a.launched,point:a.root.position.toArray()}))
  };
}
