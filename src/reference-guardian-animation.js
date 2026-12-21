import {swimmingBody} from './guardian-swim.js';
import * as T from 'three';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));

function flowingDragon(meshes){
 const parts=meshes.map(mesh=>({mesh,rest:mesh.geometry.attributes.position.array.slice(),flow:mesh.geometry.attributes.guardianFlow}));
 const x=new Float64Array(32),z=new Float64Array(32),times=new Float64Array(32),delta=Array.from({length:13},()=>new T.Vector3());let count=0,cursor=0,last=-Infinity;
 let wave=0;
 function past(wanted){let newer=(cursor+31)%32;for(let i=1;i<count;i++){const older=(cursor+31-i)%32;if(times[older]<=wanted){const t=clamp((wanted-times[older])/Math.max(.0001,times[newer]-times[older]));return [T.MathUtils.lerp(x[older],x[newer],t),T.MathUtils.lerp(z[older],z[newer],t)];}newer=older;}return [x[newer],z[newer]];}
 return {update(time,speed,position,yaw,scale,reduced,whip=0){
  const px=position?.[0]||0,pz=position?.[2]||0,prev=(cursor+31)%32;
  if(time<last||count&&Math.hypot(px-x[prev],pz-z[prev])>12){count=cursor=0;}const dt=clamp(time-last,0,.1);last=time;
  x[cursor]=px;z[cursor]=pz;times[cursor]=time;cursor=(cursor+1)%32;count=Math.min(32,count+1);
  const moving=clamp(speed/4),frequency=1.1+moving*3.2;wave+=dt*frequency;
  for(let i=0;i<13;i++){
   const t=i/12,[hx,hz]=past(time-(1-t)*.35),dx=hx-px,dz=hz-pz;
   let lx=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/(scale.x||1),lz=(dx*Math.sin(yaw)+dz*Math.cos(yaw))/(scale.z||1);
   const limit=(1-t)*.85,k=Math.min(1,limit/(Math.hypot(lx,lz)||1)),amplitude=(.055+moving*.32)*(1-t*.75)*(reduced?0:1),phase=wave+t*Math.PI*2;
   delta[i].set(lx*k+Math.sin(phase)*amplitude,Math.cos(phase)*amplitude*.22,lz*k+Math.cos(phase*.7)*amplitude*.18);
   if(whip){
    // Uncoil only the lower spine. The fins and scales use the same flow
    // coordinate, so the moving tip stays attached through the sweep.
    const tip=whip*Math.max(0,1-t*1.9)**2;
    delta[i].x-=1.45*tip;
    delta[i].y+=.72*tip;
    delta[i].z-=2.2*tip;
   }
  }
  for(const {mesh,rest,flow} of parts){
   const p=mesh.geometry.attributes.position;
   for(let i=0;i<p.count;i++){
    const ring=flow.getX(i)*12,a=Math.floor(ring),b=Math.min(12,a+1),t=ring-a,k=i*3;
    p.setXYZ(i,rest[k]+T.MathUtils.lerp(delta[a].x,delta[b].x,t),rest[k+1]+T.MathUtils.lerp(delta[a].y,delta[b].y,t),rest[k+2]+T.MathUtils.lerp(delta[a].z,delta[b].z,t));
   }
   p.needsUpdate=true;
  }
  return {headShiftX:delta[12].x,headShiftY:delta[12].y,headShiftZ:delta[12].z,headYaw:(delta[12].x-delta[11].x)*.4,tailLag:.35};
 }};
}

export function createReferenceGuardianAnimation(id,body){
 const rig=body.referenceRig,entries=Object.entries(rig.groups),restY=body.position.y,restZ=body.position.z,restScale=body.scale.clone(),worldScale=new T.Vector3();
 const legs=entries.filter(([name])=>/^(front|back)-(left|right)$/.test(name)).map(([name,g])=>({name,g,knee:rig.groups[name+'-knee'],foot:rig.groups[name+'-foot'],front:name.startsWith('front'),side:name.endsWith('left')?1:-1,base:g.position.clone()}));
 const wings=entries.filter(([name])=>name.startsWith('wing-')),tails=entries.filter(([name])=>name.startsWith('tail-'));
 const extended=id==='water'?swimmingBody(rig):null;
 const dragon=id==='water'?flowingDragon(rig.flowMeshes):null;
 let state={},lastTime=null,gait=0,headPose={},snapshot={},previousHeight=0,landAge=1;
 let turnOver=0,retract=0,shellFold=0,pace=0,flight=0,flow=0,lean=0,charge=0,pulse=0,fold=0,lateral=0,longitudinal=1;
 return {setState(value){state=value||{};},get headPose(){return headPose;},state:()=>({...snapshot,legs:legs.map(j=>({hip:j.g.rotation.x,knee:j.knee?.rotation.x||0})),wings:wings.map(([,g])=>g.rotation.z)}),
  update(time,moving,reducedMotion,velocity){
   const dt=lastTime==null?0:clamp(time-lastTime,0,.1);if(lastTime!=null&&time<lastTime)gait=0;lastTime=time;
   const heavy=id==='earth',targetSpeed=state.aiOwnedMovement?state.moveSpeed||0:moving?Math.max(1.5,Math.abs(velocity||0)):0,a=state.action,p=a?.parameters||{},age=a?.age||0,windup=p.windup||p.warning||.6;
   const damp=(v,target,rate)=>dt===0?target:T.MathUtils.damp(v,target,rate,dt);
   const speed=pace=damp(pace,targetSpeed,heavy?7:12);
   const charging=a?clamp(age/windup)*(age<windup?1:a.role==='defense'?.85:0):0,release=a?.release,timed=!!a&&'release'in a,attackAge=age-(release?.age??(timed?Infinity:windup));
   const repeat=!timed&&['melee','finisher'].includes(a?.role)&&!['wolf-plunge','turtle-collapse'].includes(a?.type),interval=repeat?p.interval||0:0,strike=a&&a.role!=='defense'&&attackAge>=0?Math.exp(-(interval?attackAge%interval:attackAge)*9):0;
   charge=charging>charge?charging:damp(charge,charging,heavy?9:15);
   pulse=damp(pulse,strike,strike>pulse?44:18);
   // A skipped combo beat must not inherit an old sweep on a slow frame.
   if(release?.kind==='sweep'&&attackAge>=0)pulse=Math.min(pulse,Math.exp(-7.5*attackAge));
   const height=state.offset?.y||0,airborne=height>.15;if(previousHeight>.15&&!airborne)landAge=0;else landAge+=dt;previousHeight=height;
   const held=reducedMotion?0:clamp((state.offset?.controlLift||0)/2);
   const struggle=Math.sin(time*(heavy?4.2:7.4))*held;
   const landing=Math.exp(-landAge*12),stride=reducedMotion||airborne?0:clamp(speed/2),yaw=state.offset?.yaw||0,movement=state.moveVelocity||[0,0,speed],n=Math.hypot(movement[0],movement[2])||1;
   const forward=(movement[0]*Math.sin(yaw)+movement[2]*Math.cos(yaw))/n,sideways=(movement[0]*Math.cos(yaw)-movement[2]*Math.sin(yaw))/n;
   flight+=dt*(id==='wind'&&airborne?4.4+Math.min(speed,6)*.52:.74*(3.5+4.5*stride));
   flow+=dt*(1.8+stride*3.2);
   lateral=damp(lateral,sideways,10);longitudinal=damp(longitudinal,forward,10);
   lean=damp(lean,lateral*stride,6);
   fold=damp(fold,airborne?1:0,18);
   gait+=dt*speed*(heavy?.49:.7);
   const type=a?.type,howl=type==='fox-suns'||type==='wolf-incarnate';
   const tuck=heavy&&['turtle-spin','turtle-fortify'].includes(type);
   retract=damp(retract,tuck?1:0,9);
   shellFold=damp(shellFold,heavy&&type==='turtle-spin'?1:0,13);
   turnOver=reducedMotion?Number(!!state.mechanics?.toppled):damp(turnOver,state.mechanics?.toppled?1:0,8);
   for(const leg of legs){
    const phase=gait+(heavy&&!leg.front?.63:0)+(leg.side>0?Math.PI:0)+(leg.front?Math.PI:0),swing=Math.sin(phase),lift=Math.max(0,Math.cos(phase));
    leg.g.rotation.set(-swing*(heavy?.32:.52)*stride*longitudinal-(leg.front?.6:.4)*charge-(leg.front?.85:-.3)*pulse,0,swing*.3*stride*lateral);
    leg.g.position.copy(leg.base);leg.g.position.y+=lift*(heavy?.10:.20)*stride;
    if(leg.knee)leg.knee.rotation.x=lift*.75*stride+charge*.9+landing*.7;
    if(leg.foot)leg.foot.rotation.x=-(leg.knee?.rotation.x||0)*.35;
    if(fold>.001){leg.g.rotation.x=T.MathUtils.lerp(leg.g.rotation.x,leg.front?-.8:.65,fold);if(leg.knee)leg.knee.rotation.x=T.MathUtils.lerp(leg.knee.rotation.x,.85,fold);}
    if(held){
     leg.g.rotation.x+=leg.side*struggle*(heavy?.11:.26);
     if(leg.knee)leg.knee.rotation.x+=.17*held;
    }
    if(heavy){
     leg.g.position.x*=1-.45*retract;leg.g.position.y+=.63*retract;
     leg.g.position.z*=1-.65*shellFold;
     leg.g.scale.setScalar(1-.82*shellFold);
     if(type==='turtle-stomp'&&leg.front&&leg.side>0){
      const lift=age<windup?Math.sin(Math.min(1,age/windup*1.42)*Math.PI*.5):0;
      leg.g.position.y+=1.18*lift;leg.g.rotation.x-=lift*.46;
     }
    }
    if(heavy&&['turtle-ram','turtle-spin'].includes(a?.type)&&age>=windup){leg.g.rotation.x=leg.front?-.65:.55;if(leg.knee)leg.knee.rotation.x=.8;}
   }
   for(const [name,g]of wings){
    const side=name.endsWith('left')?1:-1;
    const beat=flight+Math.sin(flight)*.22;
    if(id==='light'){
     const remaining=(state.mechanics?.feathersOnWing??24)/24;
     g.scale.x=.72+.28*remaining;
     g.rotation.set(-.11*charge,side*((1-remaining)*.38+(reducedMotion?0:.075*Math.sin(time*2.6))),side*(.23+(reducedMotion?0:.19*Math.sin(time*2.6))+.38*charge-.45*pulse));
     continue;
    }
    if(id==='wind'&&state.offset?.fold!=null){
     const tuck=Math.max(state.offset.fold,.47*held+.15*struggle),beatScale=reducedMotion?0:(.33+.1*Math.cos(time*2))*(1-tuck);
     const gust=type==='eagle-fan'&&!reducedMotion?Math.sin(Math.PI*clamp((age-windup)/.48)):0;
     g.rotation.z=side*(Math.sin(beat)*beatScale+.26*charge-.42*pulse-.36*tuck-.58*gust);
     g.rotation.y=side*(tuck*.96+Math.cos(beat)*beatScale*.28);
     g.rotation.x=-.1*charge+.29*pulse+.56*gust;
     continue;
    }
    g.rotation.z=side*((reducedMotion?0:Math.sin(beat)*(.09+.21*stride))+charge*.5-pulse*.7);
    g.rotation.x=charge*-.15+pulse*.3;
    g.rotation.y=reducedMotion?0:side*Math.cos(beat)*(.044+.096*stride);
   }
   for(const [i,[,g]]of tails.entries()){
    const phase=flow+i*.65;
    g.rotation.y=(reducedMotion?0:Math.sin(phase)*.085-lean*.21)+charge*Math.sin(i)*.14+(release?.kind==='sweep'?(release.side?-1:1)*pulse*.75:0);
    g.rotation.x=-charge*.10+pulse*.12;
    if(id==='fire'&&!reducedMotion){
     // Fan open on release, with a ripple from the middle to the outer pair.
     const side=(i-4)/4,wave=flow*.7-Math.abs(i-4)*.79;
     g.rotation.x+=Math.sin(wave)*.057;
     if(state.mechanics?.banks?.includes(Math.floor(i/3))){
      const flick=clamp(1-Math.abs(age-windup-(i%3)*.08)/.21);
      g.rotation.x+=.19+.08*Math.sin(time*5+i)+flick*.35;g.rotation.y-=side*(howl?.39:.18);
     }
     g.rotation.z=Math.cos(wave+i*.35)*.035+side*(charge*.12-pulse*.095);
    }else g.rotation.z=0;
   }
   for(const [name,g]of entries){
    if(name.startsWith('spirit-ribbon')){
     const side=name.startsWith('spirit-ribbon--')?-1:1;
     const phase=flow*.64+side*.63+Number(name.at(-1))*.79;
     g.rotation.z=reducedMotion?0:Math.sin(phase)*.073;
     g.rotation.x=reducedMotion?0:Math.cos(phase)*.054;
    }
    if(name.startsWith('electric-aura-')){
     const phase=time*4+(name.endsWith('--1')?Math.PI:0);
     g.rotation.z=reducedMotion?0:Math.sin(phase)*.047;
     g.scale.setScalar(reducedMotion?1:1+charge*.112+Math.cos(phase)*.041);
    }
   }
   if(rig.groups.halo)rig.groups.halo.rotation.z=reducedMotion?0:id==='light'?time*.12:Math.sin(time*.35)*.048;
   body.getWorldScale(worldScale);const long=extended?.(state,worldScale);
   const swim=long?{tailLag:1}:dragon?.update(time,speed,state.bossPosition,yaw,worldScale,reducedMotion,state.offset?.whip);
   body.position.y=restY+(reducedMotion?0:Math.sin(time*2)*.018+Math.abs(Math.sin(gait*2))*.055*stride)-charge*.30+pulse*.20-landing*.3;
   body.position.z=restZ-charge*.2+pulse*.5;body.rotation.x=charge*.16-pulse*.20+landing*.08;
   body.rotation.z=turnOver*Math.PI*.5+(reducedMotion?0:Math.sin(gait)*.025*stride-lean*(heavy?.028:wings.length?.22:.083));
   body.scale.copy(restScale);if(!heavy)body.scale.y*=1-charge*.025-landing*.018;
   if(heavy){
    body.position.y+=turnOver*2.1;
    if(type==='turtle-stomp'&&!reducedMotion){
     const slam=age>=windup?Math.exp(-12*(age-windup)):0;
     body.rotation.z+=.19*charge-.12*slam;body.position.y+=.34*charge-.46*slam;
    }
    rig.head.scale.setScalar(1-.86*shellFold);
    body.position.y-=.62*shellFold;
    body.rotation.y=!reducedMotion&&type==='turtle-spin'?Math.PI*6*clamp((age-windup)/Math.max(.01,(p.duration||2.2)-windup)):0;
   }
   if(id==='fire'||id==='ice'||id==='lightning'){
    body.position.y-=.13*stride+.13*charge;
    body.rotation.x+=.08*stride-(howl?.16:0);
   }
   if(id==='wood'){body.position.y+=.15*stride*Math.abs(Math.sin(gait));body.rotation.x+=charge*.15;}
   body.rotation.z+=struggle*(heavy?.065:.12);
   body.rotation.x-=held*(heavy?.09:.16);
   if(long){
    body.position.y=restY;body.position.z=restZ;body.rotation.set(0,0,0);
   }
   headPose={headPull:charge*.4-pulse*.15+retract*1.15,headTilt:-charge*.25+pulse*.3+(howl?-.48:id==='wood'?.34*charge:0),...swim};
   snapshot={speed,gait,stride,charge,strike:pulse,releaseKind:release?.kind||null,landing,airborne,swimming:!!swim,tailLag:swim?.tailLag||0,stage:airborne?'leap':landing>.2?'land':charge>0?'windup':pulse>.1?'strike':a?'recover':moving?'move':'idle',legCount:id==='water'?0:legs.length,wingCount:wings.length,dragonMeshes:dragon?rig.flowMeshes.length:0,tailCount:tails.length};
  }
 };
}
