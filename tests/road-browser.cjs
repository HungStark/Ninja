const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {spawn}=require('node:child_process');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const port=4307;
  const server=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:port},windowsHide:true});
  await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',reject);});
  const page=await browser.newPage({viewport:{width:1120,height:690}});
  const errors=[];
  page.on('response',res=>{if(res.status()===404)console.log('404',res.url())});
  page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message);});
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,200))});
  fs.mkdirSync('test-results/road',{recursive:true});
  const shot=label=>page.screenshot({path:'test-results/road/'+label+'.png'});
  const click=selector=>page.evaluate(sel=>{
    const el=document.querySelector(sel);
    if(!el||!el.getClientRects().length||el.disabled)throw Error('Missing '+sel+' '+document.body.dataset.journey+' '+document.querySelector('.road-card').innerText);
    el.click();
  },selector);
  const advance=t=>page.evaluate(t=>window.__AN_HOA__.advance(t),t);
  const state=()=>page.evaluate(()=>window.__AN_HOA__.adventure().save);
  const view=()=>page.evaluate(()=>window.__AN_HOA__.roadView());
  const combat=()=>page.evaluate(()=>{
    const s=window.__AN_HOA__.state();
    return {player:s.playerPosition,enemy:s.enemyRenderPosition};
  });
  const main='.road-actions .main';
  try{
    await page.addInitScript(()=>localStorage.setItem('anhoa-combat-controls-v1',JSON.stringify({view:'overhead',aimAssist:true,predictionLines:false})));
    await page.goto('http://127.0.0.1:'+port+'/'+'?test=1&adventure=1');
    await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
    console.log('ready');
    await click('#newJourney');
    assert.equal((await view()).position[2],43);
    await advance(2);await shot('walk');
    const running=await view();
    assert.ok(Math.abs(running.position[2]-31)<.01);
    assert.ok(running.visible&&!running.hands&&running.camera[1]>4&&running.camera[2]>running.position[2]);
    assert.ok(running.motion.sprintBlend>.95&&running.motion.arms.every(a=>a.shoulder[0]>.9));
    for(let n=1;n<=40;n++){
      if([6,14,26,34].includes(n)){
        const dir=n===14||n===34?-1:1;
        const start=await view();
        await advance(1.5);
        const turn=await view();
        assert.ok(dir*(turn.position[0]-start.position[0])>6);
        assert.ok(dir*(turn.camera[0]-start.camera[0])>2);
        await shot('branch'+n);
        await advance(1);
        const crest=await view();
        assert.ok(dir*crest.position[0]>10);
        await advance(1.5);await shot('merge'+n);
        const returning=await view();
        assert.ok(dir*returning.position[0]>0&&dir*returning.position[0]<dir*turn.position[0]);
        await advance(2.1);
        const end=await view();
        assert.equal(end.position[0],start.position[0]);
        assert.equal(Math.abs(end.position[0]),0);
        await shot('exit'+n);
      }
      await advance(6.2);
      const s=await state();assert.equal(s.road.n,n);
      console.log(n,await page.locator('.road-card h2').textContent());
      if([1,5,11,13,21,25,31,33,40].includes(n)){await advance(.1);await shot('stop'+n);}
      if(n===5){
        for(const [width,height] of [[390,844],[812,375],[1120,690]]){
          await page.setViewportSize({width,height});
          await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())));
          await advance(.05);await shot('fork'+width);
        }
      }
      if(n===3){
        assert.equal(s.learnedSpells.length,3);
        await click('.road-actions button:first-child');
        await page.keyboard.press('Escape');
        assert.equal(await page.evaluate(()=>document.body.dataset.journey),'road');
      }
      if(n===4){
        await click('.road-actions button:first-child');await shot('shop');
        await click(main);
      }
      if(n===11){
        await page.setViewportSize({width:390,height:844});await advance(.05);await shot('phone');
        await page.setViewportSize({width:1120,height:690});
      }
      if(n===8||n===31){
        for(const k of n===8?'asd':'dsaw')await page.keyboard.press(k);
      }else if([13,33].includes(n)){
        await click('.road-actions button:first-child');
      }else if([5,25,19].includes(n)){
        await click('.road-actions button:last-child');
      }else{
        await click(main);
        if(await page.evaluate(()=>document.body.dataset.journey==='combat')){
          await advance(.2);
          const fighting=await view();
          const duel=await combat();
          assert.equal(duel.player[2]-duel.enemy[2],27,'combat gap at stage '+n);
          assert.ok(!fighting.visible&&fighting.hands);
          if([3,20,40].includes(n))await shot('combat'+n);
          if(n===3){
            await page.evaluate(()=>window.__AN_HOA__.setAIEnabled(false));
            await page.keyboard.press('q');await advance(.2);await page.keyboard.press('w');await advance(.2);
            assert.equal(await page.evaluate(()=>window.__AN_HOA__.state().practiceOverhead.preview?.spellId),'fire-volley');
            await page.keyboard.press('Space');
            await advance(2.5);
            const r=await page.evaluate(()=>window.__AN_HOA__.state());
            console.log('First cast',r.casts,r.enemyHealth,r.enemyMaxHealth);
            assert.equal(r.casts,1);assert.ok(r.enemyHealth<r.enemyMaxHealth);
            await page.evaluate(()=>window.__AN_HOA__.setAIEnabled(true));
          }
          if(n===3){
            const first=await combat();

            const current=()=>page.evaluate(()=>window.__AN_HOA__.state());
            assert.equal(await page.locator('#combatSettingsDialog,#combatSettingsButton,#pauseCombatSettingsButton,#loadoutCombatSettingsButton').count(),0);
            const initial=await current();
            assert.equal(initial.cameraView,'first-person');
            assert.equal(initial.combatControls.aimAssist,false);
            assert.equal(initial.practiceOverhead.visible,false);
            await advance(.7);
            const after=await combat();
            assert.deepEqual(after.player,first.player);
            assert.equal(after.enemy[2],first.enemy[2]);
            assert.notEqual(after.enemy[0],first.enemy[0]);
            assert.ok(Math.abs(after.enemy[0]-first.enemy[0])<=1.5*.7+1e-6);
            assert.equal((await current()).yaw,initial.yaw);
            await page.mouse.click(560,345,{button:'right'});await advance(.09);
            assert.deepEqual((await combat()).player,first.player);
            assert.ok((await current()).dashBoost.aura.visible);
            await advance(.16);
            const dash=await combat();assert.ok(Math.abs(dash.player[0]-first.player[0]-5.5)<1e-6);
            assert.equal((await current()).dashBoost.uses,1);
            await page.mouse.click(560,345,{button:'left'});await advance(.36);
            assert.deepEqual((await combat()).player,dash.player);
            await page.mouse.down({button:'left'});await advance(.85);await page.mouse.up({button:'left'});
            const left=await combat();assert.ok(Math.abs(dash.player[0]-left.player[0]-5.5)<1e-6);
            assert.equal((await current()).dashBoost.uses,2);
            for(const sample of [dash,left]){
              assert.equal(sample.player[2],first.player[2]);assert.equal(sample.enemy[2],first.enemy[2]);
            }
            console.log('PASS quarter-width mouse dash and slow enemy movement',first,after,dash,left);
          }
          if(n===6){
            await page.evaluate(()=>window.__AN_HOA__.setHealth('player',140));
            await page.keyboard.press('t');await advance(.15);
            assert.ok(await page.evaluate(()=>window.__AN_HOA__.state().health>140));
          }
          if(n===3)await page.evaluate(()=>{
            __AN_HOA__.setAIEnabled(false);
            __AN_HOA__.combatTest.position('primary',[8,0,-20]);
          });
          const before=(await state()).gold;
          for(let i=0;i<3;i++){
            await page.evaluate(()=>window.__AN_HOA__.setHealth('enemy',0));await advance(.2);
            if((await state()).road.drop)break;
            await advance(5);
          }
          const pending=await state(),drop=pending.road.drop;
          assert.ok(drop&&drop.n===n);
          assert.equal(pending.gold,before);
          assert.ok((await view()).visible);
          assert.ok(!await page.locator('#winScreen').isVisible());
          if(n===3){
            assert.equal(drop.x,8);
            await advance(1);await shot('loot3');
            await click('.road-tools button:last-child');
            await advance(8);assert.deepEqual((await state()).road.drop,drop);
            await click('.road-actions .main');
            await page.reload();await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
            await click('#continueJourney');
            assert.deepEqual((await state()).road.drop,drop);
          }
          const travel=Math.hypot(drop.x-drop.startX,drop.z-drop.startZ)/6;
          await advance(Math.max(0,travel-.4));
          if([3,10,40].includes(n))await shot('near-loot'+n);
          assert.equal((await state()).gold,before);
          await advance(1.5);
          const afterLoot=await state();
          assert.ok(!afterLoot.road.drop);
          assert.equal(afterLoot.gold,before+drop.items.filter(i=>['coins','jade'].includes(i.kind)).reduce((sum,i)=>sum+i.count,0));
          assert.ok(Math.abs((await view()).position[0]-drop.x)<.01);
          if(n===3)await shot('collected3');
        }
      }
      assert.ok((await state()).road.cleared.includes(n),'not complete '+n);
      if((await state()).road.n===n)await click(main);
      if(n===10){
        await page.reload();await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
        await click('#continueJourney');
      }
      assert.deepEqual(errors,[]);
    }
    assert.equal((await state()).road.n,41);await advance(.1);await shot('fire');
    await click('.road-tools button:last-child');await click('.road-actions button:last-child');
    await click('#newJourney');await click('#confirmNewJourney');
    for(let n=1;n<=3;n++){
      await advance(6.1);await click(main);
      if(n===2)await click(main);
    }
    await page.evaluate(()=>window.__AN_HOA__.setHealth('player',0));await advance(.2);
    await click('#nextButton');
    const revived=await state();
    assert.equal(revived.road.n,1);assert.equal(revived.healthFraction,1);assert.deepEqual(errors,[]);
    console.log('First 40 stages, restart and respawn completed');
  }catch(e){await shot('error');throw e;}
  finally{server.kill();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
