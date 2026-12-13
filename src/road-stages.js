import {gameLanguage} from './language.js';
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
const tournament={172:'water',174:'fire',175:'lightning',176:'wind',179:'earth',180:'wood'};
const fallback={R:'care',C:'supply',F:'pathway'};
for(const [index,village] of regions.entries()){
  const layout=[...'TNFNCERSEMTNFNTERCNMTNFNTSRCTB'];
  if(index>=2)layout[24]='E';
  if(index>=4)layout[14]='N';
  if(index>=6)layout[27]='E';
  for(const type of layout){
    const n=stages.length+1;
    const rank={N:'normal',E:'elite',M:'mini',B:'boss'}[type];
    const element=tournament[n]||({260:'wood',270:'ice'})[n]||village;
    const event=rank?fight(rank,element):type==='F'?fork():type==='S'?seal():type==='C'?chest():talk(type==='R'?'nurse':'speaker');
    stages.push({...event,village,clinic:type==='R',text:tr(fallback[type]||'s'+n)});
  }
}
export const STAGES=stages.map((event,i)=>{
  const n=i+1,clinic=event.clinic||[7,17,23,28,37].includes(n);
  return {village:n<=10?'nameless':'water',...event,n,zone:zoneIndex(n),title:tr('t'+n),text:event.text||tr('s'+n),
    shop:n%5===4,clinic,checkpoint:clinic||n===1||n%10===0};
});
const numbers=key=>STAGES.filter(stage=>stage[key]).map(stage=>stage.n);
export const SHOPS=numbers('shop'),CLINICS=numbers('clinic'),STOPS=numbers('checkpoint');
const arts={
  water:['water-lance','water-volley','water-barrier','water-tsunami','water-reflect'],
  lightning:['lightning-lance','lightning-volley','lightning-barrier','lightning-thunder','lightning-reflect'],
  fire:['fire-volley','fire-lance','fire-barrier','fire-meteor','fire-reflect'],
  wind:['wind-orb','wind-volley','wind-lance','wind-barrier','wind-reflect'],
  earth:['earth-orb','earth-volley','earth-barrier','earth-lance','earth-reflect'],
  wood:['wood-reflect','wood-orb','wood-lance','wood-barrier','wood-volley'],
  ice:['ice-lance','ice-reflect','ice-barrier','ice-volley','ice-orb'],
  light:['light-orb','light-lance','light-barrier','light-reflect','light-volley'],
  dark:['dark-orb','dark-lance','dark-domain','dark-reflect','dark-volley']
};
export function routeBattle(stage,path){
  const {rank,n,village}=stage,risky=path===1;
  const element=risky&&[6,26,35].includes(n)?(n===6?'water':'lightning'):stage.element;
  const tier=['normal','elite','mini','boss'].indexOf(rank);
  const beastOnly=n===130||n===160||n===190;
  const guardian=[40,70,100,130,160,190,250,260,270,280].includes(n);
  const level=Math.max(0,regions.indexOf(village)+1);
  const hp=(n<=40?[45+n*2,88+n*3,115+n*4,480]:[112+level*18,160+level*24,235+level*31,470+level*52])[tier]+(risky?24+level*5:0);
  // Keep prerequisite arts with their follow-ups (garden, tornado, summons).
  const count=rank==='boss'?5:tier+1+(n>10?1:0);
  const spells=arts[element].slice(0,count);
  if(element==='dark'&&!spells.includes('dark-domain'))spells.unshift('dark-domain');
  if(level&&n%3===0&&spells.length>1)spells.reverse();
  const crescent=(n>=29&&n<40)||[50,60,110,120,140,150,210,220].includes(n)||n>220;
  const faction=crescent?'crescent':undefined;
  return {road:true,kind:guardian?'boss':'random',faction,village:guardian?element:village,element,name:stage.title,hp,
    restTime:1.8-tier*.16-level*.045,weaponInterval:9-tier*.65-level*.3,
    spellIds:spells,balanceId:'road-'+n,sealDelay:[1.05,.85,.7,.58][tier]-level*.022,
    damageMultiplier:[.55,.7,.8,1][tier]+level*.0375,
    ...(guardian?{phases:n===280?3:2,phaseSpellIds:arts[element],guardianName:n===40?tr('guardian'):tr('spirit'+element),bossId:element,beastOnly}:{}),
    ...(n===280?{storyBoss:true,storyBattle:'crescent-gatekeeper',guardianVillage:'dark'}:{})};
}
