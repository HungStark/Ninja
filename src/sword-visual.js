import * as T from 'three';
import {SWORD_SWINGS,smooth} from './sword-combo.js';

// Local forward is +Z. The sword is in the right hand (negative X).
// Each key holds phase, wrist, blade direction, and [twist, lean, drop, weight shift].
const keys=[
  [
    [0,[-.46,1.58,.37],[-.38,.56,.74],[-.06,.03,.05,-.04]],
    [.25,[-.73,1.97,.32],[-.91,.04,-.35],[-.57,.04,.12,-.16]],
    [.36,[-.61,1.92,.52],[-.78,.06,.62],[-.32,.09,.11,-.02]],
    [.48,[-.12,1.84,.87],[.04,.02,1],[.32,.16,.12,.17]],
    [.59,[.43,1.61,.64],[.95,-.08,.34],[.72,.20,.13,.20]],
    [.77,[.48,1.36,.44],[.87,-.39,.26],[.48,.13,.12,.11]],
    [1,[.42,1.35,.46],[.79,-.58,.23],[.30,.08,.07,.04]],
  ],
  [
    [0,[.42,1.35,.46],[.79,-.58,.23],[.30,.08,.07,.04]],
    [.26,[.49,1.22,.41],[.71,-.65,-.20],[.70,.12,.22,-.18]],
    [.37,[.31,1.49,.68],[.55,-.36,.75],[.30,.16,.19,-.06]],
    [.48,[-.01,1.83,.88],[-.08,.29,.95],[-.38,.12,.10,.14]],
    [.62,[-.47,2.27,.58],[-.63,.76,.33],[-.77,-.05,.04,.23]],
    [.80,[-.47,2.51,.28],[-.49,.83,-.22],[-.53,-.13,.02,.12]],
    [1,[-.35,2.51,.22],[-.14,.93,-.31],[-.20,-.10,.04,.04]],
  ],
  [
    [0,[-.35,2.51,.22],[-.14,.93,-.31],[-.20,-.10,.04,.04]],
    [.28,[-.24,2.66,.12],[-.09,.59,-.81],[-.18,-.23,.05,-.20]],
    [.37,[-.20,2.52,.47],[.03,.85,.51],[-.08,-.07,.08,-.11]],
    [.48,[-.23,1.84,.98],[.03,-.24,.97],[.13,.33,.24,.22]],
    [.59,[-.26,1.13,.94],[.07,-.94,.36],[.22,.55,.42,.30]],
    [.71,[-.25,1.04,.73],[.10,-.85,.50],[.11,.47,.39,.22]],
    [.86,[-.31,1.22,.57],[-.05,-.59,.80],[.03,.26,.21,.10]],
    [1,[-.44,1.53,.35],[-.29,.22,.93],[-.03,.07,.06,.02]],
  ],
];

function curve(frames,phase,channel){
  const right=frames.findIndex(k=>k[0]>=phase);
  const i=Math.max(1,right<0?frames.length-1:right),a=frames[i-1],b=frames[i];
  const p=frames[Math.max(0,i-2)],q=frames[Math.min(frames.length-1,i+1)];
  const span=b[0]-a[0],t=T.MathUtils.clamp((phase-a[0])/span,0,1),tt=t*t,ttt=tt*t;
  return a[channel].map((value,j)=>{
    const end=b[channel][j];
    const m0=(end-p[channel][j])*span/(b[0]-p[0]),m1=(q[channel][j]-value)*span/(q[0]-a[0]);
    return (2*ttt-3*tt+1)*value+(ttt-2*tt+t)*m0+(-2*ttt+3*tt)*end+(ttt-tt)*m1;
  });
}

export function sampleSwordPose(index,age,entry=null){
  const swing=SWORD_SWINGS[index],frames=keys[index];
  const phase=age<=swing.contact?.48*age/swing.contact:.48+.52*(age-swing.contact)/(swing.duration-swing.contact);
  const grip=curve(frames,phase,1),blade=curve(frames,phase,2),body=curve(frames,phase,3);
  const hip=curve(frames,phase+.053,3)[0],shoulder=curve(frames,phase-.022,3)[0];
  const blend=entry?smooth(age/.09):1;
  const blendVector=(value,old)=>value.map((v,i)=>T.MathUtils.lerp(old[i],v,blend));
  const direction=entry?blendVector(blade,entry.direction):blade;
  const length=Math.hypot(...direction)||1;
  return {
    grip:entry?blendVector(grip,entry.grip):grip,
    direction:direction.map(v=>v/length),
    body:entry?blendVector(body,entry.body):body,
    hip:entry?T.MathUtils.lerp(entry.hip,hip,blend):hip,
    shoulder:entry?T.MathUtils.lerp(entry.shoulder,shoulder,blend):shoulder,
  };
}

export function swordPose(index,age,entry){
  const {grip,direction}=sampleSwordPose(index,age,entry);
  return [grip,direction];
}

export function createSwordVisual(){
  const root=new T.Group();root.name='hero-drawn-sword';root.visible=false;
  const steel=new T.MeshStandardMaterial({color:'#c8dbe5',metalness:.7,roughness:.26,emissive:'#26394b',emissiveIntensity:.3});
  const bronze=new T.MeshStandardMaterial({color:'#aa8654',metalness:.48,roughness:.36});
  const grip=new T.MeshStandardMaterial({color:'#38292e',roughness:.86});
  const outline=new T.Shape().moveTo(-.065,.13).lineTo(.065,.13).lineTo(.072,1.05).lineTo(.018,1.34).lineTo(-.038,1.22).closePath();
  const blade=new T.Mesh(new T.ExtrudeGeometry(outline,{depth:.022,bevelThickness:.007,bevelSize:.008,bevelSegments:1,steps:1}),steel);
  blade.position.z=-.011;root.add(blade);
  const guard=new T.Mesh(new T.BoxGeometry(.24,.045,.105),bronze);guard.position.y=.115;root.add(guard);
  const handle=new T.Mesh(new T.CylinderGeometry(.037,.04,.235,8),grip);handle.position.y=-.02;root.add(handle);
  const pommel=new T.Mesh(new T.CylinderGeometry(.048,.047,.042,8),bronze);pommel.position.y=-.139;root.add(pommel);
  for(const object of root.children)object.castShadow=true;
  return root;
}
