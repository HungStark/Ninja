const assert=require('node:assert/strict'),fs=require('node:fs/promises'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
  const {newRoad,resolveStage,collectDrop,nextStage,ROAD_KEY}=await import('../src/road-progress.js');
  const save=newRoad('Hùng');
  while(save.road.n<29){resolveStage(save,0,()=>.1);collectDrop(save);nextStage(save);}
  save.gold=2000;save.flask.charges=0;
  const out='test-results/road-panels';
  await fs.mkdir(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  let page,mode;const errors=[];
  const shot=name=>page.screenshot({path:out+'/'+mode+'-'+name+'.png'});
  const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),ROAD_KEY);
  const click=sel=>page.locator(sel).first().click({timeout:6000});
  async function open(mobile,query){
    mode=mobile?'mobile':'web';
    page=await browser.newPage({viewport:mobile?{width:802,height:360}:{width:1280,height:760},hasTouch:mobile});
    page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
    await page.goto(pathToFileURL(mobile?'android-apk/www/index.html':'index.html').href+'?test=1&'+query);
    await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
  }
  try{
    if(!process.argv.includes('--road')){
      await open(true,'mode=duel');
      await page.evaluate(()=>{
        document.getElementById('clearLoadout').click();
        for(const id of ['fire-volley','water-barrier','earth-reflect','ice-orb','ice-reflect'])document.querySelector('[data-equip="'+id+'"]').click();
        document.getElementById('startButton').click();document.getElementById('practiceOpponentConfirm').click();__AN_HOA__.setAIEnabled(false);__AN_HOA__.advance(.05);
      });
      await page.locator('#tacticalScroll').tap({timeout:6000});
      const body=page.locator('.tactical-settings-body'),rows=page.locator('#tacticalSettingsMenu #guide [data-spell]');
      assert.equal(await rows.count(),5);
      const r=await rows.nth(2).boundingBox(),cdp=await page.context().newCDPSession(page);
      const touch=(type,dy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:dy===null?[]:[{x:r.x+25,y:r.y+30-dy}]});
      await touch('touchStart',0);
      for(let dy=10;dy<=135;dy+=10)await touch('touchMove',dy);
      await touch('touchEnd',null);
      await page.waitForFunction(()=>{const b=document.querySelector('.tactical-settings-body');return b.scrollTop>0&&b.scrollTop+b.clientHeight>=b.scrollHeight-1;},null,{timeout:3500});
      const last=await rows.last().boundingBox(),pane=await body.boundingBox();
      assert(last.y+last.height<=pane.y+pane.height+1);
      await shot('scroll');
      await page.mouse.move(r.x+30,r.y);await page.mouse.wheel(0,-400);
      await page.waitForFunction(()=>document.querySelector('.tactical-settings-body').scrollTop===0,null,{timeout:3500});
      await click('[data-tactical-tab=general]');await click('#tacticalCloseSettings');
      await page.close();console.log('Scroll touch + wheel passed');
    }
    if(!process.argv.includes('--scroll'))for(const mobile of [true,false]){
      await open(mobile,'adventure=1');
      await page.evaluate(s=>{__AN_HOA__.explore.launchRoad(s);__AN_HOA__.advance(6.2);},save);
      await click('.road-actions button:first-child');
      await shot('shop');
      assert(await page.locator('#shopScreen .shop-item-icon img').first().evaluate(el=>el.naturalWidth>0));
      await click('[data-buy=book-water-reflect]');
      assert((await saved()).learnedSpells.includes('water-reflect'));
      await click('[data-shop-tab=armor]');await shot('armor');
      if(mobile){
        const buy=await page.locator('[data-buy=water-guard]').boundingBox();
        assert(buy.y+buy.height<=360,'first purchase button visible in landscape');
      }
      await click('[data-buy=water-guard]');
      assert((await saved()).equipment.ownedArmor.includes('water-guard'));
      await click('[data-shop-tab=flask]');const before=await saved();
      await click('[data-charge-flask]');
      assert.equal((await saved()).gold,before.gold-25);assert.equal((await saved()).flask.charges,1);
      await click('#shopEquipment');await shot('equipment');
      assert.equal(await page.locator('.inventory-grid>*').count(),30);
      await click('.gear-tile[data-wear=traveler]');await click('#inventoryItemUse');
      assert.equal((await saved()).equipment.armor,'traveler');
      await click('[data-bag-tab=progression]');await shot('training');
      await click('[data-upgrade=health]');assert.equal((await saved()).progression.attributes.health,1);
      await click('[data-bag-tab=shop]');await click('#closeShop');
      await click('.road-tools button:has-text("Hành trang")');
      assert(!await page.locator('[data-bag-tab=shop]').isVisible());
      await click('[data-slot=armor]');await page.keyboard.press('Escape');
      assert(await page.locator('#equipmentScreen').isVisible());
      await page.keyboard.press('Escape');assert(await page.locator('.road-actions').isVisible());
      assert.equal((await saved()).road.n,29);
      await page.close();console.log(mode+' panels passed');
    }
    assert.deepEqual(errors,[]);
  }catch(e){if(page&&!page.isClosed())await shot(process.argv.includes('--scroll')?'scroll-error':'error');throw e;}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
