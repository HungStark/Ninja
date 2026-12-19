const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
(async()=>{
  const {newRoad,resolveStage,collectDrop,nextStage}=await import('../src/road-progress.js');
  const save=newRoad('Hùng');
  while(save.road.n<52){resolveStage(save,0,()=>.1);collectDrop(save);nextStage(save);}
  save.equipment.ammo.iron=10;
  const out='test-results/ha-ly-support';
  await fs.mkdir(out,{recursive:true});
  const browser=await chromium.launch({
    executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless:true,args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  });
  try{
    for(const mobile of [false,true]){
      const page=await browser.newPage({viewport:{width:915,height:412},hasTouch:mobile});
      const errors=[];
      page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
      save.progression.attributes.strength=mobile?10:0;
      await page.goto(pathToFileURL(mobile?'android-apk/www/index.html':'index.html').href+'?test=1&adventure=1');
      await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
      await page.evaluate(save=>{__AN_HOA__.explore.launchRoad(save);__AN_HOA__.advance(6.1);},save);
      await page.locator('.road-actions .main').click();
      const advance=t=>page.evaluate(t=>{
        const game=__AN_HOA__;game.advance(t);
        const state=game.state();
        return {ally:state.campaignAlly,enemy:state.enemyHealth,throws:state.shurikenThrows,shield:state.shield};
      },t);
      const initial=await advance(1.93);
      if(mobile)assert(await page.locator('#tacticalVitals #campaignAllyHud').isVisible());
      assert(initial.ally.active);
      assert.equal(initial.ally.throws,0);
      const thrown=await advance(.1);
      assert.equal(thrown.ally.throws,1);
      assert.equal(thrown.throws,0);
      const result=await advance(.55);
      console.log(mobile?'Android':'Desktop','Hạ Ly hit',initial.enemy-result.enemy);
      assert(Math.abs(initial.enemy-result.enemy-(mobile?3.3:3))<1e-5);
      await page.evaluate(()=>{
        const test=__AN_HOA__.combatTest;
        test.position('player',[0,1.72,-6.5]);
        test.position('primary',[10,1.72,-2]);
      });
      const moved=await advance(.07);
      const [x,,z]=moved.ally.position;
      assert(Math.abs(x*4.5-(z+6.5)*10)/Math.hypot(10,4.5)>1.65);
      await page.screenshot({path:out+'/'+(mobile?'phone':'desktop')+'.png'});
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
