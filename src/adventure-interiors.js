import {SPIRIT_ORES} from './spirit-mines.js';
import * as T from 'three';
import {REGIONS} from './adventure-world.js';
import {HALL_STYLES,hallId,planVillageCivic} from './village-civic.js';
import {buildTournamentNoticeboard} from './tournament-board.js';
import {islandOccupied} from './island-occupation.js';
import {cutawayGroup} from './overhead-architecture.js';

export const INTERIORS={
  'earth-cave':{id:'earth-cave',village:'earth',title:'Đại Hang Địa Tâm',spawn:[0,-14],bounds:{x:22,minZ:-58,maxZ:-8},center:[0,-33],exit:[0,-9.5],exterior:[0,-11.2],surface:null,zones:['great-cave','cave-crystals'],sky:'#111718',ambient:1.05},
  'wood-arena':{id:'wood-arena',kind:'treehouse',village:'wood',title:'Phòng tụ họp trên Cổ Thụ',spawn:[0,4.5],bounds:{x:6,minZ:-7,maxZ:7},center:[0,0],exit:[0,5.5],exterior:[1,2.25],surface:'heart-tree',zones:[],sky:'#26322d',ambient:1.7},
  'wood-tournament':{id:'wood-tournament',kind:'arena',village:'wood',title:'Giải đấu tại Trường học Làng Mộc',spawn:[0,23],bounds:{x:25,minZ:-31,maxZ:31},center:[0,0],exit:[0,28.5],exterior:[0,7],surface:null,zones:[],sky:'#26322d',ambient:1.7}
};
for(const id of Object.keys(HALL_STYLES))INTERIORS[hallId(id)]={id:hallId(id),village:id,kind:'council',title:'Nhà họp · Trưởng làng',style:HALL_STYLES[id],spawn:[0,12],bounds:{x:16,minZ:-20,maxZ:18},center:[0,-1],exit:[0,15.5],exterior:[0,7],surface:null,zones:[],sky:'#555e57',ambient:1.7};
export const councilInterior=id=>INTERIORS[hallId(id)]||null;
export const interiorForZone=(village,id)=>village==='earth'&&['great-cave','cave-crystals'].includes(id)?'earth-cave':null;
export function interiorForSave(save){const room=INTERIORS[save.interior?.id];return room?.village===save.village?room:null;}
export function enterInterior(save,id,standing){const room=INTERIORS[id];if(!room||id==='wood-tournament'||room.village!==save.village||save.interior)return false;save.interior={id,...(room.kind==='council'?{layoutRevision:3}:{}),returnPosition:[...standing.position],returnSurface:standing.surface||null,returnElevation:standing.elevation};save.position=[...room.spawn];save.surface=null;save.elevation=0;return true;}
export function leaveInterior(save){const room=interiorForSave(save);if(!room)return false;const from=save.interior;if(room.kind==='council'&&from.layoutRevision!==3){const entry=planVillageCivic(save.village).hall.entry;from.returnPosition=[entry.x,entry.z];from.returnSurface=null;from.returnElevation=entry.y;}save.position=[...from.returnPosition];save.surface=from.returnSurface;save.elevation=from.returnElevation;save.interior=null;return true;}
export function readInterior(raw,village){const room=INTERIORS[raw?.id];if(!room||room.village!==village)return null;const p=raw.returnPosition,valid=Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<140);return {id:room.id,...(room.kind==='council'?{layoutRevision:raw?.layoutRevision===3?3:0}:{}),returnPosition:valid?[...p]:[...room.exterior],returnSurface:room.surface,returnElevation:Number.isFinite(raw.returnElevation)&&raw.returnElevation>=-20&&raw.returnElevation<100?raw.returnElevation:null};}

// Only this room is built after the outdoor scene has been disposed.
export function buildInterior(c,room){
  const oreNodes=new Map();const {land,box,cyl,mesh,M,physics}=c,root=new T.Group();root.name='interior-'+room.id;root.userData.style=room.style;land.add(root);const wood=room.village==='wood'||room.kind==='council',b=room.bounds,center=(b.minZ+b.maxZ)/2,depth=b.maxZ-b.minZ;
  const solid=(o,name)=>c.solidMesh(o,{name,stepable:false});
  const stone=M(wood?'#68553e':'#5c5b50'),trim=M(wood?'#493a2d':'#373f3d'),warm=M('#e2bd73',.4);
  const floor=box(root,M(wood?'#99815c':'#777361'),0,-.18,center,b.x*2,.36,depth);floor.name='interior-floor';physics.addBox({name:'interior-floor',x:0,z:center,w:b.x*2,d:depth,bottom:-.36,top:0});
  const wallHeight=room.kind==='treehouse'?6:11;
  const roomWall=(x,z,w,d,name)=>{
    const base=.82,upper=cutawayGroup(new T.Group());upper.name=name+'-upper';root.add(upper);
    const collision=box(root,stone,x,wallHeight/2,z,w,wallHeight,d);collision.visible=false;solid(collision,name);
    box(root,stone,x,base/2,z,w,base,d);
    box(upper,stone,x,(wallHeight+base)/2,z,w,wallHeight-base,d);
  };
  for(const side of [-1,1])roomWall(side*(b.x+.3),center,.6,depth+1,'interior-side-wall');
  for(const z of [b.minZ-.3,b.maxZ+.3])roomWall(0,z,b.x*2+1,.6,'interior-end-wall');
  // Back-side roof closes the room without exposing any landscape above it.
  const roof=box(root,M(wood?'#4a4030':'#42483f'),0,wallHeight+.5,center,b.x*2+1,.5,depth+1);roof.name='interior-ceiling';
  const fixtures=[{kind:'interior-exit',id:room.id,x:room.exit[0],z:room.exit[1],y:0,label:room.kind==='council'?'Ra sân nhà họp':room.kind==='arena'?'Trở ra sân trường':wood?'Ra hiên nhà trên cây':'Trở ra Làng Thổ'}];let tournamentBoard=null;
  if(room.kind==='treehouse'){
    const tabletop=M('#b69b69'),leaf=M('#6b8353');
    solid(box(root,trim,0,.75,-1,3.4,1.5,1.8),'treehouse-meeting-table');box(root,tabletop,0,1.55,-1,3.65,.15,2);
    for(const [x,z]of [[-2.5,-1],[2.5,-1],[0,-3]]){solid(box(root,trim,x,.45,z,1.2,.9,1.2),'treehouse-chair');box(root,leaf,x,1.2,z-.5,1.2,.85,.15);}
    for(let i=0;i<3;i++)box(root,M('#e1d3a9'),-.9+i*.8,1.65,-1,.6,.03,.7);
    solid(box(root,trim,-4.8,1.35,-4.5,1.1,2.7,3),'treehouse-bookcase');for(let i=0;i<6;i++)box(root,M(i%2?'#ad956b':'#6f8458'),-4.15,.7+i%3*.7,-5.3+Math.floor(i/3)*1.4,.2,.5,.8);
    for(const side of [-1,1]){box(root,trim,side*5.65,3,-1,.12,3,3.2);box(root,M('#c5d8b6',.08),side*5.55,3,-1,.06,2.7,2.9);}
    box(root,trim,0,2,6.85,2,4,.15).name='treehouse-exit-door';box(root,warm,0,4.1,6.7,2.3,.18,.2);cyl(root,warm,.65,1.8,6.65,.1,.2,8).rotation.x=Math.PI/2;
    const lamp=new T.PointLight('#ffe1ad',6,20,1.5);lamp.position.set(0,5,0);root.add(lamp);cyl(root,warm,0,5.4,0,.4,.45,8);
    fixtures.push({kind:'npc',id:'wood-chief',x:2.7,z:-3.6,y:0,label:'Trưởng làng Mộc'});
  }else if(room.kind==='council'){
    const colors={water:'#76a7b5',fire:'#b46547',lightning:'#a795c7',earth:'#c2a071',wind:'#a0bda2',light:'#e1cd8f',ice:'#badbe1',wood:'#83a169',dark:'#89799e'},accent=M(colors[room.village]);
    // Visible entrance on the inside face of the front wall.
    const door=box(root,trim.clone(),0,2.6,b.maxZ-.08,4.6,5.2,.18);door.name='council-exit-door';
    for(const side of [-1,1])box(root,warm,side*2.5,2.7,b.maxZ-.22,.24,5.6,.3);
    box(root,warm,0,5.5,b.maxZ-.22,5.3,.28,.3);
    box(root,accent,0,3,b.maxZ-.2,.08,4.5,.1);cyl(root,warm,1.5,2.5,b.maxZ-.32,.13,.25,8).rotation.x=Math.PI/2;
    // Central council table, chairs, records and a small private sleeping area.
    solid(box(root,trim,0,.65,-5,10,1.3,3.4),'council-table');box(root,M('#c9b38c'),0,1.34,-5,10.2,.12,3.6);
    for(const side of [-1,1])for(const x of [-4,-1.3,1.3,4]){const z=-5+side*3;solid(box(root,stone,x,.42,z,1.5,.84,1.5),'council-chair');box(root,trim,x,1.4,z+side*.6,1.5,1.1,.15);}
    for(const x of [-10,10])for(const z of [-14,5]){cyl(root,trim,x,5.2,z,.4,10.4,8);box(root,accent,x,7.3,z+.45,1.5,3,.08);}
    for(let i=0;i<5;i++)box(root,M(i%2?'#ded2aa':'#b69a77'),-3+i*1.4,1.44,-5,1,.035,.7);
    box(root,accent,0,5,-19.5,6,5,.14);const emblem=mesh(new T.TorusGeometry(1.1,.13,6,24,room.village==='dark'?Math.PI*1.6:Math.PI*2),warm,root,0,5,-19.3);emblem.rotation.z=.35;
    solid(box(root,trim,-11,1.9,-15,5,3.8,1.4),'council-archive');for(let row=0;row<3;row++)for(let k=0;k<8;k++)box(root,M(k%2?'#ad9469':'#d2bd8e'),-13+k*.55,.7+row,-14.2,.32,.6,.22);
    solid(box(root,trim,11,.4,-14,3.6,.8,6),'chief-bed');box(root,M('#d7cdb2'),11,.88,-14,3.4,.16,5.8);box(root,M('#eee2bf'),11,1.04,-16,2.8,.2,1);
    solid(box(root,trim,7.5,1.5,-14, .18,3,7),'chief-private-screen');box(root,accent,7.6,1.7,-14,.07,2.3,6.2);
    for(const side of [-1,1]){box(root,trim,side*15.55,4,-2,.1,4,6);box(root,M('#c9d8d0',.15),side*15.45,4,-2,.08,3.6,5.6);}
    const light=new T.PointLight('#ffdfab',8,35,1.5);light.position.set(0,7,0);root.add(light);cyl(root,warm,0,8,0,.65,.45,8);
    if(room.village!=='wood'&&!islandOccupied(c.save||{},room.village)&&!(room.village==='dark'&&c.save?.story?.villageEvents?.dark===8))fixtures.push({kind:'npc',id:room.village+'-chief',x:0,z:-12,y:0,label:'Trưởng làng'});
  }else if(wood){
    for(let z=b.minZ+1;z<b.maxZ;z+=1.25)box(root,M(Math.round(z)%2?'#a28c67':'#917852'),0,.006,z,b.x*2-.4,.012,.035);
    for(const side of [-1,1])for(const z of [-24,-12,0,12,24])solid(box(root,trim,side*23,5.6,z,.75,11.2,.75),'arena-timber-column');
    for(const z of [-24,-12,0,12,24])box(root,trim,0,10.7,z,47,.6,.6).name='arena-ceiling-beam';
    // The ring is flush with the surrounding floor; movement never catches a step.
    cyl(root,M('#c4b386'),0,.015,0,13,.03,64);const ring=mesh(new T.RingGeometry(12.4,12.62,64),M('#644d36'),root,0,.04,0);ring.rotation.x=-Math.PI/2;
    for(const side of [-1,1])for(let row=0;row<3;row++){const x=side*(17+row*2);solid(box(root,M(row%2?'#746047':'#826d50'),x,.5+row*.5,0,1.65,1+row,42),'arena-grandstand');for(const z of [-20,20])box(root,trim,x,1.25+row*.5,z,1.8,.12,.18);}
    const villages=Object.keys(REGIONS).filter(id=>!['light','dark'].includes(id));
    villages.forEach((id,i)=>{const x=-20+i*5,cloth=box(root,M(({nameless:'#a89775',water:'#6296b2',fire:'#b85843',lightning:'#9182bb',earth:'#ab8a58',wind:'#85aa86',light:'#e0c984',ice:'#a5d5dc',wood:'#568764',dark:'#635577'})[id]),x,7.6,-30.55,2.5,4,.06);cloth.name='village-banner-'+id;box(root,warm,x,9.7,-30.4,2.8,.08,.12);});
    box(root,trim,0,.5,-24,7,1,2.5);box(root,M('#c9b585'),0,1.02,-24,6.8,.06,2.4);
    fixtures.push({kind:'arena-host',id:'wood-arena-host',x:0,z:17,y:0,label:'Trọng tài · Đăng ký giải đấu'});
    fixtures.push({kind:'tournament-board',id:'school-tournament-board',x:9,z:18,y:0,label:'Bảng cặp đấu và kết quả'});
    tournamentBoard=buildTournamentNoticeboard(c,root);
    for(const z of [-20,0,20]){const light=new T.PointLight('#ffdc9e',9,35,1.5);light.position.set(0,8,z);root.add(light);cyl(root,warm,0,8,z,.5,.65,8).name='arena-ceiling-lamp';}
    box(root,trim,0,2.3,30.65,4.6,4.6,.08);box(root,M('#e6d2a0',.35),0,4.9,30.5,5,.3,.3);
  }else{
    for(const [x,z,d] of [[-7,-17,10],[-7,-32,10],[-7,-48,12],[7,-18,9],[7,-35,12],[7,-52,10]]){solid(box(root,M('#555b50'),x,4.5,z,2,9,d),'mine-partition');for(let k=0;k<3;k++){const rock=mesh(new T.DodecahedronGeometry(1),stone,root,x,2+k*2.5,z+(k-1)*d*.22);rock.scale.set(1.35,1.5,1.7);}}
    for(const [x,z] of [[-13,-25],[14,-26],[-14,-39],[14,-44]]){for(const side of [-1,1])box(root,M('#64513a'),x+side*2,2.7,z,.28,5.4,.28);box(root,M('#85704c'),x,5.4,z,4.5,.35,.4);for(const zz of [-1,1])box(root,M('#4c4b40'),x,.04,z+zz*.6,7,.07,.07);}
    for(const ore of SPIRIT_ORES){const node=new T.Group();node.name=ore.id;node.userData.dynamic=true;node.position.set(ore.x,0,ore.z);root.add(node);for(let k=0;k<6;k++){const a=k*2.4,m=mesh(new T.OctahedronGeometry(.55),M(k%2?'#70c9b5':'#afd9b0',.5),node,Math.sin(a)*.65,.55+(k%3)*.35,Math.cos(a)*.5);m.scale.set(.65,1.5,.8);}oreNodes.set(ore.id,node);fixtures.push({kind:'spirit-ore',id:ore.id,x:ore.x,z:ore.z,y:0,label:'Mỏ linh thạch · 0/5'});}
    for(let i=0;i<24;i++){const side=i%2?1:-1,z=-12-Math.floor(i/2)*3.8,x=side*(17+(i%3)*1.1),h=2+i%4;
      solid(mesh(new T.ConeGeometry(1.1,h,7),stone,root,x,h/2,z),'cave-stalagmite');const top=mesh(new T.ConeGeometry(.8,2.5+i%3,7),trim,root,x,10,z);top.rotation.z=Math.PI;
    }
    for(const [x,z] of [[11,-40],[-15,-46],[16,-23],[-12,-17]]){for(let k=0;k<5;k++){const crystal=mesh(new T.OctahedronGeometry(.65),M(k%2?'#8ebdb2':'#b4d6bd',.65),root,x+(k-2)*.6,1+k%2*.4,z+Math.sin(k)*.5);crystal.scale.set(.7,1.7+k%2,.7);crystal.rotation.z=(k-2)*.2;}const light=new T.PointLight('#86d4be',6,18,1.4);light.position.set(x,2,z);root.add(light);}
    for(const side of [-1,1])for(const z of [-20,-50]){box(root,trim,side*20,2,z,.12,4,.12);const light=new T.PointLight('#efc280',5,18,1.5);light.position.set(side*19,3.7,z);if(side===(z===-20?-1:1))root.add(light);box(root,warm,side*19,3.5,z,.35,.65,.35);}
    const pool=mesh(new T.CircleGeometry(4,40),M('#527d79',.12),root,-10,.025,-39);pool.rotation.x=-Math.PI/2;const rail=M('#564b3d');for(const x of [3,4.2])box(root,rail,x,.035,-37,.08,.07,23);box(root,rail,3.6,.5,-43,1.7,1,2.1);
    fixtures.push(...room.zones.map(id=>{const z=REGIONS.earth.zones.find(z=>z.id===id);return {kind:'landmark',id,x:z.x,z:z.z,y:0,label:z.name};}));
    box(root,new T.MeshBasicMaterial({color:'#070a0b'}),0,2.5,b.maxZ-.05,5,5,.08);
  }
  return {fixtures,root,oreNodes,tournamentBoard};
}
