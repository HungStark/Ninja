import * as T from 'three';

// The road scene is reused between stages. Share the shapes and materials
// across all pickups, including the second roll on a boss defeat.
export function createRoadLoot(scene){
  const root=new T.Group(),models=new Map(),materials=new Map();
  const cube=new T.BoxGeometry(),disc=new T.CylinderGeometry(1,1,1,20);
  const gem=new T.OctahedronGeometry(),ring=new T.RingGeometry(.86,1,40);
  const gold=0xffc342,light=0xffed99,bronze=0x92441b,ink=0x23304a,red=0xd33129;
  scene.add(root);
  function part(group,shape,color,x,y,z,w,h,d,glow=false){
    const key=color+(glow?0x1000000:0);
    if(!materials.has(key))materials.set(key,glow?new T.MeshBasicMaterial({color}):
      new T.MeshStandardMaterial({color,roughness:.42,metalness:.12}));
    const m=new T.Mesh(shape,materials.get(key));
    m.position.set(x,y,z);m.scale.set(w,h,d);group.add(m);return m;
  }
  function model(kind){
    if(models.has(kind))return models.get(kind).clone();
    const g=new T.Group();
    const box=(...args)=>part(g,cube,...args);
    if(kind==='coins'){
      for(let i=0;i<3;i++)part(g,disc,i%2?bronze:gold,.13,-.26+i*.065,0,.32,.066,.32);
      const coin=new T.Group();g.add(coin);coin.position.set(-.09,.15,.06);
      coin.rotation.x=1.25;
      part(coin,disc,gold,0,0,0,.4,.11,.4);
      part(coin,disc,bronze,0,.057,0,.335,.015,.335);
      part(coin,disc,gold,0,.07,0,.30,.02,.30,true);
      part(coin,cube,bronze,0,.09,0,.23,.02,.23).rotation.y=.18;
    }else if(kind==='book'){
      box(0xffdda0,0,0,0,.58,.75,.2);
      for(const side of [-1,1]){
        box(0x206eae,0,0,side*.124,.66,.81,.055);
        box(gold,0,side*.34,.16,.64,.038,.02,true);
      }
      box(ink,-.28,0,0,.1,.81,.32);
      box(red,0,0,.17,.67,.13,.03);
      box(light,.05,0,.2,.21,.21,.05,true).rotation.z=Math.PI/4;
      box(red,.05,0,.24,.12,.12,.04).rotation.z=Math.PI/4;
      g.rotation.x=-.25;
    }else if(kind==='armor'||kind==='armguard'){
      const armor=kind==='armor';
      for(let i=0;i<4;i++){
        const width=armor?.51+i*.065:.36+i*.035;
        box(i%2?ink:0x475a85,0,-.27+i*.18,0,width,.18,.38);
        box(gold,0,-.34+i*.18,.2,width,.034,.04);
      }
      for(const k of [-1,1])box(red,k*(armor?.21:.11),0,.22,.055,.66,.04);
      if(armor)for(const k of [-1,1])box(ink,k*.4,.27,0,.28,.24,.49).rotation.z=-k*.35;
      box(light,0,.13,.24,.14,.14,.05,true).rotation.z=Math.PI/4;
    }else if(kind==='ammo'){
      for(let i=0;i<2;i++)part(g,gem,0x97a6ba,0,0,0,.44,.14,.1).rotation.z=i*Math.PI/2;
      box(ink,0,0,.08,.18,.18,.06).rotation.z=Math.PI/4;
    }else if(kind==='jade'){
      part(g,gem,0x39e5bb,0,0,0,.35,.52,.32);
    }else{
      part(g,disc,red,0,-.07,0,.27,.52,.27);
      part(g,disc,gold,0,.25,0,.16,.17,.16);
      box(light,0,-.05,.27,.25,.08,.02,true);box(light,0,-.05,.27,.08,.25,.02,true);
    }
    models.set(kind,g);return g;
  }
  const sparks=Array.from({length:12},(_,i)=>part(root,gem,i%2?gold:light,0,0,0,.05,.11,.05,true));
  let age=0,groups=[],burst=0;
  function show(drop){
    for(const group of groups)root.remove(group);
    groups=[];age=burst=0;root.visible=!!drop;
    if(!drop)return;
    root.position.set(drop.x,0,drop.z);
    for(const {kind} of drop.items){
      const group=new T.Group();groups.push(group);root.add(group);
      group.add(model(kind));
      const halo=part(group,ring,kind==='book'?0x93ecff:light,0,.025,0,.52,.52,1,true);
      halo.rotation.x=-Math.PI/2;
    }
  }
  function update(dt,reduced){
    if(!root.visible)return;
    age+=dt;
    if(burst>0){
      burst=Math.max(0,burst-dt);
      if(!burst){root.visible=false;return;}
    }
    const t=reduced?1:Math.min(1,age/.56);
    groups.forEach((group,i)=>{
      const offset=i-(groups.length-1)/2;
      group.position.x=offset*1.12*t;
      const item=group.children[0];
      item.position.y=.74+Math.sin(t*Math.PI)*1.25+(reduced?0:.095*Math.sin(age*3+i));
      item.rotation.y=reduced?0:Math.sin(age*2+i)*.55;
      item.scale.setScalar(.5+t*.5);
    });
    sparks.forEach((spark,i)=>{
      const f=burst?1-burst/.5:((reduced?0:age*.8)+i*.37)%1;
      const a=i*2.4,r=burst?.4+f*1.2:.68;
      spark.position.set(Math.sin(a)*r*groups.length**.5,.17+f*1.85,Math.cos(a)*r);
      spark.scale.setScalar(.09*Math.sin(f*Math.PI));spark.scale.y*=2;
    });
  }
  function collect(){
    for(const group of groups)group.visible=false;
    burst=.5;
  }
  return {show,update,collect};
}
