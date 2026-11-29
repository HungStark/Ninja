import * as T from 'three';

export const SIGHT_RANGE=26;
const HALF=SIGHT_RANGE+2,SIZE=HALF*2+1,MAX_REVEALED=8;
const cellKey=(x,z)=>(x+4096)*8192+z+4096;

// The height field is sampled once per visited metre. Moving only rebuilds
// the small window around the player, independent of the village's map size.
export function createFieldVision({groundAt,blockersAt}){
  const pixels=new Uint8Array(SIZE*SIZE),texture=new T.DataTexture(pixels,SIZE,SIZE,T.RedFormat);
  texture.minFilter=texture.magFilter=T.LinearFilter;texture.generateMipmaps=false;texture.unpackAlignment=1;
  const mask={value:texture},windowOrigin={value:new T.Vector2()},enabled={value:0};
  const cutaway={value:0},heroCenter={value:new T.Vector3()};
  const visibleActors={value:Array.from({length:MAX_REVEALED},()=>new T.Vector3())},visibleCount={value:0};
  const columns=new Map(),patched=new WeakSet(),observer=new T.Vector3();
  let active=false,lastX=Infinity,lastZ=Infinity,lastEye=Infinity,mapPath='',arena=null;
  function column(x,z){
    const key=cellKey(x,z);let cell=columns.get(key);
    if(!cell){
      const spans=blockersAt(x,z),target=Math.max(groundAt(x,z)+1.5,...spans.map(([,high])=>high+.05));
      cell={target,spans};columns.set(key,cell);
    }
    return cell;
  }
  function clearRay(x,z,eye,tx,tz,target){
    const dx=tx-x,dz=tz-z,steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))*1.35);
    let oldX=Math.round(x),oldZ=Math.round(z);
    const endX=Math.round(tx),endZ=Math.round(tz);
    for(let n=1;n<steps;n++){
      const t=n/steps,gx=Math.round(x+dx*t),gz=Math.round(z+dz*t);
      if(gx===oldX&&gz===oldZ)continue;
      if(gx===endX&&gz===endZ)break;
      oldX=gx;oldZ=gz;
      const y=eye+(target-eye)*t;
      if(column(gx,gz).spans.some(([low,high])=>y>=low-.08&&y<=high+.08))return false;
    }
    return true;
  }
  function sees(from,to){
    if(arena){
      const contains=p=>Math.hypot(p.x-arena.center[0],p.z-arena.center[2])<=arena.radius;
      const a=contains(from),b=contains(to);
      if(a||b)return a&&b;
    }
    if(!active)return true;
    if(Math.hypot(to.x-from.x,to.z-from.z)>SIGHT_RANGE)return false;
    return clearRay(from.x,from.z,from.y+1.75,to.x,to.z,to.y+1.55);
  }
  function update(p,on=true,force=false,revealHero=false){
    cutaway.value=on&&revealHero?1:0;
    heroCenter.value.set(p.x,p.y+1.45,p.z);
    enabled.value=active&&on?1:0;
    observer.copy(p);
    if(!enabled.value)return;
    const cx=Math.round(p.x),cz=Math.round(p.z),eye=p.y+1.75;
    if(!force&&cx===lastX&&cz===lastZ&&Math.abs(eye-lastEye)<.45)return;
    lastX=cx;lastZ=cz;lastEye=eye;
    const left=cx-HALF,near=cz-HALF,rows=[];
    windowOrigin.value.set(left-.5,near-.5);
    for(let j=0;j<SIZE;j++){
      const z=near+j;let begin=-1;
      for(let i=0;i<SIZE;i++){
        const x=left+i,distance=Math.hypot(x-p.x,z-p.z);let value=0;
        if(distance<SIGHT_RANGE){
          if(clearRay(p.x,p.z,eye,x,z,column(x,z).target))
            value=Math.round(255*Math.min(1,(SIGHT_RANGE-distance)/1.6));
        }
        pixels[j*SIZE+i]=value;
        if(value>=85&&begin<0)begin=i;
        if(value<85&&begin>=0){rows.push('M'+(left+begin-.5)+' '+(z-.5)+'h'+(i-begin)+'v1h-'+(i-begin)+'z');begin=-1;}
      }
    }
    mapPath=rows.join('');texture.needsUpdate=true;
  }
  function revealActors(positions){
    visibleCount.value=Math.min(MAX_REVEALED,positions.length);
    for(let i=0;i<visibleCount.value;i++){
      const p=positions[i];visibleActors.value[i].set(p.x,p.y+1.25,p.z);
    }
  }
  // Preserve existing wind/terrain shaders. Sample world XZ so buildings,
  // scenery and the ground share the same visibility edge.
  function shade(root){
    root.traverse(object=>{
      for(const m of [].concat(object.material||[])){
        if(patched.has(m)||m.isShaderMaterial||m.isSpriteMaterial||m.isLineBasicMaterial||m.isPointsMaterial)continue;
        patched.add(m);
        const compile=m.onBeforeCompile,key=m.customProgramCacheKey();
        m.onBeforeCompile=function(shader,renderer){
          compile.call(this,shader,renderer);
          if(!shader.vertexShader.includes('#include <project_vertex>')||!shader.fragmentShader.includes('#include <opaque_fragment>'))return;
          Object.assign(shader.uniforms,{fieldMask:mask,fieldOrigin:windowOrigin,fieldSightOn:enabled});
          const vegetation=m.userData.vegetationCutaway===true,reveal=vegetation||m.userData.cameraCutaway===true;
          if(reveal)Object.assign(shader.uniforms,{heroCenter,cutaway});
          if(vegetation)Object.assign(shader.uniforms,{visibleActors,visibleCount});
          const varying=reveal?'varying vec3 fieldWorld;\n':'';
          shader.vertexShader=varying+'varying vec2 fieldXZ;\n'+shader.vertexShader.replace('#include <project_vertex>',[
            '#include <project_vertex>','vec4 fieldP=vec4(transformed,1.0);','#ifdef USE_BATCHING','fieldP=batchingMatrix*fieldP;','#endif',
            '#ifdef USE_INSTANCING','fieldP=instanceMatrix*fieldP;','#endif','fieldP=modelMatrix*fieldP;fieldXZ=fieldP.xz;',reveal?'fieldWorld=fieldP.xyz;':''].join('\n'));
          const cutawayUniforms=reveal?`
            uniform vec3 heroCenter; uniform float cutaway;
            float actorCutaway(vec3 center){
              vec3 towardsCamera=cameraPosition-center,delta=fieldWorld-center;
              vec3 direction=towardsCamera/max(length(towardsCamera),.001);
              float depth=dot(delta,direction),radius=length(delta-direction*depth);
              return smoothstep(-.05,.55,depth)*(1.0-smoothstep(1.1,1.9,radius));
            }
          `:'';
          const vegetationUniforms=vegetation?`uniform vec3 visibleActors[${MAX_REVEALED}]; uniform int visibleCount;\n`:'';
          const vegetationCode=vegetation?`
            for(int i=0;i<${MAX_REVEALED};i++){
              if(i>=visibleCount)break;
              fade=max(fade,actorCutaway(visibleActors[i]));
            }
          `:'';
          const cutawayCode=reveal?`if(cutaway>0.5){
            float fade=actorCutaway(heroCenter);
            ${vegetationCode}
            float pattern=fract(dot(floor(gl_FragCoord.xy),vec2(.75487767,.56984029)));
            if(pattern<fade*${vegetation?'1.0':'.90'})discard;
          }\n`:'';
          shader.fragmentShader=varying+cutawayUniforms+vegetationUniforms+'varying vec2 fieldXZ; uniform sampler2D fieldMask; uniform vec2 fieldOrigin; uniform float fieldSightOn;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
            cutawayCode+'float fieldLight=texture2D(fieldMask,(fieldXZ-fieldOrigin)/'+SIZE.toFixed(1)+').r;\noutgoingLight=mix(outgoingLight*(vec3(.23,.32,.42))+vec3(.007,.014,.021),outgoingLight,mix(1.0,fieldLight,fieldSightOn));\n#include <opaque_fragment>');
        };
        m.customProgramCacheKey=()=>key+'-field-vision'+(m.userData.vegetationCutaway?'-vegetation':m.userData.cameraCutaway?'-cutaway':'');m.needsUpdate=true;
      }
    });
  }
  function reset(){columns.clear();active=true;lastX=Infinity;mapPath='';enabled.value=0;}
  function withoutShading(draw){
    const sight=enabled.value,reveal=cutaway.value;
    enabled.value=cutaway.value=0;
    try{return draw();}finally{enabled.value=sight;cutaway.value=reveal;}
  }
  return {reset,shade,update,sees,revealActors,withoutShading,setArena:zone=>{arena=zone;},visible:(x,z,y)=>sees(observer,{x,z,y:y??groundAt(x,z)}),get mapPath(){return mapPath;}};
}
