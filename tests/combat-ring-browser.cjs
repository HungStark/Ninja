const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
  const out='test-results/combat-ring';fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
  const p=await browser.newPage({viewport:{width:1200,height:720}});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  const advance=t=>p.evaluate(t=>__AN_HOA__.advance(t),t);
  const state=()=>p.evaluate(()=>__AN_HOA__.state());
  const shot=name=>p.screenshot({path:out+'/'+name+'.png'});
  const positions=(hero,enemy)=>p.evaluate(([a,b])=>{
    __AN_HOA__.combatTest.position('player',a);__AN_HOA__.combatTest.position('primary',b);__AN_HOA__.advance(.04);
  },[hero,enemy]);
  try{
    p.setDefaultTimeout(80000);
    await p.goto(pathToFileURL(path.resolve('index.html')).href+'?test=1&mode=duel');
    await p.waitForFunction(()=>document.body.dataset.ready==='true');
    await p.click('#startButton');await p.click('#practiceOpponentConfirm');
    await p.evaluate(()=>__AN_HOA__.setAIEnabled(false));await advance(.1);
    const initial=await state();
    assert.ok(initial.handsVisible&&initial.combatControls.aimAssist);
    await p.keyboard.press('g');assert.equal((await state()).chakra,initial.chakra);
    await p.keyboard.down('ArrowUp');await p.keyboard.down('ArrowRight');await advance(.35);
    const walk=await state();
    assert.ok(walk.playerPosition[2]<initial.playerPosition[2]-1&&walk.playerPosition[0]>1);
    await p.keyboard.press('g');await p.keyboard.up('ArrowRight');await p.keyboard.up('ArrowUp');
    assert.equal((await state()).chakra,walk.chakra-5);
    await advance(.25);
    const dash=await state();
    assert.ok(Math.abs(Math.hypot(...dash.playerPosition.map((v,i)=>v-walk.playerPosition[i]))-5)<.01);
    await p.keyboard.press('Escape');await shot('settings');
    await p.selectOption('#combatView','third-person');await p.click('#resumeButton');await advance(.04);
    assert.ok((await state()).playerAvatar.visible&&!(await state()).handsVisible);await shot('third');
    await positions([0,0,-2],[0,0,-5]);
    await p.keyboard.down('ArrowUp');await advance(1);await p.keyboard.up('ArrowUp');
    assert.ok((await state()).playerPosition[2]>-4);
    await shot('close');
    await positions([2,0,-1],[-6,0,-4]);
    await p.mouse.move(33,11);await advance(.1);
    const aim=await p.evaluate(()=>__AN_HOA__.combatTest.fieldAim());
    assert.deepEqual(aim.point,(await state()).enemyPosition);
    await p.keyboard.down('ArrowDown');await advance(4);await p.keyboard.up('ArrowDown');
    const radius=([x,,z])=>Math.hypot(x,z+6.5);
    assert.ok(radius((await state()).playerPosition)>14&&radius((await state()).playerPosition)<=16);
    await positions([80,0,-42],[-30,0,19]);
    for(const pos of [(await state()).playerPosition,(await state()).enemyPosition])assert.ok(radius(pos)<=16);
    await positions([0,0,7],[0,0,-20]);
    await p.evaluate(()=>__AN_HOA__.setAIEnabled(true));await advance(2);
    assert.notEqual((await state()).enemyPosition[2],-20);
    await p.evaluate(()=>__AN_HOA__.setAIEnabled(false));
    for(const style of ['domain','woodseed','snowstorm']){
      const zone=await p.evaluate(style=>{
        const g=__AN_HOA__;g.combatTest.resetArts();
        g.launchEnemy(SealGameCore.spells.find(s=>s.style===style).id);g.advance(1.8);
        return g.combatTest.fieldZones()[0];
      },style);
      assert.ok(zone,style);assert.equal(zone.radius,16);assert.deepEqual(zone.center,[0,0,-6.5]);
      await shot(style);
    }
    assert.deepEqual(errors,[]);console.log('PASS desktop arrows, dash, camera, tracking, both bounds, AI and domains');
  }catch(e){await shot('failure');throw e;}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
