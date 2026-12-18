import {encounterProfile} from './progression.js';
import {configureOpponent} from './opponent-balance.js';
import {ENEMY_MOVE_SPEED} from './game-pace.js';
import {gameLanguage} from './language.js';
import {pendingTournamentMatch,TOURNAMENT_PLAYER} from './wood-tournament.js';
import script from './locales/road.json' with {type:'json'};

export const tr=key=>script[key]?.[gameLanguage()==='en'?1:0]??key;
export const regions=['fire','lightning','wind','earth','wood','ice','light','dark'];
export const zones=['home','stream','harbor','falls',...Array.from({length:regions.length*3},(_,i)=>'zone'+(i+4))];
export const zoneIndex=n=>Math.floor((n-1)/10);
const talk=(actor='guide')=>({kind:'talk',actor});
const fight=(rank='normal',element='water')=>({kind:'fight',rank,element});
const fork=()=>({kind:'fork'});
const chest=()=>({kind:'chest'});
const seal=()=>({kind:'seal'});
const stages=[
  talk('mother'),talk('chief'),fight('normal','fire'),talk('trader'),fork(),
  fight('normal','lightning'),talk('nurse'),seal(),fight('elite'),fight('mini','fire'),

  talk(),fight(),fork(),talk('trader'),fight('normal','fire'),
  chest(),talk('nurse'),fight('elite'),talk(),fight('mini'),

  talk(),fight(),talk('nurse'),talk('trader'),fork(),
  fight(),talk('chief'),talk('nurse'),fight('elite'),fight('mini'),

  seal(),fight(),fork(),chest(),fight('elite'),
  fight(),talk('nurse'),fight('elite'),talk('chief'),fight('boss')
];

// T story, N regular, F fork, C cache, E elite, R recovery, S seal, M captain, B boss.
// Each fork always leads directly into its risk/recovery encounter.
export const tournamentStage=n=>n>=171&&n<=180;
const fallback={R:'care',C:'supply',F:'pathway'};
for(const [index,village] of regions.entries()){
  const layout=[...'TNFNCERSEMTNFNTERCNMTNFNTSRCTB'];
  if(index>=2)layout[24]='E';
  if(index>=4)layout[14]='N';
  if(index>=6)layout[27]='E';
  if(village==='wood')layout.splice(10,10,...'TNTNTRERMT');
  for(const type of layout){
    const n=stages.length+1;
    const rank={N:'normal',E:'elite',M:'mini',B:'boss'}[type];
    const element=({260:'wood',270:'ice'})[n]||village;
    const event=rank?fight(rank,element):type==='F'?fork():type==='S'?seal():type==='C'?chest():talk(type==='R'?'nurse':'speaker');
    stages.push({...event,village,clinic:type==='R',text:tr(tournamentStage(n)?'s'+n:fallback[type]||'s'+n)});
  }
}
export const STAGES=stages.map((event,i)=>{
  const n=i+1,clinic=event.clinic||[7,17,23,28,37].includes(n);
  return {village:n<=10?'nameless':'water',...event,n,zone:zoneIndex(n),title:tr('t'+n),text:event.text||tr('s'+n),
    shop:n%5===4,clinic,checkpoint:clinic||n===1||n%10===0};
});
const numbers=key=>STAGES.filter(stage=>stage[key]).map(stage=>stage.n);
export const SHOPS=numbers('shop'),CLINICS=numbers('clinic'),STOPS=numbers('checkpoint');
export function roadStage(save){
  const stage=STAGES[save.road.n-1];
  if(!tournamentStage(stage.n)||!stage.rank)return stage;
  const arena=save.arena;
  const match=save.road.cleared.includes(stage.n)
    ?[...arena.matches].reverse().find(m=>m.winner===TOURNAMENT_PLAYER)
    :pendingTournamentMatch(arena);
  if(!match)return stage;
  const element=match.a===TOURNAMENT_PLAYER?match.b:match.a;
  return {...stage,element,title:tr('drawRound'+match.round)+' · '+tr(element),text:match.round===2?tr('drawDecider'):stage.text};
}
// The campaign ranks villages by visit order. The road has a fixed order,
// including Wind before Earth. Do not mutate the player's campaign history.
const roadOrder=['water',...regions];
const campaignRole={normal:'random',elite:'village-guard',mini:'guardian-guard',boss:'boss'};
const singlePhase={
  3:'ninja:quest:nameless',6:'ninja:sidequest:nameless',9:'intro:water',
  10:'guardian:nameless:1',220:'guardian:ice:1'
};
const crescentBoss={250:'light',260:'wood',270:'ice',280:'gatekeeper'};
export function routeBattle(stage,path,save){
  if(tournamentStage(stage.n)&&save?.road?.n===stage.n)stage=roadStage(save);
  const {rank,n,village}=stage,risky=path===1;
  const element=risky&&[6,26,35].includes(n)?(n===6?'water':'lightning'):stage.element;
  const beastOnly=n===130||n===160||n===190;
  const guardian=!!crescentBoss[n]||rank==='boss'&&n!==220;
  const region=guardian?element:village;
  const role=guardian?'boss':campaignRole[rank];
  const campaign={story:{villageOrder:roadOrder},progression:save?.progression};
  const base=encounterProfile(campaign,role,region);
  // Keep the assigned element on tutorial, disguise, tournament and fork fights.
  // Never give a guest fighter the host village's loadout.
  const guest=!guardian&&element!==region;
  let guestSpells;
  if(guest){
    const source=encounterProfile(campaign,role,element);
    guestSpells=configureOpponent({...source,kind:role,village:element}).spellIds;
  }
  const crescent=(n>=29&&n<40)||[50,60,110,120,140,150,210,220].includes(n)||n>220;
  const profile=configureOpponent({
    ...base,kind:guardian?'boss':'random',village:region,element,road:true,
    ...(tournamentStage(n)?{roadTournament:true}:rank==='mini'||n===220?{storyIdentity:'road-'+n}:{}),
    name:stage.title,faction:crescent?'crescent':undefined,moveSpeed:ENEMY_MOVE_SPEED,
    ...(!guardian?{balanceId:singlePhase[n]||'ninja:'+role+':'+region}:{}),
    ...(guest?{customSpellIds:guestSpells}:{}),
    ...(guardian?{guardianName:n===40?tr('guardian'):tr('spirit'+element),bossId:element,beastOnly}:{}),
    ...(crescentBoss[n]?{storyBoss:true,storyBattle:'crescent-'+crescentBoss[n],guardianVillage:element}:{})
  });
  // Risk is a road-only bonus. Apply it after campaign HP overrides, once.
  if(!guardian){
    delete profile.phases;
    delete profile.phaseSpellIds;
    if(risky)profile.hp+=24+Math.max(0,regions.indexOf(village)+1)*5;
  }
  return profile;
}
