const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require('playwright');
(async()=>{
 const out='test-results/ultimate';await fs.mkdir(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader']});let page,checkpoint='load';const errors=[];
 const state=()=>page.evaluate(()=>__AN_HOA__.state()),advance=t=>page.evaluate(t=>__AN_HOA__.advance(t),t);
 try{
  for(const mobile of process.argv.includes('--web')?[false]:[false,true]){
   checkpoint=mobile?'Android mist':'web mist';page=await browser.newPage({viewport:mobile?{width:915,height:412}:{width:1280,height:800},hasTouch:mobile});page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|WebGL/.test(m.text()))errors.push(m.text());});
   await page.goto('file:///'+path.join(process.cwd(),mobile?'android-apk/www/index.html':'index.html').replaceAll('\\','/')+'?test=1&mode=duel');await page.waitForFunction(()=>document.body.dataset.ready==='true');
   await page.evaluate(()=>{document.getElementById('clearLoadout').click();for(const id of ['fire-volley','fire-meteor','ice-volley','ice-reflect'])document.querySelector('[data-equip="'+id+'"]').click();document.getElementById('startButton').click();document.getElementById('practiceOpponentConfirm').click();__AN_HOA__.setAIEnabled(false);});
   await advance(.32);
   const before=await state();
   for(const id of ['fire-meteor','water-tsunami','lightning-thunder','wind-reflect','earth-reflect','wood-reflect','ice-reflect','light-volley','dark-domain']){
    checkpoint=id;
    if(id==='fire-meteor'){
      for(const key of 'qwerdf'){await page.keyboard.press(key);await advance(.15);}
      await page.keyboard.press('Space');
    }else assert.ok(await page.evaluate(id=>__AN_HOA__.combatTest.previewUltimate(id),id),id);
    const initial=await state(),duration=initial.ultimate.duration;
    assert.ok(initial.ultimate.active,JSON.stringify([initial.ultimate,initial.sequence,initial.loadout,initial.chakra,initial.started]));
    await advance(duration*.17);
    if(id==='fire-meteor')await page.screenshot({path:out+'/portrait.png'});
    await advance(duration*.45);
    const mid=await state();
    assert.equal(mid.health,before.health);
    assert.equal(mid.chakra,initial.chakra);assert.deepEqual(mid.cooldowns,initial.cooldowns);
    if(id==='fire-meteor'){assert.equal(mid.chakra,40);assert.equal(mid.cooldowns[id],35);}
    assert.equal((await state()).ultimate.active,true);
    await page.screenshot({path:out+'/'+(mobile?'mobile-':'')+id+'.png'});
    if(id==='fire-meteor'&&mobile)await page.locator('#ultimateHud button').click();
    else await advance(duration*.41);
    assert.equal((await state()).ultimate.active,false);
    assert.equal(await page.evaluate(id=>__AN_HOA__.combatTest.previewUltimate(id),id),false);
   }
   checkpoint='dash';
   await page.evaluate(()=>{const menu=document.querySelector('#combatView');menu.value='third-person';menu.dispatchEvent(new Event('change'));});
   await advance(.3);await page.keyboard.down('ArrowLeft');await page.keyboard.press('g');await advance(.093);
   const tracing=(await state()).movementTraces;
   assert.ok(tracing.visible&&tracing.echoes>=2,JSON.stringify(tracing));
   await page.screenshot({path:out+(mobile?'/mobile-dash.png':'/dash.png')});
   await page.keyboard.up('ArrowLeft');await advance(.5);
   assert.equal((await state()).movementTraces.visible,false);
   await advance(1.5);
   const hit=await state();
   console.log('Meteor damage',before.enemyHealth-hit.enemyHealth);
   assert.ok(hit.enemyHealth<before.enemyHealth);
   for(const mode of ['off','full']){
     const active=await page.evaluate(mode=>{
       const select=document.querySelector('#ultimateMode');
       select.value=mode;select.dispatchEvent(new Event('change'));
       return __AN_HOA__.combatTest.previewUltimate('fire-meteor');
     },mode);
     assert.equal(active,mode==='full');
   }
   await page.keyboard.press('Escape');assert.equal((await state()).ultimate.active,false);
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }catch(e){console.error(checkpoint,errors);throw e;}finally{await browser.close();}
 console.log('Ultimate previews passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
