import * as T from 'three';
import props from './ultimate-props.json' with {type:'json'};

// Secondary set for shots outside the arena. A scrolling noise texture replaces
// volumetric clouds and keeps the sky, underwater and soil passes to one draw.
function backdrop(){
  let seed=482;
  const noise=new Uint8Array(128*128);
  for(let i=0;i<noise.length;i++){seed=seed*16807%2147483647;noise[i]=seed%256;}
  const texture=new T.DataTexture(noise,128,128,T.RedFormat);
  texture.magFilter=texture.minFilter=T.LinearFilter;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.needsUpdate=true;
  const uniforms={noiseMap:{value:texture},t:{value:0},mode:{value:0},tint:{value:new T.Color()}};
  const m=new T.ShaderMaterial({uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 vDir;
      void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 vDir;
    uniform sampler2D noiseMap;
    uniform float t,mode;
    uniform vec3 tint;
    float n(vec2 v){return texture2D(noiseMap,v/128.).r;}
    void main(){
      vec3 d=normalize(vDir);
      vec2 uv=d.xz/(.3+abs(d.y)) + d.xy*.37;
      vec2 q=uv*3.6+vec2(t*.33,0.);
      float f=.52*n(q)+.25*n(q*2.3)+.15*n(5.*q)+.08*n(q*13.);
      vec3 c;
      if(mode<.5){
        float rim=1.-smoothstep(.0,.24,abs(d.y+.33));
        float stars=pow(n(uv*80.),38.)*2.5;
        c=mix(vec3(.006,.009,.041)+tint*f*.032+stars,vec3(.035,.19,.45)+vec3(.45,.55,.64)*f,smoothstep(.25,.39,-d.y));
        c+=rim*vec3(.24,.56,.91);
      }else if(mode<1.5){
        float rays=pow(n(vec2(uv.x*16.+sin(t*2.+uv.y),t*.3)),3.);
        c=mix(vec3(.002,.022,.066),vec3(.028,.63,.83),smoothstep(-.68,.95,d.y)*(.65+f*.39));
        c+=vec3(.15,.47,.53)*(rays*.54+smoothstep(.7,.92,d.y)*f);
      }else if(mode<2.5){
        c=mix(vec3(.007,.003,.002),vec3(.32,.13,.045),f*f)+tint*.09*pow(n(q*5.),12.);
      }else{
        float clouds=smoothstep(.29,.76,f);
        c=mix(vec3(.008,.01,.026),tint*.35,clouds)+tint*(.16+.44*pow(max(0.,d.y),5.))*f;
      }
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`});
  const mesh=new T.Mesh(new T.SphereGeometry(200,28,16),m);
  mesh.renderOrder=-90;
  return mesh;
}
function addCloudLayer(noiseMap){
  const layer=new T.Mesh(new T.PlaneGeometry(440,440),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{noiseMap,t:{value:0},amount:{value:0},tint:{value:new T.Color()}},
    vertexShader:`varying vec2 pos;
      void main(){pos=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 pos;
      uniform sampler2D noiseMap;
      uniform float t,amount;
      uniform vec3 tint;
      void main(){
        vec2 q=pos*.002+t*.001;
        float n=.51*texture2D(noiseMap,q).r+.3*texture2D(noiseMap,q*2.63).r+.19*texture2D(noiseMap,q*7.).r;
        float fog=smoothstep(9.,25.,length(pos)+n*6.);
        gl_FragColor=vec4(tint*(.24+n*.75),fog*amount);
        #include <colorspace_fragment>
      }`
  }));
  layer.rotation.x=-Math.PI/2;
  return layer;
}
const tau=2*Math.PI;
const glowTint=new T.Color();
export function createUltimateStage(arena,camera,spellModels){
  const set=new T.Scene(),root=new T.Group(),sky=backdrop(),sun=new T.DirectionalLight(0xffeacc,2.3);
  sun.position.set(5,8,2);set.add(new T.HemisphereLight(0xd4e6ff,0xb07857,1.7),sun);
  root.name='ultimate-stage';root.add(sky);
  // A high-altitude cloud layer obscures the outer edge of the arena map.
  const atmosphere=addCloudLayer(sky.material.uniforms.noiseMap);
  root.add(atmosphere);
  const shades=[];
  const shapes={},meshes=new Map();
  for(const [id,[vertices,triangles]] of Object.entries(props)){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(triangles);
    g.computeVertexNormals();shapes[id]=g;
  }
  shapes.Ball=new T.SphereGeometry(1,24,16);
  shapes.Gem=new T.OctahedronGeometry(1);
  shapes.Cone=new T.ConeGeometry(1,2,6);
  shapes.Ring=new T.RingGeometry(.97,1,64);
  shapes.Pool=new T.CircleGeometry(1,64);
  const add=o=>{root.add(o);return o;};
  const shine=new Uint8Array(64*64*4);
  for(let i=0;i<64*64;i++){
    const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32;
    shine.set([255,255,255,255*Math.max(0,1-r)**3],i*4);
  }
  const glowMap=new T.DataTexture(shine,64,64);
  glowMap.magFilter=T.LinearFilter;glowMap.needsUpdate=true;
  const glows=[];
  let used=0,partCount=0,lineCount=0,limit=0;
  const particles=add(new T.InstancedMesh(shapes.Gem,new T.MeshBasicMaterial({transparent:true,depthWrite:false}),180));
  const lineBuffer=new T.BufferAttribute(new Float32Array(7200*3),3).setUsage(T.DynamicDrawUsage);
  const trails=add(new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})));
  trails.material.forceSinglePass=true;trails.geometry.setAttribute('position',lineBuffer);
  particles.frustumCulled=trails.frustumCulled=false;
  const tmp=new T.Object3D(),eye=new T.Vector3(),look=new T.Vector3();
  function start(a,p){
    root.visible=true;
    used=partCount=lineCount=0;limit=a.low?64:150;
    for(const o of meshes.values())o.visible=false;
    for(const g of glows)g.visible=false;
    for(const dog of shades)dog.visible=false;
    trails.material.color.setHex(a.color);trails.material.opacity=.84;
    particles.material.opacity=.95;
    const u=sky.material.uniforms;
    u.tint.value.setHex(a.color);u.t.value=p*3;
  }
  function shot(a,id,pos,target,fov=54,mode=-1,roll=0){
    a.shot=id;
    const useSet=mode>=0;
    const parent=useSet?set:arena;
    if(root.parent!==parent)parent.add(root);
    sky.visible=useSet;sky.material.uniforms.mode.value=mode;
    atmosphere.visible=!useSet&&pos[1]>24;
    if(atmosphere.visible){
      atmosphere.position.set(a.center[0],Math.min(21,pos[1]-.5),a.center[2]);
      const u=atmosphere.material.uniforms;
      u.t.value=a.age;u.amount.value=T.MathUtils.smoothstep(pos[1],24,36);
      u.tint.value.setHex(a.style==='jacob'?0xffda91:0xadc6e9);
    }
    eye.fromArray(pos);sky.position.copy(eye);look.fromArray(target);
    root.localToWorld(eye);root.localToWorld(look);
    camera.position.copy(eye);camera.up.set(0,1,0);camera.lookAt(look);
    if(roll)camera.rotateZ(roll);
    camera.fov=fov;camera.updateProjectionMatrix();
  }
  function item(key,id,color,position,scale,opacity=1,rotation=[0,0,0]){
    let m=meshes.get(key);
    if(!m){
      const lit=id==='Basalt'||id==='Leaf'||id==='Root';
      const Material=lit?T.MeshLambertMaterial:T.MeshBasicMaterial;
      m=add(new T.Mesh(shapes[id],new Material({side:T.DoubleSide,transparent:true,depthWrite:lit||id==='Ball',fog:false})));
      m.material.forceSinglePass=true;meshes.set(key,m);
    }
    if(id==='Basalt'||id==='Root'||id==='Leaf'){
      m.material.emissive.setHex(color).multiplyScalar(.42);
    }
    m.visible=opacity>.001;m.material.color.setHex(color);m.material.opacity=opacity;
    m.position.fromArray(position);m.rotation.set(...rotation);
    if(typeof scale==='number')m.scale.setScalar(scale);else m.scale.fromArray(scale);
    return m;
  }
  function glow(pos,size,color,opacity=1){
    const g=glows[used]??=add(new T.Sprite(new T.SpriteMaterial({map:glowMap,depthWrite:false,blending:T.AdditiveBlending,fog:false})));
    used++;g.visible=true;g.position.fromArray(pos);g.material.color.setHex(color);g.material.opacity=opacity;g.scale.setScalar(size);
  }
  function shard(x,y,z,w,h,angle,color){
    if(partCount>=limit)return;
    tmp.position.set(x,y,z);tmp.rotation.set(0,angle*.21,angle);tmp.scale.set(w,h,w);tmp.updateMatrix();
    particles.setMatrixAt(partCount,tmp.matrix);particles.setColorAt(partCount++,glowTint.setHex(color));
  }
  // A ribbon is emitted into a single reusable vertex buffer, including bolts,
  // eddies, fracture lines and falling streaks.
  function ribbon(steps,sample){
    if(lineCount+6*steps>lineBuffer.count)return;
    let prev=sample(0);
    const vertex=(v,k)=>lineBuffer.setXYZ(lineCount++,v[0]+k*v[3],v[1]+k*v[4],v[2]+k*(v[5]||0));
    for(let i=1;i<=steps;i++){
      const b=sample(i/steps);
      vertex(prev,0);vertex(prev,1);vertex(b,0);vertex(b,0);vertex(prev,1);vertex(b,1);prev=b;
    }
  }
  function scatter(a,p,center,r,h,fall=false){
    const [x,y,z]=center;
    for(let i=0;i<limit;i++){
      const alpha=i*2.4+p*2,t=(i*.618+p*1.24)%1,rad=r*(.18+(i*.37)%1);
      shard(x+Math.cos(alpha)*rad,y+(fall?1-t:t)*h,z+Math.sin(alpha)*rad,.013*r,.023*r+.038,alpha,i%4?a.color:0xfff8d9);
    }
  }
  function vortex(p,center,r,h,opacity=.84){
    trails.material.opacity=opacity;
    for(let i=0;i<9;i++)ribbon(44,t=>{
      const angle=i*tau/9+p*11+t*5,rad=r*(.68+t*.38);
      return [center[0]+rad*Math.cos(angle),center[1]+h*(i*.036+t*.78),center[2]+rad*Math.sin(angle),0,.031*r*Math.sin(t*Math.PI)];
    });
  }
  function hound(i,x,y,z){
    let body=shades[i];
    if(!body){
      body=spellModels.get('UmbralHound').clone();
      const dark=new T.MeshBasicMaterial({color:0x120825});
      body.traverse(o=>{if(o.isMesh)o.material=dark;});
      for(const side of [-1,1]){
        const ear=new T.Mesh(shapes.Cone,dark);body.add(ear);
        ear.position.set(side*.17,1.29,.59);ear.scale.set(.116,.235,.12);ear.rotation.z=-side*.28;
        for(const dz of [-.42,.4]){
          const leg=new T.Mesh(shapes.Basalt,dark);body.add(leg);
          leg.scale.set(.11,.41,.11);leg.position.set(.19*side,.38,dz);
        }
        const eye=new T.Mesh(shapes.Gem,new T.MeshBasicMaterial({color:0xffc2ff}));
        eye.position.set(side*.154,1.085,.855);eye.rotation.z=side*.32;eye.scale.set(.092,.028,.04);body.add(eye);
        const glint=new T.Sprite(new T.SpriteMaterial({map:glowMap,color:0xff21ff,depthWrite:false,blending:T.AdditiveBlending}));
        glint.position.copy(eye.position);glint.position.z+=.04;glint.scale.setScalar(.52);body.add(glint);
      }
      body.scale.setScalar(1.4);shades.push(add(body));
    }
    body.visible=true;body.position.set(x,y,z);body.rotation.y=Math.PI+Math.atan2(x,z-2);
  }
  function finish(){
    particles.count=partCount;particles.instanceMatrix.needsUpdate=true;
    if(particles.instanceColor)particles.instanceColor.needsUpdate=true;
    trails.geometry.setDrawRange(0,lineCount);lineBuffer.needsUpdate=true;
  }
  return {root,start,shot,item,glow,shard,ribbon,scatter,vortex,hound,finish,
    get scene(){return root.parent===set?set:arena.parent;},
    clear(){root.visible=false;root.removeFromParent();}};
}
