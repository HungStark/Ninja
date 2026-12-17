const {chromium}=require('playwright'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),fs=require('node:fs');
(async()=>{
  const out='test-results/spell-effects';fs.mkdirSync(out,{recursive:true});
  const server=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:'4397'},windowsHide:true});
  let browser;
  try{
    await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',reject);});
    browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:960,height:600}}),errors=[];
    page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message);});
    await page.goto('http://127.0.0.1:4397/?test=1&mode=duel');
    await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
    {
      await page.evaluate(()=>{
        document.getElementById('clearLoadout').click();
        for(const id of ['fire-volley','wind-orb'])document.querySelector('[data-equip="'+id+'"]').click();
      });
      await page.locator('#startButton').click();await page.locator('#practiceOpponentConfirm').click();
    }
    await page.evaluate(()=>__AN_HOA__.setAIEnabled(false));
    page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text());});
    const ids=await page.evaluate(()=>SealGameCore.spells.map(s=>s.id));
    assert.equal(ids.length,45);
    const missed=[];
    for(const id of ids){
      const check=await page.evaluate(id=>{
        const a=__AN_HOA__,t=a.combatTest;
        t.resetArts();t.position('player',[0,0,7]);t.position('primary',[0,0,-20]);
        a.setHealth('enemy',300);t.prepare(id,'player');
        const cast=t.launch(id)!==false;
        a.advance(.124);
        const start=t.techniques();
        a.advance(id==='water-tsunami'?1.4:id==='wood-volley'?.61:.316);
        return {cast,start,flight:t.techniques()};
      },id).catch(e=>{throw new Error(id+' '+e.stack)});
      if(!check.start.includes(id))missed.push(id);
      assert.ok(check.cast,id);
      if(['fire-lance','water-lance','lightning-volley','water-tsunami','wood-volley','ice-barrier'].includes(id))assert.ok(check.flight.includes(id),id+' follow-through');
      if(['lightning-volley','water-lance','fire-lance','wood-reflect','wind-volley','ice-reflect','water-tsunami','wood-volley'].includes(id))
        await page.screenshot({path:out+'/'+id+'.png'});
    }
    assert.deepEqual(missed,[]);assert.deepEqual(errors,[]);
    console.log('PASS 45 seal effects in practice.');
  }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});