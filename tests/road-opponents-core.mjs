import assert from 'node:assert/strict';
import '../game-core.js';
import {STAGES,routeBattle,regions} from '../src/road-stages.js';
import {newRoad} from '../src/road-progress.js';
import {encounterProfile} from '../src/progression.js';
import {configureOpponent,createOpponentRules,opponentDamageMultiplier,opponentStage} from '../src/opponent-balance.js';
import {ENEMY_MOVE_SPEED,ENEMY_STRAFE_SPEED} from '../src/game-pace.js';

const {GameRules,spells}=globalThis.SealGameCore;
const save=newRoad('Ninja'),before=structuredClone(save);
const fights=STAGES.filter(stage=>stage.kind==='fight');
assert.equal(fights.length,131);
assert.equal(ENEMY_STRAFE_SPEED,1.5);
for(const stage of fights){
  const profile=routeBattle(stage,0,save);
  assert.equal(profile,configureOpponent(profile),'campaign adjustments applied only once');
  assert.equal(profile.moveSpeed,ENEMY_MOVE_SPEED);
  assert.equal(profile.name,stage.title);
  assert.equal(profile.element,stage.element);
  assert.ok(profile.weaponInterval>0&&profile.restTime>0);
  assert.equal(profile.balanceStages.length,profile.phases||1);
  for(let phase=1;phase<=profile.balanceStages.length;phase++){
    const settings=opponentStage(profile,phase);
    const rules=createOpponentRules(GameRules,profile,phase);
    assert.equal(rules.maxChakra,settings.mana);
    assert.ok(settings.sealDelay>0&&opponentDamageMultiplier(profile,phase)>0);
    assert.ok(rules.spells.length>0&&rules.spells.length<=5);
  }
  const {village,rank,n}=stage;
  if(village!=='nameless'&&rank!=='boss'&&profile.kind!=='boss'){
    const kind={normal:'random',elite:'village-guard',mini:'guardian-guard'}[rank];
    const campaign={story:{villageOrder:['water',...regions]}};
    const old=configureOpponent({...encounterProfile(campaign,kind,village),kind,village});
    for(const key of ['hp','sealDelay','restTime','weaponInterval'])assert.equal(profile[key],old[key],key+' at '+n);
    assert.equal(opponentDamageMultiplier(profile),opponentDamageMultiplier(old));
    assert.equal(opponentStage(profile).mana,opponentStage(old).mana);
    if(stage.element===village)assert.deepEqual(profile.spellIds,old.spellIds);
  }
  if(STAGES[n-2]?.kind==='fork'||STAGES[n-3]?.kind==='fork'){
    const hard=routeBattle(stage,1,save);
    assert.ok(hard.hp>profile.hp);
    assert.equal(hard.element,({6:'water',26:'lightning',35:'lightning'})[n]||stage.element);
    assert.ok(hard.spellIds.some(id=>spells.find(s=>s.id===id)?.element===hard.element));
  }
}
assert.deepEqual(save,before);
assert.equal(routeBattle(STAGES[2]).hp,150);
assert.equal(routeBattle(STAGES[219]).kind,'random');
assert.deepEqual(fights.filter(s=>routeBattle(s).beastOnly).map(s=>s.n),[130,160,190]);
for(const [stage,hp] of [[40,[288,576]],[250,[624,1248]],[260,[600,1200]],[270,[600,1200]],[280,[672,1344,672]]])
  assert.deepEqual(routeBattle(STAGES[stage-1]).phaseHealth,hp);
console.log('PASS campaign stats, spell sets, guest elements, risk branches and boss phases across all 131 road fight stages.');
