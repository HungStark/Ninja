const {chromium}=require('playwright'),{spawn}=require('node:child_process'),assert=require('node:assert/strict');
(async()=>{
  const {newRoad,nextStage,resolveStage,collectDrop}=await import('../src/road-progress.js');
  const server=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:'4386'},windowsHide:true});
  let browser;
  try{
    await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',reject)});
    browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    const errors=[],page=await browser.newPage({viewport:{width:854,height:480}});
    page.on('pageerror',e=>errors.push(e.message));
    const save=newRoad('Ninja');
    for(const [stage,hp,damage,seal] of [[3,150,90,.9],[18,252,95,.8],[40,288,100,.65],[130,864,168,null],[280,672,130,.35]]){
      while(save.road.n<stage){resolveStage(save,0,()=>.1);collectDrop(save);nextStage(save);}
      await page.goto('http://127.0.0.1:4386/?test=1&adventure=1',{timeout:90000});
      await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
      const result=await page.evaluate(save=>{
        const game=__AN_HOA__;
        game.explore.launchRoad(save);game.advance(6.2);
        document.querySelector('.road-actions .main').click();
        game.advance(.05);
        const {enemyAI,enemyMaxHealth}=game.state();
        let maxSpeed=0,uses=0,aiCasts=0;
        if(save.road.n<40){
          for(let i=0;i<6;i++){
            game.advance(.15);
            const {velocity2d,dashBoost}=game.state().enemyMovement;
            maxSpeed=Math.max(maxSpeed,Math.hypot(...velocity2d));uses+=dashBoost.uses;
          }
          game.advance(7);
          aiCasts=game.state().aiCasts;uses+=game.state().enemyMovement.dashBoost.uses;
        }
        return {enemyAI,enemyMaxHealth,maxSpeed,uses,aiCasts};
      },save);
      console.log('stage',stage,JSON.stringify(result));
      assert.equal(await page.locator('#reticle').count(),0);
      assert.equal(result.enemyMaxHealth,hp);
      assert.ok(Math.abs(result.enemyAI.baseDamagePercent-damage)<1e-5);
      if(seal)assert.equal(result.enemyAI.sealDelay,seal);
      if(stage<40){
        assert.equal(result.uses,0);
        assert.ok(result.maxSpeed>2.95&&result.maxSpeed<=3.00001);
        assert.ok(result.aiCasts>0);
      }
    }
    assert.deepEqual(errors,[]);
  }finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1;});
