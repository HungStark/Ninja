const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
const assert=require('node:assert/strict');

(async()=>{
  const {newRoad,resolveStage,collectDrop,nextStage}=await import('../src/road-progress.js');
  const save=newRoad('Ninja');
  while(save.road.n<171){resolveStage(save,0,()=>.2);collectDrop(save);nextStage(save);}
  const server=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:'4391'},windowsHide:true});
  let browser;
  try{
    await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',reject);});
    browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
    await page.goto('http://127.0.0.1:4391/?test=1&adventure=1',{timeout:90000});
    await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
    const state=()=>page.evaluate(()=>__AN_HOA__.adventure().save);
    const advance=t=>page.evaluate(t=>__AN_HOA__.advance(t),t);
    const start=async s=>{await page.evaluate(s=>__AN_HOA__.explore.launchRoad(s),s);await advance(6.25);};
    const click=async(sel='.road-actions .main')=>page.locator(sel).click({timeout:10000});
    const stage=async n=>{
      const s=await state();
      console.log(s.road.n,s.arena.status,await page.locator('.road-card h2').innerText());
      assert.equal(s.road.n,n);
    };
    const walk=async n=>{await click();await advance(6.3);await stage(n);};
    const fight=async(win,n)=>{
      await click();
      await page.evaluate(win=>{
        const game=__AN_HOA__;
        game.setAIEnabled(false);game.advance(.15);
        game.setHealth(win?'enemy':'player',0);game.advance(.35);
      },win);
      if(win){await advance(8);await walk(n);}
      else{await click('#nextButton');await stage(n);}
    };
    await start(save);await click();assert.equal(await page.locator('.draw-pair').count(),4);
    await walk(172);await fight(false,171);
    await walk(172);await fight(false,171);
    const out=await state();
    assert.equal(out.arena.status,'eliminated');
    await click('.road-actions button:first-child');await advance(6.3);await stage(181);
    await start(out);await click();await walk(172);await fight(true,173);
    await walk(174);await fight(false,173);await walk(174);await fight(true,175);
    assert.equal(await page.locator('.draw-pair').count(),12);
    await walk(176);await click();await walk(177);await fight(true,178);
    await click();await walk(179);await fight(true,180);
    assert.equal((await state()).arena.rewardClaimed,false);
    await click();assert.equal((await state()).arena.rewardClaimed,true);await walk(181);
    await click();assert.equal((await state()).story.companion.phase,'with-party');
    assert.deepEqual(errors,[]);
  }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
