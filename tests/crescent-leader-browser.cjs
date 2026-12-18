const {chromium}=require('playwright'),{spawn}=require('node:child_process'),assert=require('node:assert/strict');
(async()=>{
 const {newRoad,nextStage,resolveStage,collectDrop}=await import('../src/road-progress.js');
 const server=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:'4393'},windowsHide:true});
 let browser;
 try{
  await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',reject)});
  browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const errors=[],page=await browser.newPage({viewport:{width:960,height:540}});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.url())});
  page.on('console',m=>{if(m.text().includes('Could not load'))errors.push(m.text())});
  const save=newRoad('Ninja');
  for(const [stage,element] of [[250,'light'],[260,'wood'],[270,'ice'],[280,'dark']]){
    const model=stage===280?'crescent-leader':'crescent-deputy-'+element;
    while(save.road.n<stage){resolveStage(save,0,()=>.1);collectDrop(save);nextStage(save);}
    await page.goto('http://127.0.0.1:4393/?test=1&adventure=1',{timeout:90000});
    await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
    const asset=page.waitForResponse(r=>r.url().endsWith(stage===280?'/crescent-leader.glb':'/crescent-officers.glb')&&r.ok());
    await page.evaluate(save=>{__AN_HOA__.explore.launchRoad(save);__AN_HOA__.advance(6.2)},save);
    await asset;
    await page.evaluate(()=>{document.querySelector('.road-actions .main').click();__AN_HOA__.setAIEnabled(false);__AN_HOA__.advance(.2)});
    const forms=stage===280?['human','beast','avatar']:['human','beast'];
    for(const [i,form] of forms.entries()){
      const result=await page.evaluate(()=>{
        const {guardianPhases,enemyAppearance}=__AN_HOA__.state();
        return [guardianPhases.phase,enemyAppearance.guardianForm,enemyAppearance.id,enemyAppearance.model];
      });
      console.log(result);
      assert.deepEqual(result.slice(0,3),[i+1,form,i===1?element:model]);
      if(i!==1)assert.equal(result[3],model);
      if(i!==1)await page.waitForFunction(()=>__AN_HOA__.combatTest.fieldNinjas()[0].shins.every(j=>j?.every(Number.isFinite)),null,{timeout:12000});
      await page.evaluate(()=>__AN_HOA__.advance(.12));
      if(process.env.CAPTURE)await page.screenshot({path:'.tools/'+model+'-stage-'+i+'.png'});
      if(i===0&&process.env.CAPTURE){
        await page.keyboard.down('ArrowUp');
        await page.evaluate(()=>{
          const game=__AN_HOA__;
          for(let k=0;k<42;k++){
            const {playerPosition:a,enemyPosition:b}=game.state();
            if(Math.hypot(a[0]-b[0],a[2]-b[2])<5.5)break;
            game.advance(.2);
          }
        });
        await page.keyboard.up('ArrowUp');
        await page.screenshot({path:'.tools/'+model+'-close.png'});
      }
      if(i<forms.length-1)await page.evaluate(()=>{__AN_HOA__.setHealth('enemy',0);__AN_HOA__.advance(.2);__AN_HOA__.advance(3.5);});
    }
  }
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1});
