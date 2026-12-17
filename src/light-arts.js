import {actorHitRadius} from './combat-size.js';
import * as T from 'three';
import {addSpellModel} from './spell-models.js';
import { absorbDurability, crossWalls } from './combat.js';
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),dist=(a,b)=>len(sub(a,b));
const reflect=(d,n)=>unit(sub(d,mul(n,2*dot(d,n))));
const up=new T.Vector3(0,1,0),forward=new T.Vector3(0,0,1),EPS=.015;
const palette=['#ff3549','#ff962b','#ffe84c','#59ed83','#48ddff','#5264ff','#bb65ff'];
const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v);};
const basic=(color,opacity=1)=>new T.MeshBasicMaterial({color,opacity,transparent:opacity<1,depthWrite:opacity===1,side:T.DoubleSide,toneMapped:false});

// Optical objects and ray collisions share the same world geometry.
export class LightArts {
  constructor(scene,intersectWall,intersectTerrain=null,spellModels,wind){
    this.wind=wind;
    this.spellModels=spellModels;
    this.scene=scene;this.intersectWall=intersectWall;this.optics=[];this.pulses=[];this.flashes=[];this.jacobs=new Map();this.lastPaths=[];this.serial=0;this.reflections=0;this.raycaster=new T.Raycaster();
    this.white=basic('#ffffff');this.gold=basic('#ffdb69');this.soft=basic('#ffe8a5',.24);this.colors=palette.map(c=>basic(c));
    this.intersectTerrain=intersectTerrain;
    this.geo={tube:new T.CylinderGeometry(1,1,1,10),ring:new T.TorusGeometry(1,.012,5,64),star:new T.OctahedronGeometry(1),sphere:new T.SphereGeometry(1,32,20),mirror:new T.PlaneGeometry(2.2,2.8),dome:new T.SphereGeometry(1,16,6,0,Math.PI*2,0,Math.PI/2)};
    this.glass=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
      uniforms:{uTime:{value:0},uMirror:{value:0}},
      vertexShader:'varying vec3 vNormal;varying vec3 vView;varying vec3 vLocal;void main(){vLocal=position;vNormal=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);vView=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader:`uniform float uTime;uniform float uMirror;varying vec3 vNormal;varying vec3 vView;varying vec3 vLocal;
        void main(){float edge=pow(1.-abs(dot(normalize(vNormal),normalize(vView))),2.8);
          float shine=pow(max(0.,sin(vLocal.y*3.+vLocal.x*2.6+uTime*.35)),24.);
          vec3 color=mix(vec3(.86,.93,1.),vec3(1.,.87,.52),edge*.55);
          float alpha=mix(.018+edge*.24+shine*.055,.25+shine*.24,uMirror);
          gl_FragColor=vec4(color,alpha);}`});
    this.mirrorGlass=this.glass.clone();this.mirrorGlass.uniforms.uMirror.value=1;
    this.domeGlass=this.glass.clone();this.domeGlass.uniforms.uMirror.value=.16;
    this.edgeMat=new T.LineBasicMaterial({color:'#fff1b5',transparent:true,opacity:.48,toneMapped:false});
    this.domeEdges=new T.EdgesGeometry(this.geo.dome,1);this.mirrorEdges=new T.EdgesGeometry(this.geo.mirror);
  }
  group(){const g=new T.Group();this.scene.add(g);return g;}
  mesh(parent,geometry,material,p=[0,0,0],scale=[1,1,1]){const m=new T.Mesh(this.geo[geometry],material);m.position.fromArray(p);m.scale.fromArray(scale);parent.add(m);return m;}
  line(m,a,b,r=.035){const d=sub(b,a);m.position.fromArray(mul(add(a,b),.5));m.scale.set(r,len(d),r);m.quaternion.setFromUnitVectors(up,new T.Vector3(...unit(d)));m.visible=len(d)>.001;}
  domeModel(parent,radius,buildTime){
    const model=new T.Group();parent.add(model);const panels=[],geometries=[],rows=6,columns=16;
    const point=(theta,phi)=>new T.Vector3(-radius*Math.cos(phi)*Math.sin(theta),radius*Math.cos(theta),radius*Math.sin(phi)*Math.sin(theta));
    for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
      const theta=row/rows*Math.PI/2,next=(row+1)/rows*Math.PI/2,phi=col/columns*Math.PI*2,end=(col+1)/columns*Math.PI*2;
      const corners=row===0?[point(theta,phi),point(next,phi),point(next,end)]:[point(theta,phi),point(theta,end),point(next,phi),point(next,end)];
      const target=corners.reduce((sum,p)=>sum.add(p),new T.Vector3()).multiplyScalar(1/corners.length),vertices=corners.flatMap(p=>p.clone().sub(target).toArray());
      const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.setIndex(row===0?[0,1,2]:[0,2,1,2,3,1]);geometry.computeVertexNormals();
      const frame=new T.EdgesGeometry(geometry,1),part=new T.Group();model.add(part);part.add(new T.Mesh(geometry,this.domeGlass));part.add(new T.LineSegments(frame,this.edgeMat));geometries.push(geometry,frame);
      const seed=row*31+col*17,fallTime=buildTime*.52,delay=(rows-1-row)*buildTime*.068+(col*7%columns)/columns*buildTime*.1;
      const offset=new T.Vector3(Math.sin(seed*1.7)*1.5,13+(seed%5)*.8,Math.cos(seed*2.3)*1.5),rotation=new T.Quaternion().setFromEuler(new T.Euler(Math.sin(seed)*.6,Math.cos(seed*1.3)*.45,Math.sin(seed*.7)*.45));
      part.position.copy(target).add(offset);part.quaternion.copy(rotation);part.visible=false;panels.push({part,target,offset,rotation,delay,fallTime});
    }
    const rim=addSpellModel(model,this.spellModels,'PrismDomeSill');
    const assemblyRim=rim||this.mesh(model,'ring',this.gold);
    if(!rim)assemblyRim.rotation.x=-Math.PI/2;
    assemblyRim.position.y=.05;assemblyRim.scale.setScalar(radius);assemblyRim.visible=false;
    return {model,panels,geometries,rim:assemblyRim};
  }
  domeReady(o){return o.kind!=='dome'||o.age+1e-6>=o.buildTime;}
  domeContact(o,pos){
    const bottom=pos[1]-1.72,top=pos[1]+.28,y=Math.max(bottom,Math.min(top,o.center[1]));
    const x=pos[0]-o.center[0],z=pos[2]-o.center[2],near=Math.hypot(x,y-o.center[1],z),far=Math.hypot(x,Math.max(Math.abs(bottom-o.center[1]),Math.abs(top-o.center[1])),z);
    return {inside:top>=o.center[1]&&near<=o.radius+.4,touching:far+.4>=o.radius};
  }
  slowAt(owner,pos){let factor=1;for(const o of this.optics)if(o.kind==='dome'&&o.owner!==owner&&o.life>0){const contact=this.domeContact(o,pos);if(contact.inside)factor=Math.min(factor,.25);}return factor;}
  blocksDash(owner,pos){return this.slowAt(owner,pos)<1;}
  constrainMovement(owner,start,end){return [...end];}
  model(parent,kind,radius=.8){
    const g=new T.Group();parent.add(g);
    if(kind==='sphere'){
      this.mesh(g,'sphere',this.glass,[0,0,0],[radius,radius,radius]);
      const band=this.mesh(g,'ring',this.soft,[0,0,0],[radius,radius,radius]);band.rotation.x=Math.PI/2;
      const frame=addSpellModel(g,this.spellModels,'PrismOrbFrame');
      if(frame){frame.scale.setScalar(radius);frame.rotation.y=Math.PI/4;}
      for(let i=0;i<4;i++){const a=i*Math.PI/2;this.mesh(g,'star',this.gold,[Math.cos(a)*radius,Math.sin(a)*radius,0],[.018,.035,.018]);}
    }else if(kind==='mirror'){
      const face=this.mesh(g,'mirror',this.mirrorGlass);face.add(new T.LineSegments(this.mirrorEdges,this.edgeMat));
      addSpellModel(g,this.spellModels,'PrismMirrorFrame');
      for(const x of [-1.1,1.1])for(const y of [-1.4,1.4])this.mesh(g,'star',this.gold,[x,y,.01],[.035,.055,.025]);
    }else{
      const roof=this.mesh(g,'dome',this.glass,[0,0,0],[radius,radius,radius]);roof.add(new T.LineSegments(this.domeEdges,this.edgeMat));
      const rim=this.mesh(g,'ring',this.gold,[0,.02,0],[radius,radius,radius]);rim.rotation.x=-Math.PI/2;
    }
    return g;
  }
  placement(owner,kind,pos,dir,actors=[]){
    const normal=unit(dir);let center,radius;
    if(kind==='dome'){
      const victim=actors.find(a=>a.owner!==owner&&a.fighter.hp>0),delta=victim&&sub(victim.pos,pos),along=delta&&dot(delta,normal);
      const aimed=victim&&along>0&&dist(add(pos,mul(normal,along)),victim.pos)<2.5;
      center=aimed?[victim.pos[0],.03,victim.pos[2]]:add(pos,mul(normal,dir[1]<-.025?Math.min(55,Math.max(6,-pos[1]/dir[1])):31));center[1]=.03;radius=6.2;
    }else{center=add(pos,mul(normal,kind==='sphere'?3:2.4));radius=kind==='sphere'?.8:1.4;}
    return {owner,kind,center,normal,radius};
  }
  place(owner,spell,pos,dir,actors=[],aimPoint){
    const kind={lightsphere:'sphere',lightdome:'dome',lightmirror:'mirror'}[spell.style];if(!kind)throw new Error('Unknown light optic: '+spell.style);
    const data=this.placement(owner,kind,pos,dir,actors);if(kind==='dome')data.radius=spell.domeRadius;
    if(kind==='dome'&&aimPoint)data.center=[aimPoint[0],.03,aimPoint[2]];
    for(const o of [...this.optics])if(o.owner===owner&&o.kind===kind)this.remove(this.optics,o);
    const root=this.rayRoot(),buildTime=kind==='dome'?spell.domeBuildTime:0,assembly=kind==='dome'?this.domeModel(root,data.radius,buildTime):null;if(!assembly)this.model(root,kind,data.radius);root.position.fromArray(data.center);
    if(kind==='mirror')root.quaternion.setFromUnitVectors(forward,new T.Vector3(...data.normal));
    const o={...data,id:++this.serial,spell,root,hp:kind==='mirror'?(spell.shield||120):undefined,life:spell.duration+buildTime,age:0,buildTime,assembly,trapped:new Set(),stunned:new Set(),rays:[],reflections:0};
    if(kind==='dome')for(const actor of actors)if(actor.owner!==owner&&Math.hypot(actor.pos[0]-data.center[0],actor.pos[2]-data.center[2])<data.radius-.35)o.trapped.add(actor.untargetable?actor.id:actor.owner);
    if(kind==='dome'){o.collider=new T.Mesh(this.geo.dome,this.glass);o.collider.position.fromArray(data.center);o.collider.scale.setScalar(data.radius);o.collider.updateMatrixWorld(true);}
    this.optics.push(o);return o;
  }
  remove(list,item){item.root.removeFromParent();for(const geometry of item.assembly?.geometries||[])geometry.dispose();const i=list.indexOf(item);if(i>=0)list.splice(i,1);}
  cancel(){} // Single pulses finish independently when the next spell is placed.
  flash(pos,scale=1){const root=this.group();root.position.fromArray(pos);for(let i=0;i<6;i++){const a=i*Math.PI/3;this.mesh(root,'star',this.gold,[Math.cos(a)*.18,Math.sin(a)*.18,0],[.025,.08,.025]);}this.flashes.push({root,age:0,duration:.22,scale});}
  rayRoot(){const root=this.group();root.userData.lines=[];return root;}
  fire(owner,spell,pos,dir){const p={owner,spell,pos:[...pos],dir:unit(dir),age:0,ticks:0,root:this.rayRoot(),path:[],lastPulse:-10};this.pulses.push(p);return p;}
  sphereHit(start,dir,o,range,exit=false){
    if(o.kind==='dome'){
      if(!this.domeReady(o))return null;
      this.raycaster.set(new T.Vector3(...start),new T.Vector3(...dir));this.raycaster.near=EPS*.5;this.raycaster.far=range;
      const hit=this.raycaster.intersectObject(o.collider,false)[0];
      if(!hit)return null;
      const normal=hit.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(o.collider.matrixWorld)).normalize().toArray();
      return {o,point:hit.point.toArray(),t:hit.distance,normal};
    }
    const offset=sub(start,o.center),b=dot(offset,dir),disc=b*b-dot(offset,offset)+o.radius**2;if(disc<0)return null;
    const roots=[-b-Math.sqrt(disc),-b+Math.sqrt(disc)],t=exit?roots[1]:roots.find(v=>v>EPS*.5);
    if(t===undefined||t<EPS*.5||t>range)return null;const point=add(start,mul(dir,t));if(o.kind==='dome'&&point[1]<o.center[1])return null;
    return {o,point,t};
  }
  mirrorHit(start,dir,o,range,padding=0){
    if(o.hp<=0)return null;
    const denominator=dot(dir,o.normal);if(denominator>=-.000001)return null;
    const t=dot(sub(o.center,start),o.normal)/denominator;if(t<0||t>range)return null;
    const point=add(start,mul(dir,t)),local=new T.Vector3(...sub(point,o.center));local.applyQuaternion(o.root.quaternion.clone().invert());
    return Math.abs(local.x)<=1.1+padding&&Math.abs(local.y)<=1.4+padding?{o,point,t}:null;
  }
  trace(owner,start,direction,walls=[],range=55,baseDamage=null,intercept,initialSpectrum=0){
    const path=[],seen=new Set(),rayRange=range;let pos=[...start],dir=unit(direction),power=1,amplification=1,spectrum=initialSpectrum,rayOwner=owner;
    for(let step=0;step<10&&range>EPS;step++){
      let event=null,end=add(pos,mul(dir,range));
      const terrainPoint=this.intersectTerrain?.(pos,end);if(terrainPoint)event={terrain:true,point:terrainPoint,t:dist(pos,terrainPoint)};
      for(const wall of walls){if(wall.owner===rayOwner||wall.hp<=0||wall.life<=0)continue;const point=this.intersectWall(pos,end,wall);if(point){const t=dist(pos,point);if(!event||t<event.t)event={wall,point,t};}}
      for(const o of this.optics){if(o.life<=0||seen.has(o.id))continue;
        const hit=o.kind==='mirror'?(o.owner!==rayOwner?this.mirrorHit(pos,dir,o,range):null):(o.owner===rayOwner?this.sphereHit(pos,dir,o,range):null);
        if(hit&&(!event||hit.t<event.t))event=hit;
      }
      if(event)end=event.point;
      const gust=this.wind?.contact(rayOwner,pos,end,.07,path);
      if(gust&&!seen.has(gust.s)){
        end=gust.point;event={gust,point:end,t:dist(pos,end)};
      }
      const approach={owner:rayOwner,element:'light',style:'lightray',old:pos,p:[...end],size:.07,damage:(baseDamage||0)*power};
      if(intercept?.(approach)){end=[...approach.p];event={snow:true,point:end,t:dist(pos,end)};}
      path.push({owner:rayOwner,start:[...pos],end:[...end],dir:[...dir],multiplier:power,spectrum,event:event?.o?.kind||(event?.gust?'wind':event?.snow?'snow':event?.wall?'wall':event?.terrain?'terrain':null),optic:event?.o,wall:event?.wall});
      if(!event||event.terrain||event.snow)break;
      range-=event.t;
      if(event.gust){
        seen.add(event.gust.s);
        if(baseDamage!==null)this.wind.deflect(event.gust,path);
        rayOwner=event.gust.s.owner;dir=mul(dir,-1);pos=add(end,mul(dir,EPS));range=rayRange;
        continue;
      }
      if(event.wall){
        if(baseDamage===null)break;
        const result=absorbDurability(event.wall,baseDamage*power);if(result.remaining<=1e-7)break;
        power=result.remaining/baseDamage;pos=add(end,mul(dir,EPS));continue;
      }
      seen.add(event.o.id);
      if(event.o.kind==='sphere'){const gain=Math.max(amplification,event.o.spell.amplification);power*=gain/amplification;amplification=gain;spectrum=7;pos=add(end,mul(dir,EPS));continue;}
      if(event.o.kind==='mirror'&&baseDamage!==null){
        const result=absorbDurability(event.o,baseDamage*power);
        if(result.broken){event.o.life=0;if(result.remaining<=1e-7)break;power=result.remaining/baseDamage;pos=add(end,mul(dir,EPS));continue;}
      }
      if(event.o.kind==='mirror'){rayOwner=event.o.owner;dir=reflect(dir,event.o.normal);pos=add(end,mul(dir,EPS));range=rayRange;continue;}
      break;
    }
    return path;
  }
  hit(owner,spell,power,dir,pos,damage,victimId){const spectrum=spell.spectrum|| (power>1?7:0);return damage({owner,victimId,element:'light',style:spell.style,color:spectrum?palette[2]:'#fff2bd',damage:spell.damage*power,v:dir,unreflectable:true,spectrum},pos);}
  bouncePath(dome,entry,direction,power,spectrum=power>1?7:0){
    const path=[];let pos=add(entry,mul(direction,EPS)),dir=unit(direction);
    for(let i=0;i<14;i++){
      let hit=this.sphereHit(pos,dir,dome,100,true),normal;
      const ground=dir[1]<-.000001?(dome.center[1]-pos[1])/dir[1]:Infinity;
      if(ground>EPS&&(!hit||ground<hit.t)){hit={point:add(pos,mul(dir,ground)),t:ground};normal=[0,1,0];}
      else if(hit)normal=hit.normal||unit(sub(hit.point,dome.center));if(!hit)break;
      path.push({owner:dome.owner,start:[...pos],end:[...hit.point],dir:[...dir],multiplier:power,spectrum,event:'bounce'});
      dir=reflect(dir,normal);pos=add(hit.point,mul(dir,EPS));
    }
    return path;
  }
  resolve(p,actors,walls,damage,intercept){
    p.path=this.trace(p.owner,p.pos,p.dir,walls,p.spell.range,p.spell.damage,intercept,p.spell.spectrum);const hitOwners=new Set();
    for(const leg of p.path){
      if(leg.event==='wind'&&dist(leg.start,leg.end)<EPS)continue;
      for(const victim of actors.filter(a=>a.owner!==leg.owner&&a.fighter.hp>0)){const hitKey=leg.owner+':'+(victim.id||victim.owner);
      if(victim&&!hitOwners.has(hitKey)){const along=dot(sub(victim.pos,leg.start),leg.dir),reach=dist(leg.start,leg.end);
        if(along>=0&&along<=reach&&dist(add(leg.start,mul(leg.dir,along)),victim.pos)<=actorHitRadius(victim,.67)){this.hit(leg.owner,p.spell,leg.multiplier,leg.dir,victim.pos,damage,victim.id);hitOwners.add(hitKey);}}}
      if(leg.wall)this.flash(leg.end,.3);
      if(leg.event==='mirror'&&leg.optic.hp>0){leg.optic.reflections++;this.reflections++;this.flash(leg.end,.6);}
      if(leg.event==='dome'){
        const dome=leg.optic,spell=p.spell.spectrum?{...dome.spell,damage:p.spell.damage,spectrum:leg.spectrum}:dome.spell;
        dome.rays.push({age:0,ticks:0,power:leg.multiplier,spectrum:leg.spectrum,spell,path:this.bouncePath(dome,leg.end,leg.dir,leg.multiplier,leg.spectrum)});
        this.flash(leg.end,.5);
      }
    }
    this.lastPaths=this.serialize(p.path);p.lastPulse=p.age;
  }
  redirect(shot,actors,walls=[]){
    if(shot.style==='tsunami')return false;
    if(len(shot.v)<.001||['forming','staged','emerging','gathering','charging'].includes(shot.phase))return false;
    const delta=sub(shot.p,shot.old),range=len(delta);if(range<.000001)return false;const dir=unit(delta);let hit=null;
    for(const o of this.optics){if(o.kind!=='mirror'||o.owner===shot.owner||o.life<=0)continue;const h=this.mirrorHit(shot.old,dir,o,range,Math.min(.5,shot.size||0));if(h&&(!hit||h.t<hit.t))hit=h;}
    if(!hit)return false;
    const approach={...shot,p:hit.point};
    const blocked=crossWalls(approach,walls,this.intersectWall,(w,p)=>this.flash(p,.3));shot.damage=approach.damage;
    if(blocked){shot.life=0;shot.consumedByDefense=true;return true;}
    const result=absorbDurability(hit.o,shot.damage);
    if(result.broken){hit.o.life=0;this.flash(hit.point,.8);shot.damage=result.remaining;if(shot.damage<=1e-7){shot.p=[...hit.point];shot.life=0;shot.consumedByDefense=true;return true;}return false;}
    const speed=len(shot.v),out=reflect(unit(shot.v),hit.o.normal),remaining=Math.max(0,range-hit.t);
    shot.owner=hit.o.owner;shot.reflected=true;shot.v=mul(out,speed);shot.old=add(hit.point,mul(out,EPS));shot.p=add(shot.old,mul(out,remaining));
    shot.target=add(shot.p,mul(out,Math.min(55,(shot.life||4)*speed)));
    if(shot.style==='boat'){shot.origin=[...shot.p];shot.flightAge=0;shot.travelTime=dist(shot.p,shot.target)/speed;}
    if(shot.style==='meteor'){shot.skyStart=[...shot.p];shot.travelAge=0;shot.totalTime=dist(shot.p,shot.target)/speed;shot.skyTime=0;shot.returnTime=0;shot.fallTime=shot.totalTime;}
    if(shot.style==='tsunami'){shot.normal=unit([out[0],0,out[2]]);shot.hitTarget=false;}
    hit.o.reflections++;this.reflections++;this.flash(hit.point,.65);return true;
  }
  advance(dt,actors,walls,damage,intercept){
    for(const o of [...this.optics]){const step=Math.min(dt,o.life);o.age+=step;o.life-=step;
      if(o.kind==='dome'&&o.life>0)for(const actor of actors){
        if(actor.owner===o.owner||actor.fighter.hp<=0||actor.untargetable)continue;
        const contact=this.domeContact(o,actor.pos),id=actor.id??actor.owner;
        if(contact.inside&&contact.touching&&!o.stunned.has(id)){
          o.stunned.add(id);actor.fighter.lightControlTime=Math.max(actor.fighter.lightControlTime||0,1);
        }
      }
      if(o.kind==='dome')for(const actor of actors)if(actor.owner!==o.owner&&Math.hypot(actor.pos[0]-o.center[0],actor.pos[2]-o.center[2])<o.radius-.5)o.trapped.add(actor.untargetable?actor.id:actor.owner);
      if(o.kind==='dome')for(const ray of o.rays){ray.age+=step;const total=Math.floor(ray.age+1e-6);
        while(ray.ticks<total){ray.ticks++;for(const victim of actors.filter(a=>a.owner!==o.owner&&a.fighter.hp>0)){
          if(victim&&this.domeContact(o,victim.pos).inside)this.hit(o.owner,ray.spell,ray.power,[0,0,-1],victim.pos,damage,victim.id);}}}
      if(o.life<=1e-6)this.remove(this.optics,o);
    }
    for(const p of [...this.pulses]){p.age+=dt;if(!p.ticks&&p.age+1e-6>=p.spell.chargeTime){p.ticks=1;this.resolve(p,actors,walls,damage,intercept);}if(p.age>=p.spell.chargeTime+.32)this.remove(this.pulses,p);}
    for(const f of [...this.flashes]){f.age+=dt;if(f.age>=f.duration)this.remove(this.flashes,f);}
  }
  draw(c,path,intensity=1,eye=null){
    const pool=c.root.userData.lines;let used=0;
    const tube=(material,a,b,r)=>{let m=pool[used++];if(!m){m=this.mesh(c.root,'tube',material);pool.push(m);}m.material=material;const origin=c.root.position.toArray();this.line(m,sub(a,origin),sub(b,origin),r);};
    // Exclude the eye's near region so no tube cap covers the FPS screen.
    const segment=(material,a,b,r)=>{
      if(!eye){tube(material,a,b,r);return;}const d=sub(b,a),rel=sub(a,eye),aa=dot(d,d),bb=2*dot(rel,d),cc=dot(rel,rel)-.8**2,disc=bb*bb-4*aa*cc;
      if(aa<1e-8)return;if(disc<=0){tube(material,a,b,r);return;}
      const lo=Math.max(0,(-bb-Math.sqrt(disc))/(2*aa)),hi=Math.min(1,(-bb+Math.sqrt(disc))/(2*aa));if(lo>=hi){tube(material,a,b,r);return;}
      if(lo>0)tube(material,a,add(a,mul(d,lo)),r);if(hi<1)tube(material,add(a,mul(d,hi)),b,r);
    };
    for(const leg of path){const power=intensity*(leg.brightness??1);if(power<=.001)continue;
      if(!leg.spectrum){segment(this.white,leg.start,leg.end,(leg.event==='bounce'?.065:.035)*power);segment(this.soft,leg.start,leg.end,(leg.event==='bounce'?.12:.075)*power);}
      else{let side=unit([leg.dir[2],0,-leg.dir[0]]);if(len(side)<.5)side=[1,0,0];const bouncing=leg.event==='bounce';for(let j=0;j<7;j++){const offset=mul(side,(j-3)*(bouncing?.04:.027));segment(this.colors[j],add(leg.start,offset),add(leg.end,offset),(bouncing?.026:.018)*power);}}}
    for(let i=used;i<pool.length;i++)pool[i].visible=false;
  }
  jacobModel(shot){
    const root=this.group();root.position.set(shot.target[0],0,shot.target[2]);const portal=new T.Group();root.add(portal);portal.position.y=shot.cloudPoint[1];
    addSpellModel(portal,this.spellModels,'PrismSkyGate');
    for(const radius of [2.3,3.2,4.2]){const ring=this.mesh(portal,'ring',radius===3.2?this.white:this.gold,[0,0,0],[radius,radius,radius]);ring.rotation.x=Math.PI/2;}
    for(let i=0;i<12;i++){const a=i*Math.PI/6;this.mesh(portal,'star',this.gold,[Math.cos(a)*3.2,0,Math.sin(a)*3.2],[.15,.35,.15]);}
    const core=this.mesh(root,'tube',this.white),glow=this.mesh(root,'tube',this.soft),gold=this.mesh(root,'tube',basic('#ffe28a',.16));
    const floor=this.mesh(root,'ring',this.gold,[0,.09,0],[shot.blastRadius,shot.blastRadius,shot.blastRadius]);floor.rotation.x=-Math.PI/2;
    const stairs=[];for(let i=0;i<9;i++){const rung=this.mesh(root,'ring',i%2?this.white:this.gold,[0,3+i*4,0],[1.5,1.5,1.5]);rung.rotation.x=Math.PI/2;stairs.push(rung);}
    const art={root,portal,core,glow,gold,floor,stairs};this.jacobs.set(shot,art);return art;
  }
  visuals(time,shots,actors){
    this.glass.uniforms.uTime.value=time;this.mirrorGlass.uniforms.uTime.value=time;this.domeGlass.uniforms.uTime.value=time;const eye=actors.find(a=>a.owner==='player')?.pos;
    for(const o of this.optics){
      if(o.assembly){
        o.assembly.rim.visible=o.age>0;o.assembly.rim.scale.setScalar(o.radius*(.98+.02*ease(o.age/.18)));
        for(const p of o.assembly.panels){const t=clamp((o.age-p.delay)/p.fallTime);p.part.visible=o.age>=p.delay;p.part.position.copy(p.target).addScaledVector(p.offset,1-t*t);p.part.quaternion.copy(p.rotation).slerp(new T.Quaternion(),ease(t));}
      }else o.root.children[0].scale.setScalar(Math.min(1,o.age/.18));
      if(o.kind==='dome'){const path=o.rays.flatMap(ray=>{const head=Math.floor(ray.age*12)%Math.max(1,ray.path.length);return ray.path.map((leg,i)=>({...leg,brightness:i===head||i===(head+1)%ray.path.length?1:.23}));});this.draw(o,path,1,eye);}}
    for(const p of this.pulses)this.draw(p,p.path,Math.max(0,1-(p.age-p.lastPulse)/.32),eye);
    for(const f of this.flashes)f.root.scale.setScalar(f.scale*(1+f.age/f.duration));
    const current=new Set(shots.filter(s=>s.element==='light'&&s.style==='jacob'));
    for(const [shot,art] of this.jacobs)if(!current.has(shot)){art.root.removeFromParent();art.gold.material.dispose();this.jacobs.delete(shot);}
    for(const shot of current){const a=this.jacobs.get(shot)||this.jacobModel(shot),height=shot.cloudPoint[1];
      a.portal.rotation.y=time*.24;a.portal.scale.setScalar(Math.min(1,shot.age/.35));
      const descending=T.MathUtils.clamp((shot.age-shot.strikeTime)/(shot.descentTime??shot.returnTime),0,1),fade=Math.max(0,1-(shot.age-shot.impactTime)/1.1),bottom=height*(1-descending),beamHeight=Math.max(.001,height-bottom);
      for(const [m,r] of [[a.core,1.05],[a.glow,1.6],[a.gold,shot.blastRadius]]){m.visible=shot.age>=shot.strikeTime;m.position.set(0,bottom+beamHeight/2,0);m.scale.set(r*fade,beamHeight,r*fade);}
      a.floor.scale.setScalar(shot.blastRadius*(1+Math.max(0,shot.age-shot.impactTime)*.4));
      for(const rung of a.stairs){rung.visible=shot.age>=shot.strikeTime&&rung.position.y>=bottom;rung.rotation.z=time*.3;}}
  }
  status(owner){return this.optics.filter(o=>o.owner===owner).map(o=>`${{sphere:'Huyễn Quang Tinh Cầu',mirror:'Thiên Kính Phản Quang',dome:!this.domeReady(o)?'Vòm đang ghép gương':o.rays.length?`Vòm · ${o.rays.length} laser · ${o.rays.reduce((sum,r)=>sum+r.spell.damage*r.power,0)} sát thương/s`:'Vòm chờ laser'}[o.kind]} ${(!this.domeReady(o)?o.buildTime-o.age:o.life).toFixed(1)}s${o.kind==='mirror'?' · '+Math.ceil(o.hp)+' bền':''}`).join(' · ');}
  serialize(path){return path.map(({owner,start,end,multiplier,spectrum,event})=>({owner,start:[...start],end:[...end],multiplier,spectrum,event}));}
  state(){const optic=o=>({id:o.id,owner:o.owner,kind:o.kind,hp:o.hp??null,life:o.life,age:o.age,phase:this.domeReady(o)?'active':'assembling',buildTime:o.buildTime,panels:o.assembly?.panels.length||0,landedPanels:o.assembly?.panels.filter(p=>o.age>=p.delay+p.fallTime).length||0,trapped:[...o.trapped],center:[...o.center],normal:[...o.normal],radius:o.radius,reflections:o.reflections,rays:o.rays.map(r=>({age:r.age,ticks:r.ticks,power:r.power,spectrum:r.spectrum,path:this.serialize(r.path)}))});
    return {spheres:this.optics.filter(o=>o.kind==='sphere').map(optic),domes:this.optics.filter(o=>o.kind==='dome').map(optic),mirrors:this.optics.filter(o=>o.kind==='mirror').map(optic),pulses:this.pulses.map(p=>({owner:p.owner,age:p.age,ticks:p.ticks,path:this.serialize(p.path)})),jacobs:[...this.jacobs.keys()].map(s=>({owner:s.owner,target:[...s.target],phase:s.phase,age:s.age})),reflections:this.reflections,lastPath:this.lastPaths,preview:null};}
  reset(){for(const list of [this.optics,this.pulses,this.flashes])for(const x of [...list])this.remove(list,x);for(const a of this.jacobs.values()){a.root.removeFromParent();a.gold.material.dispose();}this.jacobs.clear();this.serial=0;this.reflections=0;this.lastPaths=[];}
}
