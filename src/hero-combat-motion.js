import {castDuration,sampleCast,hasCast} from './seal-motion.js';
import {poses} from './poses.js';
import {sealCycle} from './seal-timing.js';
import {SWORD_SWINGS,smooth} from './sword-combo.js';
import {sampleSwordPose} from './sword-visual.js';
const clamp=v=>Math.max(0,Math.min(1,v)),mix=(a,b,t)=>a+(b-a)*t;
const rest=[{pitch:.06,spread:0,flex:.16},{pitch:.06,spread:0,flex:.16}];
const arm=(pitch,spread,flex)=>({pitch,spread,flex});
export function createHeroCombatMotion(){
  let action=null,last=null,sealElapsed=0,sealBlend=0;
  return {
    play(kind,style='',progress=0){if(kind==='seal'){action=null;sealElapsed=0;return;}action={kind,style,age:0,duration:kind==='sword'?SWORD_SWINGS[style].duration:kind==='throw'?.24:kind==='dash'?.25:castDuration(style)};action.age=progress*action.duration;},
    reset(){action=last=null;sealElapsed=sealBlend=0;},
    update(dt,{pose=-1,ready=false,reducedMotion=false,swordMotion=null,cinematicPose=null}={}){
      if(cinematicPose)return cinematicPose;
      if(action){action.age+=dt;if(action.age>=action.duration)action=null;}
      const active=swordMotion?{kind:'sword',style:swordMotion.index,age:swordMotion.age}:action;
      const sealing=pose>=0||ready;
      if(sealing){sealElapsed+=dt;sealBlend=Math.min(1,sealBlend+dt/.1);}else sealElapsed=sealBlend=0;
      if(!active&&!sealing){last=null;return null;}
      let arms,lean=0,twist=0,drop=0,legs=null,hands=null,sword=null,phase='seal',weight=1;
      let hipTwist=0,shoulderTwist=0,shift=0,feet=null;
      if(active?.kind==='sword'){
        const {style:index,age}=active,swing=SWORD_SWINGS[index];
        const frame=swordMotion?.pose||sampleSwordPose(index,age,swordMotion?.entry);
        const {grip,direction,body,hip,shoulder}=frame;
        [twist,lean,drop,shift]=body;
        hipTwist=hip;shoulderTwist=shoulder;
        const offHand=index===2?[grip[0]+.10,grip[1]-.12,grip[2]-.05]:[.46,1.56+Math.max(0,grip[1]-1.4)*.55,.31-grip[0]*.18];
        hands=[offHand,grip];sword=direction;
        arms=[arm(-.62,-.20,.82),arm(-1.23,.13,.79)];
        phase=age<swing.active[0]?'windup':age<=swing.active[1]?'cut':age<swing.link?'follow-through':'recover';
        weight=swordMotion?.linked?1:1-smooth((age-swing.link)/(swing.duration-swing.link));
        const lead=index===0?1:0,step=clamp((age-swing.move[0])/(swing.move[1]-swing.move[0]));
        if(swordMotion?.air){
          legs=[{hip:-.70,knee:1.24,ankle:-.34},{hip:.41,knee:1.01,ankle:-.28}];
          lean*=.7;drop=0;shift=0;
        }else{
          const plant=swing.distance*smooth(step),travel=swordMotion?.travel||0;
          const release=smooth((age-swing.contact)/(swing.duration-swing.contact));
          feet=[0,1].map(i=>[(i===0?1:-1)*(index===2?.34:.29),
            .13+(i===lead?Math.sin(step*Math.PI)*.13:Math.sin(release*Math.PI)*.09),
            (i===lead?.11+plant:-.18+plant*release*.73)-travel]);
          legs=[0,1].map(i=>{
            const knee=(i===lead?.24:.19)+drop*1.45,hipPitch=(i===lead?-.29:.19)-drop*.4;
            return {hip:hipPitch,knee,ankle:-hipPitch-knee};
          });
        }
      }else if(active?.kind==='throw'){
        const keys=[
          {t:0,a:arm(.22,-.12,1.15),twist:-.1,phase:'draw'},
          {t:.045,a:arm(-.45,-.3,1.55),twist:-.18,phase:'draw'},
          {t:.08,a:arm(-1.9,-.45,1.3),twist:-.3,phase:'windup'},
          {t:.125,a:arm(-1.45,.22,.12),twist:.3,phase:'release'},
          {t:.24,a:rest[1],twist:0,phase:'recover'}
        ];
        const end=keys.findIndex(k=>k.t>=action.age),b=keys[Math.max(1,end)],a=keys[Math.max(0,end-1)],t=clamp((action.age-a.t)/(b.t-a.t));
        arms=[arm(-.3,.12,.5),arm(mix(a.a.pitch,b.a.pitch,t),mix(a.a.spread,b.a.spread,t),mix(a.a.flex,b.a.flex,t))];
        twist=mix(a.twist,b.twist,t);lean=.08;phase=b.phase;weight=1-clamp((action.age-.16)/.08);
      }else if(action?.style==='bird'){
        const lift=smooth(action.age/.12),slam=smooth((action.age-.12)/.17);
        const y=mix(1.65+lift*1.06,.09,slam),z=mix(.58,1.02,slam);
        hands=[[.43,y,z],[-.43,y,z]];
        arms=[arm(-1.4,.2,.45),arm(-1.4,-.2,.45)];
        lean=-.1*lift+1.02*slam;drop=.76*slam;shift=-.19*slam;
        legs=[0,1].map(()=>({hip:-1.25*slam,knee:1.93*slam,ankle:-.68*slam}));
        feet=[[.36,.13,.15],[-.36,.13,-.16]];
        phase=action.age<.12?'gather':action.age<.29?'slam':'ground';
      }else if(action?.kind==='dash'){
        weight=1-clamp((action.age-.13)/.12);arms=[arm(1.05,.13,.12),arm(1.12,-.13,.12)];lean=.6;drop=.17;
        legs=[{hip:-.6,knee:.65,ankle:-.25},{hip:.55,knee:.9,ankle:-.4}];phase=action.age<.13?'dash':'recover';
      }else if(action?.kind==='cast'&&hasCast(action.style)){
        ({arms,lean,twist,drop,weight,phase,legs}=sampleCast(action.style,action.age/action.duration));
      }else if(action){
        const summon=['snowstorm','snowball','blizzard','earthgravity','meteor','thunder','jacob','woodseed','domain','shadowclone'].includes(action.style);
        const thrust=['volley','lance','lightray','icebind','bamboostab','windslash','shuriken'].includes(action.style);
        const release=clamp(action.age/.1),finish=1-clamp((action.age-.2)/.22);weight=finish;
        const pitch=summon?-1.9:thrust?-1.45:-1.1,flex=mix(1.2,.2,release);
        arms=[arm(thrust?-.65:pitch,.18,thrust?.85:flex),arm(pitch,-.18,flex)];
        lean=summon?-.08:.16;drop=summon?.03:.1;twist=thrust?.16:0;phase=action.age<.1?'gather':'release';
      }else{
        const sign=poses[pose]||poses[0],cycle=sealCycle(sealElapsed);
        const gap=mix(.42,sign.p[0],cycle.clasp),height=1.94+(sign.p[1]+.26)*2,reach=mix(.62,-sign.p[2]-.22,cycle.clasp);
        hands=[[gap,height,reach],[-gap,height,reach]];
        arms=[arm(-.55,.15,.7),arm(-.55,-.15,.7)];drop=.04;weight=sealBlend;phase=cycle.phase;
      }
      if(reducedMotion){
        lean*=sword?.55:.3;twist*=sword?.6:.3;drop*=sword?.6:.3;
        hipTwist*=.6;shoulderTwist*=.6;shift*=.6;
      }
      last={kind:active?.kind||'seal',style:active?.style??'',age:active?.age??sealElapsed,phase,weight,arms,lean,twist,drop,legs,feet,hands,sword,hipTwist,shoulderTwist,shift,pose:hands&&!sword?pose:-1};
      return last;
    },
    state:()=>last&&{...last,arms:last.arms.map(a=>({...a}))}
  };
}
