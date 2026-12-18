import assert from 'node:assert/strict';
import {campaignSpeakers} from '../src/campaign-characters.js';
import {STAGES,routeBattle} from '../src/road-stages.js';
import {guideNinja,roadNinja} from '../src/story-ninjas.js';
import {ninjaProfile} from '../src/ninja.js';
import {encounterAppearance} from '../src/encounter-appearance.js';
import {ninjaUniform} from '../src/village-ninja-style.js';
import {PORTRAIT_IMAGES} from '../src/portrait-images.js';
import {portraitKey,ninjaPortraitKey} from '../src/portrait-key.js';

const cast=village=>campaignSpeakers({village,story:{villageEvents:{[village]:0}}},village);
const portraits=new Set();
for(const village of ['water','lightning','wind','wood','ice','light','dark']){
  const {guide}=cast(village),profile=guide.appearance;
  assert.equal(profile.storyIdentity,guideNinja(village).storyIdentity);
  assert.equal(profile.uniformColor,ninjaUniform({village}).coat);
  const file=PORTRAIT_IMAGES[portraitKey(guide)];
  assert.ok(file);portraits.add(file);
}
assert.equal(portraits.size,7);
assert.equal(cast('earth').guide.appearance.id,'earth-son');
assert.equal(cast('fire').guide.appearance.id,'ha-ly');
assert.equal(ninjaUniform(encounterAppearance(null)).motif,'target');
for(const stage of STAGES){
  const guest=roadNinja(stage);
  if(guest&&guest.id!=='academy-master'){
    assert.deepEqual(ninjaProfile(guest),cast(stage.village).guide.appearance);
  }
  if(!stage.rank)continue;
  for(const path of [0,1]){
    const battle=routeBattle(stage,path);
    if(battle.kind==='boss')continue;
    const profile=ninjaProfile(encounterAppearance(battle));
    assert.ok(PORTRAIT_IMAGES[ninjaPortraitKey(profile)],stage.title);
    assert.equal(ninjaUniform(profile).motif==='crescent-legion',battle.faction==='crescent');
  }
}
console.log('PASS: story faces, village uniforms, shared road and dialogue identities, combat portraits and training.');
