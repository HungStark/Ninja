const {chromium}=require('playwright'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),fs=require('node:fs');
(async()=>{
  const out='test-results/first-person-hands';fs.mkdirSync(out,{recursive:true});
  const server=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:'4397'},windowsHide:true});
  let browser;
  try{
    await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',reject);});
    browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    const errors=[],page=await browser.newPage({viewport:{width:1060,height:536},isMobile:true,hasTouch:true});
    page.on('pageerror',e=>errors.push(e.message));
    const snap=name=>page.screenshot({path:out+'/'+name+'.png'});
    const step=dt=>page.evaluate(t=>{__AN_HOA__.advance(t);return __AN_HOA__.state()},dt);
    const tap=key=>page.locator(key==='attack'?'#tacticalCast':'[data-seal='+key+']').tap();
    for(const road of [false,true]){
      await page.goto('http://127.0.0.1:4397/?test=1&'+(road?'adventure=1':'mode=duel'));
      await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
      if(road){
        const {newRoad,nextStage,resolveStage,collectDrop}=await import('../src/road-progress.js');
        const save=newRoad('Sunburst');
        while(save.road.n<3){resolveStage(save,0,()=>.1);collectDrop(save);nextStage(save);}
        await page.evaluate(save=>{
          __AN_HOA__.explore.launchRoad(save);__AN_HOA__.advance(6.2);
          document.querySelector('.road-actions .main').click();__AN_HOA__.advance(.2);
        },save);
      }else{
        await page.evaluate(()=>{
          document.getElementById('clearLoadout').click();
          for(const id of ['fire-volley','wind-orb','water-lance'])document.querySelector('[data-equip="'+id+'"]').click();
        });
        await page.locator('#startButton').tap();await page.locator('#practiceOpponentConfirm').tap();
      }
      await page.evaluate(()=>{
        const game=__AN_HOA__;game.setAIEnabled(false);
        const {playerPosition:p,enemyPosition:e}=game.state();
        const dist=Math.hypot(p[0]-e[0],p[2]-e[2]);
        game.combatTest.position('player',p.map((x,i)=>e[i]+(x-e[i])*6.1/dist));
      });
      const s=await step(.1);
      console.log('eye',s.viewPosition,'combat origin',s.playerPosition,'target',s.enemyPosition);
      await snap(road?'journey-eye':'practice-eye');
      assert.ok(Math.abs(s.viewPosition[1]-(road?2.60:3.90))<.05);
      assert.ok(s.viewRotation[0]<0,'camera looks slightly down toward the chest');
      if(road)break;
      await tap('attack');await step(.04);await snap('release');assert.ok((await step(.06)).shurikenCooldown>0);await snap('throw');
      await step(.47);
      await tap('q');await tap('w');await step(.115);await tap('attack');
      await step(.14);await snap('cast');
      await step(1.2);await tap('r');await tap('a');await step(.12);await tap('attack');
      await step(.54);
      for(let i=0;i<3;i++){
        await tap('attack');await step([.09,.19,.19][i]);await snap('cut-'+(i+1));
        assert.equal(await page.evaluate(()=>__AN_HOA__.combatTest.fieldSword().active?.index),i);
        await step([.34,.31,.55][i]);
      }
    }
    assert.deepEqual(errors,[]);console.log('PASS first-person combat and eye heights');
  }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
