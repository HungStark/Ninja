const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require('playwright');
(async()=>{
 const out='test-results/ice-mist';await fs.mkdir(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader']});let page,checkpoint='load';const errors=[];
 const state=()=>page.evaluate(()=>__AN_HOA__.state()),advance=t=>page.evaluate(t=>__AN_HOA__.advance(t),t);
 try{
  for(const mobile of process.argv.includes('--web')?[false]:[false,true]){
   checkpoint=mobile?'Android mist':'web mist';page=await browser.newPage({viewport:mobile?{width:915,height:412}:{width:1280,height:800},hasTouch:mobile});page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|WebGL/.test(m.text()))errors.push(m.text());});
   await page.goto('file:///'+path.join(process.cwd(),mobile?'android-apk/www/index.html':'index.html').replaceAll('\\','/')+'?test=1&mode=duel');await page.waitForFunction(()=>document.body.dataset.ready==='true');
   await page.evaluate(()=>{document.getElementById('clearLoadout').click();for(const id of ['fire-volley','fire-lance','ice-volley','ice-reflect'])document.querySelector('[data-equip="'+id+'"]').click();document.getElementById('startButton').click();document.getElementById('practiceOpponentConfirm').click();__AN_HOA__.setAIEnabled(false);});
   for(const owner of ['enemy','player']){
    checkpoint=owner+' mist';
    const player=owner==='player',other=player?'enemy':'player';
    const launch=(id,who)=>page.evaluate(([id,who])=>__AN_HOA__.combatTest.launch(id,who),[id,who]);
    const pos=s=>player?s.playerPosition:s.enemyPosition,health=s=>player?s.health:s.enemyHealth;
    await page.evaluate(()=>{const t=__AN_HOA__.combatTest;t.resetArts();t.position('player',[0,1.72,4]);t.position('primary',[0,1.72,-17]);});
    await advance(.2);await launch('ice-volley',owner);await advance(player ? .45 : 1.1);
    let before=await state(),fog=before.natureArt.fogs[0];
    assert.equal(fog.owner,owner);assert.equal(fog.decoyVisible,false);assert.equal(fog.position,null);
    assert.equal(before.natureArt.hidden[owner],false);
    if(!player)assert.deepEqual(before.enemyPerceivedPosition,before.enemyPosition);
    checkpoint=owner+' first hit';
    await launch('light-orb',other);await advance(player ? .79 : .14);
    const hit=await state();fog=hit.natureArt.fogs[0];
    assert.equal(fog.substitutions,1);assert.ok(fog.decoyVisible);assert.ok(fog.decoyDamage>0);
    assert.equal(health(hit),health(before));assert.ok(Math.hypot(fog.position[0]-pos(before)[0],fog.position[2]-pos(before)[2])<.01);
    const [x,,z]=pos(hit);
    assert.ok(Math.hypot(x-fog.position[0],z-fog.position[2])>.9);
    assert.ok(x>=fog.field.minX&&x<=fog.field.maxX&&z>=fog.field.minZ&&z<=fog.field.maxZ);
    const timer=player?hit.invulnerableTime:hit.enemyInvulnerableTime;
    assert.ok(timer>0&&timer<=.25);
    await page.screenshot({path:out+'/'+(mobile?'android':'web')+'-'+owner+'-substitute.png'});
    await advance(.3);assert.equal((await state()).natureArt.fogs[0].decoyVisible,false);
    await advance(6);assert.equal((await state()).natureArt.fogs.length,0);
   }
   assert.deepEqual(errors,[]);await page.close();
  }
  console.log('PASS: mist waits for a hit, protects HP, moves the caster inside the mist and expires on both sides.');
 }catch(e){await page?.screenshot({path:out+'/failure.png'}).catch(()=>{});await fs.writeFile(out+'/failure.json',JSON.stringify({checkpoint,message:e.message,errors,state:await state().catch(()=>null)},null,2));throw e;}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
