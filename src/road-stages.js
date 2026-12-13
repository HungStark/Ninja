import {gameLanguage} from './language.js';
import script from './locales/road.json' with {type:'json'};

export const tr=key=>script[key]?.[gameLanguage()==='en'?1:0]??key;
export const SHOPS=[4,9,14,19,24,29,34,39];
export const CLINICS=[7,17,23,28,37];
export const STOPS=[1,7,10,17,20,23,28,30,37,40];
export const zones=['home','stream','harbor','falls'];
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
export const STAGES=stages.map((event,i)=>{
  const n=i+1;
  return {...event,n,village:n<=10?'nameless':'water',zone:zoneIndex(n),title:tr('t'+n),text:tr('s'+n),
    shop:SHOPS.includes(n),clinic:CLINICS.includes(n),checkpoint:STOPS.includes(n)};
});
export function routeBattle(stage,path){
  const {rank,n,village}=stage;
  const risky=path===1;
  const element=risky&&[6,26,35].includes(n)?(n===6?'water':'lightning'):stage.element;
  const spells={
    water:['water-lance','water-volley','water-barrier','water-tsunami','water-reflect'],
    lightning:['lightning-lance','lightning-volley','lightning-barrier'],
    fire:['fire-volley','fire-lance','fire-barrier']
  };
  const tier=['normal','elite','mini','boss'].indexOf(rank);
  const hp=[45+n*2,88+n*3,115+n*4,480][tier]+(risky?24:0);
  const boss=rank==='boss';
  return {road:true,kind:boss?'boss':'random',faction:n>=29&&!boss?'crescent':undefined,village,element,name:stage.title,hp,
    spellIds:spells[element].slice(0,boss?5:tier+1+(n>10?1:0)),
    balanceId:'road-'+n,sealDelay:[1.05,.85,.7,.58][tier],damageMultiplier:[.55,.7,.8,1][tier],
    ...(boss?{phases:2,phaseSpellIds:spells.water,guardianName:tr('guardian'),bossId:'water'}:{})};
}
