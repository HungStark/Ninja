const assert=require('node:assert/strict');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
(async()=>{
 const {newRoad,resolveStage,collectDrop,nextStage}=await import('../src/road-progress.js');
 const save=newRoad('Hùng');
 while(save.road.n<52){resolveStage(save,0,()=>.1);collectDrop(save);nextStage(save);}
 const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1366,height:768}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 for(const mode of ['adventure=1','mode=duel']){
 await p.goto(pathToFileURL('index.html').href+'?test=1&'+mode);
 await p.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
 if(mode==='adventure=1'){
 await p.evaluate(save=>{__AN_HOA__.explore.launchRoad(save);__AN_HOA__.advance(6.1);},save);
 await p.locator('.road-actions .main').click();
 }else await p.evaluate(()=>{document.getElementById('startButton').click();document.getElementById('practiceOpponentConfirm').click();});
 const advance=t=>p.evaluate(t=>__AN_HOA__.advance(t),t);
 const guide=p.locator('#guide');
 const verify=async (visible,expanded=true)=>{
   assert.equal(await guide.isVisible(),visible,mode+' guide visibility');
   assert.equal(await guide.evaluate(g=>g.classList.contains('is-expanded')),expanded);
   assert.ok(await guide.locator('.spell').count());
   if(visible)assert.ok(await guide.evaluate(g=>{
     const b=g.querySelector('#guideToggle').getBoundingClientRect();
     return g.contains(document.elementFromPoint(b.left+12,b.top+12));
   }),mode+' guide not clickable');
 };
 await p.evaluate(()=>{__AN_HOA__.setAIEnabled(false);__AN_HOA__.advance(1.93)});
 await verify(true,false);
 await p.keyboard.press('h');await p.waitForTimeout(275);
 for(let i=0;i<3;i++){await advance(.017);await verify(true);}
 for(const id of ['ice-reflect','fire-meteor']){
   assert.ok(await p.evaluate(id=>__AN_HOA__.combatTest.previewUltimate(id),id));
   await advance(.45);await verify(false);
   if(id==='ice-reflect')await advance(1.89);
   else await p.locator('#ultimateHud button').click();
   await verify(true);
   await advance(.017);await verify(true);
 }
 await p.screenshot({path:'test-results/ultimate/'+mode+'-pc.png'});
 await p.evaluate(()=>__AN_HOA__.combatTest.launch('lightning-volley'));
 await advance(.65);await verify(false);
 await advance(2.25);await verify(true);
 await guide.locator('#guideToggle').click();await verify(true,false);
 assert.deepEqual(errors,[]);
 console.log(mode,'PASS desktop scroll across frames, full and skipped cinematics, transformation and toggle');
 }
 }finally{await b.close()}
})().catch(error=>{console.error(error);process.exitCode=1;});
