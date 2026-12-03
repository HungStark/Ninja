import * as T from 'three';

const samples=28;
const trailLifetime=.19;
const vertexShader=`
  attribute float fade;
  varying float alpha;
  varying vec2 tex;
  void main(){
    tex=uv;alpha=fade;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;
const fragmentShader=`
  varying float alpha;
  varying vec2 tex;
  uniform vec3 tint;
  void main(){
    float flow=tex.y+sin(tex.x*34.+tex.y*7.)*.045*(1.-tex.x);
    float foil=smoothstep(.42,.98,flow);
    float leading=smoothstep(.75,.98,tex.x);
    vec3 color=mix(tint,vec3(.93,1.,1.),max(foil,leading*.74));
    gl_FragColor=vec4(color,alpha*smoothstep(.02,.89,flow));
    #include <colorspace_fragment>
  }
`;

export function createSwordTrails(scene){
  const strokes=new Map(),waves=[];
  const ring=new T.RingGeometry(.77,1,38);
  ring.rotateX(-Math.PI/2);
  let clock=0;
  function createStroke(air){
    const geometry=new T.BufferGeometry();
    for(const [key,size] of [['position',3],['uv',2],['fade',1]]){
      geometry.setAttribute(key,new T.BufferAttribute(new Float32Array(samples*2*size),size).setUsage(T.DynamicDrawUsage));
    }
    const indices=[];
    for(let i=0;i<samples-1;i++){const a=i*2;indices.push(a,a+1,a+2,a+2,a+1,a+3);}
    geometry.setIndex(indices);geometry.setDrawRange(0,0);
    const material=new T.ShaderMaterial({
      uniforms:{tint:{value:new T.Color(air?'#8df6df':'#93caff')}},
      vertexShader,fragmentShader,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    });
    const mesh=new T.Mesh(geometry,material);mesh.name='sword-blade-trail';mesh.frustumCulled=false;
    mesh.renderOrder=6;scene.add(mesh);
    return {mesh,points:[]};
  }
  function draw(stroke){
    const {points,mesh}=stroke,{position,uv,fade}=mesh.geometry.attributes;
    for(let i=0;i<points.length;i++){
      const {base,tip,time,power}=points[i],fresh=Math.max(0,1-(clock-time)/trailLifetime);
      const progress=i/Math.max(1,points.length-1);
      const taper=.14+.86*progress**.55,width=(.16+.77*fresh)*(.72+.28*power)*taper;
      const root=tip.map((v,axis)=>v+(base[axis]-v)*width),alpha=power*fresh**1.5*Math.min(1,progress*2.15);
      position.setXYZ(i*2,...root);position.setXYZ(i*2+1,...tip);
      uv.setXY(i*2,progress,0);uv.setXY(i*2+1,progress,1);
      fade.setX(i*2,alpha);fade.setX(i*2+1,alpha);
    }
    position.needsUpdate=uv.needsUpdate=fade.needsUpdate=true;
    mesh.geometry.setDrawRange(0,Math.max(0,points.length-1)*6);
  }
  function removeStroke(id,stroke){
    stroke.mesh.removeFromParent();stroke.mesh.geometry.dispose();stroke.mesh.material.dispose();strokes.delete(id);
  }
  function removeWave(i){
    const [{mesh}]=waves.splice(i,1);
    mesh.removeFromParent();mesh.material.dispose();
  }
  return {
    sample(id,blade,power,air=false){
      if(!strokes.has(id))strokes.set(id,createStroke(air));
      const stroke=strokes.get(id),points=stroke.points;
      points.push({...blade,power,time:clock});
      if(points.length>samples)points.shift();
      draw(stroke);
    },
    shockwave(point){
      const mesh=new T.Mesh(ring,new T.MeshBasicMaterial({color:'#d9cbb2',transparent:true,depthWrite:false,opacity:.54}));
      mesh.name='sword-ground-shockwave';mesh.position.fromArray(point);mesh.position.y+=.035;mesh.scale.setScalar(.28);
      scene.add(mesh);waves.push({mesh,age:0});
    },
    update(dt){
      clock+=dt;
      for(const [id,stroke] of strokes){
        const {points}=stroke;
        while(points.length&&clock-points[0].time>=trailLifetime)points.shift();
        if(points.length)draw(stroke);
        else removeStroke(id,stroke);
      }
      for(let i=waves.length-1;i>=0;i--){
        const wave=waves[i];wave.age+=dt;
        const t=wave.age/.31;
        if(t>=1){removeWave(i);continue;}
        wave.mesh.scale.setScalar(.28+1.5*(1-(1-t)**3));
        wave.mesh.material.opacity=.54*(1-t)**2;
      }
    },
    reset(){for(const [id,stroke] of strokes)removeStroke(id,stroke);while(waves.length)removeWave(waves.length-1);},
    state:()=>({strokes:[...strokes.values()].map(s=>s.points.length),waves:waves.length})
  };
}
