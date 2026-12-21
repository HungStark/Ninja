import * as T from 'three';
import {buildSpellArena} from './spell-arena-vfx.js';

import {ARENA_RADIUS} from './road-layout.js';
export const FIELD_ZONE_RADIUS=ARENA_RADIUS;
const colors={woodseed:'#72bd58',snowstorm:'#c7eaff',domain:'#543370',icefog:'#d3edee'};
export const isDomainSpell=style=>style==='woodseed'||style==='snowstorm'||style==='domain';

// Orient the diameter once at cast time. Movement and ordinary attacks can
// still cross the seam, only terrain-dependent effects use insideDomain.
export function duelAxis(player,enemy){
  const x=player[0]-enemy[0],z=player[2]-enemy[2],length=Math.hypot(x,z);
  return length>.001?[x/length,z/length]:[0,1];
}
export function domainDistance(zone,p){
  const s=zone?.split;
  return s?(p[0]-zone.center[0])*s.x+(p[2]-zone.center[2])*s.z+s.offset:Infinity;
}
export function insideDomain(zone,p){
  return insideSpellZone(zone,p)&&domainDistance(zone,p)>=0;
}

export function insideSpellZone(zone,point){
  return !zone||!!point&&Math.hypot(point[0]-zone.center[0],point[2]-zone.center[2])<=zone.radius+1e-5;
}

export function projectIntoSpellZone(zone,point,margin=0){
  if(!zone)return point;
  const x=point[0]-zone.center[0],z=point[2]-zone.center[2],distance=Math.hypot(x,z),radius=zone.radius-margin;
  if(distance<=radius)return point;
  return [zone.center[0]+x*radius/distance,point[1],zone.center[2]+z*radius/distance];
}

export function limitSpellZoneStep(regions,_owner,from,to){
  const zone=regions.find(zone=>zone.traps);
  if(!zone)return to;
  if(insideSpellZone(zone,from))return projectIntoSpellZone(zone,to,.025);
  const dx=to[0]-from[0],dz=to[2]-from[2],length=dx*dx+dz*dz;
  if(length<1e-12)return to;
  const x=from[0]-zone.center[0],z=from[2]-zone.center[2],dot=x*dx+z*dz;
  const discriminant=dot*dot-length*(x*x+z*z-zone.radius**2);
  if(discriminant<0)return to;
  const entry=(-dot-Math.sqrt(discriminant))/length;
  if(entry<0||entry>1)return to;
  const stop=Math.max(0,entry-.025/Math.sqrt(length));
  return [from[0]+dx*stop,to[1],from[2]+dz*stop];
}

export function createFieldSpellZones(scene,floor,models){
  const regions=[];
  const arena=()=>regions.find(zone=>zone.traps)||null;
  function remove(zone){
    if(!regions.includes(zone))return;
    zone.life=0;zone.root.removeFromParent();zone.geometry?.dispose();
    zone.stage?.dispose();
    for(const mesh of zone.root.children){mesh.material?.dispose();if(mesh.isPoints)mesh.geometry.dispose();}
    regions.splice(regions.indexOf(zone),1);
    if(zone.split){
      const survivor=arena();
      if(survivor?.split)survivor.split.recovering=true;
    }
  }
  function open(style,owner,center,life=Infinity,axis=null){
    const traps=isDomainSpell(style),ground=floor(center[0],center[2]);
    if(traps){
      for(const prior of [...regions])if(prior.traps&&(!axis||prior.owner===owner||prior.style===style))remove(prior);
    }else remove(regions.find(zone=>zone.style===style&&zone.owner===owner));
    const radius=FIELD_ZONE_RADIUS,root=new T.Group(),geometry=traps?null:new T.PlaneGeometry(radius*2,radius*2,36,36);
    root.name='field-zone-'+style;root.position.set(center[0],0,center[2]);scene.add(root);
    if(geometry){
      geometry.rotateX(-Math.PI/2);
      const vertices=geometry.attributes.position;
      for(let i=0;i<vertices.count;i++)vertices.setY(i,floor(center[0]+vertices.getX(i),center[2]+vertices.getZ(i))+.055);
      geometry.computeBoundingSphere();
    }
    const zone={root,geometry,style,owner,center:[...center],floor:traps?()=>ground:floor,ground,radius,life,age:0,density:0,traps};
    if(traps){
      const rival=arena();
      if(rival){
        for(const field of [rival,zone]){
          const sign=field.owner==='player'?1:-1;
          field.split={x:axis[0]*sign,z:axis[1]*sign,offset:0,recovering:false};
        }
      }
      zone.stage=buildSpellArena(zone,models);
    }
    const layers=traps?0:5;
    for(let i=0;i<layers;i++){
      const material=new T.ShaderMaterial({
        transparent:true,depthWrite:false,side:T.DoubleSide,
        uniforms:{color:{value:new T.Color(colors[style])},elapsed:{value:0},fade:{value:1},density:{value:0},layer:{value:i},
          arenaCircle:{value:new T.Vector3()}},
        vertexShader:'varying vec2 point,worldXZ;void main(){point=uv*2.-1.;worldXZ=(modelMatrix*vec4(position,1.)).xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:`
          varying vec2 point,worldXZ;uniform vec3 color,arenaCircle;uniform float elapsed,fade,layer;
          void main(){
            float r=length(point);if(r>1.||(arenaCircle.z>0.&&distance(worldXZ,arenaCircle.xy)>arenaCircle.z))discard;
            float edge=1.-smoothstep(.79,.999,r);
            float flow=sin(point.x*19.+point.y*9.+elapsed*1.4+layer)*sin(point.y*14.-point.x*6.-elapsed*.9);
            float opacity=edge*(.24+flow*.10)*(1.-layer*.10);
            gl_FragColor=vec4(color,clamp(opacity*fade,0.,1.));
            #include <colorspace_fragment>
          }`
      });
      const mesh=new T.Mesh(geometry,material);mesh.position.y=i*.28;mesh.renderOrder=3+i;root.add(mesh);
    }
    if(style==='snowstorm'){
      const count=360,flakes=new T.BufferGeometry(),positions=new Float32Array(count*3),seeds=new Float32Array(count*2);
      for(let i=0;i<count;i++){
        const angle=i*2.39996,r=radius*.986*Math.sqrt((i+.5)/count),x=Math.cos(angle)*r,z=Math.sin(angle)*r;
        positions.set([x,ground,z],i*3);
        seeds.set([(i*.61803)%1,1+(i*.73313)%1],i*2);
      }
      flakes.setAttribute('position',new T.BufferAttribute(positions,3));flakes.setAttribute('seed',new T.BufferAttribute(seeds,2));
      const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{elapsed:{value:0},fade:{value:1},density:{value:0}},
        vertexShader:`uniform float elapsed,density;uniform vec3 split;attribute vec2 seed;varying float alpha;
          void main(){float h=fract(seed.x-elapsed*.22*seed.y);
          vec4 p=modelViewMatrix*vec4(position+vec3(0.,h*9.,0.),1.);gl_Position=projectionMatrix*p;
          gl_PointSize=clamp(65./max(1.,-p.z),1.,4.);alpha=smoothstep(0.,.06,h)*(1.-smoothstep(.86,1.,h))*(.43+.57*density)*smoothstep(.0,.6,dot(position.xz,split.xy)+split.z);}`,
        fragmentShader:`uniform float fade;varying float alpha;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.87,.94,1.,(1.-smoothstep(.20,.50,d))*alpha*fade);}`
      });
      material.uniforms.split={value:new T.Vector3(0,0,1)};
      const points=new T.Points(flakes,material);points.frustumCulled=false;points.renderOrder=9;root.add(points);
    }
    regions.push(zone);return zone;
  }
  return {
    open,remove,arena,limit:(owner,from,to)=>limitSpellZoneStep(regions,owner,from,to),
    advance(dt){for(const zone of [...regions]){
      if(zone.split?.recovering){
        zone.split.offset+=zone.radius*dt/.65;
        if(zone.split.offset>=zone.radius)zone.split=null;
      }
      zone.age+=dt;zone.life-=dt;
    }
    for(const zone of [...regions]){
      if(zone.life<=1e-6)remove(zone);
    }},
    render(reducedMotion){
      const boundary=arena();
      for(const zone of regions){
        zone.expansion=zone.stage?.update(zone.age,zone.life,zone.density,reducedMotion);
        for(const mesh of zone.root.children){
          const u=mesh.material?.uniforms;if(!u)continue;
          u.elapsed.value=reducedMotion?0:zone.age;u.density.value=zone.density;
          u.fade.value=Math.min(1,zone.age/.35,zone.life/.45);
          if(u.split)u.split.value.set(zone.split?.x??0,zone.split?.z??0,zone.split?.offset??1);
          if(u.arenaCircle)u.arenaCircle.value.set(boundary?.center[0]||0,boundary?.center[2]||0,boundary?.radius||0);
        }
      }
    },
    reset(keep=()=>false){for(const zone of [...regions])if(!keep(zone))remove(zone);},
    state:()=>regions.map(({style,owner,center,radius,age,life,traps,root,expansion,stage,split})=>({style,owner,split:split?{...split}:null,center:[...center],radius,age,life,traps,layers:root.children.length,expansion,rocks:stage?.count||0}))
  };
}
