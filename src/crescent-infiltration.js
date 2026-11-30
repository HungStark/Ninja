import * as T from 'three';
import {createRoadMonster,ROAD_MONSTERS} from './road-monsters.js';
import {roadSites} from './road-encounters.js';
import {ENEMY_MOVE_SPEED} from './game-pace.js';
import {createNinja} from './ninja.js';
import {encounterAppearance} from './encounter-appearance.js';
import {encounterProfile} from './progression.js';
import {configureOpponent} from './opponent-balance.js';
import {beginPursuitReturn,createFieldPath,createFieldPursuit,engagePursuit,healRetreatingEnemy,resetPursuit,updatePursuit} from './field-pursuit.js';

export const infiltrationLimit=id=>['wind','earth'].includes(id)?4:2;
export function infiltratorEncounter(save,entry){
  const element=entry.element,guard=configureOpponent({...encounterProfile(save,'village-guard',element),kind:'village-guard',village:save.village});
  return {...guard,kind:'infiltrator',village:save.village,element,infiltrationId:entry.id,infiltrationMode:entry.mode,name:entry.label,monsterType:entry.monsterType,forced:true};
}
export function createInfiltration({land,interactives,blocked,floor,findPath,hero,hasSight=()=>true,playerSight=()=>true,constrainMovement=(_from,to)=>to,movementSpeed=()=>1}){
  const agents=new Map();let serial=0,sites=null;
  function materialize(a){
    if(a.char)return a.char;
    const e=a.entry,char=e.monsterType?createRoadMonster(e.monsterType,e.element):createNinja(encounterAppearance({kind:'infiltrator',element:e.element}));
    char.root.position.set(e.x,e.y,e.z);char.root.rotation.y=e.heading;land.add(char.root);a.char=char;return char;
  }
  function populate(village,gates,zones,save,shelters){
    if(!save.story?.starter||save.story.stage!=='infiltrate')return;
    const element=village==='nameless'?'wind':village;
    sites??=roadSites(village,gates,zones,blocked,shelters);
    for(const site of sites){
      if(agents.has(site.id)||save.clearedRoads?.includes(site.id))continue;
      const entry={...site,kind:'roamer',element,mode:'road',revealed:true,y:floor(site.x,site.z),label:site.monsterType?ROAD_MONSTERS[site.monsterType].name:'Ninja Trăng Khuyết'};
      const a={entry,char:null,age:0,route:createFieldPath(),pursuit:createFieldPursuit(site,site.monsterType?12:15),phase:'patrol'};
      agents.set(site.id,a);interactives.push(entry);
      if(Math.hypot(site.x-hero.root.position.x,site.z-hero.root.position.z)<48)materialize(a);
    }
    return sites;
  }
  function remove(id){const a=agents.get(id);if(!a)return;a.char?.dispose();a.char?.root.removeFromParent();for(const root of [a.cover,a.prop]){root?.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});root?.removeFromParent();}const i=interactives.indexOf(a.entry);if(i>=0)interactives.splice(i,1);agents.delete(id);}
  function spawn(x,z,element,mode='survey'){
    const char=createNinja(encounterAppearance({kind:'infiltrator',element}));char.root.name='crescent-infiltrator';char.root.position.set(x,floor(x,z),z);land.add(char.root);
    const entry={kind:'roamer',id:'crescent-infiltrator-'+(++serial),element,mode,x,y:char.root.position.y,z,label:mode==='ambush'?'Sát thủ Trăng Khuyết':mode==='tamper'?'Kẻ đang đặt phong ấn':'Kẻ đang khảo sát địa hình',revealed:mode!=='ambush'};
    let cover=null;if(mode==='ambush'){cover=new T.Mesh(new T.DodecahedronGeometry(.7),new T.MeshStandardMaterial({color:'#6c7262',roughness:1}));cover.position.set(x,entry.y+.5,z);land.add(cover);char.root.visible=false;}
    let prop=null;if(mode==='tamper'){prop=new T.Group();prop.name='crescent-suspicious-seal';prop.position.set(x,entry.y,z+1);const paper=new T.Mesh(new T.BoxGeometry(.7,.03,.8),new T.MeshStandardMaterial({color:'#c8bda3',roughness:1}));paper.position.y=.05;prop.add(paper);const ring=new T.Mesh(new T.TorusGeometry(.23,.025,5,16),new T.MeshStandardMaterial({color:'#4f284e',roughness:1}));ring.rotation.x=-Math.PI/2;ring.position.y=.08;prop.add(ring);land.add(prop);}
    const a={char,entry,cover,prop,age:0,route:createFieldPath(),pursuit:createFieldPursuit(entry,mode==='ambush'?10:14),phase:mode==='ambush'?'hidden':mode==='tamper'?'tamper':'survey'};agents.set(entry.id,a);interactives.push(entry);return char;
  }
  function returnHome(a,position,fighter){
    if(position&&!blocked(position.x,position.z)){
      const p=materialize(a).root.position;
      p.set(position.x,floor(position.x,position.z),position.z);
      Object.assign(a.entry,{x:p.x,y:p.y,z:p.z});
    }
    beginPursuitReturn(a.pursuit,fighter);
    a.phase='returning';a.route.clear();
  }
  function update(dt,time,paused){
    let caught=null,closest=Infinity;
    const h=hero.root.position;
    for(const a of agents.values()){
      const e=a.entry,road=e.mode==='road',pursuit=a.pursuit;
      if(a.char?.root.parent===land)a.char.root.visible=a.entry.revealed&&playerSight(a.entry);
      if(paused)continue;
      healRetreatingEnemy(pursuit,dt);
      a.age+=dt;
      const distance=Math.hypot(e.x-h.x,e.z-h.z);
      if(road&&distance>48&&!pursuit.active&&!pursuit.returning){if(a.char)a.char.root.visible=false;continue;}
      const char=materialize(a),p=char.root.position;
      char.root.visible=e.revealed&&playerSight(e);
      if(!road&&!pursuit.active&&!pursuit.returning&&a.age>=90&&distance>25){remove(e.id);continue;}
      const sees=(pursuit.active||distance<=pursuit.range)&&hasSight(p,h);
      const sight=distance<=pursuit.range&&Math.abs(p.y-h.y)<3.5&&sees;
      if(!pursuit.active&&sight&&engagePursuit(pursuit)){
        if(!e.revealed){e.revealed=true;char.root.visible=playerSight(e);if(a.cover)a.cover.visible=false;}
        a.phase='chasing';a.route.clear();
      }
      if(pursuit.active&&!updatePursuit(pursuit,dt,p,h,sees))returnHome(a);
      if(pursuit.active&&sight&&distance<(e.monsterType?5:6.5)){
        a.phase='caught';
        if(distance<closest){closest=distance;caught=e;}
        continue;
      }
      if(pursuit.returning&&Math.hypot(p.x-pursuit.home[0],p.z-pursuit.home[1])<.4){
        resetPursuit(pursuit);
        a.phase=road?'patrol':e.mode==='ambush'?'hidden':e.mode;
        if(a.phase==='hidden'){e.revealed=false;char.root.visible=false;if(a.cover)a.cover.visible=true;}
      }
      if(a.phase==='tamper'){a.char.update(time,false,null,dt);a.char.combatPose(.3+Math.sin(a.age)*.05,.15,0);continue;}
      let moving=false;
      if(pursuit.active||pursuit.returning||distance<26&&e.revealed){
        if(pursuit.active)a.phase='chasing';
        const target=pursuit.active?[h.x,h.z]:pursuit.returning?pursuit.home:
          [pursuit.home[0]+Math.sin(a.age*.3)*3,pursuit.home[1]+Math.cos(a.age*.3)*3];
        const speed=pursuit.active?ENEMY_MOVE_SPEED:pursuit.returning?ENEMY_MOVE_SPEED*.65:1.5;
        const from=p.toArray(),next=a.route.next(dt,[p.x,p.z],target,findPath,blocked,speed*movementSpeed(from));
        if(next){
          const [x,,z]=constrainMovement(from,[next[0],p.y,next[1]]),y=floor(x,z);
          if(blocked(x,z)||Math.abs(y-p.y)>.8)a.route.retry();
          else if(Math.hypot(x-p.x,z-p.z)>.001){char.root.rotation.y=Math.atan2(x-p.x,z-p.z);p.set(x,y,z);moving=true;}
        }
      }
      a.char.update(time,moving,null,dt);if(!moving&&a.phase==='survey')a.char.root.rotation.y=Math.sin(a.age*.7)*1.5;
      Object.assign(e,{x:p.x,y:p.y,z:p.z});
    }return caught;
  }
  function roadTargets(returningOnly=false){
    const targets=[];
    for(const {char,entry,pursuit} of agents.values()){
      if(returningOnly&&!pursuit.returning||!char?.root.visible||!playerSight(entry))continue;
      const height=char.height||3,p=char.root.position;
      targets.push({id:entry.id,entry,pursuit,pos:[p.x,p.y+height*.55,p.z],height,patience:pursuit.active?pursuit.left:null});
    }
    return targets;
  }
  return {spawn,populate,update,remove,roadTargets,pursuit:id=>agents.get(id)?.pursuit,
    disengage(id,position,fighter){const a=agents.get(id);if(a)returnHome(a,position,fighter);},
    monster:id=>{const a=agents.get(id);return a?.entry.monsterType?materialize(a):null;},actor:id=>{const a=agents.get(id);return a?materialize(a).root:null;},clearTransient(){for(const a of agents.values())if(a.entry.mode!=='road')remove(a.entry.id);},clear(){sites=null;for(const id of [...agents.keys()])remove(id);},get first(){for(const a of agents.values())if(a.char)return a.char;return null;},get count(){return agents.size;},characters:()=>[...agents.values()].map(a=>a.char).filter(Boolean),state:()=>[...agents.values()].map(a=>({...a.entry,phase:a.phase,age:a.age,patience:{...a.pursuit},visible:!!a.char?.root.visible}))};
}
