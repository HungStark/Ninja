import * as T from 'three';
import {SWORD_SWINGS,smooth} from './sword-combo.js';
import {createShurikenGeometry} from './shuriken.js';
import {createSwordVisual} from './sword-visual.js';

// Camera space. Each key is [time, lateral reach, height, depth, pitch,
// yaw, roll, finger curl, spread, wrist bend]. Mirror lateral reach for
// the left arm. Keep the middle of the view free for the locked target.
const push=[
  [0,.235,-.305,-.63,.15,.36,.67,.52,.035,.18],
  [.11,.178,-.175,-1.13,-.24,.20,.34,.035,.145,-.13],
  [.19,.218,-.19,-1.08,-.12,.24,.32,.08,.126,-.09],
  [.39,.34,-.36,-.81,.13,.22,.49,.26,.04,.04]
];
const lift=[
  [0,.165,-.375,-.76,.52,.42,.73,.71,.04,.13],
  [.15,.236,-.11,-.93,.7,.62,.83,.34,.08,.17],
  [.26,.365,-.055,-.96,.33,.4,.39,.075,.13,-.12],
  [.5,.39,-.31,-.79,.18,.06,.35,.26,.05,.04]
];
const shield=[
  [0,.102,-.26,-.69,.08,.45,.22,.41,.015,.08],
  [.14,.28,-.167,-.97,-.09,.19,.25,.04,.11,-.1],
  [.28,.45,-.165,-.99,.08,-.16,.09,.06,.105,-.14],
  [.5,.395,-.36,-.8,.14,.08,.34,.23,.03,.03]
];
const strike=[
  [0,.25,-.136,-.7,.16,.47,.59,.68,.013,.1],
  [.135,.184,-.386,-1.04,-.7,.38,.86,.15,.135,-.08],
  [.24,.22,-.401,-1,-.61,.38,.87,.18,.1,.04],
  [.43,.36,-.39,-.75,-.14,.18,.59,.33,.024,.08]
];
const point=[
  [0,.31,-.26,-.64,.21,.37,.54,.84,.005,.18],
  [.105,.094,-.165,-1.02,-.77,.47,.57,1.38,.013,-.16],
  [.24,.116,-.18,-1.04,-.73,.46,.56,1.32,.012,-.13],
  [.43,.285,-.354,-.85,-.21,.34,.51,.62,.03,.11]
];
const brace=[
  [0,.214,-.291,-.72,.08,.6,.69,.26,.03,0],
  [.13,.36,-.348,-.7,.18,.49,.87,.59,.042,.08],
  [.26,.41,-.372,-.75,.22,.28,.73,.48,.046,.12],
  [.43,.34,-.384,-.77,.17,.21,.49,.33,.03,.05]
];
// The projectile is already live on input. Flick across the line of aim
// immediately and finish the follow-through before the next throw (.45 s).
const flick=[
  [0,.45,-.226,-.66,.12,.25,-.12,.93,.01,.38],
  [.054,.278,-.133,-.82,-.42,.42,.53,.73,.02,.35],
  [.112,.046,-.193,-1.06,-.84,.56,.89,.09,.047,-.28],
  [.185,-.044,-.304,-1.02,-.68,.49,1.14,.15,.058,-.32],
  [.34,.29,-.398,-.79,-.08,.18,.55,.4,.027,.16]
];
const gestures={
  push:[push,push],lift:[lift,lift],shield:[shield,shield],strike:[strike,strike],
  point:[brace,point],throw:[brace,flick]
};
function gesture(style){
  switch(style){
    case 'lance':case 'lightray':case 'rainbowray':case 'shadowcommand':return 'point';
    case 'meteor':case 'thunder':case 'jacob':case 'stormfield':case 'snowstorm':
    case 'shadowclone':case 'domain':case 'earthgravity':case 'windspirit':return 'lift';
    case 'earthquake':case 'earthspikes':case 'earthcraterspikes':case 'bamboostab':
    case 'woodseed':case 'vinebind':case 'icebind':return 'strike';
    case 'firewall':case 'waterwall':case 'earthwall':case 'windwall':case 'lightmirror':
    case 'lightdome':case 'walnutarmor':case 'windslash':case 'icefog':return 'shield';
    default:return 'push';
  }
}

// The wrist crosses the aim line at the combat system's actual contact
// time. Endpoints match the next cut for buffered and airborne combos.
const offhand=[
  [0,.42,-.51,-.73,.12,.31,.29,.61,.03,0],
  [.28,.43,-.41,-.77,.21,.52,.42,.62,.025,.12],
  [.58,.5,-.475,-.76,.08,.36,.13,.79,.03,.1],
  [1,.45,-.533,-.73,.13,.21,.21,.68,.035,.04]
];
const low=[-.16,-.325,-.85,-.46,-.52,.98,1,0,-.31];
const high=[.345,-.064,-.82,.05,-.22,.03,1,0,-.48];
const cuts=[
  [[0,.37,-.32,-.71,-.21,-.21,.43,1,0,-.31],
   [.26,.423,-.213,-.74,-.28,-1.82,-.21,1,0,-.46],
   [.48,.17,-.185,-.975,-.23,-1.29,.45,1,0,-.36],
   [.68,-.143,-.241,-.945,-.35,-.46,1.07,1,0,-.3],
   [1,...low]],
  [[0,...low],[.25,-.19,-.386,-.83,-.45,-.81,1.08,1,0,-.18],
   [.48,.097,-.209,-1.01,-.3,-1.08,.37,1,0,-.46],
   [.7,.402,-.04,-.815,-.05,-.29,.02,1,0,-.54],[1,...high]],
  [[0,...high],[.26,.304,.069,-.79,.25,-.45,.09,1,0,-.48],
   [.48,.147,-.16,-1.045,-.58,-1.31,.44,1,0,-.48],
   [.66,.144,-.446,-.992,-.52,-1.34,1.42,1,0,-.1],
   [1,.33,-.347,-.767,-.33,-.32,.48,1,0,-.28]]
];

function sample(keys,time,out){
  let i=1;
  while(i<keys.length-1 && keys[i][0]<time)i++;
  const a=keys[i-1],b=keys[i],p=keys[Math.max(0,i-2)],q=keys[Math.min(i+1,keys.length-1)];
  const span=b[0]-a[0],t=T.MathUtils.clamp((time-a[0])/span,0,1),u=1-t;
  for(let k=1;k<a.length;k++){
    const m0=(b[k]-p[k])*span/(b[0]-p[0]),m1=(q[k]-a[k])*span/(q[0]-a[0]);
    out[k-1]=a[k]+(b[k]-a[k])*t*t*(3-2*t)+t*u*(m0*u-m1*t);
  }
}

// The imported wrist weights include the sleeve and bracer. Give the
// palm a pivot under the cuff so fingers can flick without rotating the
// whole sleeve. Keep the source skeleton and its seal clips intact.
export function bindPalm(joints,surfaces){
  const pivot=new T.Group(),palm=new T.Bone();
  pivot.position.y=-.066;palm.position.y=.066;
  pivot.name='wrist-flex';palm.name='palm-grip';
  for(const name of ['index','middle','ring','little','thumb'])palm.add(joints[name+'_0']);
  pivot.add(palm);joints.wrist.add(pivot);
  const skin=surfaces.find(o=>o.name==='hand_skin'),{bones,boneInverses}=skin.skeleton;
  // Fade the wrist bend out before the skin disappears inside the cuff.
  // At this end of the imported mesh only the wrist has a nonzero weight.
  const fixed=bones.length;
  skin.skeleton=new T.Skeleton([...bones.map(b=>b===joints.wrist?palm:b),joints.wrist],
    [...boneInverses,boneInverses[bones.indexOf(joints.wrist)]]);
  skin.geometry=skin.geometry.clone();
  const {position,skinIndex,skinWeight}=skin.geometry.attributes;
  for(let i=0;i<position.count;i++){
    const y=position.getY(i);
    if(y>=-.04)continue;
    const w=smooth((-y-.04)/.029);
    skinIndex.setY(i,fixed);
    skinWeight.setXY(i,1-w,w);
  }
  return {pivot,palm};
}

// The first-person sleeve continues past the lower edge of the camera.
// Keep it rigid all the way to the cuff. An elbow partway up the mesh
// would put a hinge in the middle of the visible forearm.
export function bindForearm(surfaces){
  const sleeve=surfaces.find(o=>o.name==='sleeve');
  sleeve.geometry=sleeve.geometry.clone();
  const {position}=sleeve.geometry.attributes;
  for(let i=0;i<position.count;i++){
    if(position.getY(i)<-.55)position.setXYZ(i,position.getX(i)*1.35,-1.55,position.getZ(i)*1.35);
  }
  sleeve.geometry.computeVertexNormals();
  const wrist=new T.Vector3(),down=new T.Vector3(),towardElbow=new T.Vector3();
  const armInverse=new T.Quaternion(),correction=new T.Quaternion(),identity=new T.Quaternion();
  return (hand,weight)=>{
    const {wrapper,pivot,side}=hand;
    const arm=wrapper.quaternion;
    // Reorient around the cuff, not the model origin at the palm.
    down.set(0,-1,0).applyQuaternion(arm);
    wrist.copy(wrapper.position).addScaledVector(down,-pivot.position.y);
    towardElbow.set(side*.34+wrist.x*.23,-.63,Math.max(-.64,wrist.z+.14)).sub(wrist).normalize();
    correction.setFromUnitVectors(down,towardElbow).slerp(identity,1-weight);
    arm.premultiply(correction);
    wrapper.position.copy(wrist).sub(down.copy(pivot.position).applyQuaternion(arm));
    // Preserve the authored hand direction within a comfortable wrist
    // angle. Convert the counter-rotation into each mirrored local frame.
    correction.invert().multiply(arm).premultiply(armInverse.copy(arm).invert());
    correction.y*=side;correction.z*=side;
    const palm=pivot.quaternion.premultiply(correction);
    const angle=palm.angleTo(identity);
    if(angle>.45)palm.slerp(identity,1-.45/angle);
  };
}

export function createHandActions(hands){
  const angles=new T.Euler(),q=new T.Quaternion(),target=new T.Vector3(),frame=new Float64Array(9);
  const fingers=hands.map(h=>['index','middle','ring','little','thumb'].map(name=>
    [0,1,2].map(j=>h.joints[name+'_'+j])));
  let current='',elapsed=0,sword=null,previousCut=null,interrupted=null,star=null;
  function throwWeapon(weapon){
    if(!star){
      star=new T.Mesh(createShurikenGeometry(),new T.MeshStandardMaterial({roughness:.32,metalness:.45}));
      star.add(new T.LineSegments(new T.EdgesGeometry(star.geometry,25),new T.LineBasicMaterial({color:'#273641'})));
      star.name='held-shuriken';
      star.scale.setScalar(.77);
      star.position.set(-.037,.062,-.015);
      star.rotation.set(.1,-.63,.56);
      star.traverse(o=>o.layers.mask=hands[1].surfaces[0].layers.mask);
      hands[1].joints.index_1.add(star);
    }
    star.material.color.set(weapon?.color||'#8795a4');
    star.visible=true;
    start('throw');
  }
  function start(kind){current=kind;elapsed=0;}
  function stop(){
    if(previousCut!==null)interrupted=previousCut;
    start('');previousCut=null;
    if(sword)sword.visible=false;
    if(star)star.visible=false;
  }
  function update(dt,swing,reducedMotion){
    let weight=0,phase=0;
    const serial=swing?.air?'air-'+swing.serial+'-'+swing.side:swing?.serial;
    if(!swing)interrupted=null;
    // A new seal can take the hands back before the previous swing has recovered.
    if(swing&&serial===interrupted)swing=null;
    if(swing){
      if(star)star.visible=false;
      const {index,age}=swing,{duration,contact}=SWORD_SWINGS[index];
      if(!sword){
        sword=createSwordVisual();
        sword.scale.setScalar(.81);
        sword.position.set(-.006,.069,-.056);
        sword.rotation.z=Math.PI/2-.16;
        sword.traverse(o=>o.layers.mask=hands[1].surfaces[0].layers.mask);
        hands[1].palm.add(sword);
      }
      if(serial!==previousCut){
        previousCut=serial;
        start('sword');
      }
      phase=age<=contact?.48*age/contact:.48+.52*(age-contact)/(duration-contact);
      weight=(swing.entry||swing.air&&swing.side?1:smooth(age/.057))*smooth((duration-age)/.091);
      sword.visible=weight>.25;
    }else{
      if(sword)sword.visible=false;
      if(current==='sword')stop();
      if(!current)return;
      elapsed+=dt;
      if(star)star.visible=current==='throw'&&elapsed<.06;
      const duration=gestures[current][1].at(-1)[0];
      if(elapsed>=duration){stop();return;}
      phase=elapsed;
      weight=smooth(elapsed/(current==='throw'?.034:.055))*smooth((duration-elapsed)/(current==='throw'?.103:.15));
    }
    for(let i=0;i<2;i++){
      const h=hands[i],side=h.side,right=i===1,gripping=swing&&right;
      if(swing)sample(gripping?cuts[swing.index]:offhand,phase,frame);
      else sample(gestures[current][i],phase,frame);
      const [x,y,z,pitch,yaw,roll,curl,spread,bend]=frame;
      const reach=weight*(reducedMotion?.52:1);
      target.set(side*x,y,z);
      h.wrapper.position.lerp(target,reach);
      q.setFromEuler(angles.set(pitch,side*yaw,side*roll,'YXZ'));
      h.wrapper.quaternion.slerp(q,reach);
      h.pivot.rotation.set(0,0,side*bend*reach);
      h.alignSleeve?.(h,reach);
      for(let f=0;f<5;f++){
        const thumb=f===4,extend=right&&(current==='point'&&f===0||current==='throw'&&f<2);
        const amount=extend?curl*(current==='point'?.025:.42):curl;
        for(let j=0;j<3;j++){
          let flex,fan=0;
          if(gripping){
            flex=thumb?[.99,.81,.67][j]:[1.28,1.36,1.02][j]+f*.025;
            if(thumb&&j===0)fan=-.64;
          }else if(thumb){
            flex=.11+amount*(j===0?.49:.64);
            if(j===0)fan=.41-.66*amount;
          }else{
            flex=amount*(j===0?.71:1)+f*.024;
            if(j===0)fan=(f-1.5)*spread;
          }
          q.setFromEuler(angles.set(-flex,0,fan));
          fingers[i][f][j].quaternion.slerp(q,weight);
        }
      }
    }
  }
  return {stop,cast:style=>start(gesture(style)),throwWeapon,holdingShuriken:()=>!!star?.visible,update};
}
