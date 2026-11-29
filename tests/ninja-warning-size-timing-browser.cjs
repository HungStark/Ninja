const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const out='test-results/ninja-warning-size-timing';await fs.mkdir(out,{recursive:true});const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});let page;const errors=[];
 try{
  page=await browser.newPage({viewport:{width:1400,height:900}});page.setDefaultTimeout(90000);page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.resolve('index.html')).href+'?test=1&mode=duel');await page.waitForFunction(()=>document.body.dataset.ready==='true');await page.locator('#startButton').click();await page.locator('#practiceOpponentConfirm').click();
  await page.evaluate(()=>{__AN_HOA__.setAIEnabled(false);for(let i=0;i<3&&!/Thấp|Low/.test(__AN_HOA__.state().quality);i++)document.getElementById('qualityButton').click();__AN_HOA__.setHealth('enemy',100000);__AN_HOA__.setHealth('player',100000);__AN_HOA__.advance(.01);});
  const report=await page.evaluate(()=>{
   const api=__AN_HOA__,report=[];
   for(const spell of SealGameCore.spells){
    api.combatTest.resetArts();api.setHealth('enemy',100000);api.setHealth('player',100000);api.combatTest.position('player',[0,0,7]);api.combatTest.position('primary',[0,0,-18]);api.combatTest.prepare(spell.id,'enemy');api.combatTest.launch(spell.id,'enemy');
    const cast=()=>api.state().ninjaWarnings.find(w=>w.spellId===spell.id);
    const hidden=warning=>warning&&!warning.visible&&warning.shapes.length===0;
    if(!hidden(cast())||cast().fired)throw Error('Enemy prediction shown before cast '+spell.id);
    api.advance(.64);
    if(!hidden(cast())||cast().fired)throw Error('Enemy prediction shown or early cast '+spell.id);
    api.advance(.02);
    if(!hidden(cast())||!cast().fired)throw Error('Enemy prediction shown or spell did not cast '+spell.id);
    report.push({id:spell.id,releasedAt:cast().age,predictionVisible:cast().visible});
   }
   return report;
  });
  assert.equal(report.length,45);
  assert.deepEqual(errors,[]);
  await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2));
  console.log('PASS: all 45 enemy ninja spells release with their usual timing and without prediction guides.');
 }catch(e){await page?.screenshot({path:out+'/failure.png'}).catch(()=>{});await fs.writeFile(out+'/failure.json',JSON.stringify({error:e.message,errors,state:await page?.evaluate(()=>__AN_HOA__.state()).catch(()=>null)},null,2));throw e;}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
