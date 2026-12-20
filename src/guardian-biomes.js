// Each backdrop is baked once. All weather uses a single instanced draw.
import * as T from 'three';
const palettes={
 fire:['#ff9c59','#391930','#54303a','#ffb250','#60363c','#342637'],
 earth:['#ffdeb1','#68a1bb','#b28864','#fbe2a8','#d1a475','#935e41'],
 lightning:['#9e92bd','#171c3a','#4a455f','#d4bcff','#534a73','#363956'],
 ice:['#cdeffd','#4381b6','#92bcd6','#ffffff','#aadbec','#5684a0'],
 wood:['#c0d594','#174859','#366456','#ffdf69','#719b48','#15473e'],
 light:['#ffe3a0','#628fcc','#d9bb87','#ffdd72','#fff6df','#b0813b'],
 dark:['#873651','#100f25','#36243a','#cc89ff','#512a45','#20192e']
};
const rgb=color=>'vec3('+new T.Color(color).toArray().map(x=>x.toFixed(5)).join(',')+')';
export function biome(id,mid){
 if(!Object.hasOwn(palettes,id))return null;
 const [mist,zenith,ground,spark,bright,shade]=palettes[id];
 const fire=id==='fire',earth=id==='earth',wood=id==='wood',gold=id==='light',ice=id==='ice',night=id==='dark',storm=id==='lightning';
 const sky=`
 void main(){
  vec3 v=normalize(p-cameraPosition);
  float d=distance(v,normalize(vec3(-.38,.31,-1.)));
  vec3 col=mix(${rgb(mist)},${rgb(zenith)},smoothstep(-.02,.52,v.y));
  float cloud=sin(v.x*13.+time*.04+sin(v.y*32.))+sin(v.y*34.+v.z*6.)+sin(v.z*26.-time*.06);
  col=mix(col,${rgb(mist)},smoothstep(.2,2.8,cloud)*.24);
  col+=${night?'vec3(1.1,.036,.05)':'vec3(1.3,.91,.52)'}*(.46*exp(-6.*d)+1.-smoothstep(.12,.125,d));
  col*=(1.-storm*.36);
  ${storm?'col+=vec3(.44,.34,.65)*pow(max(0.,sin(time*1.8)),58.);':''}
  gl_FragColor=vec4(col,1.);
 `;
 const floor=`
 void main(){
  vec2 q=p.xz-vec2(0.,${mid.toFixed(2)});
  float r=length(q),angle=atan(q.y,q.x);
  float grain=sin(q.x*1.28+sin(q.y*2.))+cos(q.y*1.54+cos(q.x*1.96));
  float seam=min(abs(sin(q.x*.84+q.y*.43+.21*grain)),abs(sin(q.y*.93-q.x*.19+.27*grain)));
  vec3 col=${rgb(ground)}*(.94+.055*grain+.07*sin(q.x*.31-q.y*.41));
  ${fire?`
    col*=.63+.36*smoothstep(.04,.24,seam);
    col+=vec3(1.15,.153,.016)*(1.-smoothstep(.0,.038+storm*.045,seam))*(.63+.2*sin(time*2.+q.y)+.4*storm);
    col+=vec3(.8,.09,.004)*smoothstep(15.8,18.,r);`:''}
  ${earth?`
    col*=.74+.26*smoothstep(.01,.08,seam);
    col+=vec3(.04,.022,.01)*sin(2.3*r+grain*.32);`:''}
  ${ice||storm?`
    float f=1.-abs(normalize(p-cameraPosition).y);
    col=mix(col,${rgb(mist)},f*f*.38);
    col+=vec3(.16,.19,.24)*(1.-smoothstep(.0,.03,seam))*smoothstep(.12,1.6,grain);
    vec2 delta=p.xz-beast.xz;
    vec2 axis=normalize(beast.xz-cameraPosition.xz+vec2(.001));
    float w=dot(delta,vec2(-axis.y,axis.x))+.075*grain;
    col*=1.-.31*(1.-smoothstep(.0,1.25,abs(w)))*(1.-smoothstep(.1,4.,abs(dot(delta,axis)+1.)));
    col+=vec3(.17,.2,.29)*smoothstep(1.3,2.,grain)*f;`:''}
  ${gold?`
    float tiles=min(abs(sin(r*1.28)),abs(sin(angle*12.))*r);
    col*=.8+.2*smoothstep(.01,.06,tiles);
    float inlay=min(abs(r-10.5),abs(r-8.-1.7*cos(angle*12.)));
    col=mix(col,vec3(.62,.33,.063),1.-smoothstep(.065,.11,inlay));`:''}
  ${wood?`
    col*=.78+.22*sin(q.x*.78+cos(q.y)+.35*grain+time*.22);
    col=mix(col,vec3(.068,.36,.32),smoothstep(15.7,17.,r));`:''}
  ${night?`
    col*=.65+.15*grain;
    col+=vec3(.11,.043,.136)*(.5+.5*sin(q.y*.6+q.x*.33+time*.45+grain*.44));
    col*=1.-storm*.57;`:''}
  col+=${rgb(spark)}*(1.-smoothstep(.018,.088,abs(r-15.86)))*.75;
  col*=1.-.4*exp(-1.4*dot(p.xz-foot.xz,p.xz-foot.xz));
  gl_FragColor=vec4(col,1.);
 `;
 function build(part,mid,rand){
  for(let i=0;i<42;i++){
   const a=i*2.4,h=19+rand()*34,r=53+rand()*22,x=Math.sin(a)*r,z=mid+Math.cos(a)*r;
   part('cone',shade,x,1,z,16,h,16,a,0,.38+rand()*.45);
   if(ice)part('cone','#edfaff',x,h*.35,z,5.3,h*.32,5.3,a);
  }
  if(gold)part('disk',shade,0,-2.7,mid,16.25,5.4,16.25);
  for(let i=0;i<30;i++){
   const a=(i+rand()*.56)*Math.PI/15,r=23+rand()*12,h=4+rand()*14,x=Math.sin(a)*r,z=mid+Math.cos(a)*r;
   if(wood||night){
    const bark=night?'#211823':'#5b4236';
    part('pillar',bark,x,h*.45,z,1.2,h,1.3,a,.11);
    if(wood)for(let j=0;j<6;j++){
     const u=rand()*6.28,d=rand()*3;
     part('rock',j%2?shade:bright,x+d*Math.cos(u),.26,z+d*Math.sin(u),1.5,.83,1.4,u);
    }
    for(let j=0;j<5;j++){
     const b=a+j*1.9,X=x+Math.sin(b)*2,Z=z+Math.cos(b)*2,y=h*(.42+j*.11);
     part('pillar',bark,X,y,Z,.31,5.9,.37,b-Math.PI/2,-.81);
     part('rock',bark,x+Math.sin(b)*1.4,.23,z+Math.cos(b)*1.4,.66,.83,2.5,b);
     if(wood)for(let k=0;k<3;k++)part('rock',[shade,bright,'#43935a'][k],X+Math.cos(b+k)*1.9,y+2+k*.47,Z+Math.sin(b+k)*1.8,3.8,1.35,3.1,b+k);
    }
    if(night&&i%3===0){
     for(let k=0;k<3;k++)part('box','#564555',x+k*1.23,1,z,1.1,3+rand()*2,1,a,.16);
     part('box','#594054',x+1,3.6,z,5,.75,1,a,.34);
    }
   }else if(gold){
    const H=i%3===0?12:7;
    part('pillar',bright,x,H/2,z,1.08,H,1.08,a);
    for(const y of [.6,1.2,H-.6,H])part('pillar',shade,x,y,z,1.35,.31,1.35,a);
    part('cone','#fff4a6',x,H+1,z,1.05,2.2,1.05,a);
    for(let j=0;j<4;j++)part('rock','#fff9ea',x+rand()*5,-2+rand()*2,z+rand()*6,6,1.6,5,j);
   }else if(ice||storm){
    part('rock',shade,x,1,z,5,3,5,a);
    for(let j=-1;j<2;j++){
     const H=h*(j===0?1:.32+rand()*.43);
     const b=a+rand()*1.3,dx=Math.cos(b),dz=-Math.sin(b),lean=j*.45+.17;
     const X=x+dx*2*j,Z=z+dz*2*j;
     for(let k=0;k<2;k++){
      const y=H*(k?.917:.4);
      part(k?'cone':'pillar',k?(ice?'#e0faff':'#ad92fe'):(j?bright:shade),X+dx*y*Math.sin(lean),y*Math.cos(lean),Z+dz*y*Math.sin(lean),k?1.11:1.4,H*(k?.21:.85),k?1.11:1.4,b,-lean);
     }
     part('rock',ice?'#eafcff':bright,X,2,Z,2.7,1.3,2.8,a);
    }
   }else{
    const w=3+rand()*3,cap=fire?'#362332':'#e8b176';
    for(let j=0;j<5;j++){
     const u=a+j*1.29,d=j?w*.68:0,H=j?h*(.33+rand()*.57):h;
     const X=x+Math.cos(u)*d,Z=z+Math.sin(u)*d,R=j?w*.52:w;
     part('pillar',j%2?shade:bright,X,H*.42,Z,R,H*1.13,R*.92,u,.06,.08);
     part('rock',cap,X,H*.95,Z,R*.88,.74,R*.88,u,.05);
     if(earth){
      for(const f of [.36,.61,.84])part('pillar',shade,X,H*f,Z,R*(1-f*.23),.14+rand()*.37,R*(1-f*.23),u,.07);
     }else{
      part('rock','#ff4e13',X,H*.91,Z,R*.87,.35,R*.84,u,.03);
      if(j===0&&i%3===0){
       part('cone','#ff6620',X,H+1,Z,R*.46,3.2,R*.45,u);
       for(let k=0;k<4;k++)part('rock','#53343d',X+k*.7,H+2.6+k*1.46,Z,R*.4+k*.49,1.78,R*.6,u,.2,.18+k*.12);
      }
     }
    }
   }
   if(!gold)for(let j=0;j<4;j++){
    const d=17.6+rand()*3,b=a+j*.044;
    part('rock',j%2?shade:bright,Math.sin(b)*d,.17,mid+Math.cos(b)*d,.28+rand(),rand()*.94,.62,b);
   }
  }
 }
 function weather(group,mid){
  const particles=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:spark,fog:false}),180);
  particles.frustumCulled=false;group.add(particles);
  const dummy=new T.Object3D();
  const blades=gold?new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:'#ffce50'}),24):null;
  if(blades){blades.frustumCulled=false;group.add(blades);}
  const marks=[],last=new T.Vector3();let step=0,previous=-1;
  const prints=ice||earth||storm?new T.InstancedMesh(new T.OctahedronGeometry(1),
   new T.MeshBasicMaterial({color:ice?'#5895ae':earth?'#d9ad79':'#beadff',transparent:true,opacity:.55,depthWrite:false}),48):null;
  if(prints){prints.frustumCulled=false;group.add(prints);}
  return (time,state,low,reduced,boss)=>{
   const t=reduced?0:time,ultimate=state.action?.role==='ultimate';
   const count=Math.floor((low?.5:1)*(ultimate?180:state.combatStage===3?130:68));
   particles.count=count;
   for(let i=0;i<count;i++){
    const f=(i*.618+t*(storm?1.45:ice?.24:.135))%1;
    const x=((i*19.23+t*(ice&&ultimate?7:.54))%40)-20,z=mid+(i*4.35)%40-20;
    dummy.position.set(x,earth?f*.83:night?f*2.1:(ice||storm?1-f:f)*10,z);
    const size=.018+.019*(i%4)/3;
    dummy.scale.set(size,storm?.32:fire?.084:size,size);
    dummy.rotation.z=storm?.17:t+i;dummy.updateMatrix();particles.setMatrixAt(i,dummy.matrix);
   }
   particles.instanceMatrix.needsUpdate=true;
   if(blades){
    blades.count=state.mechanics?.feathersOnWing??24;
    const yaw=state.offset.yaw||0;
    for(let i=0;i<blades.count;i++){
     const side=i%2?1:-1,u=Math.floor(i/2)/11;
     const dx=side*(.78+u*2.38),dz=-.72-u*.36;
     dummy.position.set(boss.x+dx*Math.cos(yaw)+dz*Math.sin(yaw),boss.y+1.45+u*(.94+.44*Math.sin(t*2.6)),boss.z+dz*Math.cos(yaw)-dx*Math.sin(yaw));
     dummy.rotation.set(.3,yaw,side*(.26+u*.56),'YXZ');dummy.scale.set(.083,.45+u*.19,.08);
     dummy.updateMatrix();blades.setMatrixAt(i,dummy.matrix);
    }
    blades.instanceMatrix.needsUpdate=true;
   }
   if(!prints)return;
   if(time<previous||time-previous>1){last.copy(boss);marks.length=0;}
   previous=time;
   const dx=boss.x-last.x,dz=boss.z-last.z,d=Math.hypot(dx,dz);
   if(!reduced&&d>(storm?.32:1.16)&&boss.y<2.2){
    const side=(step++%2?1:-1)*.48;
    marks.push({x:boss.x+side*dz/d,z:boss.z-side*dx/d,at:t,a:Math.atan2(dx,dz)});
    last.copy(boss);
   }
   const life=ice?2.6:storm?.32:.64;
   let n=0;
   while(marks.length&&(marks.length>12||t-marks[0].at>life))marks.shift();
   for(const p of marks){
    const age=(t-p.at)/life;
    for(let j=0;j<4;j++){
     const x=(j-2)*.13,z=j?.2:0;
     dummy.position.set(p.x+(j?x*Math.cos(p.a):0)+z*Math.sin(p.a),ice?.023:earth?.06+age*.42:.76+j*.3,p.z+z*Math.cos(p.a)-(j?x*Math.sin(p.a):0));
     dummy.rotation.set(0,p.a,0);
     if(ice)dummy.scale.set(j?.066:.17,.018,j?.09:.16);
     else if(storm)dummy.scale.set(.046,.07,.89);
     else dummy.scale.setScalar(.13+age*.28);
     dummy.scale.multiplyScalar(1-age);dummy.updateMatrix();prints.setMatrixAt(n++,dummy.matrix);
    }
   }
   prints.count=reduced?0:n;prints.instanceMatrix.needsUpdate=true;
  };
 }
 return {mist,sky,floor,build,weather,radius:gold?16.1:48};
}
