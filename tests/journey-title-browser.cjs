const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {spawn}=require('node:child_process');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const port=4381;
  const server=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:port},windowsHide:true});
  try{
    await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',reject);});
    const page=await browser.newPage({viewport:{width:1440,height:820}});
    const errors=[];
    page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message);});
    page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,360));});
    fs.mkdirSync('test-results/road',{recursive:true});
    const ready=()=>page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
    const shot=async(name,width,height)=>{
      await page.setViewportSize({width,height});
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{window.__AN_HOA__.advance(.1);resolve();})));
      await page.screenshot({path:'test-results/road/'+name+'.png'});
      const bounds=await page.evaluate(()=>{
        const home=document.getElementById('journeyHome');
        return [home.scrollWidth-home.clientWidth,home.scrollHeight-home.clientHeight];
      });
      console.log(name,bounds);
      assert.equal(bounds[0],0);
    };
    await page.goto('http://127.0.0.1:'+port+'/?test=1&adventure=1');
    await ready();
    assert.equal(await page.locator('#continueJourney').isVisible(),false);
    await shot('title',1440,820);
    await page.fill('#heroName','Ninja');
    await page.click('#newJourney');
    await page.evaluate(()=>window.__AN_HOA__.advance(6.2));
    await page.click('.road-actions .main');
    await page.keyboard.press('Escape');await page.click('.road-actions button:last-child');
    await shot('title-save',1440,820);
    assert.match(await page.textContent('#titleStep'),/02 \/ 40/);
    assert.equal(await page.inputValue('#heroName'),'Ninja');
    await shot('title-phone',390,844);
    await shot('title-small',320,568);
    await shot('title-wide',812,375);
    await page.click('#newJourney');await page.click('#cancelNewJourney');
    await page.click('#homeAudioSettings');await page.click('#closeAudioSettings');
    await page.click('#continueJourney');
    assert.equal(await page.evaluate(()=>document.body.dataset.journey),'road');
    await page.keyboard.press('Escape');await page.click('.road-actions button:last-child');
    await Promise.all([page.waitForURL('**/index.en.html*'),page.selectOption('#gameLanguage','en')]);
    await ready();await shot('title-en',1280,720);
    assert.equal(await page.locator('#continueJourney').innerText().then(v=>v.toLowerCase()),'continue journey');
    await page.click('#duelMode');
    assert.equal(await page.evaluate(()=>document.body.dataset.journey),'duel');
    assert.deepEqual(errors,[]);
    console.log('PASS title, new, resume, audio, cancel, language and practice');
  }finally{server.kill();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
