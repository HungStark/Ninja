import * as T from 'three';
import {sampleCast} from './seal-motion.js';
import {COMBAT_RING} from './road-layout.js';
import {createUltimateStage} from './ultimate-stage.js';
import {shots} from './ultimate-shots.js';

const key='anhoa-ultimate-mode';
export const meteorStart=target=>[target[0]+38,65,target[2]+7];
const cues={
  meteor:[[.09,93],[.29,185],[.58,65],[.79,44]],
  tsunami:[[.1,132],[.39,60],[.56,180]],
  thunder:[[.11,430],[.33,90],[.7,65]],
  windspirit:[[.19,440],[.45,660],[.7,880]],
  earthgravity:[[.16,76],[.5,45],[.71,61]],
  woodseed:[[.21,98],[.39,147],[.64,294]],
  snowstorm:[[.18,760],[.31,1140],[.48,1520]],
  jacob:[[.21,330],[.42,495],[.58,660],[.77,990]],
  domain:[[.11,83],[.33,55],[.69,42]]
};
export function createUltimateScene(arena,avatar,normal,spellModels){
  const camera=new T.PerspectiveCamera(54,1,.035,350),seen=new Set();
  const menu=document.querySelector('#ultimateMode'),hud=document.querySelector('#ultimateHud');
  try{menu.value=localStorage.getItem(key)||'first';}catch{}
  if(!menu.value)menu.value='first';
  menu.onchange=()=>{try{localStorage.setItem(key,menu.value);}catch{}};
  let active=null,stage;
  const spare=new Map();
  function finish(cancel=false,complete=false){
    if(!active)return;
    const a=active;active=null;
    stage.clear();
    avatar.group.visible=a.visible;
    document.body.classList.remove('showing-ultimate');hud.hidden=true;
    // Transfer the actual prepared model only on a complete shot. A skipped
    // movie takes exactly the ordinary release path, even mid-transformation.
    let prelude=null;
    if(a.prop){
      (a.prop.body||a.prop).removeFromParent();
      if(!complete||!a.release)spare.set(a.style,a.prop);
      else if(a.style==='meteor')prelude={meteor:a.prop};
      else if(a.style==='tsunami')prelude={wave:a.prop};
      else prelude={spirit:a.prop};
    }else if(complete&&a.style==='earthgravity')prelude={raised:true};
    if(!cancel)a.release?.(a.progress,prelude);
  }
  hud.querySelector('button').onclick=()=>finish();
  window.addEventListener('keydown',e=>{
    if(!active)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(!e.repeat&&['Escape','Space','Enter'].includes(e.code))finish();
  },true);

  function update(dt){
    if(!active)return;
    const a=active,elapsed=(a.age+=dt)/a.duration;
    if(elapsed>=1){finish(false,true);return;}
    // The short cut skips the opener and uses the same handoff frame.
    const p=a.short?.54+elapsed*.46:elapsed;
    camera.aspect=normal.aspect;
    a.progress=.1+.48*T.MathUtils.smoothstep(p,0,.16);
    if(p<.3||!a.posed){
      avatar.cinematicPose(a.time+Math.min(p,.25),sampleCast(a.style,a.progress));
      a.posed=true;
    }
    stage.start(a,p);
    a.direct(stage,a,p);
    stage.finish();
    const cue=cues[a.style][a.cue];
    if(cue&&p>=cue[0]){
      if(!a.short||cue[0]>.54)a.tone(cue[1],.18,'sine',.037);
      a.cue++;
    }
    // The color wash covers the lens crossing the surface, never a white flash.
    const cut=stage.scene!==a.previousScene;
    if(cut){a.previousScene=stage.scene;a.cross=a.age;}
    const veil=Math.max(0,1-(a.age-a.cross)/.12)*.34;
    hud.style.setProperty('--veil',String(Math.max(veil,.38*T.MathUtils.smoothstep(p,.94,1))));
  }
  function begin(spell,release,{time,low,reducedMotion,effects,windArts,tone,target,ground}){
    const style=spell.style,art=shots[style];
    if(!art||active||reducedMotion||menu.value==='off'||menu.value==='first'&&seen.has(style))return false;
    seen.add(style);
    stage??=createUltimateStage(arena,camera,spellModels);
    const {root}=stage,actor=avatar.group;
    root.position.copy(actor.position);
    root.rotation.set(0,Math.atan2(target[0]-root.position.x,target[2]-root.position.z),0);
    root.updateMatrixWorld(true);
    const local=p=>root.worldToLocal(new T.Vector3(...p)).toArray();
    const hit=[target[0],ground(target[0],target[2])+.08,target[2]];
    const short=menu.value==='short';
    const a=active={spell,style,time,low,short,release,duration:short?.68:art[0],age:0,
      color:art[1],direct:art[2],previousScene:arena.parent,cross:-1,cue:0,tone,
      visible:actor.visible,target:local(hit),center:local(COMBAT_RING.center),radius:COMBAT_RING.radius};
    if(style==='meteor'){
      a.skyStart=local(meteorStart(hit));
      a.axis=new T.Vector3(...a.target).sub(new T.Vector3(...a.skyStart)).normalize();
      a.aimRotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,-1),a.axis);
      a.cone=effects.arts.cone;
      a.prop=spare.get(style)||effects.arts.meteor();
    }else if(style==='tsunami'){
      a.prop=spare.get(style)||effects.waterArts.wave({width:spell.waveWidth,height:spell.waveHeight});
    }else if(style==='windspirit'){
      a.spirit=windArts.spiritModel;
      a.prop=spare.get(style)||a.spirit.create();
    }
    if(a.prop){
      spare.delete(style);
      const object=a.prop.body||a.prop;object.visible=false;root.add(object);
    }
    actor.visible=true;hud.hidden=false;
    hud.querySelector('strong').textContent=spell.name.normalize('NFC');
    hud.style.setProperty('--aura','#'+a.color.toString(16).padStart(6,'0'));
    document.body.classList.add('showing-ultimate');update(0);return true;
  }
  return {camera,begin,update,skip:()=>finish(),get active(){return !!active;},get scene(){return stage.scene;},
    reset(){finish(true);seen.clear();},
    state:()=>({mode:menu.value,active:!!active,style:active?.style,shot:active?.shot,age:active?.age,duration:active?.duration,seen:[...seen]})};
}
