const {chromium}=require('playwright'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),fs=require('node:fs');
(async()=>{
  const out='test-results/touch-seals';fs.mkdirSync(out,{recursive:true});
  const server=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:process.env.ROAD==='1'?'4396':'4395'},windowsHide:true});
  let browser,page;
  try{
    await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',reject);});
    browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    page=await browser.newPage({viewport:{width:915,height:412},hasTouch:true,isMobile:true});
    page.setDefaultTimeout(30000);page.setDefaultNavigationTimeout(90000);
    const errors=[];
    page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message);});
    const road=process.env.ROAD==='1';
    await page.goto('http://127.0.0.1:'+(road?4396:4395)+'/?test=1&'+(road?'adventure=1':'mode=duel'));
    await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
    if(road){
      const {newRoad,nextStage,resolveStage,collectDrop}=await import('../src/road-progress.js');
      const save=newRoad('Ninja');
      while(save.road.n<3){resolveStage(save,0,()=>.1);collectDrop(save);nextStage(save);}
      save.equipment.ownedArmguards.push('water-bracers-elite');
      save.equipment.armguard='water-bracers-elite';
      await page.evaluate(save=>{
        __AN_HOA__.explore.launchRoad(save);__AN_HOA__.advance(6.2);
        document.querySelector('.road-actions .main').click();__AN_HOA__.advance(.2);
      },save);
      assert.equal(await page.evaluate(()=>document.body.dataset.journey),'combat');
    }else{
      await page.evaluate(()=>{
        document.getElementById('clearLoadout').click();
        for(const id of ['fire-volley','wind-orb','water-lance'])document.querySelector('[data-equip="'+id+'"]').click();
      });
      await page.locator('#startButton').tap();await page.locator('#practiceOpponentConfirm').tap();
    }
    await page.evaluate(()=>__AN_HOA__.setAIEnabled(false));
    const advance=t=>page.evaluate(t=>__AN_HOA__.advance(t),t),state=()=>page.evaluate(()=>__AN_HOA__.state());
    const snap=name=>page.screenshot({path:out+'/'+(road?'road-':'')+name+'.png'});
    const tap=selector=>page.locator(selector).tap();
    await advance(.1);await snap('hud');
    const {handArmguard,avatarArmguard}=await state();
    assert.equal(handArmguard.id,road?'water-bracers-elite':'bare-wrists');
    assert.equal(handArmguard.gloves,road);
    assert.deepEqual(handArmguard,avatarArmguard);
    console.log('equipment',(await state()).equipped);
    assert.equal(await page.locator('[data-seal]:visible').count(),12);
    const cdp=await page.context().newCDPSession(page);
    const center=async(selector,id=1)=>{
      const r=await page.locator(selector).boundingBox();assert.ok(r,selector);
      return {x:r.x+r.width/2,y:r.y+r.height/2,id};
    };
    const touch=async(type,...touchPoints)=>{
      await cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});
      // Chromium can deliver a coalesced touch move on the next frame.
      if(type==='Move')await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    };
    async function checkPositions(){
      const boxes=await page.evaluate(()=>[...document.querySelectorAll('#combatStick,#mobileTacticalHUD>button:not([hidden]),.seal-pad')].map(b=>b.getBoundingClientRect().toJSON()));
      for(const a of boxes)for(const b of boxes)if(a!==b)assert.ok(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top,'overlapping inputs');
      assert.ok((await center('#combatStick')).x<page.viewportSize().width/2);
      assert.ok((await center('#tacticalCast')).x>page.viewportSize().width/2);
    }
    await checkPositions();
    async function tapWhileMoving(selector){
      const finger=await center('#combatStick'),button=await center(selector,2),before=await state();
      await touch('Start',finger);finger.x-=32;finger.y-=24;await touch('Move',finger);
      await touch('Start',finger,button);await touch('End',button);await advance(.22);
      const moved=await state();
      assert.ok(moved.playerPosition[0]<before.playerPosition[0]&&moved.playerPosition[2]<before.playerPosition[2],'stick survives '+selector);
      await touch('End');await advance(.02);
      assert.deepEqual((await state()).playerPosition,moved.playerPosition);
    }
    const before=await state();
    await tap('#tacticalDash');assert.equal((await state()).chakra,before.chakra);
    await tapWhileMoving('#tacticalDash');
    const after=await state();
    assert.ok(after.chakra<before.chakra&&after.playerPosition[0]<before.playerPosition[0]-3);
    assert.ok(after.combatControls.aimAssist);
    assert.equal(after.combatControls.targetId,'primary');
    const [x,,z]=after.playerPosition,[ex,,ez]=after.enemyPosition;
    assert.ok(Math.abs(after.yaw-Math.atan2(x-ex,z-ez))<1e-6);
    await tapWhileMoving('#tacticalCast');
    assert.ok((await state()).shurikenCooldown>0);
    await advance(1.1);
    await tap('#tacticalScroll');await advance(.02);await snap('scroll');
    assert.equal((await state()).paused,true);
    assert.ok(await page.locator('#tacticalSettingsMenu #guide .spell-sequence').first().isVisible());
    await tap('#tacticalCloseSettings');await advance(.05);
    await tap('#tacticalSettings');await advance(.02);await snap('pause');
    assert.ok(await page.locator('[data-tactical-pane="general"]').isVisible());
    if(!road){
      await tap('#androidLayoutSettings');
      await page.waitForFunction(()=>document.getElementById('mobileLayoutGamePreview').contentDocument?.querySelectorAll('[data-seal]').length===12);
      await snap('editor');
      await tap('#mobileLayoutCancel');
    }
    await page.selectOption('#combatView','third-person');
    await tap('#tacticalCloseSettings');await advance(.05);
    await snap('third');
    const size=(await state()).combatSize;
    assert.deepEqual(size.playerScale,[1,1,1]);assert.deepEqual(size.enemyScale,[1,1,1]);
    assert.ok((await state()).playerAvatar.visible&&!(await state()).handsVisible);
    if(road){
      await page.evaluate(()=>__AN_HOA__.setHealth('player',50));await advance(.02);
      await tapWhileMoving('#tacticalPotion');await advance(.05);
      assert.ok((await state()).health>50||await page.locator('#tacticalPotion small').textContent()==='0');
    }else{
      const q=await center('[data-seal=q]'),w=await center('[data-seal=w]',2);
      await touch('Start',q);await touch('Start',q,w);await touch('End',q);await touch('End');await advance(.01);
      assert.deepEqual((await state()).sequence,['q','w']);await snap('ready');
      const attack=await center('#tacticalCast');
      await tapWhileMoving('#tacticalClear');await advance(.01);assert.deepEqual((await state()).sequence,[]);
      await tap('#tacticalCast');await advance(.03);assert.ok((await state()).shurikenCooldown>0);
      await advance(1.1);
      const chain=await page.evaluate(()=>SealGameCore.spells.find(s=>s.id==='water-lance').sequence);
      for(const key of chain)await tap('[data-seal='+key+']');
      await advance(.03);assert.equal(await page.getAttribute('#tacticalCast','data-action'),'water-lance');
      await touch('Start',attack);
      assert.deepEqual((await state()).sequence,[],'spell casts on contact');
      await snap('water-cast');await touch('End');await advance(.05);
      await advance(1.1);
      for(const key of ['r','a'])await tap('[data-seal='+key+']');
      await advance(.03);await tap('#tacticalCast');await advance(.05);
      assert.equal(await page.getAttribute('#tacticalCast','data-action'),'sword');
      await snap('sword');
      await tap('#tacticalCast');await advance(.45);
      assert.equal(await page.locator('#tacticalCast small').textContent(),'2');
    }
    for(const [width,height] of [[667,375],[568,320],[844,390]]){
      await page.setViewportSize({width,height});await advance(.01);await snap('hud-'+width);await checkPositions();
      const blocked=await page.evaluate(()=>[...document.querySelectorAll('#mobileTacticalHUD button')].filter(b=>b.offsetWidth&&!b.disabled).filter(b=>{
        const r=b.getBoundingClientRect();return !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }).map(b=>b.id||b.textContent));
      assert.deepEqual(blocked,[]);
    }
    assert.deepEqual(errors,[]);console.log('PASS touch seals',road?'road':'practice');
  }catch(e){if(page)await page.screenshot({path:out+(process.env.ROAD==='1'?'/road-failure.png':'/failure.png')});throw e;}
  finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});