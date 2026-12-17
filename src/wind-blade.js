import * as T from 'three';

// A single camera-facing strip follows the last finger joint. Both endpoints
// stay in 3D, so foreshortening and depth testing follow the actual gesture.
const vertexShader=`
uniform float reach,palmDepth;
varying vec2 coord;
void main(){
  coord=position.xy;
  vec3 base=modelViewMatrix[3].xyz;
  vec3 axis=modelViewMatrix[1].xyz;
  vec2 projected=axis.xy*base.z-base.xy*axis.z;
  vec2 side=vec2(projected.y,-projected.x)/max(length(projected),.0001);
  vec3 p=base+axis*(coord.x*reach);
  p.xy+=side*(coord.y*length(axis)*(.62+.38*reach));
  // Behind the first-person skin, above the smaller world hand.
  // Shift along the eye ray so the halo keeps its projected outline.
  float offset=length(axis)*palmDepth*smoothstep(.0,.18,-coord.x);
  p+=normalize(p)*offset;
  gl_Position=projectionMatrix*vec4(p,1.);
}`;

const fragmentShader=`
uniform float clockTime, strength, palmLength;
varying vec2 coord;
float stroke(float d,float width,float aa){
  return 1.-smoothstep(max(0.,width-aa),width+aa,abs(d));
}
void main(){
  float x=coord.x,y=coord.y,t=clockTime;
  float u=clamp(x,0.,1.);
  float fade=smoothstep(-.10,.08,x)*(1.-smoothstep(.99,1.01,x));
  float curve=sin(u*3.14159);
  float r=.066*(1.-u)*(.82+.32*curve);
  float aa=max(.0015,fwidth(y)*.58);
  float spine=y-.013*curve;
  float center=abs(spine);
  float core=stroke(spine,r*.37,aa)*fade;
  float glass=stroke(spine,r,aa)*fade;
  float rim=stroke(center-r,.0024,aa)*fade;
  float glow=exp(-center/(.035+.05*(1.-u)))*smoothstep(-.18,.06,x)*(1.-smoothstep(.76,1.08,x));
  float flare=exp(-length(vec2((x-.045)*.73,y))*11.);
  float whorl=0.,haze=0.;
  for(int i=0;i<3;i++){
    float n=float(i),s=i==1?-1.:1.;
    float a=u*(12.+n*4.)-t*(4.+n)+n*2.6;
    float q=.5+.5*sin(a);
    float wave=.059*q+.012*sin(1.7*a+u*5.)+.004*cos(a*2.5);
    float dist=spine-s*(r*(1.+.38*n)+wave*(.4+.6*curve));
    float gate=smoothstep(-.13,.07,x)*(1.-smoothstep(.58+.1*n,.965,x));
    float w=.0015+.004*(1.-q);
    whorl+=stroke(dist,w,aa)*gate*(.5+.5*q);
    haze+=exp(-abs(dist)*70.)*gate;
  }
  float sparks=0.;
  for(int i=0;i<7;i++){
    float n=float(i),p=fract(n*.618+t*(.24+.024*n));
    float h=sin(3.14159*p);
    float d=y-(mod(n,2.)*2.-1.)*(.083+.065*h+.036*sin(n*43.+t+p*3.));
    float gem=abs(x-p)/.023+abs(d)/.006;
    sparks+=h*(1.-smoothstep(.35,1.3,gem)+.42*exp(-gem*.78));
  }
  // A wider, softer sheath extends back from the blade to the wrist.
  float h=clamp(-x/palmLength,0.,1.);
  float coverage=(1.-smoothstep(.54,1.,h))*(1.-smoothstep(.0,.18,x));
  float spread=.076+.071*sin(h*2.65);
  float wrap=exp(-y*y/(spread*spread*1.65))*coverage;
  for(int i=0;i<2;i++){
    float side=i==0?1.:-1.;
    float d=y-side*(spread+.012*sin(h*12.+t*4.+side)+.028*sin(h*5.+t*2.5));
    float band=coverage*(.78+.22*sin(h*9.+t*4.+side));
    whorl+=stroke(d,.0035,aa)*band;
    haze+=exp(-abs(d)*46.)*band;
  }
  float light=core+rim*.83+whorl+sparks;
  float aura=glow*.86+flare*.37+haze*.45+wrap*.9;
  vec3 rgb=vec3(.009,1.,.012)*aura+vec3(.13,1.,.008)*glass+vec3(1.,1.,.82)*light;
  float alpha=clamp(.72*aura+.75*glass+light,0.,1.)*strength;
  gl_FragColor=vec4(rgb,alpha);
  #include <colorspace_fragment>
}`;

// Tint just the dominant hand. Rest-space height remains continuous across
// skinning and finger curls. Share the dye with the current glove material.
function illuminateHand(surfaces,uniforms){
  const lit=new Map();
  for(const surface of surfaces){
    if(surface.name!=='hand_skin'&&!surface.name.endsWith('_nail'))continue;
    const source=surface.material;
    if(!lit.has(source)){
      const material=source.clone();
      material.color=source.color;
      material.onBeforeCompile=shader=>{
        shader.uniforms.windPower=uniforms.strength;
        shader.uniforms.windTime=uniforms.clockTime;
        shader.vertexShader='varying float handAlong;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n handAlong=clamp((position.y+.09)/.35,0.,1.);');
        shader.fragmentShader='uniform float windPower,windTime; varying float handAlong;\n'+shader.fragmentShader.replace(
          '#include <opaque_fragment>',`
          float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
          float lightBand=.5+.5*sin(13.*handAlong-5.*windTime);
          float flow=windPower*smoothstep(.0,.37,handAlong);
          vec3 tint=vec3(.23,1.,.16);
          outgoingLight=mix(outgoingLight,outgoingLight*tint,flow*(.26+.47*handAlong));
          outgoingLight+=flow*(vec3(.025,.44,.012)*(.40+.68*handAlong+.19*lightBand)
                        +vec3(.46,1.,.23)*(edge*1.65+.82*pow(handAlong,5.)));
          #include <opaque_fragment>
        `);
      };
      lit.set(source,material);
    }
    surface.material=lit.get(source);
  }
}

export function createWindBlade(finger,firstPerson,surfaces){
  const palmLength=firstPerson?.65:.27;
  const geometry=new T.PlaneGeometry(1.1+palmLength,.64);
  geometry.translate((1.1-palmLength)*.5,0,0);
  const uniforms={clockTime:{value:0},reach:{value:0},strength:{value:0},palmLength:{value:palmLength},palmDepth:{value:firstPerson?.36:-.09}};
  if(surfaces)illuminateHand(surfaces,uniforms);
  const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,
    side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false});
  material.forceSinglePass=true;
  const mesh=new T.Mesh(geometry,material);
  mesh.name='wind-fingertip-blade';
  mesh.frustumCulled=false;
  if(firstPerson){
    mesh.position.y=.017;
    mesh.scale.setScalar(.51);
  }else{
    mesh.rotation.z=Math.PI/2;
    mesh.scale.setScalar(.90);
  }
  finger.add(mesh);
  mesh.visible=false;
  return {mesh,update(time,power,sealing,reducedMotion){
    mesh.visible=power>0;
    uniforms.strength.value=power*(sealing?.55:1);
    if(!mesh.visible)return;
    uniforms.clockTime.value=reducedMotion?0:time;
    uniforms.reach.value=power*(sealing?.22:1);
  }};
}
