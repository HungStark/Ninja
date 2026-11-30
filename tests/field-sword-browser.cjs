const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

(async()=>{
  const {newJourney}=await import('../src/adventure-data.js');
  const {promiseMother,chooseStarter}=await import('../src/journey-story.js');
  const save=newJourney();
  promiseMother(save);chooseStarter(save,'fire-volley');
  Object.assign(save.story,{stage:'infiltrate',guardianRestored:true});
  save.bosses.nameless=true;save.position=[39,-30];save.equipment.ammo.iron=0;
  const browser=await chromium.launch({
    executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  });
  try{
    const page=await browser.newPage({viewport:{width:1200,height:750}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(save=>localStorage.setItem('anhoa-adventure-v1',JSON.stringify(save)),save);
    await page.goto(pathToFileURL(path.resolve('index.html')).href+'?test=1&adventure=1');
    await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:80000});
    await page.locator('#continueJourney').click({noWaitAfter:true,timeout:80000});
    await page.waitForFunction(()=>__AN_HOA__.adventure().phase==='explore'&&!__AN_HOA__.adventure().loading,null,{timeout:80000});
    const read=()=>page.evaluate(()=>{
      const a=__AN_HOA__,s=a.state(),j=a.adventure();
      return {battle:j.fieldBattle,hp:s.enemyHealth,player:j.position,ammo:j.save.equipment.ammo.iron,throws:s.shurikenThrows,
        point:a.screenPoint(s.enemyPosition),sword:a.combatTest.fieldSword()};
    });
    const advance=seconds=>page.evaluate(seconds=>__AN_HOA__.advance(seconds),seconds);
    await page.evaluate(()=>__AN_HOA__.audio.configure({muted:true,readDialogue:false}));
    await advance(1.5);assert.equal((await read()).battle,true);
    await page.evaluate(()=>{
      __AN_HOA__.setAIEnabled(false);__AN_HOA__.explore.setRandom(false);__AN_HOA__.setHealth('enemy',520);
      __AN_HOA__.combatTest.position('primary',[43,0,-30]);
    });
    await advance(.02);
    let status=await read();
    const start=status.player,initial=status.hp;
    await page.mouse.click(status.point.x,status.point.y);
    await advance(.15);
    assert.equal((await read()).sword.active,null,'a left click does not attack');
    assert.equal((await read()).hp,initial);
    await page.mouse.click(status.point.x,status.point.y,{button:'right'});
    await advance(.23);
    status=await read();
    assert.ok(status.player[0]>start[0]+.8,'right-clicking an enemy closes to sword range');
    assert.equal(status.sword.active?.index,0,JSON.stringify(status));
    assert.equal(status.sword.visible,true,'the sword is visible in the hero hand');
    assert.equal(status.hp,initial,'damage waits until the sword reaches contact');
    await advance(.16);
    const first=await read();
    assert.ok(first.hp<initial);
    await page.mouse.click(first.point.x,first.point.y,{button:'right'});
    await advance(.26);
    const second=await read();
    assert.equal(second.sword.active?.index,1);
    await advance(.16);
    assert.ok((await read()).hp<first.hp);
    await page.mouse.click(second.point.x,second.point.y,{button:'right'});
    await advance(.18);
    const third=await read();
    assert.equal(third.sword.active?.index,2);
    await advance(.23);
    status=await read();
    assert.ok(status.hp<third.hp);
    assert.equal(status.ammo,0);
    assert.equal(status.throws,0);
    await advance(1.4);
    await page.mouse.click(status.point.x,status.point.y,{button:'right'});
    await advance(.06);
    assert.equal((await read()).sword.active?.index,0,'waiting restarts the combo');
    const ground=await page.evaluate(()=>__AN_HOA__.explore.project(39,-30));
    await page.mouse.click(ground.left,ground.top,{button:'right'});
    await advance(.4);
    const moved=await read();
    assert.equal(moved.sword.active,null);
    assert.ok(Math.abs(moved.player[0]-39)<.18,'right-clicking the ground moves without attacking');
    assert.deepEqual(errors,[]);
    console.log('PASS desktop right-click sword approach, contact timing, visible blade, three-hit combo, combo timeout and zero ammunition use.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
