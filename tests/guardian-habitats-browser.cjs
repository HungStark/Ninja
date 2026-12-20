const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const {newRoad,resolveStage,collectDrop,nextStage}=await import('../src/road-progress.js');
 const out='test-results/habitats';
 await require('fs/promises').mkdir(out,{recursive:true});
 try{
  const mobile=process.argv.includes('--android');
  const page=await browser.newPage({viewport:{width:960,height:480},isMobile:mobile,hasTouch:mobile}),errors=[];
  page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)});
  page.on('console',m=>{if(m.type()==='error'&&/shader|WebGL/.test(m.text())){errors.push(m.text());console.log(m.text().slice(0,1000))}});
  const stages={water:40,wind:130,fire:70,earth:160,lightning:100,ice:270,wood:190,grove:260,light:250,dark:280};
  const ids=process.argv.includes('--all')?Object.keys(stages):process.argv.slice(2).filter(k=>stages[k]);
  for(const key of ids.length?ids:['water','wind']){
   const id=key==='grove'?'wood':key;
   if(!mobile&&key==='grove')continue;
   await page.goto(pathToFileURL(mobile?'android-apk/www/index.html':'index.html').href+'?test=1&'+(mobile?'adventure=1':'mode=duel'));
   await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
   if(mobile){
    const save=newRoad('Test');
    while(save.road.n<stages[key]){if(save.road.n===171){save.road.n=181;continue;}resolveStage(save,0,()=>.1);collectDrop(save);nextStage(save);}
    await page.evaluate(save=>{
     const view=document.querySelector('#combatView');
     view.value='third-person';view.dispatchEvent(new Event('change'));
     __AN_HOA__.explore.launchRoad(save);__AN_HOA__.advance(6.3);
    },save);
    await page.locator('.road-actions .main').tap();
    await page.evaluate(()=>{
     const g=__AN_HOA__;g.advance(.25);
     if(g.state().guardianPhases.phase===1){g.setHealth('enemy',0);g.advance(3.3);}
     g.combatTest.position('player',[0,1.72,-4]);g.advance(.22);
    });
   }else await page.evaluate(id=>{
    const view=document.querySelector('#combatView');
    view.value='third-person';view.dispatchEvent(new Event('change'));
    for(const s of ['#startButton','[data-practice-type=guardian]','[data-practice-guardian='+id+']','#practiceOpponentConfirm'])document.querySelector(s).click();
    const g=__AN_HOA__;
    g.advance(.45);
    g.combatTest.position('player',[0,1.72,-5]);g.advance(.24);
   },id);
   const ultimate=require('../src/guardian-arsenal.json')[id].skills.length-1;
   const breach=id==='water'?[['dive',5,.5],['surface',null,.69],['tail',null,.47],['rest',null,2.1]]:[];
   const grab=id==='wind'?[['grab',1,1.96],['fall',null,.7],['landed',null,2.1]]:[];
   for(const [name,art,time] of [['idle',null,0],...breach,...grab,['ultimate',ultimate,2.4],['impact',null,2.5],['end',null,3.8]]){
    const s=await page.evaluate(([art,time])=>{const g=__AN_HOA__;if(art!=null&&!g.guardianArt(art))throw Error('Failed to cast');for(let i=0;i<4;i++){g.setHealth('player',300);g.advance(time/4);}return g.state()},[art,time]);
    if(name==='idle'&&mobile&&id==='wood')assert.equal(s.guardianPhases.mechanics.parasite>0,key==='wood');
    console.log(key,name,s.guardianPhases.phase,s.guardianPhases.offset.y,s.graphics.drawCalls,s.guardianPhases.action?.type);
    await page.screenshot({path:out+'/'+(mobile?'road-':'')+key+'-'+name+'.png'});
    if(name==='idle'&&['water','wind'].includes(id))assert.ok(id==='water'?s.guardianPhases.offset.y<0:s.guardianPhases.offset.y>1&&s.guardianPhases.offset.y<=2);
    if(name==='grab'){
     assert.equal(s.guardianPhases.offset.y,10);
     assert.ok(s.playerPosition[1]>9);
     if(s.campaignAlly.active)assert.ok(Math.abs(s.campaignAlly.position[1])<.01);
    }
    if(name==='fall')assert.ok(s.playerPosition[1]>2&&s.playerPosition[1]<9);
    if(name==='landed')assert.ok(Math.abs(s.playerPosition[1]-1.72)<.01&&s.guardianPhases.offset.y<=2);
    if(name==='dive')assert.ok(s.guardianPhases.mechanics.submerged);
    if(name==='tail'){
     assert.equal(s.guardianPhases.action?.release?.kind,'sweep');
     assert.ok(s.guardianPhases.offset.whip>.8);
    }
    if(name==='ultimate'){
     if(id==='water')assert.ok(s.guardianPhases.offset.y>5);
     if(id==='wind')assert.ok(s.guardianPhases.offset.y>4.99&&s.guardianPhases.offset.y<=5);
     assert.equal(s.guardianPhases.action?.role,'ultimate');
    }
    assert.equal(s.ultimate.active,false);assert.equal(s.guardianPhases.phase,2);
   }
   const first=await page.evaluate(()=>{
    const view=document.querySelector('#combatView');
    view.value='first-person';view.dispatchEvent(new Event('change'));
    const g=__AN_HOA__;g.advance(.25);return g.state();
   });
   assert.equal(first.combatControls.view,'first-person');
   assert.ok(Number.isFinite(first.pitch));
   await page.screenshot({path:out+'/'+(mobile?'road-':'')+key+'-first.png'});
   if(mobile){
    const ended=await page.evaluate(()=>{const g=__AN_HOA__;g.setHealth('enemy',0);g.advance(3.4);return g.state()});
    if(id==='dark')assert.equal(ended.guardianPhases.phase,3);
    else assert.notEqual(ended.guardianPhases.phase,2);
   }
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})