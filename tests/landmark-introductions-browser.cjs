const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');

(async()=>{
  const {newJourney}=await import('../src/adventure-data.js');
  const {REGIONS}=await import('../src/adventure-world.js');
  const {createAdventureScene}=await import('../src/adventure-scene.js');
  global.innerWidth=1280;global.innerHeight=800;
  const native=createAdventureScene(),zone=REGIONS.nameless.zones.find(z=>z.id==='old-bridge');
  const fresh=(id,position)=>Object.assign(newJourney(),{village:id,position});
  native.load('nameless',fresh('nameless',[0,7]));let edge;
  for(let k=0;k<64&&!edge;k++){
    const angle=k*Math.PI/32,point=offset=>[zone.x+Math.cos(angle)*(zone.radius+offset),zone.z+Math.sin(angle)*(zone.radius+offset)];
    const outside=point(.8),inside=point(-.8);
    if(Array.from({length:17},(_,i)=>point(.8-i*.1)).some(p=>native.blocked(...p)))continue;
    if(native.interactives.some(i=>i.kind!=='landmark'&&Math.hypot(i.x-inside[0],i.z-inside[1])<4))continue;
    edge={outside,inside};
  }
  assert.ok(edge,'there is a clear path across the territory boundary');
  const server=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:'4358'},windowsHide:true,stdio:['ignore','pipe','pipe']});
  let browser;
  try{
    await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',code=>reject(Error('server exited '+code)));});
    browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
    page.setDefaultTimeout(90000);
    page.on('pageerror',e=>errors.push(e.stack));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.route('**/favicon.ico',route=>route.fulfill({status:204,body:''}));
    await page.addInitScript(()=>{
      const fixture=sessionStorage.getItem('landmark-fixture');
      if(fixture){localStorage.setItem('anhoa-adventure-v1',fixture);sessionStorage.removeItem('landmark-fixture');}
    });
    await page.goto('http://127.0.0.1:4358/?test=1&adventure=1');
    const ready=()=>page.waitForFunction(()=>document.body.dataset.ready==='true');await ready();
    const state=()=>page.evaluate(()=>__AN_HOA__.adventure());
    const advance=t=>page.evaluate(t=>__AN_HOA__.advance(t),t);
    const noNotice=async page=>assert.equal(await page.locator('#landmarkIntro,.landmark-intro').count(),0);
    const fixture=async save=>{
      await page.evaluate(s=>sessionStorage.setItem('landmark-fixture',JSON.stringify(s)),save);
      await page.reload();await ready();await page.locator('#continueJourney').click({noWaitAfter:true});
      await page.waitForFunction(()=>__AN_HOA__.adventure().phase==='explore'&&!__AN_HOA__.adventure().loading);
      await page.evaluate(()=>__AN_HOA__.explore.setRandom(false));await advance(.01);
      assert.equal((await state()).save.village,save.village);
      assert.ok(Math.hypot((await state()).position[0]-save.position[0],(await state()).position[1]-save.position[1])<.1,'fixture stands at its intended position');
    };
    const move=point=>page.evaluate(point=>__AN_HOA__.explore.moveTo(point),point);

    await fixture(fresh('nameless',edge.outside));await noNotice(page);
    assert.ok(!(await state()).save.discoveries.includes('nameless:'+zone.id));
    assert.equal(await move(edge.inside),true);
    await advance(.86);await noNotice(page);
    const result=await state();
    assert.equal(result.phase,'explore');
    assert.ok(result.save.discoveries.includes('nameless:'+zone.id),JSON.stringify({position:result.position,surface:result.surface,battle:result.fieldBattle,path:result.path,discoveries:result.save.discoveries}));
    assert.ok(await page.evaluate(id=>JSON.parse(localStorage.getItem('anhoa-adventure-v1')).discoveries.includes(id),'nameless:'+zone.id));
    await page.keyboard.press('i');
    assert.ok(await page.locator('[data-zone="'+zone.id+'"]').evaluate(el=>el.classList.contains('found')));
    await page.keyboard.press('i');
    await advance(.15);await noNotice(page);
    assert.deepEqual(errors,[]);
    console.log('PASS: entering a landmark records it in the saved journal without displaying a notice.');
  }finally{await browser?.close();server.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
