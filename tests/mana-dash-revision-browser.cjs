const assert=require('node:assert/strict'),fs=require('node:fs/promises'),{spawn}=require('node:child_process'),{build}=require('esbuild'),{chromium}=require('playwright');
(async()=>{
 const out='test-results/mana-dash-revision';await fs.mkdir(out,{recursive:true});
 const bundle=await build({entryPoints:['src/main.js'],bundle:true,loader:{'.glb':'binary'},write:false,format:'iife',plugins:[{name:'test-mana',setup(b){b.onLoad({filter:/[/\\]src[/\\]main\.js$/},async({path})=>{const source=await fs.readFile(path,'utf8'),needle='window.__AN_HOA__ = { state, flightProfile';assert.ok(source.includes(needle));return {contents:source.replace(needle,'window.__AN_HOA__ = { setMana:value=>{rules.chakraRegen=0;rules.chakra=value;updateUI();},state, flightProfile'),loader:'js'};});}}]});
 const server=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:'4394'},windowsHide:true,stdio:['ignore','pipe','pipe']});let browser;
 try{
  await new Promise((r,j)=>{server.stdout.once('data',r);server.once('error',j);});browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  {
   const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:bundle.outputFiles[0].text}));
   await page.goto('http://127.0.0.1:4394/?test=1&mode=duel');await page.waitForFunction(()=>document.body.dataset.ready==='true');await page.locator('#startButton').click();await page.locator('#practiceOpponentConfirm').click();
   await page.evaluate(()=>__AN_HOA__.setAIEnabled(false));const state=()=>page.evaluate(()=>__AN_HOA__.state()),advance=t=>page.evaluate(t=>__AN_HOA__.advance(t),t),mana=n=>page.evaluate(n=>__AN_HOA__.setMana(n),n);
   const click=button=>page.mouse.click(640,400,{button});
   const origin=(await state()).position;
   await mana(5);await page.keyboard.press('q');const seals=(await state()).sequence;
   await page.keyboard.press('g');assert.equal((await state()).chakra,5);
   await click('right');await advance(.09);
   let s=await state();assert.ok(s.dashBoost.ready>0);assert.equal(s.chakra,5);assert.deepEqual(s.position,origin);
   await click('left');await advance(.01);
   s=await state();assert.equal(s.chakra,0);assert.equal(s.dashBoost.uses,1);assert.deepEqual(s.sequence,seals);
   assert.equal(s.dashBoost.cooldown,.5);assert.equal(s.position[0],origin[0]);
   await mana(20);await click('left');await advance(.5);
   s=await state();assert.equal(s.chakra,20);assert.ok(Math.abs(s.position[0]-origin[0]-8)<1e-6);assert.equal(s.position[2],origin[2]);
   await click('right');await advance(.6);s=await state();
   const edge=s.position[0];assert.ok(edge>14&&edge<16);assert.equal(s.chakra,15);
   await click('right');await advance(.6);s=await state();
   assert.equal(s.position[0],edge);assert.equal(s.chakra,15);assert.equal(s.dashBoost.uses,2);
   await mana(4.99);await click('left');await advance(.6);s=await state();
   assert.equal(s.position[0],edge);assert.equal(s.chakra,4.99);
   await mana(10);await click('left');await advance(.05);await page.keyboard.press('Escape');
   await page.keyboard.press('Enter');await advance(.4);s=await state();assert.equal(s.chakra,10);assert.equal(s.position[0],edge);
   await click('left');await advance(.05);await mana(2);await advance(.25);
   s=await state();assert.equal(s.chakra,2);assert.equal(s.position[0],edge);
   await mana(10);await click('left');await advance(.25);s=await state();
   assert.equal(s.chakra,5);assert.ok(Math.abs(s.position[0]-edge+8)<1e-6);
   await page.evaluate(()=>__AN_HOA__.setAIEnabled(true));
   const enemy=s.enemyPosition;await advance(.75);s=await state();
   assert.equal(s.enemyPosition[2],enemy[2]);assert.ok(Math.abs(s.enemyPosition[0]-enemy[0])<=1.5*.75+1e-6);
   assert.equal(s.enemyMovement.dashBoost.uses,0);
   await page.screenshot({path:out+'/first-person.png'});assert.deepEqual(errors,[]);await page.close();
  }
  console.log('PASS: 0.1 s windup, 5 mana at release, 8 m lateral training dash, cooldown, edges, interruptions and bot movement.');
 }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
