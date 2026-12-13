import * as T from 'three';

// Sky and ground effects live for the lifetime of the road, including fights.
export function createRoadWeather(scene){
  const uniforms={
    horizon:{value:new T.Color()},zenith:{value:new T.Color()},
    aurora:{value:false},time:{value:0}
  };
  const sky=new T.Mesh(new T.SphereGeometry(130,32,16),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=p.xyww;
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform vec3 horizon,zenith;
      uniform float time;
      uniform bool aurora;
      void main(){
        vec3 d=normalize(ray);
        vec3 color=mix(horizon,zenith,smoothstep(-.04,.57,d.y));
        if(aurora && d.y>0.){
          float x=atan(d.x,-d.z);
          float y=d.y-.22-.07*sin(5.*x+time*.3)-.04*sin(9.*x-time*.23);
          float glow=smoothstep(-.02,.02,y)*exp(-max(y,0.)*10.);
          float strand=.74+.16*sin(x*134.+time)+.1*sin(x*47.-time*.6);
          color+=mix(vec3(.08,.94,.66),vec3(.38,.12,.8),.5+.5*sin(x*4.+time*.34))*glow*strand;
        }
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  sky.frustumCulled=false;sky.renderOrder=-100;
  const icePrints=new T.InstancedMesh(new T.CircleGeometry(1,10),new T.MeshBasicMaterial({color:0x7795b5,transparent:true,opacity:.53,depthWrite:false}),18);
  icePrints.frustumCulled=false;
  const breath=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.3,depthWrite:false}),6);
  breath.frustumCulled=false;
  const bird=new T.Shape();
  bird.moveTo(0,.6);
  const wing=[[.17,.22],[.64,.56],[1.45,.42],[2.2,.68],[1.8,.28],[2.06,.27],[1.62,.04],[1.82,-.04],[.94,-.18],[.14,-.13],[.38,-.66],[0,-.52]];
  for(const [x,y] of wing)bird.lineTo(x,y);
  for(const [x,y] of wing.slice().reverse())bird.lineTo(-x,y);
  bird.closePath();
  const shadow=new T.Mesh(new T.ShapeGeometry(bird),new T.MeshBasicMaterial({color:0x281b32,transparent:true,opacity:.32,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;
  const dummy=new T.Object3D();
  scene.add(sky,shadow,icePrints,breath);
  let frost=false,wind=false,last=null,steps=0;
  function setup(stage,style){
    frost=stage.village==='ice';wind=stage.village==='wind'&&stage.n<130;
    steps=icePrints.count=0;last=null;
    sky.visible=!!style;
    if(!style)return;
    uniforms.horizon.value.set(style.fog);
    uniforms.zenith.value.set(style.night?'#100d32':stage.village==='fire'?'#722847':'#418ccc');
    uniforms.aurora.value=stage.zone===21;
  }
  function update(time,p,walking,reduced){
    uniforms.time.value=time;
    shadow.visible=wind&&walking&&!reduced;
    if(shadow.visible){
      const offset=(time%6)-3;
      shadow.position.set(offset*3,.032,p.z-5-offset*2);
      shadow.rotation.z=-.6;shadow.scale.set(1.6+.1*Math.sin(time*5),1.7,1);
    }
    icePrints.visible=breath.visible=frost&&walking;
    if(!icePrints.visible)return;
    if(!last||last.distanceTo(p)>.9){
      if(!last)last=p.clone();
      dummy.rotation.set(-Math.PI/2,0,Math.atan2(p.x-last.x,last.z-p.z));
      dummy.position.set(p.x+(steps%2?.14:-.14),.014,p.z+.23);
      dummy.scale.set(.092,.195,1);dummy.updateMatrix();
      icePrints.setMatrixAt(steps++%18,dummy.matrix);
      icePrints.count=Math.min(steps,18);icePrints.instanceMatrix.needsUpdate=true;
      last.copy(p);
    }
    breath.visible=!reduced;
    for(let i=0;i<6;i++){
      const t=(time*.65+i*.035)%1;
      dummy.position.set(p.x+.16+.45*t,1.78+t*.48,p.z-.22-t*.57);
      dummy.scale.setScalar(.105*Math.sin(Math.PI*t));
      dummy.updateMatrix();breath.setMatrixAt(i,dummy.matrix);
    }
    breath.instanceMatrix.needsUpdate=true;
  }
  return {setup,update};
}
