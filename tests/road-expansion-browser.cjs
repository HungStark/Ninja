const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const fs=require('node:fs');
(async()=>{
  const {newRoad,nextStage,resolveStage,collectDrop}=await import('../src/road-progress.js');
  const {STAGES}=await import('../src/road-stages.js');
  const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const port=4308,server=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:port},windowsHide:true});
  await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',reject);});
  const page=await browser.newPage({viewport:{width:980,height:592}});
  const errors=[];
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  page.on('console',m=>{if(m.type()==='error'&&m.text().includes('Shader Error'))errors.push(m.text());});
  const folder='test-results/road/';
  fs.mkdirSync(folder,{recursive:true});
  const shot=id=>page.screenshot({path:folder+id+'.png',timeout:90000});
  const s=newRoad('Ninja');
  const advance=t=>page.evaluate(t=>__AN_HOA__.advance(t),t);
  const click=selector=>page.evaluate(sel=>{
    const b=document.querySelector(sel);
    if(!b||b.disabled)throw Error('Missing '+sel+' '+document.body.dataset.journey);
    b.click();
  },selector);
  const main='.road-actions .main';
  const state=()=>page.evaluate(()=>__AN_HOA__.adventure().save);
  function clear(){
    resolveStage(s,0,()=>.1);collectDrop(s);nextStage(s);
  }
  try{
    while(s.road.n<40)clear();
    resolveStage(s,null,()=>.1);collectDrop(s);s.road.done=true;
    await page.addInitScript(data=>localStorage.setItem('cuu-an-road-v1',JSON.stringify(data)),s);
    await page.goto('http://127.0.0.1:'+port+'/?test=1&adventure=1',{timeout:90000});
    await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
    await click('#continueJourney');await click(main);
    assert.equal((await state()).road.n,41);delete s.road.done;nextStage(s);
    const aiStages=[52,72,102,132,162,192,222,252];
    let lastBattle=false;
    for(const n of [41,43,48,51,52,62,70,72,82,92,100,102,112,122,130,132,142,152,160,162,172,182,190,192,202,212,220,222,232,242,250,252,260,262,270,272,273,276,280,280]){
      while(s.road.n<n)clear();
      const st=STAGES[n-1];
      const bad=n===280&&lastBattle;
      console.log(n,st.title);
      await page.evaluate(save=>__AN_HOA__.explore.launchRoad(save),s);
      await advance(2.6);await shot('stage'+n);
      await advance(3.55);
      assert.equal((await state()).road.n,n);
      if(st.kind==='fork'){
        await shot('fork'+n);
        await page.setViewportSize({width:390,height:844});
        await advance(.05);await shot('fork-mobile'+n);
        await page.setViewportSize({width:980,height:592});
        const right=n===273;
        await click('.road-actions button:'+(right?'last':'first')+'-child');await click(main);
        await advance(2.5);
        const crest=await page.evaluate(()=>__AN_HOA__.roadView().position[0]);
        assert.ok(crest*(right?1:-1)>10);
        await advance(3.6);
        assert.equal(Math.abs(await page.evaluate(()=>__AN_HOA__.roadView().position[0])),0);
      }
      if(st.kind==='seal'){
        const keys=await page.locator('.road-card strong').innerText();
        for(const k of keys.replaceAll(' ','').toLowerCase())await page.keyboard.press(k);
        assert.ok((await state()).road.cleared.includes(n));
      }
      if(n===51){
        await click(main);assert.equal((await state()).story.companion.recruited,true);
      }
      if(st.rank==='boss'||n===260||n===270||n===172||aiStages.includes(n)){
        await click(main);await page.evaluate(()=>__AN_HOA__.setAIEnabled(false));
        await advance(.45);
        assert.equal(await page.evaluate(()=>document.body.dataset.journey),'combat');
        const gap=await page.evaluate(()=>{const s=__AN_HOA__.state();return s.playerPosition[2]-s.enemyRenderPosition[2]});
        assert.equal(gap,27);
        if(aiStages.includes(n)){
          await page.evaluate(()=>{__AN_HOA__.setHealth('player',5000);__AN_HOA__.setAIEnabled(true);});
          await advance(15);
          const casts=await page.evaluate(()=>__AN_HOA__.state().aiCasts);
          console.log('AI casts',n,casts);
          assert.ok(casts>0,'No AI casts at '+n);
          await page.evaluate(()=>__AN_HOA__.setAIEnabled(false));
        }
        if(bad){
          await page.evaluate(()=>__AN_HOA__.setHealth('player',0));await advance(.1);
          assert.ok((await state()).story.companion.sacrificed);
          assert.ok(await page.evaluate(()=>__AN_HOA__.state().health>0));
        }
        for(let phase=1;phase<=3;phase++){
          if(n===280)assert.equal(await page.evaluate(()=>__AN_HOA__.state().guardianPhases.phase),phase);
          await shot('boss'+n+'p'+phase);
          await page.evaluate(()=>__AN_HOA__.setHealth('enemy',0));await advance(.2);
          if((await state()).road.drop)break;
          await advance(5);
        }
        assert.ok((await state()).road.drop,'Missing victory '+n);
        await advance(8);
        assert.ok(!(await state()).road.drop);
        assert.ok(!await page.locator('#campaignAllyHud').isVisible());
        if(n===280){
          await click(main);await advance(6.25);await shot('return'+(bad?'Bad':'Good'));await advance(6.25);
          const end=await state();
          assert.equal(end.road.done,true);
          assert.equal(end.story.ending,bad?'bad':'true');
          await shot(bad?'endingBad':'endingGood');
          lastBattle=true;
        }
      }
      assert.deepEqual(errors,[]);
    }
    console.log('PASS stage 40 migration, regions, bosses, both endings');
  }catch(e){await shot('expansion-error');throw e;}
  finally{await browser.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1});
