const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

(async()=>{
  const {newJourney}=await import('../src/adventure-data.js');
  const {promiseMother,chooseStarter}=await import('../src/journey-story.js');
  const save=newJourney();
  promiseMother(save);chooseStarter(save,'fire-volley');
  Object.assign(save.story,{stage:'infiltrate',guardianRestored:true});
  save.bosses.nameless=true;save.position=[39,-30];save.equipment.ammo.iron=0;
  save.fieldLoadout=['fire-volley','water-volley','wind-orb','wind-lance','lightning-volley'];
  save.learnedSpells=[...save.fieldLoadout];
  Object.assign(save.progression.xp,{water:420,wind:420,lightning:420});
  const browser=await chromium.launch({
    executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  });
  try{
    const page=await browser.newPage({viewport:{width:1200,height:750}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(save=>localStorage.setItem('anhoa-adventure-v1',JSON.stringify(save)),save);
    await page.goto(pathToFileURL(path.resolve('index.html')).href+'?test=1&adventure=1');
    await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:80000});
    await page.locator('#continueJourney').click({noWaitAfter:true,timeout:80000});
    await page.waitForFunction(()=>__AN_HOA__.adventure().phase==='explore'&&!__AN_HOA__.adventure().loading,null,{timeout:80000});
    const read=()=>page.evaluate(()=>{
      const a=__AN_HOA__,s=a.state(),j=a.adventure();
      return {battle:j.fieldBattle,hp:s.enemyHealth,control:s.enemyControlTime,player:j.position,height:j.height,ammo:j.save.equipment.ammo.iron,throws:s.shurikenThrows,
        point:a.screenPoint(s.enemyPosition),sword:a.combatTest.fieldSword()};
    });
    const advance=seconds=>page.evaluate(seconds=>__AN_HOA__.advance(seconds),seconds);
    async function until(accept,limit=.9){
      let current=await read();
      for(let elapsed=0;!accept(current)&&elapsed<limit;elapsed+=.025){await advance(.025);current=await read();}
      assert.ok(accept(current),JSON.stringify(current));
      return current;
    }
    await page.evaluate(()=>__AN_HOA__.audio.configure({muted:true,readDialogue:false}));
    await advance(1.5);assert.equal((await read()).battle,true);
    await page.evaluate(()=>{
      __AN_HOA__.setAIEnabled(false);__AN_HOA__.explore.setRandom(false);
      __AN_HOA__.combatTest.position('primary',[43,0,-30]);
    });
    await advance(.02);
    let status=await read();
    const start=status.player,initial=status.hp;
    await page.mouse.click(status.point.x,status.point.y);
    await advance(.15);
    assert.equal((await read()).sword.active,null,'a left click does not attack');
    assert.equal((await read()).hp,initial);
    await page.mouse.click(status.point.x,status.point.y,{button:'right'});
    await advance(.23);
    status=await read();
    assert.ok(status.player[0]>start[0]+.8,'right-clicking an enemy closes to sword range');
    assert.equal(status.sword.active?.index,0,JSON.stringify(status));
    assert.equal(status.sword.visible,true,'the sword is visible in the hero hand');
    assert.equal(status.hp,initial,'damage waits until the sword reaches contact');
    const first=await until(s=>s.hp<initial);
    assert.equal(first.hp,initial-3);
    assert.equal(first.control,0);
    assert.equal(first.sword.active.index,0);
    assert.ok(first.sword.hitstop>0&&first.sword.hitstop<=.045);
    assert.ok(first.sword.visuals.strokes.some(points=>points>1),'the blade generates a sampled trail');
    const heldAge=first.sword.active.age;
    await advance(first.sword.hitstop/2);
    assert.equal((await read()).sword.active.age,heldAge,'hitstop holds the animation clock');
    await page.mouse.click(first.point.x,first.point.y,{button:'right'});
    const second=await until(s=>s.sword.active?.index===1);
    assert.equal(second.hp,first.hp,'the first slash hits this enemy once');
    const secondImpact=await until(s=>s.hp<second.hp);
    assert.equal(secondImpact.hp,second.hp-3);
    assert.equal(secondImpact.control,0);
    assert.ok(secondImpact.sword.hitstop>0&&secondImpact.sword.hitstop<=.065);
    await page.mouse.click(secondImpact.point.x,secondImpact.point.y,{button:'right'});
    const third=await until(s=>s.sword.active?.index===2);
    assert.equal(third.hp,secondImpact.hp,'the second slash hits this enemy once');
    status=await until(s=>s.hp<third.hp);
    assert.equal(status.hp,third.hp-3);
    assert.equal(status.control,0);
    assert.ok(status.sword.hitstop>0&&status.sword.hitstop<=.100);
    assert.equal(status.ammo,0);
    assert.equal(status.throws,0);
    if(process.env.NINJA_VISUAL_QA){
      await fs.mkdir(process.env.NINJA_VISUAL_QA,{recursive:true});
      await page.screenshot({path:path.join(process.env.NINJA_VISUAL_QA,'sword-finisher.png')});
    }
    await advance(status.sword.hitstop+.15);
    const finisherGround=await read();
    assert.ok(finisherGround.sword.visuals.waves>0,JSON.stringify(finisherGround));
    if(process.env.NINJA_VISUAL_QA)await page.screenshot({path:path.join(process.env.NINJA_VISUAL_QA,'sword-ground-impact.png')});
    await advance(1.4);
    status=await read();
    await page.mouse.click(status.point.x,status.point.y,{button:'right'});
    await until(s=>s.sword.active?.index===0);
    const ground=await page.evaluate(()=>__AN_HOA__.explore.project(39,-30));
    await page.mouse.click(ground.left,ground.top,{button:'right'});
    await advance(1.2);
    const moved=await read();
    assert.equal(moved.sword.active,null);
    assert.ok(Math.abs(moved.player[0]-39)<.18,'right-clicking the ground moves without attacking');

    const state=()=>page.evaluate(()=>__AN_HOA__.state());
    const effects=()=>page.evaluate(()=>__AN_HOA__.combatTest.revisedSpells());
    const cast=async id=>{
      const sequence=await page.evaluate(id=>SealGameCore.spells.find(s=>s.id===id).sequence,id);
      for(const key of sequence)await page.keyboard.press(key);
      await page.keyboard.press('Space');
    };
    const moveEnemy=(x,z)=>page.evaluate(([x,z])=>__AN_HOA__.combatTest.position('primary',[x,0,z]),[x,z]);
    await moveEnemy(40.8,-30);await advance(.02);
    const beforeSpace=await read();
    await page.mouse.move(beforeSpace.point.x,beforeSpace.point.y);
    await page.keyboard.press('Space');await advance(.18);
    assert.equal((await read()).sword.active?.index,0);
    const spaceImpact=await until(s=>s.hp<beforeSpace.hp);
    const stepDistance=Math.hypot(spaceImpact.player[0]-beforeSpace.player[0],spaceImpact.player[1]-beforeSpace.player[1]);
    assert.ok(stepDistance>0&&stepDistance<.46,'Space takes a small step without auto-pathing toward the target');
    await page.keyboard.press('Space');await advance(.38);
    assert.equal((await read()).sword.active?.index,1,'Space continues the sword combo');
    await advance(.4);
    await page.keyboard.press('q');
    const partial=await state();
    assert.deepEqual(partial.sequence,['q']);
    await page.keyboard.press('Space');await advance(.2);
    assert.ok((await read()).sword.active,'a partial seal sequence still swings the sword');
    assert.deepEqual((await state()).sequence,['q'],'Space preserves an unfinished sequence');
    assert.equal((await state()).casts,partial.casts);
    await page.keyboard.press('w');await page.keyboard.press('Space');
    assert.equal((await state()).casts,partial.casts+1,'completing the seals makes Space cast instead');
    await advance(.85);
    await page.evaluate(()=>__AN_HOA__.combatTest.resetArts());
    await advance(3.16);
    await page.evaluate(()=>__AN_HOA__.setHealth('enemy',__AN_HOA__.state().enemyMaxHealth));
    await moveEnemy(47,-30);await advance(.02);
    await cast('water-volley');
    assert.equal((await effects()).movement,10);
    assert.equal((await effects()).active[0]?.id,'water-volley');
    assert.ok(await page.locator('#fieldCombatHud [data-attack]').isVisible());
    assert.ok(Math.abs((await state()).chakra-40)<.01);
    await page.mouse.click(ground.left+1,ground.top,{button:'right'});
    const next=await page.evaluate(()=>__AN_HOA__.explore.project(42.5,-30));
    await page.mouse.click(next.left,next.top,{button:'right'});
    const startRiding=(await read()).player;
    await advance(.2);
    const riding=(await read()).player;
    assert.ok(Math.abs(Math.hypot(riding[0]-startRiding[0],riding[1]-startRiding[1])-2)<.14,JSON.stringify({riding,startRiding}));
    const ahead=(await read()).point;
    await page.mouse.move(ahead.x,ahead.y);
    const beforeLaunch=await state();
    await page.keyboard.press('Space');
    const launch=await state();
    assert.equal((await effects()).movement,7);
    assert.equal(launch.chakra,beforeLaunch.chakra);
    assert.equal(launch.casts,beforeLaunch.casts);
    assert.ok(launch.projectiles.some(shot=>shot.style==='boat'&&shot.velocity[0]>0));
    let stunned=false;
    for(let i=0;i<12;i++){
      await advance(.1);
      if((await state()).enemyControlTime>0){stunned=true;break;}
    }
    assert.equal(stunned,true,'ship hits and stuns a target along its forward path');
    assert.ok((await state()).enemyHealth<beforeLaunch.enemyHealth);
    await advance(.7);

    await cast('wind-orb');
    assert.equal((await effects()).swordCharges,3);
    const rangeAttack=await read();
    await page.mouse.click(rangeAttack.point.x,rangeAttack.point.y,{button:'right'});
    await advance(.23);
    assert.equal((await effects()).swordCharges,2);
    assert.ok((await state()).projectiles.some(p=>p.style==='windslash'&&p.damage===12));
    assert.deepEqual((await read()).player,rangeAttack.player);
    await advance(.55);
    const cut=await read();
    assert.ok(cut.hp<rangeAttack.hp);
    assert.equal(cut.throws,0);

    await page.evaluate(()=>{
      __AN_HOA__.combatTest.prepare('wind-lance','player');
      __AN_HOA__.combatTest.launch('wind-lance');
    });
    let previous=cut.hp;
    for(const side of [0,1,2,3]){
      await advance(side===0?.205:.232);
      const aerial=await read();
      assert.equal(aerial.sword.flight?.side,side,JSON.stringify(aerial));
      assert.ok(aerial.height>1.2,'the caster is visibly airborne');
      assert.ok(aerial.hp<previous,JSON.stringify(aerial));
      previous=aerial.hp;
      if(side===2&&process.env.NINJA_VISUAL_QA)await page.screenshot({path:path.join(process.env.NINJA_VISUAL_QA,'air-sword.png')});
    }
    assert.ok(previous<cut.hp-50);
    await advance(.11);
    assert.equal((await read()).sword.flight,null,'all four slashes end within one second');
    await advance(.48);
    await page.evaluate(()=>{__AN_HOA__.combatTest.launch('lightning-volley');});
    await advance(.04);
    assert.equal((await effects()).movement,10);
    await advance(2);
    assert.equal((await effects()).movement,7);
    if(process.env.NINJA_VISUAL_QA){
      await fs.mkdir(process.env.NINJA_VISUAL_QA,{recursive:true});
      await moveEnemy(100,-30);
      await page.evaluate(()=>__AN_HOA__.combatTest.resetArts());
      await page.evaluate(()=>__AN_HOA__.combatTest.launch('fire-volley'));
      await advance(.3);
      await page.screenshot({path:path.join(process.env.NINJA_VISUAL_QA,'fireball-orbit.png')});
      await page.evaluate(()=>__AN_HOA__.combatTest.resetArts());
      await page.evaluate(()=>__AN_HOA__.combatTest.launch('fire-lance'));
      await advance(.32);
      await page.screenshot({path:path.join(process.env.NINJA_VISUAL_QA,'dragon-orbit.png')});
    }
    assert.deepEqual(errors,[]);
    await page.close();
    const practice=await browser.newPage({viewport:{width:1200,height:750}});
    practice.setDefaultTimeout(80000);
    practice.on('pageerror',e=>errors.push(e.message));
    await practice.addInitScript(()=>localStorage.setItem('anhoa-combat-controls-v1',JSON.stringify({aimAssist:true,view:'overhead'})));
    await practice.goto(pathToFileURL(path.resolve('index.html')).href+'?test=1&mode=duel');
    await practice.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:80000});
    await practice.locator('#startButton').click();
    await practice.locator('#practiceOpponentConfirm').click();
    await practice.waitForFunction(()=>__AN_HOA__.state().started&&!__AN_HOA__.state().battleIntro.active);
    const practiceHealth=await practice.evaluate(()=>{
      const game=__AN_HOA__;
      game.setAIEnabled(false);
      game.combatTest.position('player',[0,0,0]);
      game.combatTest.position('primary',[0,0,-2.2]);
      game.advance(.04);
      return game.state().enemyHealth;
    });
    await practice.keyboard.press('Space');
    const slash=await practice.evaluate(()=>{__AN_HOA__.advance(.19);return __AN_HOA__.state();});
    assert.equal(slash.playerAvatar.action?.kind,'sword');
    assert.ok(slash.enemyHealth<practiceHealth,'Space also swings in the practice arena');
    assert.equal(slash.shurikenThrows,0);
    assert.deepEqual(errors,[]);
    console.log('PASS three sword impacts, hitstop, buffered chains, edge trails, ranged wind slash and four airborne cuts.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
