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
    page.on('console',m=>{if(m.type()==='error'&&m.text().includes('Shader Error'))errors.push(m.text());});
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
      assert.ok(Math.abs(s.viewPosition[1]-2.60)<.05);
      assert.deepEqual(s.combatSize.playerScale,[1,1,1]);assert.deepEqual(s.combatSize.enemyScale,[1,1,1]);
      assert.ok(s.viewRotation[0]<0,'camera looks slightly down toward the chest');
      if(road){
        await page.evaluate(()=>{__AN_HOA__.combatTest.launch('wind-orb')});
        await step(.6);await snap('wind-blade-road');
        break;
      }
      await tap('attack');await step(.04);await snap('release');assert.ok((await step(.06)).shurikenCooldown>0);await snap('throw');
      await step(.47);
      await tap('q');await tap('w');await step(.115);await tap('attack');
      await step(.14);await snap('cast');
      await step(1.2);await tap('r');await tap('a');await step(.12);await tap('attack');
      await step(.54);await snap('wind-blade');
      const view=async value=>{
        await page.evaluate(value=>{
          const input=document.getElementById('combatView');
          input.value=value;input.dispatchEvent(new Event('change'));
        },value);
        await step(.12);
      };
      await view('third-person');await snap('wind-blade-third');
      await view('first-person');
      for(let i=0;i<3;i++){
        await tap('attack');await step([.09,.19,.19][i]);await snap('cut-'+(i+1));
        assert.equal(await page.evaluate(()=>__AN_HOA__.combatTest.fieldSword().active?.index),i);
        await step([.34,.31,.55][i]);
      }
      await snap('wind-blade-end');
      await page.evaluate(()=>{
        const game=__AN_HOA__,test=game.combatTest;
        test.resetArts();game.setHealth('enemy',300);test.launch('wind-orb');
      });
      await tap('attack');await step(.65);
      await page.evaluate(()=>{
        const test=__AN_HOA__.combatTest;
        test.prepare('wind-lance','player');test.launch('wind-lance');
      });
      const before=(await step(.1)).enemyHealth;
      for(const [dt,charges,damage] of [[.46,1,27],[.45,0,54],[.46,0,69],[.51,0,84]]){
        const state=await step(dt);
        const left=await page.evaluate(()=>__AN_HOA__.combatTest.revisedSpells().swordCharges);
        console.log('combo',left,before-state.enemyHealth);
        assert.equal(left,charges);assert.equal(before-state.enemyHealth,damage);
      }
      await page.evaluate(()=>{
        const game=__AN_HOA__,test=game.combatTest;
        game.advance(.4);test.resetArts();game.setWindCameraEnabled(false);
        test.position('player',[0,1.72,6]);test.position('primary',[0,1.72,-20]);
        game.advance(.1);test.launch('wind-reflect');game.advance(1.85);
        test.launch('water-tsunami','enemy');
      });
      const wave=s=>s.projectiles.find(p=>p.style==='tsunami');
      let frame=await step(.3);
      for(let i=0;i<12&&wave(frame)?.phase!=='gathering';i++)frame=await step(.15);
      assert.equal(wave(frame)?.phase,'gathering');
      const hp=frame.health;
      await snap('wind');
      assert.equal(frame.windArt.spirits.length,1);
      for(let i=0;i<14&&wave(frame)?.phase!=='sinking';i++)frame=await step(.15);
      assert.equal(wave(frame)?.phase,'sinking');assert.equal(wave(frame).actualSpeed,0);
      assert.equal(frame.windArt.spirits.length,0);assert.equal(wave(frame).damage,0);
      assert.equal(frame.health,hp);assert.equal(wave(await step(.6)),undefined);
    }
    assert.deepEqual(errors,[]);console.log('PASS first-person combat and eye heights');
  }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
