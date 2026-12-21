import {waterTrail} from './guardian-swim.js';
import {biome} from './guardian-biomes.js';
import * as T from 'three';
import {COMBAT_RING} from './road-layout.js';

const TAU=Math.PI*2;
const vertex=`
 varying vec3 p;
 void main(){
  p=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;
const output=`
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;

function landscape(id){
 const water=id==='water',theme=biome(id,COMBAT_RING.center[2]);
 const group=new T.Group(),uniforms={time:{value:0},storm:{value:0},drain:{value:0},foot:{value:new T.Vector3()},beast:{value:new T.Vector3()},
  ripples:{value:Array.from({length:6},()=>new T.Vector4(0,0,10,0))}};
 const wake=water?waterTrail(group):null;
 const mid=COMBAT_RING.center[2],radius=COMBAT_RING.radius;
 const shader=(geometry,body,opts={})=>{
  const m=new T.Mesh(geometry,new T.ShaderMaterial({uniforms,vertexShader:vertex,
   fragmentShader:'varying vec3 p;uniform float time,storm,drain;uniform vec3 foot,beast;uniform vec4 ripples[6];\n'+body+output,...opts}));
  group.add(m);return m;
 };
 const sky=shader(new T.SphereGeometry(110,32,16),theme?.sky||`
  void main(){
   vec3 ray=normalize(p-cameraPosition);
   float d=distance(ray,normalize(vec3(-.38,.28,-1.)));
   vec3 low=${water?'vec3(.91,1.23,1.31)':'vec3(1.6,.95,.48)'};
   vec3 high=${water?'vec3(.025,.27,.44)':'vec3(.085,.28,.48)'};
   vec3 col=mix(low,high,smoothstep(-.06,.63,ray.y));
   col+=vec3(1.8,1.22,.65)*(.28*exp(-5.*d)+1.-smoothstep(.094,.098,d));
   gl_FragColor=vec4(mix(col,col*vec3(.23,.39,.56),storm*.85),1.);
  `,{side:T.BackSide,depthWrite:false});
 sky.renderOrder=-10;
 const ground=shader(new T.CircleGeometry(theme?.radius||(water?58:radius+.16),96),theme?.floor||(water?`
  void main(){
   vec2 q=p.xz;float t=time;
   float h=sin(q.x*1.55+t*.8+sin(q.y*1.2))+sin(q.y*2.5+t+sin(q.x*2.));
   float chop=sin(3.6*q.y+h+1.4*t)*sin(q.x*2.8+h-t);
   float sun=exp(-.17*abs(q.x+4.+.23*(cameraPosition.z-q.y)));
   float glint=smoothstep(.76,.99,chop)*(.13+sun*.61);
   glint*=.6+.4*sin(q.y*12.+t);
   float dist=length(q-vec2(0.,${mid.toFixed(2)}));
   vec3 col=mix(vec3(.012,.165,.235),vec3(.066,.54,.56),.49+.11*h+.055*chop+.09*sin(q.x*.36+q.y*.25));
   col+=vec3(.84,1.,.9)*glint;
   col+=vec3(.22,.6,.57)*smoothstep(16.,43.,dist);
   float b=distance(q,beast.xz);
   col*=1.-.41*exp(-1.85*dot(q-foot.xz,q-foot.xz));
   col*=1.-(.7-.37*step(-2.8,beast.y))*exp(-.28*b*b);
   float foam=0.;
   for(int i=0;i<6;i++){
    vec4 r=ripples[i];
    float a=r.z;
    float d=abs(length(q-r.xy)-r.w*(.08+a*1.92));
    foam+=max(0.,1.-a)*(1.-smoothstep(.015,.09,d));
   }
   col+=vec3(.44,.8,.87)*foam;
   col+=vec3(.17,.28,.32)*smoothstep(.64,.94,h*.49+chop*.25)*storm;
   col*=1.-storm*.26;
   if(drain>0.){
    float front=drain*18.;
    float dry=1.-smoothstep(front-.8,front+.4,dist);
    col=mix(col,vec3(.115,.163,.164)*(.85+.09*h+.08*chop),dry*.85);
    col+=vec3(.55,.88,.89)*(1.-smoothstep(.05,.62,abs(dist-front)));
   }
   gl_FragColor=vec4(col,.69+drain*.3);
 `:`
  void main(){
   vec2 q=p.xz-vec2(0.,${mid.toFixed(2)});
   float r=length(q),a=atan(q.y,q.x);
   float block=floor(r/2.);
   float join=fract((a/6.283185+.5)*(8.+block*4.)+block*.5);
   float cracks=min(fract(r/2.)*2.,join*r*.24);
   vec3 col=mix(vec3(.44,.241,.116),vec3(.72,.481,.236),.46+.12*sin(a*3.+r*.16)+.14*cos(block*4.6+floor(join*1.01)));
   col*=.75+.25*smoothstep(.0,.033,cracks);
   float border=min(abs(r-14.9),abs(r-15.45));
   float band=min(abs(r-6.6),abs(r-6.89));
   float feather=abs(cos(4.*a+.17*r)-.72)*r;
   float inlay=min(min(border,band),r>7.&&r<14.8?feather:30.);
   col=mix(col,vec3(.125,.105,.085),1.-smoothstep(.04,.076,inlay));
   col=mix(col,vec3(.075,.17,.18),smoothstep(14.95,15.06,r)*(1.-smoothstep(15.34,15.44,r)));
   col+=vec3(.36,.25,.1)*(1.-smoothstep(.0,.05,abs(r-15.2)));
   gl_FragColor=vec4(col*(1.-storm*.28),1.);
 `));
 if(water){
  ground.material.transparent=true;ground.renderOrder=-2;
  const bed=new T.Mesh(new T.CircleGeometry(72,48),new T.MeshBasicMaterial({color:'#073849'}));
  bed.rotation.x=-Math.PI/2;bed.position.set(0,-8,mid);group.add(bed);
 }
 ground.rotation.x=-Math.PI/2;ground.position.set(0,.003,mid);
 // Bake all static scenery into one coloured mesh. No environment maps or
 // per-frame reflections; the layer uses the same geometry in both modes.
 const shapes={rock:new T.DodecahedronGeometry(1),pillar:new T.CylinderGeometry(.74,1,1,7),
  box:new T.BoxGeometry(),cone:new T.ConeGeometry(1,1,8),disk:new T.CylinderGeometry(1,1,1,64)};
 const coords=[],colors=[],dummy=new T.Object3D(),v=new T.Vector3(),n=new T.Vector3(),sun=new T.Vector3(-.55,.77,.3);
 function part(kind,color,x,y,z,w,h,d,yaw=0,roll=0,haze=0){
  const g=shapes[kind],a=g.attributes.position,b=g.attributes.normal,c=new T.Color(color);
  dummy.position.set(x,y,z);dummy.rotation.set(0,yaw,roll,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix();
  const mist=new T.Color(theme?.mist||(water?'#b3dbe1':'#f6d7a8'));
  for(let j=0;j<(g.index?.count||a.count);j++){
   const k=g.index?g.index.getX(j):j;
   v.fromBufferAttribute(a,k).applyMatrix4(dummy.matrix);
   n.fromBufferAttribute(b,k).applyQuaternion(dummy.quaternion);
   const light=.65+.64*Math.max(-.6,n.dot(sun));
   const f=Math.min(.96,haze+(water?0:Math.max(0,-v.y)*.026));
   coords.push(v.x,v.y,v.z);
   colors.push(...[c.r,c.g,c.b].map((ch,i)=>ch*light*(1-f)+[mist.r,mist.g,mist.b][i]*f));
  }
 }
 let seed=438;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const falls=[];
 if(theme)theme.build(part,mid,rand);
 else {
 for(let i=0;i<67;i++){
  const a=i*2.4,r=44+rand()*31,h=10+rand()*29;
  part('cone',water?'#367489':'#586781',Math.sin(a)*r,h*.18-5,mid+Math.cos(a)*r,10+rand()*12,h,11,a,.08,.41+rand()*.41);
 }
 function pine(x,y,z,h){
  part('pillar','#573e2d',x,y+h*.34,z,.13,h*.66,.13,0,-.14);
  for(let j=0;j<3;j++){
   const size=h*(.35-.063*j);
   const dx=(j===1?-.21:.14)*h;
   part('rock',j===2?'#508672':'#214d47',x+dx,y+h*(.48+j*.21),z,size*1.27,h*.154,size,j);
   part('rock','#327269',x+dx+size*.5,y+h*(.5+j*.21),z+size*.38,size*.89,h*.13,size*.77,j);
   part('box','#462d2a',x+dx*.53,y+h*(.41+j*.2),z,Math.abs(dx)*1.28,.095,.1,0,Math.sign(dx)*.3);
  }
 }
 for(let i=0;i<34;i++){
  const a=TAU*(i+rand()*.45)/34,r=water?28+rand()*12:31+rand()*21;
  const x=Math.sin(a)*r,z=mid+Math.cos(a)*r;
  const top=water?2+rand()*12:-5+rand()*21,w=water?4+rand()*4:1.9+rand()*4;
  part('pillar',water?'#406469':'#876654',x,(top-26)/2,z,w,top+26,w,a,0,.12);
  part('rock',water?'#577e65':'#ae8057',x,top-.24,z,w*.94,1.25,w*.94,a);
  // Eroded ledges at several heights break up the skyline.
  for(let j=0;j<4;j++){
   const off=a+1.5+(i%3)*.34+j*.74;
   const px=x+Math.sin(off)*w*.71,pz=z+Math.cos(off)*w*.71;
   const apex=top-1-(j%2)*2.7-j*.7;
   part('pillar',water?['#345865','#456f72'][j%2]:['#72584d','#946d50'][j%2],px,(apex-17)/2,pz,w*.41,17+apex,w*.35,a,.027,.1);
   part('rock',water?'#50927b':'#be875d',px,apex,pz,w*.42,.75,w*.36,a);
  }
  if(!water&&i%3===1){
   for(let j=0;j<5;j++)part('rock','#ffedcc',x+Math.cos(j*4)*5,-2.7+Math.sin(j)*1.2,z+Math.sin(j*2)*3,5.8,1.55,3.9,j,0,.39);
  }
  if(i%3!==0)pine(x,top+.5,z,1.9+rand()*3.4);
  if(water&&i%4===1){
   const px=x-Math.sin(a)*(w*.83+.65),pz=z-Math.cos(a)*(w*.83+.65);
   falls.push([px,top,pz,a]);
   for(let k=0;k<8;k++)part('rock','#c5f6f4',px+rand()*3-1.5,.12,pz+rand()*2-1,.55+rand(),rand()*.74,.66);
  }
 }
 if(!water)part('disk','#794831',0,-2.5,mid,radius+.14,5,radius+.14);
 for(let i=0;i<12;i++){
  const a=i*TAU/12,x=Math.sin(a),z=Math.cos(a),r=water?21:16;
  const stone=water?'#58767a':'#744131';
  if(water){
   part('rock','#455a57',x*r,.2,z*r,2.7,1.3,2.1,a);
   if(i%3===0)pine(x*r+1,.73,z*r,4.6);
  }
  const h=water?1.6+rand()*3.5:.6;
  part('pillar',stone,x*r,h*.5,z*r,.4,h,.4,a);
  part('box','#dbad68',x*r,h-.2,z*r,.68,.1,.68,a);
  part('box','#344349',x*r,h,z*r,.84,.21,.84,a);
  if(!water){
   part('box','#ffdb89',x*r,h+.19,z*r,.49,.34,.49,a);
   part('box','#37404a',x*r,h+.4,z*r,.71,.12,.71,a);
   if(i%2===0){
    part('pillar','#642e21',x*r,2.1,z*r,.066,4.2,.066,a);
    part('box','#bb5436',x*r+.52*z,3.2,z*r-.52*x,.95,1.75,.054,a);
    part('box','#ffe6ac',x*r+.52*z,3.32,z*r-.52*x,.38,.38,.086,a,.785);
    part('box','#e3ad5e',x*r+.52*z,2.5,z*r-.52*x,.96,.09,.071,a);
   }
  }
 }
 if(water){
  for(const a of [Math.PI+.23,1.38,-.79]){
   const x=Math.sin(a)*24,z=mid+Math.cos(a)*24;
   for(const side of [-1,1]){
    const px=x+Math.cos(a)*side*3,pz=z-Math.sin(a)*side*3;
    part('pillar','#9a4931',px,3,pz,.43,6.6,.43,a);
    part('pillar','#263b42',px,.65,pz,.56,1.5,.56,a);
    part('pillar','#f4c47b',px,4.95,pz,.46,.19,.46,a);
   }
   for(const [height,width,col] of [[4.7,8.2,'#9c472c'],[6,10,'#a54731'],[6.34,10.55,'#233d42']])
    part('box',col,x,height,z,width,.38,.65,a);
   part('box','#e1ae52',x,5.33,z,.92,1.15,.45,a);
  }
 }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const scenery=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,fog:false}));
 group.add(scenery);for(const shape of Object.values(shapes))shape.dispose();
 if(water){
  const pos=[];
  for(const [x,h,z,a] of falls){
   const dx=Math.cos(a)*1.52,dz=-Math.sin(a)*1.52;
   const A=[x-dx,0,z-dz],B=[x+dx,0,z+dz],C=[x+dx,h,z+dz],D=[x-dx,h,z-dz];
   pos.push(...A,...B,...C,...A,...C,...D);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  shader(g,`
   void main(){
    float u=sin((p.x+p.z)*10.+.21*sin(p.y*2.+time*7.));
    float v=sin(p.y*3.+time*11.+u);
    gl_FragColor=vec4(mix(vec3(.15,.52,.61),vec3(.74,1.,1.),.52+.29*u+.18*v),1.);
   `,{side:T.DoubleSide});
 }
 const haze=shader(new T.PlaneGeometry(152,152),`
  void main(){
   vec2 q=p.xz*.22+vec2(.31*time,0.);
   float a=sin(q.x+sin(q.y))+cos(q.y*1.35+sin(q.x*1.7));
   gl_FragColor=vec4(mix(vec3(.52,.51,.51),vec3(1.15,.93,.68),.54+a*.21),1.);
  `);
 haze.rotation.x=-Math.PI/2;haze.position.y=-4;haze.visible=!water;
 const shadow=shader(new T.PlaneGeometry(1,1),`
  void main(){
   vec2 delta=(p.xz-beast.xz)/vec2(2.6,1.2);
   float m=smoothstep(.0,1.,1.-length(delta));
   gl_FragColor=vec4(.023,.029,.04,m*clamp(.76-.074*beast.y,.2,.72));
  `,{transparent:true,depthWrite:false});
 shadow.rotation.x=-Math.PI/2;shadow.scale.setScalar(6);shadow.visible=!water;
 if(theme){
  const animate=theme.weather(group,mid);
  return {group,update(t,state,player,boss,low,reduced){
   uniforms.storm.value=state.mechanics?.night?1:state.combatStage===3?.65:0;
   uniforms.time.value=reduced?0:t;
   uniforms.foot.value.copy(player);uniforms.beast.value.copy(boss);
   shadow.position.set(boss.x,.016,boss.z);shadow.visible=!state.hidden;
   animate(t,state,low,reduced,boss);
  }};
 }
 const spray=new T.InstancedMesh(new T.OctahedronGeometry(.065),new T.MeshBasicMaterial({color:'#d8fcff'}),42);
 spray.frustumCulled=false;group.add(spray);
 const rainCount=340,lines=new Float32Array(rainCount*6);
 const rainGeo=new T.BufferGeometry(),rainPos=new T.BufferAttribute(lines,3);
 rainGeo.setAttribute('position',rainPos);
 const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:water?'#cdefff':'#ffefbd',transparent:true,opacity:.47,depthWrite:false}));
 rain.frustumCulled=false;group.add(rain);
 const ribbons=[];
 for(let k=0;k<4;k++){
  const g=new T.PlaneGeometry(1,1,38,1);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({color:k%2?'#ceffff':water?'#5ccffa':'#7be4cf',side:T.DoubleSide,transparent:true,opacity:.51,depthWrite:false}));
  m.frustumCulled=false;group.add(m);ribbons.push(m);
 }
 let last=-1,nextFoot=0,nextWake=0,cursor=0,intensity=0;
 const previous=new T.Vector3();
 function ripple(p,size){uniforms.ripples.value[cursor++%6].set(p.x,p.z,0,size);}
 function update(t,state,player,boss,low,reduced){
  if(last<0||t<last||t-last>1){
   nextFoot=nextWake=0;intensity=0;previous.copy(player);
   for(const r of uniforms.ripples.value)r.z=2;
  }
  const dt=Math.max(0,Math.min(.1,t-last));last=t;
  const a=state.action,kind=a?.type,age=a?.age||0;
  const ocean=kind==='dragon-sky-ocean',storm=kind==='eagle-tempest',gust=kind==='eagle-fan'&&!a.reversed&&age>=a.parameters.windup&&age<a.parameters.windup+.48;
  const q=state.mechanics?.challenge;
  uniforms.drain.value=water&&q?.active?1-q.time/3:0;
  const stormTarget=state.combatStage===3||ocean||storm?1:state.combatStage===2?.31:0;
  intensity=T.MathUtils.damp(intensity,stormTarget,2,dt);
  uniforms.storm.value=intensity;
  uniforms.time.value=reduced?0:t;
  uniforms.foot.value.copy(player);uniforms.beast.value.copy(boss);
  shadow.position.set(boss.x,.016,boss.z);
  if(water){
   wake(state.mechanics?.swimPath,reduced?0:t,low,reduced);
   for(const r of uniforms.ripples.value)r.z+=dt;
   if(t>=nextFoot&&player.distanceToSquared(previous)>.06){
    ripple(player,.59);nextFoot=t+.18;previous.copy(player);
   }
   if(t>=nextWake){ripple(boss,state.mechanics.submerged?.58:1.2);nextWake=t+.26;}
  }
  spray.visible=water&&!reduced;
  if(spray.visible){
   let count=0;
   for(const r of uniforms.ripples.value){
    if(r.z>.56)continue;
    for(let i=0;i<(low?4:7);i++){
     const a=i*2.4+r.x+r.y,d=(.14+r.z*1.55)*r.w;
     dummy.position.set(r.x+d*Math.sin(a),.025+Math.sin(Math.PI*r.z/.56)*(.33+.14*Math.cos(i*4))*r.w,r.y+d*Math.cos(a));
     dummy.rotation.set(0,a,-.67);dummy.scale.set(.68*r.w,1.48*r.w,.7*r.w);
     dummy.updateMatrix();spray.setMatrixAt(count++,dummy.matrix);
    }
   }
   spray.count=count;spray.instanceMatrix.needsUpdate=true;
  }
  rain.visible=!reduced&&(!water||intensity>.35);
  if(rain.visible){
   const count=Math.floor((low?.46:1)*(water?rainCount*intensity:48+110*intensity));
   for(let i=0;i<count;i++){
    const x=((i*17.312+t*(water?1:6))%38)-19,z=mid+(i*5.193)%36-18;
    const y=water?15-((i*3.42+t*13)%15):.25+(i*5.37)%9+.19*Math.sin(i+t);
    const j=i*6;lines[j]=x;lines[j+1]=y;lines[j+2]=z;
    lines[j+3]=x+(water?.034:.47);lines[j+4]=y-(water?.43:.04);lines[j+5]=z;
   }
   rainPos.needsUpdate=true;rainGeo.setDrawRange(0,count);
  }
  const eye=state.entities.find(e=>e.kind==='storm-eye'||e.kind==='vortex');
  const column=ocean&&age<3.8&&!q?.active,absorb=kind==='dragon-absorb'&&age<1.12;
  for(const [k,ribbon] of ribbons.entries()){
   ribbon.visible=!!(column||absorb||eye||gust)&&(!low||k<3);
   if(!ribbon.visible)continue;
   const attr=ribbon.geometry.attributes.position;
   const dir=a?.gust;
   for(let i=0;i<attr.count;i++){
    const q=(i%39)/38,edge=i>=39?1:0;
    const theta=q*7.7+(reduced?0:t*4.6)+k*TAU/4;
    if(gust&&dir){
     const d=Math.max(0,(age-a.parameters.windup)*46)+q*8,side=(k-1.5)*1.57+.4*Math.sin(theta);
     attr.setXYZ(i,boss.x+dir[0]*d+dir[2]*side,1+(1-q)*1.2+edge*.16,boss.z+dir[2]*d-dir[0]*side);
    }else{
     const r=column?1.85-.87*Math.sin(q*Math.PI):absorb?6*(1-q)+.16:(eye?.radius||3)*(.47+.48*q);
     const y=column?Math.max(.1,boss.y+1.2)*q:absorb?.1+q*q*1.8:q*(eye?.radius||1)*.84;
     const x=column||absorb?boss.x:eye.position[0],z=column||absorb?boss.z:eye.position[2];
     attr.setXYZ(i,x+r*Math.sin(theta),.06+y+edge*(column?1.15:.42)*Math.sin(q*Math.PI),z+r*Math.cos(theta));
    }
   }
   attr.needsUpdate=true;
  }
 }
 return {group,update};
}

export function createGuardianArena(scene,environment){
 const cache=new Map();
 return function draw(id,view,state,player,boss,time,low,reduced,render){
  if(!state||!['wind','water','earth','fire','lightning','wood','ice','light','dark'].includes(id))return render();
  if(!cache.has(id)){
   // Keep only the current arena resident on phones during long runs.
   for(const old of cache.values())old.group.traverse(o=>{
    if(o.isInstancedMesh)o.dispose();
    o.geometry?.dispose();o.material?.dispose();
   });
   cache.clear();cache.set(id,landscape(id));
  }
  const arena=cache.get(id),hidden=[];
  const hide=o=>{if(o.visible&&o!==scene&&!o.isLight){o.visible=false;hidden.push(o);}};
  for(const o of environment)hide(o);
  if(view!==scene)for(const o of view.children)hide(o);
  scene.add(arena.group);
  try{
   arena.update(time,state,player,boss,low,reduced);
   return render();
  }finally{
   arena.group.removeFromParent();
   for(const o of hidden)o.visible=true;
  }
 };
}
