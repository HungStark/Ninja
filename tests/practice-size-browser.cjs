const assert=require('node:assert/strict'),fs=require('node:fs/promises'),{spawn}=require('node:child_process'),{chromium}=require('playwright');
(async()=>{
  const out='test-results/practice-size';await fs.mkdir(out,{recursive:true});
  const server=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:'4362'},windowsHide:true,stdio:['ignore','pipe','pipe']});let browser,page;
  try{
    await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);});
    browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    page=await browser.newPage({viewport:{width:1440,height:960}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const state=()=>page.evaluate(()=>__AN_HOA__.state()),advance=t=>page.evaluate(t=>__AN_HOA__.advance(t),t);
    await page.goto('http://127.0.0.1:4362/index.html?test=1&mode=duel');await page.waitForFunction(()=>document.body.dataset.ready==='true');
    await page.locator('#clearLoadout').click();await page.locator('[data-equip=wind-orb]').click();
    await page.locator('#startButton').click();await page.locator('#practiceOpponentConfirm').click();
    await page.evaluate(()=>__AN_HOA__.setAIEnabled(false));
    for(const view of ['first-person','third-person','first-person']){
      await page.evaluate(view=>{
        const select=document.getElementById('combatView');
        select.value=view;select.dispatchEvent(new Event('change'));
      },view);
      await advance(.1);
      const s=await state();
      assert.deepEqual(s.combatSize,{scale:1,hitRadius:.54,playerScale:[1,1,1],enemyScale:[1,1,1]});
      assert.equal(s.playerAvatar.visible,view==='third-person');
      assert.equal(s.handsVisible,view==='first-person');
      await page.screenshot({path:out+'/'+view+'.png'});
    }
    assert.deepEqual(errors,[]);console.log('PASS practice camera switches preserve character sizes and collision radii.');
  }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
