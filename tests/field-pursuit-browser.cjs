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
      const s=__AN_HOA__.adventure(),p=s.encounter?.pursuit;
      return {battle:s.fieldBattle,phase:s.phase,position:s.position,wins:s.save.wins,gold:s.save.gold,
        dialogue:s.dialogue,patience:p?.left,cleared:s.save.clearedRoads,
        road:s.infiltrators.find(i=>i.id==='road-nameless-62')?.phase};
    });
    const advance=t=>page.evaluate(t=>__AN_HOA__.advance(t),t);
    await page.evaluate(()=>__AN_HOA__.audio.configure({muted:true,readDialogue:false}));
    for(let i=0;i<12&&!(await state()).battle;i++)await advance(.12);
    const start=await state();
    assert.equal(start.battle,true,'an ordinary enemy starts combat after detecting and chasing the player');
    assert.equal(start.phase,'explore');
    assert.equal(start.dialogue,null);
    assert.ok(start.patience>4);
    assert.equal(await page.locator('.field-patience progress').count(),1);
    await page.evaluate(()=>{
      __AN_HOA__.setAIEnabled(false);
      __AN_HOA__.explore.setRandom(false);
      __AN_HOA__.explore.moveTo([62,-30]);
    });
    await advance(3.2);
    const leaving=await state();
    assert.ok(leaving.battle&&leaving.patience>0&&leaving.patience<start.patience,JSON.stringify(leaving));
    assert.ok(await page.locator('.field-patience progress').isVisible());
    await advance(8);
    const escaped=await state();
    assert.equal(escaped.battle,false);
    assert.equal(escaped.phase,'explore');
    assert.ok(escaped.position[0]>58,JSON.stringify(escaped));
    assert.equal(escaped.wins,start.wins);
    assert.equal(escaped.gold,start.gold);
    assert.deepEqual(escaped.cleared,start.cleared);
    assert.equal(await page.locator('.field-patience progress').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS automatic encounter, patience HUD, persistent pursuit out of range and same-map escape without rewards.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
