const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
 const {practiceRoad}=await import('../src/road-progress.js');
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:640,height:320},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message);});
  const save=practiceRoad('Test',250,['lightning-volley','light-orb']);
  await page.goto(pathToFileURL('android-apk/www/index.html').href+'?test=1&adventure=1');
  await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
  await page.evaluate(save=>{const g=__AN_HOA__;g.explore.launchRoad(save);g.advance(6.3);},save);
  await page.locator('.road-actions .main').tap();
  await page.evaluate(()=>{const g=__AN_HOA__;g.advance(.2);g.setAIEnabled(false);});
  function checkFrames(frames,label){
    const changes=frames.slice(1).map(({q},i)=>2*Math.acos(Math.min(1,Math.abs(q.reduce((s,v,k)=>s+v*frames[i].q[k],0))))*180/Math.PI);
    const peak=Math.max(...changes);
    console.log(label,'maximum degrees/frame',peak.toFixed(2));
    assert.ok(peak<10,label+' sudden rotation '+peak);
  }
  for(const view of ['first-person','third-person']){
   for(const caster of ['enemy','player']){
    const result=await page.evaluate(({view,caster})=>{
      const g=__AN_HOA__,select=document.querySelector('#combatView');
      select.value=view;select.dispatchEvent(new Event('change'));
      g.combatTest.position('primary',[0,1.72,-7]);g.combatTest.position('player',[0,1.72,2]);g.advance(.8);
      g.combatTest.launch('lightning-volley',caster);
      if(caster==='player')window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowUp',key:'ArrowUp',bubbles:true}));
      const sample=()=>{const s=g.state();return {q:s.viewRotation,yaw:s.yaw,z:s.playerPosition[2]-s.enemyPosition[2],view:s.cameraView,bird:g.combatTest.revisedSpells().active.some(a=>a.id==='lightning-volley')};};
      g.advance(.65);
      const frames=[sample()];
      for(let i=0;i<157;i++){
       g.advance(1/60,false);
       frames.push(sample());

      }
      if(caster==='player')window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowUp',key:'ArrowUp',bubbles:true}));
      return frames;
    },{view,caster});
    checkFrames(result,view+' '+caster);
    assert.ok(result[0].z>0&&result.at(-1).z<0);
    assert.ok(result[0].bird&&!result.at(-1).bird);
    assert.equal(result.at(-1).view,view);
    assert.ok(Math.abs(result.at(-1).yaw)>3);
    if(caster==='player')assert.ok(result.every(s=>!s.bird||Math.abs(s.yaw)<.001));
   }
  }
  const rush=await page.evaluate(()=>{
    const g=__AN_HOA__;
    g.combatTest.position('primary',[0,1.72,-12]);g.combatTest.position('player',[0,1.72,3]);
    g.setHealth('enemy',0);g.advance(3.3);g.setAIEnabled(true);
    if(!g.guardianArt(7))throw Error('Could not start guardian attack');
    const frames=[];
    for(let i=0;i<90;i++){
      g.advance(1/60,false);
      const s=g.state(),p=s.playerPosition,b=s.enemyRenderPosition;
      frames.push({q:s.viewRotation,gap:Math.hypot(p[0]-b[0],p[2]-b[2]),type:s.guardianPhases.action?.type});
    }
    return frames;
  });
  checkFrames(rush,'Kim Ung');
  assert.ok(rush.some(f=>f.type==='gold-pierce'));
  const gap=Math.min(...rush.map(f=>f.gap));
  console.log('Kim Ung minimum distance',gap);
  assert.ok(Math.abs(gap-3)<.1);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
