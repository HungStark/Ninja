import * as T from 'three';

const design=[
  {name:'WindWardShell',speed:.95,color:'#67cbb2',highlight:'#b2f0de',opacity:.40,profile:.72},
  {name:'WindWardCurrents',speed:3.10,color:'#7be8cc',highlight:'#e1fff1',opacity:.87,profile:1.05},
  {name:'WindWardCrests',speed:4.40,color:'#a4f7e5',highlight:'#effffb',opacity:.94,profile:1},
];

export function createWindWardVisual(template){
  const root=template.clone();
  root.userData.layers=design.map(({name,speed,color,highlight,opacity,profile},index)=>{
    const layer=root.getObjectByName(name);
    layer.renderOrder=7+index;
    layer.material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,
      uniforms:{
        time:{value:0},opacity:{value:0},profile:{value:profile},
        tint:{value:new T.Color(color)},highlight:{value:new T.Color(highlight)},
      },
      vertexShader:`
        varying vec2 tex;
        void main(){
          tex=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `,
      fragmentShader:`
        uniform float time,opacity,profile;
        uniform vec3 tint,highlight;
        varying vec2 tex;
        void main(){
          float ends=smoothstep(0.,.20,tex.x)*(1.-smoothstep(.64,1.,tex.x));
          float width=pow(clamp(1.-abs(2.*tex.y-1.),0.,1.),profile);
          float ripple=.82+.18*cos(18.*tex.x-10.*time+tex.y*2.);
          vec3 color=mix(tint,highlight,width*width*ripple);
          gl_FragColor=vec4(color,opacity*ends*width*ripple);
          #include <colorspace_fragment>
        }
      `,
    });
    return {layer,speed,opacity};
  });
  return root;
}

export function poseWindWard(root,age,lifetime){
  const opening=T.MathUtils.smoothstep(age,0,.22);
  const fade=opening*(1-T.MathUtils.smoothstep(age,lifetime-.33,lifetime));
  root.scale.setScalar(.77+.23*opening);
  for(const {layer,speed,opacity} of root.userData.layers){
    layer.rotation.y=age*speed;
    layer.material.uniforms.time.value=age;
    layer.material.uniforms.opacity.value=opacity*fade;
  }
}
