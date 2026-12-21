import * as T from 'three';
import {addSpellModel} from './spell-models.js';

const tones={
  woodseed:['#263d28','#a9e959'],
  snowstorm:['#527388','#acdffb'],
  domain:['#241636','#bd8bff']
};
const goldAngle=2.399963229728653;

export function buildSpellArena(zone,models){
  const [base,accent]=tones[zone.style].map(c=>new T.Color(c));
  const stage=new T.Group();stage.name='SealedSpellArena';stage.position.y=zone.ground;
  zone.root.add(stage);
  const uniforms={split:{value:new T.Vector3(0,0,32)},radius:{value:zone.radius},tone:{value:base},glow:{value:accent},elapsed:{value:0},amount:{value:0},
    ice:{value:zone.style==='snowstorm'?1:0},bloom:{value:1}};
  const surface=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:'varying vec2 coords;void main(){coords=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      uniform vec3 tone,glow,split;uniform float elapsed,amount,ice,radius;varying vec2 coords;
      float rand(vec2 p){return fract(sin(dot(p,vec2(85.31,27.17)))*12831.71);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);}
      void main(){
        vec2 p=(coords-.5)*2.;float r=length(p);
        float border=dot(vec2(p.x,-p.y)*radius,split.xy)+split.z;
        if(border<0.)discard;
        float terrain=noise(p*13.)*.72+noise(p*47.)*.28;
        float grain=rand(floor(p*390.))*.035;
        float rim=smoothstep(.966,.979,r)*(1.-smoothstep(.988,1.,r));
        float band=(1.-smoothstep(0.,.012,abs(r-.948)))*(.55+.45*cos(atan(p.y,p.x)*24.));
        vec3 c=tone*(.65+.7*terrain)+grain;
        if(ice>.5)c=mix(c,vec3(.77,.88,.96),smoothstep(.35,.70,terrain)*(.32+.49*amount));
        float wave=pow(max(0.,.5+.5*sin(12.*r-atan(p.y,p.x)*2.-elapsed*.63)),9.);
        c+=glow*(rim*.6+band*.34+wave*.055);
        float spark=sin(dot(p,vec2(-split.y,-split.x))*37.+elapsed*4.);
        c+=glow*(1.-smoothstep(.0,.65,border))*(.5+.21*spark);
        c+=vec3(.85)*(1.-smoothstep(.04,.115+.04*spark,border));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
  surface.polygonOffset=true;surface.polygonOffsetFactor=-1;surface.polygonOffsetUnits=-1;
  const disc=new T.Mesh(new T.CircleGeometry(zone.radius,96),surface);disc.rotation.x=-Math.PI/2;stage.add(disc);
  disc.name='ArenaFloor';
  const umbralRim=zone.style==='domain'&&addSpellModel(stage,models,'UmbralSealRim');
  if(umbralRim){umbralRim.position.y=.012;umbralRim.scale.set(zone.radius,.7,zone.radius);}
  const shadows=new T.Mesh(disc.geometry,new T.ShadowMaterial({opacity:.34,depthWrite:false}));
  shadows.rotation.x=disc.rotation.x;shadows.position.y=.015;shadows.receiveShadow=true;stage.add(shadows);
  const wallHeight=9;
  const wall=new T.Mesh(new T.CylinderGeometry(zone.radius,zone.radius,wallHeight,96,1,true),new T.ShaderMaterial({
    uniforms,side:T.BackSide,transparent:true,depthWrite:false,
    vertexShader:'varying vec2 coords,pt;void main(){coords=uv;pt=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec2 pt;uniform vec3 tone,glow,split;uniform float elapsed;varying vec2 coords;
      void main(){
        if(dot(pt,split.xy)+split.z<0.)discard;
        float v=coords.y,u=coords.x;
        float edge=(1.-smoothstep(.0,.08,v))*.48;
        float stripes=pow(max(0.,sin(6.2831853*u*36.)),10.);
        float mist=.5+.5*sin(u*6.2831853*7.+v*17.-elapsed*2.);
        float ribbon=1.-smoothstep(.008,.036,abs(v-(.28+.035*cos(u*25.13+elapsed))));
        vec3 c=tone*.32+glow*(edge*.65+stripes*.22+ribbon*.32+mist*.07);
        gl_FragColor=vec4(c,(1.-smoothstep(.69,1.,v))*(.54+edge*.42+stripes*.18));
        #include <colorspace_fragment>
      }`
  }));
  wall.position.y=wallHeight/2;wall.name='ArenaWall';wall.renderOrder=12;stage.add(wall);
  const shell=new T.Mesh(new T.SphereGeometry(zone.radius,56,18,0,Math.PI*2,0,Math.PI/2),new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:'varying vec3 n;void main(){n=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      uniform vec3 glow,split;uniform float elapsed,bloom,radius;varying vec3 n;
      void main(){
        if(dot(n.xz*radius,split.xy)+split.z<0.)discard;
        float line=pow(.5+.5*sin(n.y*26.-elapsed*12.+n.x*n.z*8.),8.);
        float rim=1.-smoothstep(0.,.17,n.y);
        gl_FragColor=vec4(glow,bloom*(.11+line*.35+rim*.25));
        #include <colorspace_fragment>
      }`
  }));
  shell.name='ExpandingDome';shell.renderOrder=13;stage.add(shell);
  const rocks=new T.Group();rocks.name='SnowCoveredBoulders';stage.add(rocks);
  if(zone.style==='snowstorm'&&models){
    for(let i=0;i<15;i++){
      const source=models.get('DomainSnowRock'+i%3);if(!source)continue;
      const a=i*goldAngle,dist=3.5+10*Math.sqrt((i+.5)/15),size=.43+(i*17%11)*.058;
      const boulder=source.clone(true);
      boulder.position.set(Math.cos(a)*dist,.008,Math.sin(a)*dist);
      boulder.scale.set(size,size*(.65+(i%3)*.24),size);boulder.rotation.y=a;
      boulder.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
      rocks.add(boulder);
    }
  }
  return {
    count:rocks.children.length,
    update(age,life,density,reducedMotion){
      const s=zone.split;
      uniforms.split.value.set(s?.x??0,s?.z??0,s?.offset??32);
      if(umbralRim)umbralRim.visible=!s;
      shadows.visible=!s||zone.owner==='player'||s.recovering;
      for(const rock of rocks.children)rock.visible=!s||rock.position.x*s.x+rock.position.z*s.z+s.offset>.35;
      const t=Math.min(1,age/(reducedMotion?.22:.48)),expanded=s?1:.08+.92*(1-(1-t)**3);
      stage.scale.set(expanded,1,expanded);
      shell.scale.set(1,expanded,1);
      shell.visible=t<1;uniforms.bloom.value=1-t*.91;
      wall.scale.y=.15+.85*expanded;wall.position.y=wallHeight*wall.scale.y/2;
      wall.visible=life>0;
      uniforms.elapsed.value=reducedMotion?0:age;uniforms.amount.value=density;
      rocks.visible=t>.77;
      return expanded;
    },
    dispose(){shadows.material.dispose();for(const mesh of [disc,wall,shell]){mesh.geometry.dispose();mesh.material.dispose();}}
  };
}
