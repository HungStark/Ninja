import * as T from 'three';

export const ADVENTURE_PITCH=57*Math.PI/180;
const sectionBases=new WeakMap(),sightSamples=[[.65,0],[1.55,-.48],[1.55,.48],[2.45,0]];

export function cutawayGroup(group,base=null){
  group.userData.overheadCutaway=true;
  if(base){base.visible=false;base.userData.noCollision=true;sectionBases.set(group,base);}
  return group;
}

export function createOverheadArchitecture(){
  const sections=[],ceilings=[],bounds=new T.Box3(),local=new T.Matrix4();
  const from=new T.Vector3(),to=new T.Vector3(),hit=new T.Vector3(),right=new T.Vector3(),ray=new T.Ray();
  let openRoom=false;
  function collect(root,ceilingNames){
    sections.length=ceilings.length=0;openRoom=false;root.updateMatrixWorld(true);
    root.traverse(group=>{
      if(ceilingNames.has(group.name))ceilings.push(group);
      if(!group.userData.overheadCutaway)return;
      const box=new T.Box3(),transform=group.matrixWorld.clone().invert();
      group.traverse(object=>{
        if(!object.isMesh||!object.visible)return;
        if(!object.geometry.boundingBox)object.geometry.computeBoundingBox();
        local.multiplyMatrices(transform,object.matrixWorld);
        box.union(bounds.copy(object.geometry.boundingBox).applyMatrix4(local));
      });
      if(!box.isEmpty())sections.push({group,box:box.expandByScalar(.08),transform,base:sectionBases.get(group),hidden:false});
    });
  }
  function show(section,hidden){
    if(section.hidden===hidden)return;
    section.hidden=hidden;section.group.visible=!hidden;
    if(section.base)section.base.visible=hidden;
  }
  function update(camera,player,enabled,indoors=false){
    openRoom=enabled&&indoors;
    for(const ceiling of ceilings)ceiling.visible=!openRoom;
    right.setFromMatrixColumn(camera.matrixWorld,0);
    for(const section of sections){
      const {box,transform,hidden}=section;
      if(!enabled){show(section,false);continue;}
      from.copy(camera.position).applyMatrix4(transform);
      let obstructed=false;
      for(const [height,offset] of sightSamples){
        to.copy(player).addScaledVector(right,offset*(hidden?1.45:1));to.y+=height;to.applyMatrix4(transform);
        ray.origin.copy(from);ray.direction.subVectors(to,from).normalize();
        if(ray.intersectBox(box,hit)&&from.distanceToSquared(hit)<from.distanceToSquared(to)){obstructed=true;break;}
      }
      show(section,obstructed);
    }
  }
  function withFullBuildings(draw){
    const hidden=sections.filter(section=>section.hidden);
    for(const section of hidden)show(section,false);
    try{return draw();}finally{for(const section of hidden)show(section,true);}
  }
  return {collect,update,withFullBuildings,state:()=>({openRoom,total:sections.length,hidden:sections.filter(s=>s.hidden).map(s=>s.group.parent.name||s.group.name),ceilingCount:ceilings.length})};
}
