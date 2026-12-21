const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
 const {practiceRoad}=await import('../src/road-progress.js');
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:480},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)});
  const stage=practiceRoad('Test',130,['wind-reflect','wind-barrier']);
  const index=require('../src/guardian-arsenal.json').wind.skills.findIndex(s=>s.type==='eagle-fan');
  for(const guard of ['wind-reflect',null,'wind-barrier']){
   await page.goto(pathToFileURL('android-apk/www/index.html').href+'?test=1&adventure=1');
   await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
   await page.evaluate(save=>{const g=__AN_HOA__;g.explore.launchRoad(save);g.advance(6.3);},stage);
   await page.locator('.road-actions .main').tap();
   const data=await page.evaluate(({guard,index})=>{
    const g=__AN_HOA__;
    g.advance(.2);g.setAIEnabled(false);
    g.combatTest.position('player',[0,1.72,-9]);
    if(guard)g.combatTest.launch(guard);
    g.advance(2.1);g.setAIEnabled(true);
    const before=g.state();
    if(!g.guardianArt(index))throw Error('cast failed');
    g.advance(1.45);
    const after=g.state();
    return {loss:before.health-after.health,travel:Math.hypot(...after.position.map((v,i)=>v-before.position[i])),reflected:after.windArt.reflections,bossLoss:before.enemyHealth-after.enemyHealth};
   },{guard,index});
   console.log(guard,data);
   assert.equal(errors.length,0);
   if(guard==='wind-reflect'){
    assert.equal(data.loss,0);assert.equal(data.reflected,1);assert.ok(data.bossLoss>0);
   }else assert.ok(data.loss>0);
   assert.ok(guard?data.travel<.1:data.travel>2);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
