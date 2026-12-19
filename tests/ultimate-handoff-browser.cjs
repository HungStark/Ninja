const assert=require('node:assert/strict'),fs=require('node:fs/promises'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const sets=[['water-tsunami','lightning-thunder','wind-reflect','earth-reflect','wood-reflect'],['ice-reflect','light-volley','dark-domain','fire-meteor']];
(async()=>{
 const out='test-results/ultimate';
 await fs.mkdir(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:856,height:482}}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
 page.on('console',m=>{if(m.type()==='error'&&/shader|WebGL/.test(m.text()))errors.push(m.text());});
 const advance=t=>page.evaluate(t=>__AN_HOA__.advance(t),t);
 const state=()=>page.evaluate(()=>__AN_HOA__.state());
 try{
 for(const ids of sets){
   await page.goto(pathToFileURL('index.html').href+'?test=1&mode=duel');
   await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
   await page.evaluate(ids=>{
     document.querySelector('#clearLoadout').click();
     for(const id of ids)document.querySelector('[data-equip="'+id+'"]').click();
     document.querySelector('#startButton').click();document.querySelector('#practiceOpponentConfirm').click();
     __AN_HOA__.setAIEnabled(false);__AN_HOA__.setHealth('enemy',10000);__AN_HOA__.advance(.32);
   },ids);
   for(const id of ids){
     if(id!==ids[0])await page.evaluate(()=>{const g=__AN_HOA__;g.combatTest.resetArts();g.advance(13);});
     const spell=await page.evaluate(id=>SealGameCore.spells.find(s=>s.id===id),id);
     for(const key of spell.sequence)await page.keyboard.press(key);
     await page.keyboard.press('Space');
     const before=await state(),d=before.ultimate.duration;
     assert.equal(before.ultimate.style,spell.style,id+' '+JSON.stringify([before.chakra,before.sequence,before.ultimate]));
     assert.equal(before.chakra,100-spell.cost);
     for(const [k,t] of [0.09,.35,.25,.20].entries()){
       await advance(t*d);
       await page.screenshot({path:out+'/'+id+'-'+k+'.png'});
     }
     const mid=await state();
     assert.deepEqual(mid.cooldowns,before.cooldowns);
     assert.equal(mid.enemyHealth,before.enemyHealth);
     await advance(.11*d+.04);
     const after=await state();
     assert.equal(after.ultimate.active,false);
     assert.equal(await page.locator('#guide').isVisible(),true);
     await page.screenshot({path:out+'/'+id+'-live.png'});
     await advance(1.12);
     console.log(id,'released',before.enemyHealth-(await state()).enemyHealth);
     assert.deepEqual(errors,[]);
   }
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
