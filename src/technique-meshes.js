import * as T from 'three';
import library from '../assets/spell-effects.json' with {type:'json'};

// One indexed mesh per technique. The last three shorts pack sRGB + stroke
// position, motion type and phase. Geometry is shared by every live instance.
export const EFFECT_IDS=Object.freeze(Object.keys(library));
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function decode(entry){
  const src=new Int16Array(bytes(entry.v).buffer),count=src.length/6;
  const position=new Float32Array(count*3),tint=new Uint8Array(count*3),stroke=new Uint8Array(count*3);
  for(let i=0;i<count;i++)for(let j=0;j<3;j++){
    position[i*3+j]=src[i*6+j]/4096;
    const pair=src[i*6+j+3]+32768;
    tint[i*3+j]=pair&255;stroke[i*3+j]=pair>>8;
  }
  const geometry=new T.BufferGeometry();
  geometry.setIndex(new T.BufferAttribute(new Uint16Array(bytes(entry.i).buffer),1));
  geometry.setAttribute('position',new T.BufferAttribute(position,3));
  geometry.setAttribute('tint',new T.BufferAttribute(tint,3,true));
  geometry.setAttribute('stroke',new T.BufferAttribute(stroke,3));
  geometry.computeVertexNormals();geometry.computeBoundingSphere();geometry.boundingSphere.radius+=.16;
  return geometry;
}
const vertexShader=`
attribute vec3 tint,stroke;
uniform float clockTime, motion;
varying vec3 hue;
varying float shine,distToEye,edge;
void main(){
  float u=stroke.x/255.,mode=stroke.y,phase=stroke.z*.02464;
  float t=clockTime*motion;
  vec3 p=position;
  float a=u*9.-t*7.+phase;
  if(mode>2.5){
    float k=floor(t*17.);
    p.xz+=.084*motion*sin(u*3.14159)*vec2(sin(51.1*k+u*36.+phase),cos(k*35.7+u*16.));
  }else if(mode>1.5){
    p.xy+=motion*u*.086*vec2(sin(a),cos(a+u*3.));
  }else if(mode>.5){
    p+=motion*.051*u*vec3(sin(a),sin(a*.81+1.4),cos(a));
  }
  shine=pow(max(0.,cos(u*6.283-t*5.4+phase)),6.)*motion;
  hue=pow(tint,vec3(2.2));
  vec4 mv=modelViewMatrix*vec4(p,1.);
  distToEye=length(mv.xyz);
  edge=1.-abs(dot(normalize(normalMatrix*normal),normalize(-mv.xyz)));
  gl_Position=projectionMatrix*mv;
}`;
const fragmentShader=`
uniform float opacity;
varying vec3 hue;
varying float shine,distToEye,edge;
void main(){
  float rim=pow(clamp(edge,0.,1.),2.);
  vec3 color=hue*(1.17+rim*.66+shine*.98)+vec3(.068,.059,.054)*shine;
  gl_FragColor=vec4(color,opacity*smoothstep(.58,1.92,distToEye));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const forward=new T.Vector3(0,0,1);
export function createEffectPool(parent,limit=64){
  const meshes=[],geometry=new Map(),direction=new T.Vector3();
  let used=0,budget=limit,clock=0,motion=1;
  function begin(time,reduced=false,low=false){
    used=0;clock=time;motion=reduced?0:1;budget=low?Math.ceil(limit*.42):limit;
  }
  function draw(id,p,size=1,alpha=1,dir=null){
    if(used>=budget||!Object.hasOwn(library,id)||alpha<=.004||!p)return null;
    if(!geometry.has(id))geometry.set(id,decode(library[id]));
    let m=meshes[used];
    if(!m){
      const material=new T.ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthWrite:false,
        side:T.DoubleSide,uniforms:{clockTime:{value:0},motion:{value:1},opacity:{value:1}}});
      material.forceSinglePass=true;
      material.userData.guardianShared=true;
      m=new T.Mesh(geometry.get(id),material);m.renderOrder=2;
      meshes.push(m);
    }
    used++;
    if(m.parent!==parent)parent.add(m);
    m.visible=true;m.geometry=geometry.get(id);m.name='technique-'+id;
    if(p.isVector3)m.position.copy(p);else m.position.fromArray(p);
    if(typeof size==='number')m.scale.setScalar(size);else m.scale.fromArray(size);
    m.quaternion.identity();
    if(dir){
      if(dir.isVector3)direction.copy(dir);else direction.fromArray(dir);
      if(direction.lengthSq()>1e-8)m.quaternion.setFromUnitVectors(forward,direction.normalize());
    }
    const u=m.material.uniforms;
    // Reset per draw: the next user of this slot may be a flame or a wave.
    const stone=library[id].element==='earth';
    u.clockTime.value=stone?0:clock;u.motion.value=stone?0:motion;u.opacity.value=alpha;
    return m;
  }
  function line(id,a,b,r,alpha){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],length=Math.hypot(x,y,z);
    if(length<.01)return;
    return draw(id,[a[0]+x*.5,a[1]+y*.5,a[2]+z*.5],[r,r,length],alpha,[x,y,z]);
  }
  function end(){for(let i=used;i<meshes.length;i++)meshes[i].visible=false;}
  function clear(){used=0;for(const m of meshes)m.removeFromParent();}
  function dispose(){
    clear();for(const m of meshes)m.material.dispose();meshes.length=0;
    for(const g of geometry.values())g.dispose();geometry.clear();
  }
  return {begin,draw,line,end,clear,dispose,get motion(){return motion;},get count(){return used;}};
}
