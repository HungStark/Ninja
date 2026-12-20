const assert=require('node:assert/strict');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
(async()=>{
  const {newRoad,resolveStage,collectDrop,nextStage}=await import('../src/road-progress.js');
  const save=newRoad('Test');
  while(save.road.n<130){resolveStage(save,0,()=>.1);collectDrop(save);nextStage(save);}
  const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:802,height:360},deviceScaleFactor:2,hasTouch:true,isMobile:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL('android-apk/www/index.html').href+'?test=1&adventure=1');
    await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
    await page.evaluate(save=>{
      const view=document.querySelector('#combatView');
      view.value='third-person';view.dispatchEvent(new Event('change'));
      __AN_HOA__.explore.launchRoad(save);__AN_HOA__.advance(6.3);
    },save);
    await page.locator('.road-actions .main').tap();
    const trail=await page.evaluate(()=>{
      const g=__AN_HOA__;
      g.advance(.35);
      if(!g.guardianArt(0))throw Error('Phong Dực Trảm unavailable');
      g.advance(1.8);
      const wind=g.state().guardianPhases.entities.find(e=>e.source==='eagle-wing'&&e.tag==='wind'&&e.active);
      if(!wind)throw Error('No active wing trail');
      g.combatTest.position('player',wind.position);g.advance(.02);
      return wind.position;
    });
    const pad=await page.locator('#combatStick').boundingBox();
    const client=await page.context().newCDPSession(page);
    const finger={x:pad.x+pad.width*.8,y:pad.y+pad.height*.5,id:1};
    const touch=(type,touchPoints=[])=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
    await touch('touchStart',[finger]);
    const advance=seconds=>page.evaluate(dt=>{const g=__AN_HOA__;g.advance(dt);return g.state()},seconds);
    const moving=await advance(.06);
    assert.equal(moving.combatControls.view,'third-person');
    assert.ok(Math.hypot(moving.position[0]-trail[0],moving.position[2]-trail[2])>.01);
    const dash=await page.locator('#tacticalDash').boundingBox();
    await touch('touchStart',[finger,{x:dash.x+dash.width*.5,y:dash.y+dash.height*.5,id:2}]);
    const during=await advance(.08);
    assert.ok(during.chakra<moving.chakra,'dash costs mana');
    await touch('touchEnd');
    const after=await advance(2.5);
    assert.ok(after.position.every(Number.isFinite));
    assert.ok(!after.guardianPhases.entities.some(e=>e.source==='eagle-wing'&&e.tag==='wind'));
    assert.deepEqual(errors,[]);
    console.log('PASS: stage 130, third-person touch movement and dash through Phong Dực Trảm.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});