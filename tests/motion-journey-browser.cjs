const assert=require('node:assert/strict'),fs=require('node:fs/promises'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const {newRoad,resolveStage,collectDrop,nextStage}=await import('../src/road-progress.js');
 const save=newRoad('Hùng'),out='test-results/ultimate';
 while(save.road.n<52){resolveStage(save,0,()=>.1);collectDrop(save);nextStage(save);}
 await fs.mkdir(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:915,height:412},hasTouch:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const state=()=>page.evaluate(()=>__AN_HOA__.state()),advance=t=>page.evaluate(t=>__AN_HOA__.advance(t),t);
 try{
  for(const mode of ['duel','journey']){
   await page.goto(pathToFileURL('android-apk/www/index.html').href+'?test=1&'+(mode==='duel'?'mode=duel':'adventure=1'));
   await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
   if(mode==='duel'){
    await page.evaluate(()=>{
      for(const sel of ['#startButton','[data-practice-type=guardian]','[data-practice-guardian=fire]','#practiceOpponentConfirm'])document.querySelector(sel).click();
      __AN_HOA__.setAIEnabled(true);__AN_HOA__.advance(.45);
      if(!__AN_HOA__.guardianArt(8))throw Error('No fox skill');
    });
    await advance(.54);
    const s=await state();
    console.log('fox',s.ultimate,s.guardianPhases.action?.role);
    assert.equal(s.guardianPhases.action.role,'ultimate');
    assert.equal(s.ultimate.active,false);assert.deepEqual(s.ultimate.seen,[]);
    await page.screenshot({path:out+'/fox.png'});
    await advance(.23);const later=await state();
    assert.ok(later.guardianPhases.action.age>s.guardianPhases.action.age);
    assert.equal(later.ultimate.active,false);
    await page.evaluate(()=>__AN_HOA__.combatTest.launch('fire-meteor','enemy'));
    await advance(.6);assert.equal((await state()).ultimate.active,false);
   }else{
    await page.evaluate(save=>{__AN_HOA__.explore.launchRoad(save);__AN_HOA__.advance(6.1);},save);
    await page.locator('.road-actions .main').click();await advance(1.93);
    const before=await state();
    await page.evaluate(()=>__AN_HOA__.combatTest.previewUltimate('ice-reflect'));
    await advance(.99);
    assert.ok((await state()).ultimate.active);
    assert.equal((await state()).campaignAlly.throws,before.campaignAlly.throws);
    await page.screenshot({path:out+'/road.png'});
    await advance(1.38);assert.equal((await state()).campaignAlly.throws,1);
    await page.locator('#tacticalSettings').tap();
    await page.locator('[data-tactical-tab=general]').tap();
    await page.locator('#ultimateMode').selectOption('short');
    await page.locator('#tacticalCloseSettings').tap();
    assert.ok(await page.evaluate(()=>__AN_HOA__.combatTest.previewUltimate('ice-reflect')));
    await advance(.72);assert.equal((await state()).ultimate.active,false);
   }
   assert.deepEqual(errors,[]);
  }
 }catch(e){console.log(errors);throw e;}finally{await browser.close();}
 console.log('Guardian, road, settings and ally timing passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
