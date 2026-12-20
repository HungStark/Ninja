import {newJourney} from './adventure-data.js';
import {flaskState,grantFlask,refillFlask} from './healing-flask.js';
import {syncCompanionGrowth} from './companion-health.js';
import {gainExperience,learnFromBook,addBooks,SKILL_LEVELS,SYSTEMS,LEVEL_XP} from './progression.js';
import {awardTournamentEquipment,shopStock,ownsBook,ammoCount,bagById} from './equipment.js';
import {PLAYER_Z,ENEMY_Z} from './road-layout.js';
import {pendingTournamentMatch,registerTournament,resolveTournamentMatch,readTournament} from './wood-tournament.js';
import {STAGES,tournamentStage,tr} from './road-stages.js';

export const ROAD_KEY='cuu-an-road-v1';
export function newRoad(name){
  const s=newJourney(name);
  s.road={n:1,checkpoint:1,cleared:[],paths:{},dry:0,rested:[],mana:1};
  return s;
}
// Build a fresh, ephemeral journey. Replay the same story decisions and
// tournament draws so jumping directly into any round has a valid opponent.
export function practiceRoad(name,n,loadout,random=Math.random){
  if(!Number.isInteger(n)||!STAGES[n-1])throw RangeError('Invalid practice stage');
  const s=newRoad(name),r=s.road;
  r.practice=true;
  s.learnedSpells=SYSTEMS.flatMap(el=>Object.keys(SKILL_LEVELS[el]));
  s.fieldLoadout=[...loadout];
  for(const el of SYSTEMS)s.progression.xp[el]=LEVEL_XP.at(-1);
  while(r.n<n){
    // Follow the safe route and use a fixed loot roll for skipped encounters.
    resolveStage(s,0,tournamentStage(r.n)?random:()=>.1);
    collectDrop(s);
    nextStage(s);
  }
  delete r.trail;
  r.checkpoint=n;
  s.healthFraction=r.mana=1;
  healAlly(s);refillFlask(s);
  return s;
}
export function readRoad(storage){
  try{
    const s=JSON.parse(storage.getItem(ROAD_KEY));
    if(Number.isInteger(s?.road?.n)&&STAGES[s.road.n-1]&&Array.isArray(s.road.cleared)&&s.hero?.name&&s.equipment&&s.progression){
      if(s.road.done&&s.road.n<STAGES.length)delete s.road.done;
      if(tournamentStage(s.road.n)){
        s.arena=readTournament(s.arena);
        // Old fixed encounters have no draw to resume. Preserve any uncollected drop.
        if(s.arena.status==='idle'&&(s.road.n>171||s.road.cleared.includes(171))&&!s.road.cleared.includes(180)){
          collectDrop(s);
          rewindDraw(s,171);
          delete s.road.paths[173];
        }
      }
      return s;
    }
  }catch{}
  return null;
}
function rewindDraw(s,n){
  const r=s.road;
  r.n=n;
  r.checkpoint=n===171&&s.arena.status==='idle'?170:n;
  r.cleared=r.cleared.filter(i=>i<n||!tournamentStage(i));
  r.rested=r.rested.filter(i=>!tournamentStage(i));
  delete r.trail;
}
function recordMatch(s,won,random){
  const m=pendingTournamentMatch(s.arena);
  if(!m)return false;
  return resolveTournamentMatch(s,{tournamentRun:s.arena.run,tournamentMatch:m.id},won,random);
}
export function skipTournament(s){
  if(s.road.n!==171||s.arena.status!=='eliminated')return false;
  s.road.n=s.road.checkpoint=181;
  return true;
}
export function currentPath(s){
  const r=s.road;
  return r.paths[r.n-1]??r.paths[r.n-2]??null;
}
function healAlly(s){
  const ally=s.story.companion;
  if(ally?.recruited&&!ally.sacrificed)ally.hp=ally.maxHp;
}
export function rest(s){
  const r=s.road;
  if(!STAGES[r.n-1].clinic||r.rested.includes(r.n))return;
  r.rested.push(r.n);healAlly(s);
  s.healthFraction=Math.min(1,s.healthFraction+.4);
  r.mana=1;refillFlask(s);
}
export function study(s){
  const learned=[];
  for(const id of [...s.progression.books])if(learnFromBook(s,id)){
    learned.push(globalThis.SealGameCore?.spells.find(p=>p.id===id)?.name||id);
    if(s.fieldLoadout.length<5)s.fieldLoadout.push(id);
  }
  return learned;
}
// Cumulative cutoffs: empty, medicine, ammunition, book, armor, armguard, special.
const rates={normal:[55,70,85,92,95,98],elite:[25,40,55,70,80,90],mini:[0,10,15,40,60,80],boss:[0,0,0,35,55,75]};
const rewards={normal:[22,40],elite:[48,80],mini:[95,120],boss:[250,300]};
// Roll once on victory. Only serializable item IDs and amounts go into the save.
function rollLoot(s,rank,random,items){
  const r=s.road,limits=rates[rank];
  const lower=r.dry>=4?limits[0]:0;
  const roll=lower+random()*(100-lower);
  const category=limits.findIndex(limit=>roll<limit);
  r.dry=category===0?r.dry+1:0;
  if(category===0)return;
  if(category===1){
    if(s.flask.charges<flaskState(s).maxCharges)return items.push({kind:'charge'});
    if(s.healthFraction<1)return items.push({kind:'heal'});
  }
  if(category===2){
    const e=s.equipment,count=Math.min(5,bagById(e.bag).capacity-ammoCount(e));
    if(count>0)return items.push({kind:'ammo',count});
  }
  if(category===-1)return items.push({kind:'jade',count:50});
  const kind=['','','','book','armor','armguard'][category];
  const owned=kind==='armor'?s.equipment.ownedArmor:s.equipment.ownedArmguards;
  const pool=shopStock(s.village).filter(item=>item.kind===kind&&
    (kind==='book'?!ownsBook(s,item.spellId):!owned.includes(item.id))&&
    !items.some(other=>other.id===(item.spellId||item.id)));
  const item=pool[Math.floor(random()*pool.length)];
  if(item)items.push({kind,id:item.spellId||item.id});
  else items[0].count+=15;
}

export function collectDrop(s){
  const r=s.road,drop=r.drop;
  if(!drop||drop.n!==r.n)return '';
  const notes=[],e=s.equipment;
  for(const {kind,id,count} of drop.items){
    if(kind==='coins'||kind==='jade'){
      s.gold+=count;
      notes.push(kind==='jade'?tr('jade'):'+'+count+' '+tr('coins'));
    }else if(kind==='book'){
      addBooks(s,[id]);
      notes.push(globalThis.SealGameCore?.spells.find(p=>p.id===id)?.name||id);
    }else if(kind==='armor'||kind==='armguard'){
      e[kind==='armor'?'ownedArmor':'ownedArmguards'].push(id);
      e[kind]=id;
      notes.push(shopStock(s.village).find(item=>item.id===id)?.name||id);
    }else if(kind==='charge'){
      s.flask.charges++;notes.push(tr('charge'));
    }else if(kind==='heal'){
      s.healthFraction=Math.min(1,s.healthFraction+.25);notes.push(tr('heal'));
    }else if(kind==='ammo'){
      e.ammo.iron+=count;if(!e.ammo[e.shuriken])e.shuriken='iron';
      notes.push('+'+count+' '+tr('ammo'));
    }
  }
  r.trail={n:r.n,x:drop.x,z:drop.z};
  delete r.drop;
  notes.push(...study(s));
  return [...new Set(notes)].join(' · ');
}

export function resolveStage(s,choice,random=Math.random,position={}){
  const r=s.road,stage=STAGES[r.n-1],{n,rank}=stage,notes=[];
  if(r.cleared.includes(n))return tr('cleared');
  delete r.trail;
  if(stage.kind==='fork'){
    if(choice!==0&&choice!==1)throw Error('Missing route');
    r.paths[n]=choice;
    if(!choice)s.healthFraction=Math.min(1,s.healthFraction+.25);
    notes.push(tr(choice?'risk':'heal'));
  }
  if(n===2){
    grantFlask(s);
    for(const e of ['water','fire','lightning'])s.progression.xp[e]??=0;
    addBooks(s,['fire-volley','lightning-lance','water-barrier']);
    s.story.starter='fire-volley';s.equipment.ammo.iron=10;
  }
  if(n===51)s.story.companion.recruited=true;
  if(n===171){
    if(s.arena.status!=='active')registerTournament(s,random);
    s.story.companion.phase='separated';
    r.checkpoint=171;
  }
  if(n===180){
    if(s.arena.status!=='champion')return tr('drawOut');
    if(awardTournamentEquipment(s))notes.push(tr('drawAwarded'));
  }
  if(n===181)s.story.companion.phase='with-party';
  if(n===279)s.story.phoenixRevealed=true;
  if(n===280)s.story.ending=s.story.companion.sacrificed?'bad':'true';
  if(rank){
    const [base,xp]=rewards[rank],gold=currentPath(s)===1?Math.ceil(base*1.5):base;
    if(tournamentStage(n)){
      if(!recordMatch(s,true,random))throw Error('Missing tournament match');
    }else s.wins++;
    s.xp+=xp;
    gainExperience(s.progression,n<=10?stage.element:stage.village,xp);
    r.mana=Math.min(1,r.mana+.3);
    const items=[{kind:'coins',count:gold}];
    const book=n===10?'water-lance':rank==='boss'?Object.keys(SKILL_LEVELS[stage.village]).at(-1):null;
    if(book&&!ownsBook(s,book))items.push({kind:'book',id:book});
    rollLoot(s,rank,random,items);
    if(rank==='boss'){rollLoot(s,rank,random,items);s.bosses[stage.village]=true;}
    r.drop={n,x:0,z:ENEMY_Z,startX:0,startZ:PLAYER_Z,...position,items};
    notes.push('+'+xp+' XP');
  }
  if(n===4||stage.kind==='chest'){const gold=n===4?30:55;s.gold+=gold;notes.push('+'+gold+' '+tr('coins'));}
  if(n===10||rank==='boss'){
    healAlly(s);
    if(n===10)gainExperience(s.progression,'water',60);
    s.healthFraction=r.mana=1;refillFlask(s);notes.push(tr('restored'));
  }
  if(stage.clinic){rest(s);notes.push(tr('rest'));}
  if(stage.checkpoint&&!r.practice)r.checkpoint=n;
  r.cleared.push(n);
  notes.push(...study(s));
  return [...new Set(notes.filter(Boolean))].join('  ·  ');
}
export function nextStage(s){
  const r=s.road;
  if(r.drop||!r.cleared.includes(r.n)||r.done)return;
  if(r.n===STAGES.length){r.done=true;return;}
  r.n++;s.village=STAGES[r.n-1].village;
  if(r.practice)r.checkpoint=r.n;
  if(!s.visited.includes(s.village))s.visited.push(s.village);
  if(r.n>40){s.progression.xp[s.village]??=0;syncCompanionGrowth(s);}
}
export function respawn(s,random=Math.random){
  const r=s.road;
  if(tournamentStage(r.n)&&STAGES[r.n-1].rank&&!r.cleared.includes(r.n)){
    if(!recordMatch(s,false,random))return;
    rewindDraw(s,s.arena.status==='eliminated'?171:r.n-1);
    s.healthFraction=r.mana=1;refillFlask(s);
    return;
  }
  if(!r.practice)s.gold-=Math.min(100,Math.floor(s.gold*.1));
  delete r.trail;healAlly(s);
  r.n=r.checkpoint;s.village=STAGES[r.n-1].village;
  s.healthFraction=r.mana=1;refillFlask(s);
}
