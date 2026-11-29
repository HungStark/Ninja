const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

(async () => {
  const {newJourney} = await import('../src/adventure-data.js');
  const {promiseMother,chooseStarter} = await import('../src/journey-story.js');
  const {campaignFixtures} = await import('./campaign-fixtures.mjs');
  const {villageEventEncounter} = await import('../src/village-events.js');
  const fixtures = campaignFixtures();
  const browser = await chromium.launch({
    executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  });
  const errors = [];
  async function load(seed,mobile=false){
    const context = await browser.newContext({
      viewport:mobile?{width:915,height:412}:{width:1200,height:750},
      hasTouch:mobile,isMobile:mobile,
    });
    await context.addInitScript(save => localStorage.setItem('anhoa-adventure-v1',JSON.stringify(save)),seed);
    const page = await context.newPage();
    page.on('pageerror',error=>errors.push(error.message));
    const file = mobile?'android-apk/www/index.html':'index.html';
    await page.goto(pathToFileURL(path.resolve(file)).href+'?test=1&adventure=1');
    await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:80000});
    await page.locator('#continueJourney').click();
    await page.waitForFunction(()=>__AN_HOA__.adventure().phase==='explore'&&!__AN_HOA__.adventure().loading);
    await page.evaluate(()=>{
      __AN_HOA__.audio.configure({muted:true,readDialogue:false});
      __AN_HOA__.explore.setRandom(false);
      __AN_HOA__.setAIEnabled(false);
    });
    return {
      context,page,
      advance:seconds=>page.evaluate(seconds=>__AN_HOA__.advance(seconds),seconds),
      offer:(kind,details={})=>page.evaluate(({kind,details})=>__AN_HOA__.explore.offerBattle(kind,details),{kind,details}),
      state:()=>page.evaluate(()=>{
        const journey=__AN_HOA__.adventure(), combat=__AN_HOA__.state();
        return {phase:journey.phase,fieldBattle:journey.fieldBattle,kind:journey.encounter?.kind,
          position:journey.position,dialogue:journey.dialogue,loading:journey.loading,wins:journey.save.wins,
          squad:combat.squad.map(actor=>actor.id),started:combat.started,health:combat.health,
          bossPhase:combat.guardianPhases.phase,storyStage:journey.save.story.stage};
      }),
    };
  }
  async function killSquad({page,state,advance}){
    const ids=(await state()).squad;
    await page.evaluate(ids=>{for(const id of ids.length?ids:['enemy'])__AN_HOA__.setHealth(id,0);},ids);
    await advance(.18);
  }
  try{
    const intro=newJourney();
    promiseMother(intro);chooseStarter(intro,'fire-volley');
    const opening=await load(intro);
    const position=(await opening.state()).position;
    await opening.offer('intro-trio');
    assert.equal((await opening.state()).phase,'dialog');
    assert.equal((await opening.state()).fieldBattle,false);
    assert.match(await opening.page.locator('#storySubtitle').innerText(),/dừng lại/);
    await opening.offer('random',{immediate:true,element:'wind'});
    await opening.page.keyboard.down('ArrowUp');await opening.advance(.25);await opening.page.keyboard.up('ArrowUp');
    assert.deepEqual((await opening.state()).position,position);
    assert.equal((await opening.state()).kind,'intro-trio','a second encounter cannot interrupt the cutscene');
    await opening.page.keyboard.press('Escape');
    assert.equal((await opening.state()).fieldBattle,true);
    assert.deepEqual((await opening.state()).position,position,'the battle begins at the same spot');
    await killSquad(opening);
    const won=await opening.state();
    assert.equal(won.fieldBattle,false);
    assert.equal(won.phase,'dialog');
    assert.ok(won.dialogue?.count>0,'the opening rescue has an aftermath');
    assert.equal(won.storyStage,'report');
    assert.equal(won.wins,intro.wins+1);
    await opening.page.keyboard.press('Escape');
    if((await opening.state()).phase==='dialog')await opening.page.locator('#dialogActions .journey-primary').click();
    assert.equal((await opening.state()).phase,'explore');
    await opening.offer('random',{immediate:true,element:'wind'});
    assert.equal((await opening.state()).fieldBattle,true);
    assert.equal((await opening.state()).dialogue,null);
    await killSquad(opening);
    assert.equal((await opening.state()).phase,'explore');
    assert.equal((await opening.state()).dialogue,null);
    await opening.context.close();

    const fire=fixtures['fire:1'];
    const rescue=await load(fire,true);
    await rescue.offer('village-event',villageEventEncounter('fire',1,fire));
    assert.equal((await rescue.state()).phase,'dialog');
    assert.match(await rescue.page.locator('#storySubtitle').innerText(),/đột nhập/);
    await rescue.page.locator('.cutscene-controls button').last().tap();
    assert.equal((await rescue.state()).fieldBattle,true);
    await killSquad(rescue);
    assert.equal((await rescue.state()).phase,'dialog');
    assert.ok((await rescue.state()).dialogue?.count>0,'the prison victory plays the rescue scene');
    await rescue.context.close();

    const earth=fixtures['earth:report'];
    const {enterInterior}=await import('../src/adventure-interiors.js');
    enterInterior(earth,'earth-council-hall',{position:[0,7],surface:null,elevation:0});
    earth.position=[0,-9.5];
    const trial=await load(earth);
    await trial.offer('boss');
    assert.equal((await trial.state()).phase,'dialog');
    assert.equal((await trial.state()).fieldBattle,false);
    for(let i=0;i<9&&!(await trial.state()).dialogue.complete;i++)await trial.page.keyboard.press('Enter');
    assert.equal((await trial.state()).dialogue.complete,true);
    await trial.advance(.75);
    assert.equal((await trial.state()).fieldBattle,true,'the last line hands off to combat');
    await trial.page.evaluate(()=>__AN_HOA__.setHealth('player',0));
    await trial.advance(.18);
    assert.equal((await trial.state()).phase,'dialog');
    assert.match(await trial.page.locator('#storySubtitle').innerText(),/Dừng ở đây/);
    await trial.page.keyboard.press('Escape');
    await trial.page.locator('#dialogActions .journey-secondary').click();
    assert.equal((await trial.state()).phase,'explore','sparring defeat returns control inside the hall');
    await trial.context.close();
    assert.deepEqual(errors,[]);
    console.log('PASS major battle cinematics, same-map handoff, ordinary encounters, mobile skip, and Earth trial defeat.');
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
