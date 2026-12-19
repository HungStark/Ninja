const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

(async()=>{
  const {newRoad,resolveStage,collectDrop,nextStage}=await import('../src/road-progress.js');
  const save=newRoad('Hùng');
  while(save.road.n<3){resolveStage(save,0,()=>.1);collectDrop(save);nextStage(save);}
  const browser=await chromium.launch({
    executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless:true,args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  });
  try{
    for(const mobile of [true,false]){
      const page=await browser.newPage({viewport:{width:802,height:360},deviceScaleFactor:2,hasTouch:mobile});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.setDefaultTimeout(12000);
      const press=selector=>mobile?page.locator(selector).tap():page.locator(selector).click();
      const advance=t=>page.evaluate(t=>__AN_HOA__.advance(t),t);
      const check=async name=>{
        assert.equal(await page.locator('#qualityLabel').textContent(),name);
        assert((await page.locator('#explorationQuality').innerText()).includes(name));
        const ratio={'Cao':1.7,'Cân bằng':1.25,'Thấp':1}[name];
        assert.equal(await page.locator('#world').evaluate(c=>c.width),Math.floor(802*ratio));
      };
      await page.goto(pathToFileURL(mobile?'android-apk/www/index.html':'index.html').href+'?test=1&adventure=1');
      await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
      await page.evaluate(save=>{__AN_HOA__.explore.launchRoad(save);__AN_HOA__.advance(1);},save);
      await press('.road-tools button:last-child');
      const position=await page.evaluate(()=>__AN_HOA__.roadView().position);
      await check(mobile?'Thấp':'Cân bằng');
      for(const level of mobile?['Cao','Cân bằng','Thấp','Cao']:['Thấp','Cao','Cân bằng','Thấp']){
        await press('#explorationQuality');await advance(.05);await check(level);
      }
      assert.deepEqual(await page.evaluate(()=>__AN_HOA__.roadView().position),position);
      await press('.road-actions .main');await advance(6);
      await press('.road-actions .main');await advance(.1);
      assert.equal(await page.evaluate(()=>document.body.dataset.journey),'combat');
      if(mobile)await press('#tacticalSettings');
      assert.equal(await page.locator('#qualityLabel').textContent(),mobile?'Cao':'Thấp');
      await press('#qualityButton');
      if(mobile)await press('#tacticalCloseSettings');
      await page.evaluate(()=>__AN_HOA__.setHealth('enemy',0));await advance(.3);
      await press('.road-tools button:last-child');
      await check(mobile?'Cân bằng':'Cao');
      assert.deepEqual(errors,[]);
      console.log(mobile?'Android':'Desktop','quality and road/combat round trip passed');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
