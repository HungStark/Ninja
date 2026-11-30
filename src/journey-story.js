import {readTreaties,storeTreaty} from './peace-treaties.js';
import {grantFlask} from './healing-flask.js';
import {HIDDEN_GUARD_COUNT,GUARDIAN_GUARD_COUNT} from './guard-placement.js';
import {REGIONS,regionMetrics} from './adventure-world.js';
import {SKILL_LEVELS,spellElement,gainExperience,addBooks} from './progression.js';
import {QUEST_ITEM_MODELS} from './quest-items.js';
import {botHealth} from './enemy-balance.js';
import {VILLAGE_EVENTS} from './village-events.js';
import {PLOT_VERSION,WAR_VILLAGES,ALLIANCE_VILLAGES,plotEventComplete} from './campaign-plot.js';
import {readCompanionHealth,companionUnconscious} from './companion-health.js';
import {legionGuardId} from './island-occupation.js';
import {companionSacrificed} from './phoenix-blessing.js';
import {FIELD_ROUTE_REVISION,readFieldMissions} from './field-route.js';
import {readCinematicSides} from './cinematic-route.js';
import {openingTutorialStep} from './opening-tutorial.js';

export const MOTHER_ID='nameless-resident-war-cemetery';
export const HOME={x:-33,z:58,spawn:[-33,63]};
export const STARTER_CHOICES=[{id:'fire-volley',name:'Hỏa Vũ Liên Châu',element:'fire'},{id:'water-barrier',name:'Thủy Bộc Phá Không',element:'water'},{id:'lightning-lance',name:'Lôi Đình Nhất Kích',element:'lightning'}];
export const INTRO_SQUAD=STARTER_CHOICES.map((s,i)=>({name:['Hỏa nhẫn đột kích','Thủy nhẫn đột kích','Lôi nhẫn đột kích'][i],element:s.element,village:s.element,hp:botHealth(85),spellIds:[s.id],damageMultiplier:.32,sealDelay:.85,restTime:5+i*.7,weaponInterval:4,initialDelay:2+i*2}));
export const FIRST_VILLAGES=['water','fire','lightning'];
const STAGES=['mother','chief','guardian','report','infiltrate'];
export function newStory(){return {revision:1,plotVersion:PLOT_VERSION,stage:'mother',starter:null,guardianRestored:false,sealCore:false,sealTraces:[],homecomingDone:false,alliances:[],peaceSeals:[],guardianOrders:[],treaties:[],defeatedGuards:[],sidequests:{},questItems:[],earlyTargets:[],earlyVillageQuests:[],trackedQuest:null,cinematicSides:{},villageOrder:[],villageEvents:{},companion:{recruited:false,phase:'with-party',...readCompanionHealth()}};}
export function readStory(raw,save){
  const s=newStory();
  if(raw?.revision!==1){
    // Existing journeys keep their unlocked campaign and all learned techniques.
    s.stage='infiltrate';s.guardianRestored=true;s.starter=save.learnedSpells.find(id=>STARTER_CHOICES.some(c=>c.id===id))||'water-barrier';
    s.peaceSeals=Object.keys(save.bosses).filter(id=>id!=='nameless');s.sealCore=true;s.questItems.push('nameless:seal-core');if(save.expeditions?.fire===3)s.questItems.push('fire:lotus-medicine');return s;
  }
  s.stage=STAGES.includes(raw.stage)?raw.stage:'mother';
  if(raw.openingTutorial&&typeof raw.openingTutorial==='object')s.openingTutorial={blessed:raw.openingTutorial.blessed===true,treated:raw.openingTutorial.treated===true};
  s.cinematicSides=readCinematicSides(raw.cinematicSides);
  if(raw.fieldRouteRevision===FIELD_ROUTE_REVISION){s.fieldRouteRevision=FIELD_ROUTE_REVISION;s.fieldMissions=readFieldMissions(raw.fieldMissions);}
  s.guardianOrders=[...new Set((Array.isArray(raw.guardianOrders)?raw.guardianOrders:[]).filter(id=>REGIONS[id]&&id!=='nameless'))];
  s.treaties=readTreaties(raw.treaties);
  s.starter=STARTER_CHOICES.some(c=>c.id===raw.starter)?raw.starter:null;
  s.guardianRestored=raw.guardianRestored===true;
  s.peaceSeals=[...new Set(Array.isArray(raw.peaceSeals)?raw.peaceSeals.filter(id=>REGIONS[id]&&id!=='nameless'):[])];
  const validGuards=new Set(Object.keys(REGIONS).flatMap(id=>villageGuards(id).flatMap(g=>['light','dark'].includes(id)?[g.id,legionGuardId(g.id)]:[g.id])));
  s.defeatedGuards=[...new Set(Array.isArray(raw.defeatedGuards)?raw.defeatedGuards.filter(id=>validGuards.has(id)):[])];
  const validQuests=new Set(Object.keys(REGIONS).flatMap(id=>villageSidequests(id).map(q=>q.id)));
  for(const [id,status] of Object.entries(raw.sidequests||{}))if(validQuests.has(id)&&[1,2,3].includes(status))s.sidequests[id]=status;
  s.earlyTargets=[...new Set((Array.isArray(raw.earlyTargets)?raw.earlyTargets:[]).filter(id=>validQuests.has(id)&&(!s.sidequests[id]||s.sidequests[id]===2)))];
  s.earlyVillageQuests=[...new Set((Array.isArray(raw.earlyVillageQuests)?raw.earlyVillageQuests:[]).filter(id=>REGIONS[id]&&save.quests[id]===2))];
  s.questItems=[...new Set((Array.isArray(raw.questItems)?raw.questItems:[]).filter(id=>(validQuests.has(id)&&(s.earlyTargets.includes(id)||s.sidequests[id]===2))||(id==='fire:hong-lien'&&save.expeditions?.fire!==3)||(id==='fire:lotus-medicine'&&(raw.villageEvents?.fire||0)<4)))];
  for(const id of s.earlyTargets)if(!s.questItems.includes(id))s.questItems.push(id);
  for(const id of Object.keys(REGIONS))for(const q of villageSidequests(id))if(s.sidequests[q.id]===2&&!s.questItems.includes(q.id))s.questItems.push(q.id);
  if(save.expeditions?.fire===2&&!s.questItems.includes('fire:hong-lien'))s.questItems.push('fire:hong-lien');
  s.villageOrder=[...new Set((Array.isArray(raw.villageOrder)?raw.villageOrder:save.visited||[]).filter(id=>REGIONS[id]&&id!=='nameless'))];
  s.trackedQuest=validQuests.has(raw.trackedQuest)?raw.trackedQuest:null;
  for(const [id,step] of Object.entries(raw.villageEvents||{}))if(VILLAGE_EVENTS[id]&&Number.isInteger(step)&&step>=0&&step<=VILLAGE_EVENTS[id].stages.length)s.villageEvents[id]=step;
  // Previously turned-in flowers already produced medicine; keep that progress.
  if((s.villageEvents.fire||0)<4&&save.expeditions?.fire===3&&!s.questItems.includes('fire:lotus-medicine'))s.questItems.push('fire:lotus-medicine');
  if(s.villageEvents.fire===3&&!s.questItems.includes('fire:lotus-medicine'))s.villageEvents.fire=2;
  if(raw.plotVersion===3){
    // Keep the liberated island's earlier battles; replay the revised final leader and endings.
    if((s.villageEvents.dark||0)>6)s.villageEvents.dark=6;
    delete s.villageEvents.nameless;
  }else if(raw.plotVersion===2){
    s.villageEvents.ice=Math.min(4,s.villageEvents.ice||0);
    for(const id of ['light','dark','nameless'])delete s.villageEvents[id];
  }else if(raw.plotVersion!==PLOT_VERSION){
    // Keep earned gear, levels, chief victories and the original four rescue steps.
    // New investigations are played instead of treating old seal collection as the new ending.
    s.villageEvents.water=Math.min(4,s.villageEvents.water||0);s.villageEvents.fire=Math.min(4,s.villageEvents.fire||0);
    for(const id of ['lightning',...ALLIANCE_VILLAGES,'nameless'])delete s.villageEvents[id];
  }
  if(raw.plotVersion!==PLOT_VERSION)s.defeatedGuards=s.defeatedGuards.filter(id=>!id.startsWith('light-')&&!id.startsWith('dark-')&&!id.startsWith('crescent-'));
  s.sealCore=raw.sealCore===true||s.guardianRestored;
  if(s.sealCore&&!s.questItems.includes('nameless:seal-core'))s.questItems.push('nameless:seal-core');
  s.homecomingDone=[2,3,PLOT_VERSION].includes(raw.plotVersion)&&raw.homecomingDone===true&&save.campaign?.treatySigned===true;
  s.sealTraces=[...new Set((Array.isArray(raw.sealTraces)?raw.sealTraces:[]).filter(key=>{if(typeof key!=='string')return false;const [id,step]=key.split(':');return VILLAGE_EVENTS[id]?.stages[Number(step)]?.sealTrace&&Number(step)<(s.villageEvents[id]||0);}))];
  s.alliances=[2,3,PLOT_VERSION].includes(raw.plotVersion)?[...new Set((Array.isArray(raw.alliances)?raw.alliances:[]).filter(id=>ALLIANCE_VILLAGES.includes(id)&&plotEventComplete({story:s},id)))]:[];
  s.companion.recruited=(s.villageEvents.fire||0)>=4;
  s.companion.phase=s.villageEvents.wood===2?'separated':'with-party';Object.assign(s.companion,readCompanionHealth(raw.companion,save.visited));if(companionSacrificed({story:s}))s.companion.phase='sacrificed';
  s.ending=s.companion.sacrificed?'bad':raw.ending==='true'?'true':null;s.phoenixRevealed=raw.phoenixRevealed===true||(s.villageEvents.dark||0)>=6;
  s.jailerWarnings=Object.fromEntries(Object.entries(raw.jailerWarnings||{}).filter(([id,n])=>REGIONS[id]&&[1,2].includes(n)));return s;
}
export function promiseMother(save){if(save.story.stage!=='mother')return false;save.story.stage='chief';return true;}
export function chooseStarter(save,id){
  if(save.story.stage!=='chief'||save.story.starter||!STARTER_CHOICES.some(s=>s.id===id))return false;
  save.story.starter=id;save.story.stage='guardian';grantFlask(save);
  save.progression.xp[spellElement(id)]??=0;
  if(!save.learnedSpells.includes(id))save.learnedSpells.push(id);
  const e=save.equipment;e.ownedBags=[...new Set([...e.ownedBags,'pouch-30'])];e.bag='pouch-30';e.ammo={iron:10,steel:0,tempered:0,chakra:0};e.shuriken='iron';return true;
}
export function reportGuardian(save){
  if(save.story.stage!=='report'||openingTutorialStep(save)==='treatment')return false;
  for(const {id,element} of STARTER_CHOICES){
    save.progression.xp[element]??=0;
    if(!save.learnedSpells.includes(id))save.learnedSpells.push(id);
  }
  save.progression.books=save.progression.books.filter(id=>!STARTER_CHOICES.some(s=>s.id===id));
  save.story.stage='infiltrate';save.gold+=100;return true;
}
export function negotiatePeace(save,id,document){
  if(companionUnconscious(save)||!WAR_VILLAGES.includes(id)||save.village!==id||!save.bosses[id]||!plotEventComplete(save,id)||save.story.peaceSeals.includes(id))return false;
  if(document&&!storeTreaty(save,id,document))return false;
  save.story.peaceSeals.push(id);save.gold+=100;return true;
}
export function openingObjective(save){
  const s=save.story;if(!s||s.stage==='infiltrate')return null;
  return {...{
    mother:{title:'Lời hứa trước hai nấm mộ',description:'Tìm mẹ ở nghĩa trang. Cha và em trai đã mất trong cuộc chiến giữa Hỏa, Thủy và Lôi. Hãy lập lời hứa hòa bình với mẹ.',targetKind:'lore',targetId:MOTHER_ID},
    chief:{title:'Chọn con đường nhẫn thuật',description:'Gặp trưởng làng để chọn một trong ba thuật cơ bản, nhận túi đựng và 10 phi tiêu.',targetKind:'npc'},
    guardian:{title:'Giải cứu hộ vệ Vô Danh',description:'Tới Đồi Chuông Gió. Cùng Vô Danh Thú đánh bại ba ninja Hỏa, Thủy, Lôi. Linh thú dùng phần sức mạnh còn lại để hỗ trợ bạn, rồi cả hai khôi phục lõi ấn bảo vệ làng.',targetKind:'intro-guardian'},
    report:{title:'Báo tin cho trưởng làng',description:'Hộ vệ đã sống lại. Trở lại trưởng làng để học hai thuật cơ bản còn lại, nhận 100 xu và sứ mệnh lấy dấu ấn hòa bình từ ba làng.',targetKind:'npc'}
  }[s.stage],targetVillage:'nameless'};
}
export function villageGuards(id){
  if(!REGIONS[id])return [];
  const r=REGIONS[id],zones=r.zones.filter(z=>!z.platform&&z.id!=='summit-lotus'),limit=regionMetrics(id).limit,guards=[];
  for(let i=0;i<(id==='nameless'?0:['wind','earth'].includes(id)?3:HIDDEN_GUARD_COUNT);i++){
    const zone=zones[i%zones.length],a=i*2.4+id.length,radius=6+Math.floor(i/zones.length)*17;
    guards.push({id:id+'-sentry-'+(i+1),village:id,element:id,name:'Cảnh vệ ẩn thân '+(i+1),x:Math.max(-limit+8,Math.min(limit-8,zone.x+Math.sin(a)*radius)),z:Math.max(-limit+8,Math.min(limit-8,zone.z+Math.cos(a)*radius)),guardRole:'hidden',disguise:['stump','bush','rock'][i%3],kind:'village-guard',label:'Cảnh vệ ẩn thân · '+(i+1)});
  }
  for(let i=0;i<6;i++){
    const zone=zones[i%zones.length],angle=i*2.4+id.length*.63,radius=18+i%3*6;
    const hidden=i%2===0;
    const label=hidden?'Cảnh vệ ẩn thân':'Cảnh vệ tuần tra';
    guards.push({id:id+'-field-guard-'+(i+1),village:id,element:id==='nameless'?'wind':id,name:label,label,
      x:Math.max(-limit+8,Math.min(limit-8,zone.x+Math.sin(angle)*radius)),
      z:Math.max(-limit+8,Math.min(limit-8,zone.z+Math.cos(angle)*radius)),
      guardRole:hidden?'hidden':'patrol',fieldPatrol:true,disguise:hidden?['stump','bush','rock'][i/2]:null,kind:'village-guard'});
  }
  const length=Math.hypot(r.boss.x,r.boss.z)||1,fx=-r.boss.x/length,fz=-r.boss.z/length;
  if(id!=='nameless')for(let i=0;i<GUARDIAN_GUARD_COUNT;i++){const side=i?-1:1;guards.push({id:id+'-guardian-sentry-'+(i+1),village:id,element:id,name:'Hộ vệ linh thú · '+(i?'Hữu vệ':'Tả vệ'),x:r.boss.x+fx*10+fz*side*9,z:r.boss.z+fz*10-fx*side*9,guardRole:'guardian',disguise:null,kind:'village-guard',label:'Hộ vệ linh thú · '+(i?'Hữu vệ':'Tả vệ')});}
  for(let i=0;i<(id==='nameless'?0:id==='fire'?2:1);i++)guards.push({id:id+'-jailer-'+(i+1),village:id,element:id==='nameless'?'wind':id,name:id==='fire'?'Nội gián Trăng Khuyết':'Cai ngục',kind:'village-guard',guardRole:'jailer',disguise:null,x:0,z:0,label:id==='fire'?'Kẻ bắt giữ Hạ Ly':'Cai ngục'});
  return guards;
}
const taskByActivity={
  mourning:['Hoa cho người nằm lại','Tìm bó bạch cúc bị gió cuốn để đặt trước mộ những người đã mất.','Bạch cúc'],
  forging:['Than lửa cuối lò','Thu hồi túi quặng bị thất lạc để lò rèn có thể làm dụng cụ cho dân làng.','Túi quặng'],
  fishing:['Lưới về bến cũ','Tìm chiếc lưới mắc lại gần đường làng để ngư dân có thể ra khơi.','Cuộn lưới'],
  mending:['Đường chỉ nối nhà','Tìm cuộn chỉ và tấm buồm để vá lại đồ dùng cho các gia đình.','Vải buồm'],
  farming:['Hạt giống sau chiến tranh','Mang về hạt giống còn sót lại để khôi phục mùa vụ.','Túi hạt giống'],
  watering:['Mạch sống của vườn','Tìm bình thuốc dưỡng rễ để cứu những luống cây bị tổn thương.','Bình dưỡng rễ'],
  mining:['Mẫu đá của thợ mỏ','Thu thập mẫu khoáng để kiểm tra an toàn cho đường hầm.','Mẫu khoáng'],
  repair:['Dựng lại mái nhà','Lấy lại hộp đinh và dụng cụ để sửa nhà cho người dân.','Hộp dụng cụ'],
  repairing:['Giữ cánh quạt quay','Tìm trục máy dự phòng trước khi cối xay ngừng chạy.','Trục máy'],
  reading:['Trang sách lạc đường','Tìm trang thư tịch bị thất lạc để chép lại thuật cổ.','Trang thư tịch'],
  observing:['Dấu hiệu trên bầu trời','Khảo sát một địa danh khác rồi mang ghi chép về cho người quan trắc.','Bản ghi quan trắc'],
  market:['Chuyến hàng bình yên','Tìm kiện hàng cứu trợ bị bỏ lại ngoài khu dân cư.','Kiện cứu trợ'],
  pottery:['Men gốm quê nhà','Tìm túi đất men cho mẻ gốm mới của người thợ.','Túi đất men'],
  lookout:['Đường gác yên bình','Hạ kẻ phá hoại đang rình rập để người dân an tâm đi qua.','Kẻ phá hoại'],
  offering:['Đèn cho người trở về','Tìm chiếc đèn nghi lễ để thắp sáng lối về cho người xa quê.','Đèn nghi lễ']
};
export function villageSidequests(id,includeSuperseded=false){
  const r=REGIONS[id];if(!r)return [];
  const people=[...r.npcs,{id:`${id}-chief`,name:'Trưởng làng',activity:'lookout'},{id:`${id}-merchant`,name:'Chủ thương hội',activity:'market'},...(['earth','wind','light','ice','wood'].includes(id)?[{id:`${id}-envoy`,name:'Đại diện làng',activity:'reading'}]:[])];
  const all=people.map((person,i)=>{
    const zones=r.zones.filter(z=>!z.platform&&z.id!=='summit-lotus'),zone=zones[(i+1)%zones.length],template=taskByActivity[person.activity]||['Dấu vết cuộc sống','Tìm vật dụng thất lạc tại địa danh gần làng rồi mang trở về.','Vật dụng thất lạc'];
    const type=person.activity==='mourning'?'retrieve':i%3===1||person.activity==='lookout'?'combat':i%4===3?'survey':'retrieve',element=id==='nameless'?'wind':id;
    const scroll=r.questSpells[i]||null;
    return {id:`${id}:npc:${person.id}`,giver:person.id,giverName:person.name,village:id,type,element,zone:zone.id,
      title:type==='combat'?`Bảo vệ ${zone.name}`:template[0],description:type==='combat'?`${person.name} nhờ bạn đánh bại kẻ phá hoại tại ${zone.name}, rồi trở lại báo tin.`:`${person.name}: ${template[1]} Tới ${zone.name}, sau đó trở lại gặp tôi.`,
      targetName:type==='combat'?'Kẻ phá hoại · '+zone.name:template[2],targetModel:type==='survey'?'notes':QUEST_ITEM_MODELS[person.activity]||'satchel',x:zone.x+(i%2?2.5:-2.5),z:zone.z+3.5,
      rewardGold:scroll?0:65+i*9,rewardScroll:scroll,rewardXp:id==='nameless'?0:45+i*3};
  });
  if(includeSuperseded)return all;
  for(const q of all){
    if(!['nameless-trac','nameless-sen'].includes(q.giver))continue;
    const trac=q.giver==='nameless-trac',zone=r.zones.find(z=>z.id===(trac?'terraces':'tea-road'))||r.zones.find(z=>z.id!=='old-bridge'&&!z.platform);
    Object.assign(q,{type:'retrieve',zone:zone.id,x:zone.x+2.5,z:zone.z+3.5,
      title:trac?'Dụng cụ giữ cầu':'Thuốc cho người qua đường',
      description:trac?'Lão Trác nhờ bạn tìm hộp dụng cụ tại '+zone.name+' để sửa lan can cầu, rồi mang về cho ông.':'Dược sư Sen nhờ bạn tìm túi dược liệu tại '+zone.name+' để chữa thương cho người qua đường.',
      targetName:trac?'Hộp dụng cụ sửa cầu':'Túi dược liệu',targetModel:trac?'tools':'medicine'});
  }
  // Keep the task ID, progress and reward when moving Dan's old task to Khoi.
  if(id==='fire'){const task=all.find(q=>q.giver==='fire-dan'),smith=r.npcs.find(n=>n.id==='fire-khoi');task.description=task.description.replace(task.giverName,smith.name);task.giver=smith.id;task.giverName=smith.name;}
  const quests=all.filter(q=>q.id!=='fire:npc:fire-khoi'&&q.giver!==MOTHER_ID&&q.giver!==r.mentor?.npcId&&!q.giver.endsWith('-chief')&&!q.giver.endsWith('-envoy')&&!q.giver.endsWith('-merchant'));
  const moved=all.filter(q=>!quests.includes(q)&&q.rewardScroll).map(q=>q.rewardScroll);
  for(const q of quests)if(!q.rewardScroll&&moved.length){q.rewardScroll=moved.shift();q.rewardGold=0;}
  if(moved.length)throw Error('No quest source for '+id);
  return quests;
}
export function questForNPC(id,item){const giver=item.kind==='npc'?`${id}-chief`:item.kind==='shop'?`${id}-merchant`:item.kind==='envoy'?`${id}-envoy`:item.kind==='expedition-giver'?'fire-dan':item.id;return villageSidequests(id).find(q=>q.giver===giver);}
export const sidequestDone=(save,q)=>(save.story.sidequests[q.id]||0)>=2||save.story.earlyTargets?.includes(q.id)===true;
export const sidequestTargetVisible=(save,q)=>!sidequestDone(save,q)&&(q.type!=='combat'||save.story.sidequests[q.id]===1);
export function acceptSidequest(save,q){if(save.story.sidequests[q.id])return false;save.story.sidequests[q.id]=save.story.earlyTargets?.includes(q.id)?2:1;return true;}
export function completeSidequestTarget(save,q){
  if(sidequestDone(save,q)||(q.type==='combat'&&save.story.sidequests[q.id]!==1))return false;
  save.story.questItems??=[];save.story.questItems.push(q.id);
  if(save.story.sidequests[q.id]===1)save.story.sidequests[q.id]=2;
  else{save.story.earlyTargets??=[];save.story.earlyTargets.push(q.id);}return true;
}
export function sidequestReward(save,q){
  if(!q.rewardScroll)return {gold:q.rewardGold,scroll:null};
  const owned=id=>save.learnedSpells.includes(id)||save.progression.books.includes(id);
  const scroll=owned(q.rewardScroll)?null:q.rewardScroll;
  return scroll?{gold:0,scroll}:{gold:100,scroll:null};
}
export function claimSidequest(save,q){if(save.story.sidequests[q.id]!==2)return false;const reward=sidequestReward(save,q);save.story.sidequests[q.id]=3;save.story.questItems=(save.story.questItems||[]).filter(id=>id!==q.id);save.story.earlyTargets=(save.story.earlyTargets||[]).filter(id=>id!==q.id);save.gold+=reward.gold;save.xp+=q.rewardXp;gainExperience(save.progression,q.element,q.rewardXp);if(reward.scroll)addBooks(save,[reward.scroll]);if(save.story.trackedQuest===q.id)save.story.trackedQuest=null;return true;}
