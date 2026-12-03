import assert from 'node:assert/strict';
import '../game-core.js';
import {empowerDarkGuardian} from '../src/guardian-arts.js';
const {spells,GameRules}=SealGameCore,spell=spells.find(s=>s.id==='dark-orb');
assert.equal(spell.damage,9);assert.equal(spell.upgradeDamage,14);assert.equal(spell.cloneCount,2);assert.equal(spell.maxClones,4);assert.equal(spell.upgradeMultiplier,undefined);
const rules=new GameRules(['dark-orb']);spell.sequence.forEach(k=>rules.seal(k));assert.equal(rules.cast({shadowCloneCount:4}).reason,'cloneLimit');assert.equal(rules.chakra,100);assert.equal(rules.casts,0);
const partial=new GameRules(['dark-orb']);spell.sequence.forEach(k=>partial.seal(k));assert.equal(partial.cast({shadowCloneCount:3}).ok,true,'one free slot still accepts a capped summon');assert.equal(partial.chakra,100-spell.cost);assert.equal(partial.remaining(spell.id),spell.cooldown);
const original=structuredClone(spell),strong=empowerDarkGuardian(spell);assert.deepEqual(spell,original);assert.equal(strong.cloneCount,2);assert.equal(strong.maxClones,4);assert.equal(strong.damage,30);assert.equal(strong.upgradeDamage,45);
console.log('PASS tuned dog and bull damage, manual summon limit, mana and cooldown, and separate guardian tuning.');
