const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

(async()=>{
  const {newJourney}=await import('../src/adventure-data.js');
  const {promiseMother,chooseStarter}=await import('../src/journey-story.js');
  const save=newJourney();
  promiseMother(save);chooseStarter(save,'fire-volley');
  save.story.stage='infiltrate';save.story.guardianRestored=true;save.bosses.nameless=true;
  save.position=[39,-30];
  save.equipment.ammo.iron=10;
  const mobile=process.argv.includes('--mobile');
  const browser=await chromium.launch({
    executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  });
  try{
    const page=await browser.newPage({viewport:mobile?{width:915,height:412}:{width:1200,height:750},isMobile:mobile,hasTouch:mobile});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(save=>localStorage.setItem('anhoa-adventure-v1',JSON.stringify(save)),save);
    const entry=mobile?'android-apk/www/index.html':'index.html';
    await page.goto(pathToFileURL(path.resolve(entry)).href+'?test=1&adventure=1');
    await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:80000});
    await page.locator('#continueJourney').click({noWaitAfter:true,timeout:80000});
    await page.waitForFunction(()=>__AN_HOA__.adventure().phase==='explore'&&!__AN_HOA__.adventure().loading,null,{timeout:80000});
    const state=()=>page.evaluate(()=>{
      const s=__AN_HOA__.adventure(),p=s.encounter?.pursuit,combat=__AN_HOA__.state();
      return {battle:s.fieldBattle,phase:s.phase,position:s.position,wins:s.save.wins,gold:s.save.gold,
        dialogue:s.dialogue,patience:p?.left,cleared:s.save.clearedRoads,
        encounter:s.encounter?.infiltrationId,hp:combat.enemyHealth,maxHp:combat.enemyMaxHealth,
        road:s.infiltrators.find(i=>i.id==='road-nameless-62')};
    });
    const advance=t=>page.evaluate(t=>__AN_HOA__.advance(t),t);
    await page.evaluate(()=>__AN_HOA__.audio.configure({muted:true,readDialogue:false}));
    for(let i=0;i<12&&!(await state()).battle;i++)await advance(.12);
    const start=await state();
    assert.equal(start.battle,true,'an ordinary enemy starts combat after detecting and chasing the player');
    assert.equal(start.phase,'explore');
    assert.equal(start.dialogue,null);
    assert.equal(start.encounter,'road-nameless-62');
    assert.ok(start.patience>4);
    assert.equal(await page.locator('.field-patience progress').count(),1);
    const injuredHp=Math.floor(start.maxHp*.3);
    await page.evaluate(hp=>{
      __AN_HOA__.setAIEnabled(false);
      __AN_HOA__.explore.setRandom(false);
      __AN_HOA__.setHealth('enemy',hp);
      __AN_HOA__.combatTest.position('primary',[55,0,-30]);
      __AN_HOA__.explore.moveTo([65,-30]);
    },injuredHp);
    await advance(3);
    const inRange=await state();
    assert.ok(Math.abs(Math.hypot(inRange.position[0]-start.position[0],inRange.position[1]-start.position[1])-21)<.15,'field combat movement is 7 m/s');
    assert.equal(inRange.patience,6,'the enemy keeps its full patience inside the enlarged area');
    await advance(1);
    const leaving=await state();
    assert.ok(leaving.battle&&leaving.patience>0&&leaving.patience<start.patience,JSON.stringify(leaving));
    assert.ok(await page.locator('.field-patience:not(.recovering) progress').isVisible());
    await advance(leaving.patience+.05);
    const escaped=await state();
    assert.equal(escaped.battle,false);
    assert.equal(escaped.phase,'explore');
    assert.ok(escaped.position[0]>64,JSON.stringify(escaped));
    assert.equal(escaped.wins,start.wins);
    assert.equal(escaped.gold,start.gold);
    assert.deepEqual(escaped.cleared,start.cleared);
    assert.equal(escaped.road.phase,'returning');
    assert.ok(escaped.road.patience.fighter.hp<start.maxHp*.33,'retreat preserves the damage from the fight');
    assert.equal(await page.evaluate(()=>__AN_HOA__.explore.moveTo([39,-30])),true);
    await advance(.5);
    const walking=await state();
    assert.ok(Math.abs(Math.hypot(walking.position[0]-escaped.position[0],walking.position[1]-escaped.position[1])-3.5)<.15,'exploration movement is 7 m/s');
    const recovered=walking.road.patience.fighter.hp;
    assert.ok(recovered>injuredHp&&recovered<start.maxHp,'the retreating enemy gradually recovers HP');
    assert.ok(walking.road.x<escaped.road.x,'the retreating enemy moves toward its base');
    if(mobile)await page.locator('#fieldCombatHud [data-attack]').tap();
    else{
      const point=await page.evaluate(({x,y,z})=>__AN_HOA__.screenPoint([x,y+1.65,z]),walking.road);
      await page.keyboard.down('Control');
      await page.mouse.click(point.x,point.y,{button:'right'});
      await page.keyboard.up('Control');
    }
    assert.equal((await state()).battle,false,'firing alone does not restart the fight');
    let beforeHit=recovered,resumed=await state();
    for(let i=0;i<35&&!resumed.battle;i++){
      beforeHit=resumed.road.patience.fighter?.hp??beforeHit;
      await advance(.04);resumed=await state();
    }
    assert.equal(resumed.encounter,start.encounter,'a hit restarts combat with the same enemy');
    assert.ok(resumed.battle&&resumed.patience>5.9);
    assert.ok(resumed.hp<beforeHit,'the new hit reduces the recovering HP');
    assert.equal(resumed.wins,start.wins);
    assert.deepEqual(errors,[]);
    console.log('PASS 7 m/s movement, wider pursuit range, gradual retreat recovery and re-engagement on impact.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
