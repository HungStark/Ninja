import {flowerSites,splitFlowers} from './wood-flower-layout.js';
import {disperseCloud} from './wind-current.js';
import {actorHitPadding} from './combat-size.js';
import * as T from 'three';
import {addSpellModel} from './spell-models.js';
import {insideDomain,insideSpellZone,projectIntoSpellZone} from './field-spell-zones.js';
import {PROJECTILE_SPEED_MULTIPLIER} from './game-pace.js';
import { vfxToon } from './vfx-materials.js';

const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v);};
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s);
const unit=v=>mul(v,1/(Math.hypot(...v)||1)),distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const up=new T.Vector3(0,1,0);
const MAX_POISON_RADIUS=5;
const hash=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);};

// Mature plant height follows the arena gate. Growth only scales these models
// down; the forest and its attacks share the same real plant transforms.
export class WoodGarden {
  constructor(scene,floor,intersect=()=>null,gateHeight=8,{gardenBounds=()=>null,domainModels,spellModels}={}){
    this.spellModels=spellModels;
    this.poisonedFighters=new Map();
    this.scene=scene;this.floor=floor;this.intersect=intersect;this.gardens=[];this.attacks=[];this.clouds=[];this.walnuts=[];this.bindings=[];this.serial=0;this.gateHeight=gateHeight;this.maxPlantHeight=gateHeight*.75;
    this.gardenBounds=gardenBounds;
    this.domainModels=domainModels;
    this.geo={sphere:new T.IcosahedronGeometry(1,1),stem:new T.CylinderGeometry(1,1,1,7),cone:new T.ConeGeometry(1,1,7),leaf:new T.OctahedronGeometry(1),nut:new T.SphereGeometry(1,18,12)};
    this.mat={bark:vfxToon('#795235'),nut:vfxToon('#b58b50'),ridge:vfxToon('#6d482d'),stem:vfxToon('#438a47'),leaf:vfxToon('#75b94d'),bamboo:vfxToon('#92bd52'),node:vfxToon('#d0ce75'),petal:vfxToon('#b76bb6'),mouth:vfxToon('#3f153f'),poison:vfxToon('#b1e84b')};
    this.mat.canopyDark=vfxToon('#4d863c');this.mat.canopyLight=vfxToon('#8ab954');
    this.mat.bloom=vfxToon('#d9ff95',{emissive:'#baff63',emissiveIntensity:2.2});
    this.mist=new T.MeshBasicMaterial({color:'#ac53d6',transparent:true,opacity:.2,depthWrite:false});
    this.cloudGeometry=new T.PlaneGeometry(1,1);
    this.cloudMaterial=new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{opacity:{value:.12},arena:{value:new T.Vector3()},seam:{value:new T.Vector3(0,0,1)}},
      vertexShader:`varying vec2 vUv,worldXZ;
        void main(){
          vUv=uv;
          vec4 p=vec4(position,1.);
          #ifdef USE_INSTANCING
          p=instanceMatrix*p;
          #endif
          worldXZ=(modelMatrix*p).xz;
          gl_Position=projectionMatrix*modelViewMatrix*p;
        }`,
      fragmentShader:`varying vec2 vUv,worldXZ;
        uniform vec3 arena,seam;
        uniform float opacity;
        void main(){
          vec2 local=worldXZ-arena.xy;
          if(arena.z>0. && (dot(local,local)>arena.z*arena.z || dot(local,seam.xy)+seam.z<0.)) discard;
          float r=length(vUv-.5)*2.;
          float a=pow(1.-smoothstep(.05,1.,r),1.35)*opacity;
          gl_FragColor=vec4(.65,.26,.83,a);
        }`
    });
    this.dummy=new T.Object3D();
  }
  group(parent=this.scene){const g=new T.Group();parent.add(g);return g;}
  mesh(root,kind,mat,p=[0,0,0],s=[1,1,1]){const m=new T.Mesh(this.geo[kind],this.mat[mat]||mat);m.position.fromArray(p);m.scale.fromArray(s);m.castShadow=m.receiveShadow=true;root.add(m);return m;}
  segment(mesh,a,b,r){const d=sub(b,a);mesh.position.fromArray(mul(add(a,b),.5));mesh.scale.set(r,Math.hypot(...d),r);mesh.quaternion.setFromUnitVectors(up,new T.Vector3(...unit(d)));}
  garden(owner){return this.gardens.find(g=>g.owner===owner);}
  ready(owner,pos){const g=this.garden(owner);return !!g&&g.age+1e-6>=g.readyAt&&(!pos||insideDomain(g.region,pos));}
  growth(owner){const g=this.garden(owner);return g?clamp((g.age-g.readyAt)/Math.max(.001,g.spell.growthTime-g.readyAt)):0;}
  multiplier(owner){return 1+2*this.growth(owner);}
  scale(owner){return .28+.72*Math.sqrt(this.growth(owner));}
  canCast(owner,spell,pos){return spell.style==='woodseed'?!this.garden(owner):!spell.requiresGarden||this.ready(owner,pos);}
  empower(owner,spell){
    if(spell.element!=='wood'||spell.style==='woodseed')return spell;
    const growth=this.growth(owner),power=1+2*growth;
    return {...spell,damage:spell.damage*power,shield:Math.round(spell.shield*power),duration:spell.duration?spell.duration+2*growth:undefined,controlDuration:spell.controlDuration?spell.controlDuration+4*growth:undefined,treePower:power,plantScale:this.scale(owner),growth,poisonRadius:2+(MAX_POISON_RADIUS-2)*growth};
  }
  plantModel(kind,heightLimit=Infinity,sizeVariation=1,domain=false){
    const root=new T.Group(),parts={};
    const prefabName={flower:'DomainBloom',vine:'DomainVine',bamboo:'DomainBamboo',walnut:'DomainWalnut'}[kind];
    const prefab=domain&&this.domainModels?.get(prefabName);
    if(prefab){
      const model=prefab.clone(true);
      model.position.set(0,0,0);root.add(model);
      model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
      if(kind==='flower'){
        parts.head=model.getObjectByName('DomainBloomHead');parts.petals=[];
        parts.exhale=this.mesh(parts.head,'sphere',this.mist,[0,0,.7],[.5,.5,.9]);parts.exhale.visible=false;
      }
    }else if(kind==='flower'){
      this.mesh(root,'stem','stem',[0,.9,0],[.1,1.8,.1]);
      for(let i=0;i<5;i++){const a=i*2.4,m=this.mesh(root,'leaf','leaf',[Math.cos(a)*.4,.35+i*.25,Math.sin(a)*.4],[.5,.12,.2]);m.rotation.z=Math.cos(a)*.4;}
      const head=this.group(root);head.position.y=1.9;parts.head=head;parts.petals=[];
      this.mesh(head,'sphere','mouth',[0,0,0],[.34,.32,.32]);
      for(let i=0;i<7;i++){const a=i*Math.PI*2/7,m=this.mesh(head,'leaf','petal',[Math.cos(a)*.44,Math.sin(a)*.44,0],[.32,.38,.13]);m.rotation.z=a-Math.PI/2;parts.petals.push(m);}
      this.mesh(head,'sphere','poison',[0,0,.24],[.2,.2,.1]);
      parts.exhale=this.mesh(head,'sphere',this.mist,[0,0,.7],[.5,.5,.9]);parts.exhale.visible=false;
    }else if(kind==='vine'){
      for(let i=0;i<4;i++){const a=i*1.9,m=this.mesh(root,'stem','stem',[Math.cos(a)*.25,.65+i*.12,Math.sin(a)*.25],[.09,1.3+i*.24,.09]);m.rotation.z=Math.cos(a)*.25;}
      for(let i=0;i<10;i++){const a=i*2.4;this.mesh(root,'leaf','leaf',[Math.cos(a)*(.3+i*.025),.2+i*.16,Math.sin(a)*.5],[.48,.16,.22]);}
    }else if(kind==='bamboo'){
      for(let i=0;i<3;i++){const x=(i-1)*.22,z=i%2*.15,h=3.3+i*.24;
        this.mesh(root,'stem','bamboo',[x,h/2,z],[.095,h,.095]);
        for(let j=1;j<6;j++)this.mesh(root,'stem','node',[x,j*h/6,z],[.11,.065,.11]);
        for(let j=0;j<4;j++){const a=j*2.4+i;const m=this.mesh(root,'leaf','leaf',[x+Math.cos(a)*.4,h*.6+j*.14,z+Math.sin(a)*.3],[.48,.055,.12]);m.rotation.z=Math.cos(a)*.4;}
      }
    }else{
      this.mesh(root,'stem','bark',[0,1.3,0],[.23,2.6,.23]);
      parts.canopy=[];
      for(let layer=0;layer<3;layer++)for(let i=0;i<[7,9,6][layer];i++){
        const id=layer*11+i,a=i*2.399+layer*.8,r=(layer===1?1.05:.75)*(.8+hash(id+64)*.3),y=2.7+layer*.4+(hash(id+93)-.5)*.24;
        const tip=[Math.cos(a)*r,y,Math.sin(a)*r],branch=this.mesh(root,'stem','bark');this.segment(branch,[0,1.9+layer*.2,0],tip,.055);
        const size=.45+hash(id+19)*.19,leaf=this.mesh(root,'sphere',['canopyDark','leaf','canopyLight'][id%3],tip,[size,.38+hash(id+33)*.17,size*.9]);leaf.rotation.y=a;parts.canopy.push(leaf);
      }
      parts.canopy.push(this.mesh(root,'sphere','canopyLight',[.08,3.85,-.08],[.5,.42,.48]));
      for(let i=0;i<5;i++){const a=i*2.4;this.mesh(root,'nut','nut',[Math.cos(a)*.85,2.6,Math.sin(a)*.85],[.14,.18,.14]);}
    }
    if(kind==='bamboo'){
      parts.sprigs=[];parts.volleyOrigins=[];
      for(let i=0;i<3;i++){
        const a=i*2.4+.4,origin=[Math.cos(a)*.8,2.3+i*.24,Math.sin(a)*.65],sprig=this.group(root);
        const branch=this.mesh(sprig,'stem','bloom');this.segment(branch,[0,origin[1]-.25,0],origin,.035);
        for(let j=0;j<2;j++){const leaf=this.mesh(sprig,'leaf','bloom',add(origin,[(j?1:-1)*.16,.08+j*.12,0]),[.4,.07,.13]);leaf.rotation.z=(j?1:-1)*.45;}
        parts.sprigs.push(sprig);parts.volleyOrigins.push(origin);sprig.visible=false;
      }
    }
    root.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(root),height=bounds.max.y-bounds.min.y;
    const swayReach=Math.hypot(Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x)),Math.max(Math.abs(bounds.min.z),Math.abs(bounds.max.z)))*.1;
    const normalize=Math.min(this.maxPlantHeight*(kind==='vine'?.82:kind==='flower'?.94:kind==='walnut'?.95:1)*sizeVariation/height,heightLimit/(height+swayReach));root.scale.setScalar(normalize);parts.normalization=normalize;
    return {root,parts,height:height*normalize};
  }
  sow(owner,spell,pos,actors,aimPoint,region){
    const victim=actors.find(a=>a.owner!==owner&&a.fighter.hp>0)||actors.find(a=>a.owner!==owner)||{pos:aimPoint||add(pos,[0,0,-8])},zones=this.gardenBounds(owner),onMap=this.scene.userData.fieldCombat,axis=zones?[0,0,owner==='player'?-1:1]:unit([victim.pos[0]-pos[0],0,victim.pos[2]-pos[2]]),side=[-axis[2],0,axis[0]],root=this.group();
    const plants=[],walnutPosition=add(add(pos,mul(axis,5.5)),mul(side,3.1));
    const sites=region?flowerSites(region,owner):null;
    // Scatter around the opponent. Keep the foreground plants below waist
    // height so the forest does not obscure the opponent from the caster.
    for(let i=0;i<36;i++){
      let p,spacing=-1;
      if(sites&&i%3===0)p=sites[i/3];
      else if(region){
        let best=0;
        for(let attempt=0;attempt<28;attempt++){
          const index=i+attempt*36,angle=index*2.39996,radial=2.3+(region.radius-5.6)*Math.sqrt(hash(index+173));
          const candidate=[region.center[0]+Math.cos(angle)*radial,0,region.center[2]+Math.sin(angle)*radial];
          const gap=plants.reduce((nearest,plant)=>Math.min(nearest,distance(candidate,plant.p)),
            sites.reduce((nearest,site)=>Math.min(nearest,distance(candidate,site)),distance(candidate,walnutPosition)));
          if(!p||gap>best){p=candidate;best=gap;}
          if(gap>=2.3)break;
        }
      }else if(zones){
        const b=zones.opponent,row=Math.floor(i/9),column=i%9,t=(row+.5+(hash(i+117)-.5)*.5)/4;
        p=[b.minX+(column+.5+(hash(i+51)-.5)*.7)/9*(b.maxX-b.minX),0,owner==='player'?b.maxZ-t*(b.maxZ-b.minZ):b.minZ+t*(b.maxZ-b.minZ)];
      }
      for(let attempt=0;!region&&!zones&&attempt<96;attempt++){
        const angle=(i%4+hash(i*193+attempt*2+8))*Math.PI/2;
        const radius=i===0?.165:Math.sqrt(.32*.32+hash(i*193+attempt*2+9)*(1-.32*.32));
        const candidate=add(add(victim.pos,mul(side,Math.cos(angle)*radius*10)),mul(axis,Math.sin(angle)*radius*11));
        if(!onMap&&(Math.abs(candidate[0])>13||candidate[2]<-37||candidate[2]>21))continue;
        const gap=plants.reduce((nearest,plant)=>Math.min(nearest,distance(candidate,plant.p)),distance(candidate,walnutPosition));
        if(gap>spacing){p=candidate;spacing=gap;}
        if(gap>=2.05)break;
      }
      p??=add(victim.pos,mul(side,i%4<2?5:-5));
      const foreground=zones?i<18:(p[0]-victim.pos[0])*axis[0]+(p[2]-victim.pos[2])*axis[2]<0;
      plants.push({kind:['flower','vine','bamboo'][i%3],p,foreground,sizeVariation:region?.65+.35*hash(i+277):foreground?1:i===0?.95:.58+.42*hash(i+277),heightLimit:region?4.4:foreground?(victim.height??3)*.5:Infinity,landAt:1.05+(i%4)*.09});
    }
    if(zones){walnutPosition[0]=owner==='player'?zones.own.maxX:zones.own.minX;walnutPosition[2]=owner==='player'?zones.own.maxZ:zones.own.minZ;}
    plants.push({kind:'walnut',p:walnutPosition,landAt:.7});
    let readyAt=0;
    plants.forEach((plant,i)=>{
      if(!onMap&&!region){plant.p[0]=Math.max(-13,Math.min(13,plant.p[0]));plant.p[2]=Math.max(-37,Math.min(21,plant.p[2]));}plant.p[1]=this.floor(plant.p[0],plant.p[2]);plant.seed=this.mesh(root,'sphere','nut',pos,[.11,.15,.11]);
      plant.seedOrigin=add(pos,mul(side,(i%3-1)*.2));plant.launchAt=i===plants.length-1?0:(i%9)*.025;
      const model=this.plantModel(plant.kind,plant.heightLimit,plant.sizeVariation,!!region);plant.model=model.root;plant.parts=model.parts;plant.height=model.height;plant.pulse=0;plant.exhaleTime=0;plant.model.visible=false;
      if(zones){
        const b=plant.kind==='walnut'?zones.own:zones.opponent,box=new T.Box3().setFromObject(plant.model);
        let reach=Math.hypot(Math.max(Math.abs(box.min.x),Math.abs(box.max.x)),Math.max(Math.abs(box.min.z),Math.abs(box.max.z)))+plant.height*.14+.12;
        const limit=Math.min(b.maxX-b.minX,b.maxZ-b.minZ)/2-.1;
        if(reach>limit){const ratio=limit/reach;plant.parts.normalization*=ratio;plant.height*=ratio;plant.model.scale.setScalar(plant.parts.normalization);reach=limit;}
        plant.footprint=reach;
        plant.p[0]=Math.max(b.minX+reach,Math.min(b.maxX-reach,plant.p[0]));plant.p[2]=Math.max(b.minZ+reach,Math.min(b.maxZ-reach,plant.p[2]));plant.p[1]=this.floor(plant.p[0],plant.p[2]);
      }
      const anchor=this.group(root);anchor.position.fromArray(plant.p);anchor.add(plant.model);plant.anchor=anchor;
      readyAt=Math.max(readyAt,plant.landAt+.3);
    });
    if(zones&&!region){
      // Give the twelve poison flowers their own evenly spaced 6 × 2 grid.
      // Alternating species in the mixed grid left all flowers in three strips.
      const flowers=plants.filter(p=>p.kind==='flower'),b=zones.opponent;
      // Fit the largest blooms near the edges without enlarging poison damage areas.
      const footprintLimit=MAX_POISON_RADIUS/Math.SQRT2-.15;
      for(const flower of flowers)if(flower.footprint>footprintLimit){const ratio=footprintLimit/flower.footprint;flower.parts.normalization*=ratio;flower.height*=ratio;flower.model.scale.setScalar(flower.parts.normalization);flower.footprint=footprintLimit;}
      const inset=Math.max(...flowers.map(p=>p.footprint));
      const stepX=(b.maxX-b.minX-2*inset)/5,stepZ=b.maxZ-b.minZ-2*inset;
      flowers.forEach((flower,i)=>{
        const row=Math.floor(i/6);flower.p[0]=b.minX+inset+(i%6)*stepX;
        flower.p[2]=owner==='player'?b.maxZ-inset-row*stepZ:b.minZ+inset+row*stepZ;
        flower.p[1]=this.floor(flower.p[0],flower.p[2]);flower.anchor.position.fromArray(flower.p);
      });
    }
    const garden={owner,spell,root,plants,region,p:[...(region?.center||victim.pos)],origin:[...pos],axis,side,age:0,readyAt};this.fitGarden(garden);this.gardens.push(garden);return true;
  }
  nutModel(root){
    const body=this.group(root);
    if(addSpellModel(body,this.spellModels,'WalnutAegis'))return body;
    this.mesh(body,'nut','nut',[0,0,0],[1,1.18,.8]);
    for(let i=0;i<12;i++){const a=i*Math.PI*2/12,points=[];for(let j=0;j<19;j++){const y=-.96+j*.106,r=Math.sqrt(Math.max(0,1-y*y))*1.025,angle=a+Math.sin(j*1.8+i)*.065+Math.sin(y*9+i)*.04;points.push(new T.Vector3(Math.cos(angle)*r,y*1.18,Math.sin(angle)*r*.8));}const geo=new T.TubeGeometry(new T.CatmullRomCurve3(points),30,.018+i%3*.006,5,false),ridge=new T.Mesh(geo,this.mat.ridge);ridge.userData.ownedGeometry=true;body.add(ridge);}
    return body;
  }
  plantPoint(plant,point){plant.model.updateWorldMatrix(true,true);return new T.Vector3(...point).applyMatrix4(plant.model.matrixWorld).toArray();}
  cloudRadius(c){return c.radius*ease(c.age/1.4);}
  clearPoison(owner){
    for(const [fighter,source] of this.poisonedFighters){
      if(owner!=null&&owner!==source)continue;
      fighter.flowerHealScale=1;
      this.poisonedFighters.delete(fighter);
    }
  }
  poisoned(owner){return this.clouds.some(c=>c.inside.has(owner));}
  emitCloud(owner,spell,flower){
    const root=this.group(),material=this.cloudMaterial.clone(),puffs=new T.InstancedMesh(this.cloudGeometry,material,24);
    puffs.instanceMatrix.setUsage(T.DynamicDrawUsage);puffs.frustumCulled=false;puffs.userData.ownedMaterial=true;root.add(puffs);root.position.fromArray(flower.p);
    const mouth=flower.parts?.head;mouth?.updateWorldMatrix(true,false);const origin=mouth?mouth.localToWorld(new T.Vector3(0,0,.38)).toArray():add(flower.p,[0,1,0]);
    flower.pulse=1;flower.exhaleTime=6;
    const region=this.garden(owner)?.region;
    // Clip the perimeter, not the whole radius of a bloom near the rim.
    const radius=spell.poisonRadius;
    if(region)material.uniforms.arena.value.set(region.center[0],region.center[2],region.radius);
    this.clouds.push({owner,flower,root,puffs,material,origin,center:[...flower.p],region,age:0,life:flower.infected?3:6,radius,height:2.4+spell.growth*.8,damageRate:spell.damage/6,inside:new Set()});
  }
  cast(owner,spell,pos,dir,actors,walls=[],shots=[],aimPoint,region){
    if(!this.canCast(owner,spell,pos))return false;if(spell.style==='woodseed')return this.sow(owner,spell,pos,actors,aimPoint,region);
    const g=this.garden(owner),victim=actors.find(a=>a.owner!==owner&&a.fighter.hp>0)||actors.find(a=>a.owner!==owner);
    const target=projectIntoSpellZone(g.region,[...(aimPoint||victim?.pos||pos)],.8),growth=this.growth(owner),scale=this.scale(owner),id=++this.serial;
    if(spell.style==='flowerpoison'){
      this.clearPoison(owner);
      for(const c of [...this.clouds])if(c.owner===owner){this.dispose(c.root);this.clouds.splice(this.clouds.indexOf(c),1);}
      const seed={spell,used:false};
      for(const flower of g.plants.filter(p=>p.kind==='flower')){
        this.emitCloud(owner,spell,flower);this.clouds.at(-1).seed=seed;
      }
      return true;
    }
    if(spell.style==='bamboostab'){
      const plants=g.plants.filter(p=>p.kind==='bamboo'),rounds=1+Math.floor(growth*2+1e-6),count=plants.length*rounds;
      const destination=aimPoint?target:projectIntoSpellZone(g.region,add(pos,mul(unit(dir),Math.hypot(...sub(target,pos)))));
      plants.forEach((plant,i)=>{plant.volleyAge=0;plant.volleyRounds=rounds;plant.volleyDelay=i*.012;plant.pulse=1;});
      for(let i=0;i<count;i++){
        const plant=plants[i%plants.length],round=Math.floor(i/plants.length),origin=this.plantPoint(plant,plant.parts.volleyOrigins[round]);
        const d=unit(sub(destination,origin)),p=add(origin,mul(d,.25));
        shots.push({owner,element:'wood',style:'bambooleaf',phase:'blooming',releaseAt:.55+round*.12+plant.volleyDelay,releaseAge:0,p,old:[...p],origin:[...origin],target:[...destination],v:mul(d,(25+growth*10)*PROJECTILE_SPEED_MULTIPLIER),size:.16+.13*growth,color:'#9dcb52',damage:spell.damage/count,plantScale:scale,life:4,age:0,flightAge:0,trail:0,reflected:false});
      }
      return true;
    }
    if(spell.style==='walnutwall'){
      for(const w of [...this.walnuts])if(w.owner===owner)this.removeWalnut(w,walls);
      const tree=g.plants.find(p=>p.kind==='walnut'),normal=unit([dir[0],0,dir[2]]),p=projectIntoSpellZone(g.region,add(pos,mul(normal,3.1)),1.4);p[1]=this.floor(p[0],p[2]);
      const root=this.group(),nut=this.nutModel(root),size=.85+.4*growth,origin=this.plantPoint(tree,[0,2.7,0]);tree.pulse=1;
      const wall={owner,element:'wood',p,normal,width:2*size,height:2.36*size,hp:spell.shield,life:spell.duration};
      this.walnuts.push({owner,root,nut,origin,p,normal,size,spell,wall,age:0,formation:1.05,phase:'falling',added:false});return true;
    }
    const root=this.group(),attack={id,owner,spell,target,region:g.region,root,age:0,kind:spell.style,scale,growth,parts:[],hit:[],plants:g.plants.filter(p=>p.kind==='vine')};
    const count=3+Math.floor(growth*3+1e-6);
    for(let i=0;i<count;i++){
      const plant=attack.plants[i%attack.plants.length];plant.pulse=1;
        const origin=add(plant.p,[0,.25*scale,0]),points=[new T.Vector3(...origin)];
        for(let j=1;j<=8;j++){const t=j/8,p=add(origin,mul(sub(target,origin),t));p[1]=this.floor(p[0],p[2])+.12+Math.sin(t*Math.PI)*.25*scale;points.push(new T.Vector3(...p));}
        for(let j=0;j<=35;j++){const t=j/35,a=t*Math.PI*5+i*2.1;points.push(new T.Vector3(target[0]+Math.cos(a)*.65,target[1]-1.45+t*1.95,target[2]+Math.sin(a)*.65));}
        const curve=new T.CatmullRomCurve3(points),geometry=new T.TubeGeometry(curve,90,.045+growth*.035,5,false);
        const vine=new T.Mesh(geometry,this.mat.stem);vine.userData.ownedGeometry=true;root.add(vine);
        const tip=addSpellModel(root,this.spellModels,'BriarTendril');
        if(tip)tip.scale.setScalar(.34+.22*growth);
        attack.parts.push({vine,total:geometry.index.count,tip,curve});
    }
    this.attacks.push(attack);return true;
  }
  bind(actor,duration,sourceOwner){actor.fighter.woodControlTime=Math.max(actor.fighter.woodControlTime||0,duration);this.bindings.push({fighter:actor.fighter,owner:actor.owner,sourceOwner});}
  hit(shot,p,actors,impact){
    if(impact){impact(shot,p);return shot.hitResult;}
    const victim=actors.find(a=>a.owner!==shot.owner&&a.fighter.hp>0&&(shot.victimId===undefined||a.id===shot.victimId));if(!victim)return {damage:0,immune:true};const result=victim.fighter.receive(shot.damage,false,shot.ignoreShield,'wood');shot.hitResult=result;
    if(shot.style==='vinehit'&&!result.immune)this.bind(victim,shot.controlDuration,shot.owner);return result;
  }
  pruneDomains(walls=[]){
    for(const garden of [...this.gardens]){
      if(garden.region?garden.region.life>0:garden.age<(garden.spell.duration??Infinity))continue;
      this.clearPoison(garden.owner);
      this.dispose(garden.root);this.gardens.splice(this.gardens.indexOf(garden),1);
      for(const list of [this.attacks,this.clouds])for(const effect of [...list]){
        if(effect.owner!==garden.owner)continue;
        this.dispose(effect.root);list.splice(list.indexOf(effect),1);
      }
      for(const walnut of [...this.walnuts])if(walnut.owner===garden.owner)this.removeWalnut(walnut,walls);
      this.bindings=this.bindings.filter(b=>{
        if(b.sourceOwner!==garden.owner)return true;
        b.fighter.woodControlTime=0;return false;
      });
    }
  }
  // Keep the same plants, growth and launch positions when the forest's
  // footprint changes. Compress each chord parallel to the duel axis.
  fitGarden(g){
    const s=g.region?.split;
    if(!s&&!g.layout)return;
    if(g.layout===s&&g.offset===s?.offset)return;
    if(s&&s!==g.layout)splitFlowers(g);
    g.layout=s;g.offset=s?.offset;
    const [cx,,cz]=g.region.center;
    for(const p of g.plants){
      const [x,y,z]=p.fullPosition??=[...p.p];
      if(p.kind==='flower'){
        const u=s?clamp(1-s.offset/g.region.radius):0;
        const next=u?add(mul(p.halfPosition,u),mul(p.fullPosition,1-u)):[...p.fullPosition];
        if(u)next[1]=this.floor(next[0],next[2]);
        // Carry already emitted smoke with its flower, retaining wind displacement.
        for(const c of this.clouds)if(c.flower===p){
          const delta=sub(next,p.p);
          c.center=add(c.center,delta);c.origin=add(c.origin,delta);
          c.root.position.fromArray(c.center);
        }
        p.p=next;p.anchor.position.fromArray(next);
        continue;
      }
      let shift=0;
      if(s){
        const normal=(x-cx)*s.x+(z-cz)*s.z;
        const width=Math.max(.1,Math.sqrt(Math.max(0,(g.region.radius-1)**2-((x-cx)*s.z-(z-cz)*s.x)**2)));
        const low=Math.min(width,Math.max(-width,.75-s.offset));
        shift=low+(width-low)*clamp(.5+.5*normal/width)-normal;
      }
      p.p=[x+shift*(s?.x||0),y,z+shift*(s?.z||0)];
      p.anchor.position.fromArray(p.p);
    }
  }
  advance(dt,actors,walls=[],impact,spirits=[]){
    if(dt<=0)return;
    for(const g of this.gardens){this.fitGarden(g);g.age+=dt;for(const p of g.plants){p.pulse=Math.max(0,p.pulse-dt);p.exhaleTime=Math.max(0,p.exhaleTime-dt);if(p.volleyAge!==undefined)p.volleyAge+=dt;}}
    this.pruneDomains(walls);
    for(const w of [...this.walnuts]){
      w.age+=dt;if(!w.added&&w.age>=.75)w.phase='growing';if(!w.added&&w.age+1e-6>=w.formation){w.added=true;w.phase='guarding';walls.push(w.wall);}
      if(w.added&&(!walls.includes(w.wall)||w.wall.life<=0||w.wall.hp<=0))this.removeWalnut(w,walls);
    }
    for(const e of [...this.attacks]){
      e.age+=dt;const victim=actors.find(a=>a.owner!==e.owner&&a.fighter.hp>0);
      if(e.kind==='vinebind'&&!e.hit[0]&&e.age>=.85&&!(e.linkEnd>e.age)){
        e.hit[0]=true;e.connected=!!victim&&insideSpellZone(e.region,victim.pos)&&distance(victim.pos,e.target)<1.65+.3*e.growth+actorHitPadding(victim);
        for(const a of actors.filter(a=>a.owner!==e.owner&&a.fighter.hp>0))if(insideSpellZone(e.region,a.pos)&&distance(a.pos,e.target)<1.65+.3*e.growth+actorHitPadding(a))this.hit({owner:e.owner,victimId:a.id,element:'wood',style:'vinehit',color:'#75b94d',damage:e.spell.damage,controlDuration:e.spell.controlDuration,unreflectable:true,v:[0,0,0]},a.pos,actors,impact);
      }
      const life=e.connected ? .85+e.spell.controlDuration : 1.6;
      if(e.age>=life){this.dispose(e.root);this.attacks.splice(this.attacks.indexOf(e),1);}
    }
    // Rebuild from the same overlap checks as damage. Each fighter has one
    // healing modifier even if several flowers cover the same spot.
    this.clearPoison();
    const exposure=new Map();
    for(const c of [...this.clouds]){
      const elapsed=Math.min(dt,c.life);c.age+=elapsed;c.life-=elapsed;c.inside.clear();
      const radius=this.cloudRadius(c);
      disperseCloud(spirits,c,radius,elapsed);
      for(const actor of actors){
        if(c.wind&&distance(actor.pos,c.wind.position)<c.wind.range)continue;
        if(actor.owner===c.owner||actor.fighter.hp<=0||c.age<.35||!insideDomain(c.region,actor.pos)||distance(actor.pos,c.center)>radius+actorHitPadding(actor)||actor.pos[1]-this.floor(actor.pos[0],actor.pos[2])>c.height)continue;
        if(c.life>1e-6){
          actor.fighter.flowerHealScale=.5;
          this.poisonedFighters.set(actor.fighter,c.owner);
        }
        c.inside.add(actor.untargetable?actor.id:actor.owner);const key=c.owner+':'+(actor.id||actor.owner),amount=c.damageRate*elapsed,current=exposure.get(key);
        if(!current||current.amount<amount)exposure.set(key,{cloud:c,actor,amount});
      }
      if(c.life<=1e-6){this.dispose(c.root);this.clouds.splice(this.clouds.indexOf(c),1);}
    }
    // Overlapping smoke from one forest expands coverage, without multiplying
    // damage merely because several transparent puffs occupy the same space.
    for(const {cloud,actor,amount} of exposure.values())this.hit({owner:cloud.owner,victimId:actor.id,element:'wood',style:'poisontick',color:'#ad51d1',damage:amount,ignoreShield:true,unreflectable:true,v:[0,0,0]},actor.pos,actors,impact);
    this.bindings=this.bindings.filter(b=>b.fighter.woodControlTime>0);
  }
  visuals(actors,reducedMotion=false,camera=null,quality=1){
    for(const g of this.gardens)for(const p of g.plants){
      const flight=clamp((g.age-p.launchAt)/(p.landAt-p.launchAt)),s=this.scale(g.owner)*ease((g.age-p.landAt)/.3);
      p.seed.visible=flight<1;p.seed.position.fromArray(add(p.seedOrigin,mul(sub(p.p,p.seedOrigin),flight)));p.seed.position.y+=Math.sin(flight*Math.PI)*(p.kind==='walnut'?1.2:5);
      p.model.visible=g.age>=p.landAt;p.model.scale.setScalar(s*p.parts.normalization);p.anchor.position.y=this.floor(p.p[0],p.p[2]);
      p.model.rotation.z=reducedMotion?0:Math.sin(g.age*1.3+p.p[0])*.025*(1+p.pulse*3);
      if(p.parts.sprigs){
        const age=p.volleyAge??Infinity,active=age<.55+(p.volleyRounds||0)*.12+.2;
        if(active&&!reducedMotion)p.model.rotation.z=Math.sin(g.age*1.3+p.p[0])*.025+Math.sin(age*50+p.p[0])*.06;
        for(let i=0;i<3;i++){const sprig=p.parts.sprigs[i];sprig.visible=age>=0&&i<p.volleyRounds&&age<.55+i*.12+p.volleyDelay;sprig.scale.setScalar(ease(age/.45));}
      }
      if(p.parts.head){const target=actors.find(a=>a.owner!==g.owner)?.pos||g.p;p.parts.head.rotation.y=Math.atan2(target[0]-p.p[0],target[2]-p.p[2]);for(const petal of p.parts.petals)petal.scale.z=.13*(1+p.pulse*1.4);p.parts.exhale.visible=p.exhaleTime>0;p.parts.exhale.scale.set(.35+.3*p.pulse,.35+.3*p.pulse,.7+p.pulse*.6);}
    }
    for(const e of this.attacks){
      const progress=ease(e.age/.85),retract=1-ease((e.age-(e.connected ? .85+e.spell.controlDuration-.25 : 1.25))/.35);
      const visibleLength=progress*retract;
      for(const p of e.parts){
        p.vine.geometry.setDrawRange(0,Math.floor(p.total*visibleLength/3)*3);
        if(p.tip){
          p.tip.visible=visibleLength>.01;
          if(p.tip.visible){
            p.curve.getPointAt(visibleLength,p.tip.position);
            p.tip.quaternion.setFromUnitVectors(up,p.curve.getTangentAt(visibleLength));
          }
        }
      }
    }
    for(const w of this.walnuts){
      const drop=ease(w.age/.75),center=add(w.p,[0,1.18*w.size,0]);w.root.position.fromArray(add(w.origin,mul(sub(center,w.origin),drop)));w.nut.scale.setScalar((.12+.88*ease((w.age-.55)/.5))*w.size);w.root.rotation.y=Math.atan2(w.normal[0],w.normal[2]);w.nut.rotation.z=(1-drop)*2.4;
    }
    for(const c of this.clouds){
      const count=quality===2?12:24,radius=this.cloudRadius(c),origin=sub(c.origin,c.center);c.puffs.count=count;
      const split=c.region?.split;
      c.material.uniforms.seam.value.set(split?.x??0,split?.z??0,split?.offset??1);
      const density=split?.recovering?clamp(split.offset/c.region.radius):split?0:1;
      c.material.uniforms.opacity.value=(.085+.045*density)*ease(c.age/.25)*ease(c.life/.8);
      for(let i=0;i<count;i++){
        const t=ease((c.age-i*.025)/1.4),a=i*2.399+(reducedMotion?0:c.age*.16),r=radius*Math.sqrt((i+.5)/count),dest=[Math.cos(a)*r,.35+hash(i+9)*(c.height-.4),Math.sin(a)*r];
        const p=add(origin,mul(sub(dest,origin),t)),size=.18+(1+radius*.43)*t;
        if(c.wind){
          const dx=c.center[0]+p[0]-c.wind.position[0],dz=c.center[2]+p[2]-c.wind.position[2],d=Math.hypot(dx,dz);
          const push=Math.max(0,2.2+size-d);
          p[0]+=push*(d>.001?dx/d:Math.cos(a));p[2]+=push*(d>.001?dz/d:Math.sin(a));
        }
        this.dummy.position.fromArray(p);if(camera)this.dummy.quaternion.copy(camera.quaternion);else this.dummy.quaternion.identity();this.dummy.scale.set(size*1.5,size,1);this.dummy.updateMatrix();c.puffs.setMatrixAt(i,this.dummy.matrix);
      }
      c.puffs.instanceMatrix.needsUpdate=true;
    }
  }
  removeWalnut(w,walls){const i=walls.indexOf(w.wall);if(i>=0)walls.splice(i,1);this.dispose(w.root);this.walnuts.splice(this.walnuts.indexOf(w),1);}
  dispose(root){root.traverse(o=>{if(o.userData.ownedGeometry)o.geometry.dispose();if(o.userData.ownedMaterial)o.material.dispose();});root.removeFromParent();}
  state(){return {gardens:this.gardens.map(g=>({owner:g.owner,age:g.age,ready:this.ready(g.owner),readyAt:g.readyAt,growth:this.growth(g.owner),multiplier:this.multiplier(g.owner),position:[...g.p],plants:g.plants.map(p=>({kind:p.kind,position:[...p.p],height:p.height*this.scale(g.owner),matureHeight:p.height,chargeAge:p.volleyAge??null,glowingSprigs:p.parts.sprigs?.filter(s=>s.visible).length||0,canopyClusters:p.parts.canopy?.length||0,visible:p.model.visible,seedVisible:p.seed.visible}))})),attacks:this.attacks.map(e=>({owner:e.owner,kind:e.kind,age:e.age,scale:e.scale,count:e.parts.length,target:[...e.target],damage:e.spell.damage,controlDuration:e.spell.controlDuration})),clouds:this.clouds.map(c=>({owner:c.owner,age:c.age,life:c.life,center:[...c.center],mouth:[...c.origin],radius:this.cloudRadius(c),maxRadius:c.radius,height:c.height,damageRate:c.damageRate,inside:[...c.inside]})),walnuts:this.walnuts.map(w=>({owner:w.owner,age:w.age,phase:w.phase,position:w.root.position.toArray(),size:w.size,hp:w.wall.hp,life:w.wall.life,active:w.added})),gateHeight:this.gateHeight,maxPlantHeight:this.maxPlantHeight};}
  reset(walls=[]){this.clearPoison();for(const g of this.gardens)this.dispose(g.root);for(const a of this.attacks)this.dispose(a.root);for(const c of this.clouds)this.dispose(c.root);for(const w of [...this.walnuts])this.removeWalnut(w,walls);for(const b of this.bindings)b.fighter.woodControlTime=0;this.gardens.length=this.attacks.length=this.clouds.length=this.bindings.length=0;this.serial=0;}
}
