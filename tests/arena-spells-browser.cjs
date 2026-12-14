const {chromium}=require('playwright'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),fs=require('node:fs');
(async()=>{
  const out='test-results/arena-spells';fs.mkdirSync(out,{recursive:true});
  const server=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:'4387'},windowsHide:true});
  let browser;
  try{
    await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',reject);});
    browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:960,height:600}}),errors=[];
    page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message);});
    const journey=process.env.ROAD==='1';
    await page.goto('http://127.0.0.1:4387/?test=1&'+(journey?'adventure=1':'mode=duel'));
    await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
    if(journey){
      const {newRoad,nextStage,resolveStage,collectDrop}=await import('../src/road-progress.js');
      const save=newRoad('Ninja');
      while(save.road.n<3){resolveStage(save,0,()=>.1);collectDrop(save);nextStage(save);}
      await page.evaluate(save=>{
        __AN_HOA__.explore.launchRoad(save);__AN_HOA__.advance(6.2);
        document.querySelector('.road-actions .main').click();__AN_HOA__.advance(.2);
      },save);
      assert.equal(await page.evaluate(()=>document.body.dataset.journey),'combat');
    }else{
      await page.evaluate(()=>{
        document.getElementById('clearLoadout').click();
        for(const id of ['fire-volley','wind-orb'])document.querySelector('[data-equip="'+id+'"]').click();
      });
      await page.locator('#startButton').click();await page.locator('#practiceOpponentConfirm').click();
    }
    await page.evaluate(()=>__AN_HOA__.setAIEnabled(false));
    const launch=(id,x=0)=>page.evaluate(([id,x])=>{
      const a=__AN_HOA__,t=a.combatTest;t.resetArts();t.position('player',[0,0,7]);t.position('primary',[x,0,-20]);
      a.setHealth('enemy',300);if(id==='wind-lance')t.prepare(id,'player');
      t.launch(id);return a.state().enemyHealth;
    },[id,x]);
    const step=async(time,name)=>{
      const s=await page.evaluate(t=>{
        const a=__AN_HOA__;a.advance(t);const s=a.state();
        return {hp:s.enemyHealth,pos:s.playerPosition,view:s.viewPosition,hands:s.handsVisible,lock:s.enemyControlTime,projectiles:s.projectiles.map(p=>[p.style,p.size]),...a.combatTest.revisedSpells()};
      },time);
      if(name)await page.screenshot({path:out+'/'+(journey?'road-':'')+name+'.png'});
      return s;
    };
    const records={};
    for(const [id,times,x] of [
      ['fire-lance',[.62,.93,1.25]],['water-lance',[.34,.46,.55]],['water-volley',[.93,1.3]],
      ['water-volley',[1.5,1],4],['lightning-volley',[.42,.58,.5,.52]],['wind-barrier',[4.95,.3,1.5]],
      ['wind-lance',[.65,1.7]],['wind-orb',[.25,.55,.25,.55,.25,1.1]]
    ]){
      const hp=await launch(id,x),frames=[],key=id+(x||'');
      for(const [i,t] of times.entries()){
        if(id==='wind-orb'&&i%2===0)await page.keyboard.press('Space');
        frames.push(await step(t,process.env.CAPTURE?key+i:null));
      }
      console.log(key,hp,JSON.stringify(frames.map(f=>[f.hp,f.lock,f.pos.map(n=>+n.toFixed(2)),f.projectiles,f.swordCharges])));
      records[key]=frames;
    }
    const incoming=ward=>page.evaluate(ward=>{
      const a=__AN_HOA__,t=a.combatTest;t.resetArts();
      t.position('primary',[0,0,-20]);t.position('player',[0,0,7]);a.setHealth('player',300);
      if(ward)t.launch('wind-barrier');
      t.launch('lightning-lance','enemy');
      a.advance(.85);
      const sample=a.state().projectiles.find(p=>p.owner==='enemy'&&p.style==='lance');
      a.advance(1.6);
      return {distance:sample?.motionDistance,speed:sample?.actualSpeed,damage:300-a.state().health};
    },ward);
    const normal=await incoming(false),protectedHit=await incoming(true);
    console.log('Ward comparison',normal,protectedHit);
    assert.ok(normal.distance>0&&normal.speed>0&&normal.damage>0);
    assert.equal(protectedHit.speed,normal.speed);
    assert.equal(protectedHit.distance,normal.distance);
    assert.ok(Math.abs(normal.damage*.75-protectedHit.damage)<.01);
    const action=()=>page.evaluate(()=>{
      const a=__AN_HOA__,s=a.state(),t=a.combatTest;
      return {throws:s.shurikenThrows,casts:s.casts,sequence:s.sequence,charges:t.revisedSpells().swordCharges,
        label:document.querySelector('#castButton span').textContent,ammo:a.adventure().save?.equipment?.ammo?.iron,
        shots:s.projectiles.map(p=>p.style),swing:t.fieldSword().active};
    });
    await page.evaluate(()=>{__AN_HOA__.combatTest.resetArts();__AN_HOA__.setHealth('enemy',300);__AN_HOA__.advance(.1);});
    await page.keyboard.press('Backspace');
    const before=await action();assert.equal(before.label,'NÉM PHI TIÊU');
    await page.keyboard.press('Space');await step(.05);
    const empty=await action();assert.equal(empty.throws,before.throws+1);assert.ok(empty.shots.includes('shuriken'));
    await page.keyboard.press('Space');assert.equal((await action()).throws,empty.throws,'shuriken cooldown');
    await step(.5);await page.keyboard.press('q');await page.keyboard.press('Space');await step(.05);
    const partial=await action();assert.deepEqual(partial.sequence,['q']);assert.equal(partial.throws,empty.throws+1);assert.equal(partial.swing,null);
    if(journey)assert.equal(partial.ammo,before.ammo-2);
    await page.keyboard.press('w');await page.keyboard.press('Space');
    assert.equal((await action()).casts,before.casts+1,'a complete spell takes priority');
    await step(1.05); // Shared cooldown after the completed Fire cast.
    if(journey)await launch('wind-orb');
    else{
      await page.keyboard.press('r');await page.keyboard.press('a');await page.keyboard.press('Space');
      assert.equal((await action()).casts,before.casts+2);
    }
    await step(.02);
    await page.keyboard.press('q');
    for(let i=3;i>0;i--){
      assert.equal((await action()).label,'CHÉM KIẾM');
      await page.keyboard.press('Space');await step(.85);
      const slash=await action();assert.equal(slash.charges,i-1);assert.equal(slash.throws,partial.throws);
    }
    assert.equal((await action()).label,'NÉM PHI TIÊU');
    await page.keyboard.press('Space');await step(.03);
    const back=await action();assert.equal(back.throws,partial.throws+1);assert.equal(back.swing,null);
    if(journey)assert.equal(back.ammo,partial.ammo-1);
    console.log('PASS Space with empty, partial and complete seals, three wind blades and automatic shuriken return.');
    assert.deepEqual(errors,[]);
    const loss=(id,i=-1)=>300-records[id].at(i).hp;
    assert.ok(loss('fire-lance')>0);assert.ok(loss('water-lance')>0&&records['water-lance'][2].lock>0);
    assert.ok(loss('water-volley')>0&&Math.abs(loss('water-volley4')*2-loss('water-volley'))<.01);
    assert.ok(loss('lightning-volley')>0&&Math.abs(loss('lightning-volley',1)*1.5-loss('lightning-volley'))<.01);
    const flight=records['lightning-volley'];
    for(const f of flight.slice(0,3)){
      const [x,y,z]=f.view.map((n,i)=>n-f.pos[i]);
      assert.ok(y>0&&Math.abs(Math.hypot(x,z)-y)<1e-5,'camera follows 45 degrees above the bird');
      assert.equal(f.hands,false);
    }
    assert.ok(flight[0].view[2]>flight[0].pos[2]&&flight[2].view[2]<flight[2].pos[2]);
    assert.equal(flight[3].hands,true);
    assert.ok(Math.hypot(...flight[3].view.map((n,i)=>n-flight[3].pos[i]))<.1);
    for(const id of ['lightning-volley','wind-lance']){
      assert.ok(records[id][0].pos[2]<0);
      assert.deepEqual(records[id].at(-1).pos,[0,1.72,7]);
    }
    assert.ok(loss('wind-lance')>0&&loss('wind-barrier')>0);
    assert.equal(records['wind-orb'].at(-1).swordCharges,0);
    assert.deepEqual(records['wind-orb'].at(-1).pos,[0,1.72,7]);
    assert.ok(loss('wind-orb')>0);
    console.log('PASS seven arena spells at 27 m.');
  }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
