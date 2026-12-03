import * as T from 'three';

const ORB_RADIUS=1.4, DRAGON_RADIUS=4;
const glow=(color,opacity)=>new T.MeshBasicMaterial({
  color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide
});
const ember=new T.MeshBasicMaterial({color:'#ff7621'});
const heart=new T.MeshBasicMaterial({color:'#ffe098'});
const halo=glow('#ff5721',.33), trail=glow('#ff6824',.74), trailCore=glow('#ffc458',.9);
const orbSphere=new T.IcosahedronGeometry(1,2);

function mesh(parent,geometry,material,position,scale){
  const object=new T.Mesh(geometry,material);
  if(position)object.position.fromArray(position);
  if(scale)object.scale.fromArray(scale);
  parent.add(object);
  return object;
}

function flameTrail(orbiting,core){
  const positions=[],indices=[],steps=16,band=core?.04:.105;
  for(let i=0;i<=steps;i++){
    const t=i/steps,angle=t*(core?.43:.66);
    const x=orbiting?-ORB_RADIUS*Math.sin(angle):-.19*t*t;
    const z=orbiting?ORB_RADIUS*(Math.cos(angle)-1):.9*t;
    const width=band*(1-t)**.68*(.86+.14*Math.sin(t*10));
    for(const side of [-1,1])positions.push(x+(orbiting?-Math.sin(angle):1)*width*side,
      (core?.025:0)-.10*t*t,z+(orbiting?Math.cos(angle)*width*side:0));
    if(i<steps){const a=i*2;indices.push(a,a+1,a+2,a+2,a+1,a+3);}
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setIndex(indices);
  return geometry;
}
const orbTails=[false,true].map(orbiting=>[flameTrail(orbiting,false),flameTrail(orbiting,true)]);

export function createFireballVisual(orbiting){
  const root=new T.Group(),tails=orbTails[Number(orbiting)];
  mesh(root,orbSphere,ember,null,[.20,.19,.20]);
  mesh(root,orbSphere,heart,[0,.075,-.016],[.14,.135,.14]);
  mesh(root,orbSphere,halo,null,[.26,.25,.26]);
  mesh(root,tails[0],trail);mesh(root,tails[1],trailCore);
  for(const child of root.children)child.userData.sharedSpellGeometry=true;
  return root;
}

function dragonStreaks(){
  const positions=[],weights=[],indices=[],steps=22;
  // Keep the ribbons alongside the body and leave the gap from tail to head open.
  const arcs=[
    [.5,.58,.13,-.15], [1.9,.65,.12,-.06], [3.38,.76,.19,.30],
  ];
  for(const [angle,length,width,offset] of arcs){
    const start=positions.length/3;
    for(let i=0;i<=steps;i++){
      const t=i/steps,a=angle+length*t;
      const breadth=width*Math.sin(t*Math.PI)**.82;
      const radius=DRAGON_RADIUS+offset+.1*Math.sin(t*Math.PI*1.5);
      for(const side of [-1,1])positions.push(-DRAGON_RADIUS+(radius+breadth*side)*Math.cos(a),
        -.30+.26*Math.sin(a)+t*.22,(radius+breadth*side)*Math.sin(a)+.23);
      weights.push(t,0,t,1);
      if(i<steps){const j=start+i*2;indices.push(j,j+1,j+2,j+2,j+1,j+3);}
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(weights,2));geometry.setIndex(indices);
  return geometry;
}
const streakGeometry=dragonStreaks();

export function createOrbitDragonVisual(template){
  const root=new T.Group(),model=template.clone(),animated=[];
  root.scale.setScalar(.9);
  root.add(model);
  model.traverse(object=>{
    if(!object.isMesh)return;
    object.castShadow=true;
    if(object.morphTargetDictionary?.RippleLeft!==undefined)animated.push(object);
  });
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{fade:{value:0}},
    vertexShader:'varying vec2 tex; void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      uniform float fade;
      varying vec2 tex;
      void main(){
        float edge=1.-abs(2.*tex.y-1.);
        float core=smoothstep(.34,.83,edge);
        float lengthFade=sin(3.14159*tex.x)*smoothstep(0.,.12,tex.x);
        vec3 color=mix(vec3(.94,.135,.012),vec3(1.,.66,.19),core);
        gl_FragColor=vec4(color,fade*edge*lengthFade);
      }
    `
  });
  const streaks=mesh(root,streakGeometry,material);
  root.userData={animated,streaks};
  return root;
}

export function poseOrbitDragon(root,age,lifetime){
  const {animated,streaks}=root.userData,wave=Math.sin(age*6.6);
  for(const body of animated){
    const keys=body.morphTargetDictionary;
    body.morphTargetInfluences[keys.RippleLeft]=Math.max(0,wave)*.78;
    body.morphTargetInfluences[keys.RippleRight]=Math.max(0,-wave)*.78;
  }
  streaks.material.uniforms.fade.value=Math.min(1,age/.16,(lifetime-age)/.20)*(.74+.13*Math.sin(age*9));
}

