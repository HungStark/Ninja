import * as T from 'three';

export const ROAD_MONSTERS={
  wolf:{name:'Lang thú sương xám',height:1.85,speed:5.6,reach:2.6,damage:18,rest:1.25},
  boar:{name:'Dã trư giáp thạch',height:2.05,speed:4.3,reach:3,damage:30,rest:2.1}
};
const tints={water:0x71bbc9,ice:0xb2dceb,fire:0xdf874a,lightning:0xb499df,earth:0xc8a36a,wood:0x93bc78,wind:0x83c3a0,light:0xe6cd88,dark:0xb28dd0};

export function createRoadMonster(type,element){
  const spec=ROAD_MONSTERS[type],boar=type==='boar',root=new T.Group(),body=new T.Group(),head=new T.Group();
  root.name='road-'+type;root.userData.dynamic=true;root.add(body);body.add(head);
  const mat=color=>new T.MeshStandardMaterial({color,roughness:.84,flatShading:true});
  const hide=mat(boar?0x614f41:0x566569),shadow=mat(boar?0x382f2e:0x333e46),ivory=mat(0xe1cfaa),ridge=mat(tints[element]||tints.wind);
  ridge.emissive.copy(ridge.color);ridge.emissiveIntensity=.14;
  const rounded=new T.IcosahedronGeometry(1,1),pointed=new T.ConeGeometry(1,1,5);
  function part(parent,geo,material,x,y,z,w,h,d){
    const mesh=new T.Mesh(geo,material);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=true;parent.add(mesh);return mesh;
  }
  const waist=boar?1.04:1.13;
  part(body,rounded,hide,0,waist,0,boar?.79:.48,boar?.68:.44,boar?1.2:1.06);
  part(body,rounded,shadow,0,waist+.07,.63,boar?.73:.52,boar?.65:.54,.68);
  head.position.set(0,waist+.24,1.03);
  part(head,rounded,hide,0,0,0,boar?.48:.36,.4,.56);
  part(head,rounded,shadow,0,-.11,.44,boar?.38:.23,.21,.42);
  for(const side of [-1,1]){
    const ear=part(head,pointed,hide,side*.25,.37,-.12,.15,boar?.35:.55,.2);ear.rotation.z=-side*.24;
    part(head,rounded,ridge,side*.29,.09,.29,.065,.065,.11);
    if(boar){const tusk=part(head,pointed,ivory,side*.34,-.03,.64,.11,.53,.11);tusk.rotation.z=-side*.56;}
  }
  for(let i=0;i<(boar?5:3);i++){
    const spine=part(body,pointed,ridge,0,waist+(boar?.63:.43),.65-i*.34,boar?.35:.15,boar?.56:.37,.27);spine.rotation.x=-.37;
  }
  const tail=part(body,rounded,hide,0,waist+.05,-1.19,.17,.21,boar?.28:.72);tail.rotation.x=-.34;
  const legs=[];
  for(const side of [-1,1])for(const end of [-1,1]){
    const leg=new T.Group();leg.position.set(side*(boar?.48:.33),waist,end*.69);body.add(leg);
    part(leg,rounded,hide,0,-.32,0,.19,.4,.22);part(leg,rounded,shadow,0,-.75,.06,.13,.3,.16);
    legs.push({leg,phase:side===end?0:Math.PI});
  }
  let strike=0;
  return {id:type+'-'+element,root,height:spec.height,
    borrow(parent){const post=root.parent,p=root.position.clone(),q=root.quaternion.clone(),visible=root.visible;parent.add(root);root.position.set(0,0,0);root.quaternion.identity();root.visible=true;return ()=>{post?.add(root);root.position.copy(p);root.quaternion.copy(q);root.visible=visible;strike=0;};},setStrike:value=>{strike=value;},
    update(time,moving){
      const gait=moving?Math.sin(time*(boar?9:12)):0;
      body.position.y=(moving?Math.abs(gait)*.09:Math.sin(time*2)*.025);
      head.rotation.x=strike*.57;body.rotation.x=-strike*.15;head.position.z=1.03+Math.max(0,-strike)*.47;
      tail.rotation.y=Math.sin(time*4)*.22;
      for(const {leg,phase} of legs)leg.rotation.x=moving?Math.sin(time*(boar?9:12)+phase)*.52:0;
    },
    dispose(){rounded.dispose();pointed.dispose();for(const m of [hide,shadow,ivory,ridge])m.dispose();}
  };
}
