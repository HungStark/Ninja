const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const {chromium}=require('playwright');

(async()=>{
  const {newJourney}=await import('../src/adventure-data.js');
  const {promiseMother,chooseStarter}=await import('../src/journey-story.js');
  const save=newJourney();promiseMother(save);chooseStarter(save,'fire-volley');
  Object.assign(save.story,{stage:'infiltrate',guardianRestored:true});save.bosses.nameless=true;
  save.position=[24,8];
  const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1120,height:710}}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(save=>localStorage.setItem('anhoa-adventure-v1',JSON.stringify(save)),save);
    await page.goto(pathToFileURL(path.resolve('index.html')).href+'?test=1&adventure=1');
    await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:80000});
    await page.locator('#continueJourney').click({noWaitAfter:true,timeout:80000});
    await page.waitForFunction(()=>{const s=__AN_HOA__.adventure();return s.phase==='explore'&&!s.loading;},null,{timeout:80000});
    const state=()=>page.evaluate(()=>{const {position,camera,physics,presentation,shops}=__AN_HOA__.adventure();return {position,camera,physics,architecture:presentation.architecture,shop:shops[0]};});
    const advance=seconds=>page.evaluate(t=>__AN_HOA__.advance(t),seconds);
    const opening=await state();
    assert.ok(Math.abs(opening.camera.pitch-57*Math.PI/180)<1e-8);
    await page.mouse.move(610,365);await page.mouse.down();await page.mouse.move(675,398);await page.mouse.up();await advance(.2);
    const turned=await state();assert.ok(Math.abs(turned.camera.yaw-opening.camera.yaw)>.2);assert.equal(turned.camera.pitch,opening.camera.pitch);
    assert.match(await page.locator('.journey-controls').innerText(),/Chém/);
    assert.doesNotMatch(await page.locator('.journey-controls').innerText(),/Nhảy/);
    await page.keyboard.press('Shift');await advance(.12);
    assert.equal((await state()).physics.grounded,true,'Shift no longer makes the hero jump');
    const {area}=opening.shop,target=[(area.x1+area.x2)/2,area.z1-3];
    assert.equal(await page.evaluate(p=>__AN_HOA__.explore.moveTo(p),target),true);
    await advance(1.8);
    const inside=await state();assert.ok(Math.hypot(inside.position[0]-target[0],inside.position[1]-target[1])<.2,JSON.stringify(inside));
    assert.ok(inside.architecture.hidden.includes('village-shop'));
    assert.equal(inside.physics.grounded,true);
    await page.keyboard.press('n');
    assert.equal(await page.locator('#villageMapPhoto').isVisible(),true,'the overhead village photo still opens');
    assert.ok((await state()).architecture.hidden.includes('village-shop'),'taking a photo restores the live cutaway');
    assert.deepEqual(errors,[]);
    console.log('PASS field camera orbit, removed Shift jump, route to open market, and village photo.');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
