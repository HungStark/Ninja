import {ARMORS,ARM_GUARDS,regionalBooks,ownsBook} from './equipment.js';
import {addBooks,gainExperience,regionElement} from './progression.js';

export function rewardDefeat(save,battle,victim='primary',random=Math.random){
  const i=victim==='primary'?0:Number(/^squad-(\d+)$/.exec(victim)?.[1]);
  if(!Number.isInteger(i)||i<0||i>=(battle.squad?.length||1)||battle.admin)return null;
  const member=battle.squad?.[i]||battle,regional=battle.village;
  const source=battle.infiltrationId||member.guardId||battle.guardIds?.[i]||battle.guardId||battle.questId||battle.storyBattle||battle.bossId||battle.kind;
  const key=[regional,source,battle.eventStep??0,victim].join(':');
  // Repeatable tournament matches have their own lifetime. Campaign kills survive a reload mid-fight.
  const claims=battle.kind==='arena'||battle.kind==='random'||battle.kind==='infiltrator'&&!battle.infiltrationId?.startsWith('road-')
    ?(battle.rewardedMembers??=[]):(save.defeatRewards??=[]);
  if(claims.includes(key))return null;
  claims.push(key);
  if(battle.infiltrationId?.startsWith('road-')&&!save.clearedRoads.includes(battle.infiltrationId))save.clearedRoads.push(battle.infiltrationId);
  const boss=battle.kind==='boss'||battle.storyBoss||battle.storyBeast,element=member.element||battle.element||regionElement(regional);
  const gold=boss?75:battle.monsterType?15:20,xp=boss?105:battle.monsterType?32:40;
  save.gold+=gold;save.xp+=xp;gainExperience(save.progression,element,xp);
  const roll=random(),bookChance=boss ? .5 : .22,gearChance=boss ? .35 : .13;
  const books=regionalBooks(regional).filter(b=>!ownsBook(save,b.spellId));
  const armor=ARMORS.filter(a=>a.village===regional&&!a.legacy&&!a.mythic&&!save.equipment.ownedArmor.includes(a.id));
  const bracers=ARM_GUARDS.filter(a=>a.village===regional&&!a.legacy&&!a.mythic&&!save.equipment.ownedArmguards.includes(a.id));
  const gear=[...armor.map(a=>({...a,kind:'armor'})),...bracers.map(a=>({...a,kind:'armguard'}))];
  const pool=roll<bookChance?(books.length?books:gear):roll<bookChance+gearChance?(gear.length?gear:books):[];
  const item=pool[Math.floor(random()*pool.length)]||null;
  if(item?.kind==='book')addBooks(save,[item.spellId]);
  else if(item)save.equipment[item.kind==='armor'?'ownedArmor':'ownedArmguards'].push(item.id);
  return {gold,xp,element,item};
}
