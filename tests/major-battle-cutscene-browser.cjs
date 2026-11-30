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
    await page.locator('#continueJourney').click({noWaitAfter:true,timeout:80000});
    await page.waitForFunction(()=>__AN_HOA__.adventure().phase==='explore'&&!__AN_HOA__.adventure().loading,null,{timeout:80000});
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
          squad:combat.squad.map(actor=>actor.id),started:combat.started,health:combat.health,enemy:combat.enemyPosition,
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
    intro.position=[25,-34];
    const opening=await load(intro);
    await opening.advance(.4);
    assert.equal((await opening.state()).phase,'explore','entering the objective area does not start a story fight');
    assert.equal((await opening.state()).fieldBattle,false);
    await opening.page.evaluate(()=>__AN_HOA__.explore.moveTo([25,-39]));
    await opening.advance(1.4);
    const arrived=await opening.state(),position=arrived.position;
    assert.ok(Math.hypot(position[0]-25,position[1]+41)<=3,JSON.stringify(position));
    assert.equal(arrived.phase,'explore','approaching the story opponent leaves the player in control');
    await opening.page.keyboard.press('KeyB');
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
    assert.equal(await opening.page.locator('.field-patience progress').count(),0);
    assert.equal(await opening.page.evaluate(()=>__AN_HOA__.explore.moveTo([49,-29])),true);
    await opening.advance(7);
    const distant=await opening.state();
    assert.equal(distant.fieldBattle,true,'story opponents stay engaged outside their initial range');
    assert.ok(Math.hypot(distant.enemy[0]-distant.position[0],distant.enemy[2]-distant.position[1])>22,JSON.stringify(distant));
    await opening.page.evaluate(()=>__AN_HOA__.setAIEnabled(true));
    await opening.advance(.7);
    const pursuing=await opening.state();
    const chaseDistance=Math.hypot(pursuing.enemy[0]-distant.enemy[0],pursuing.enemy[2]-distant.enemy[2]);
    assert.ok(chaseDistance>3.9&&chaseDistance<4.4,'the enemy chases beyond its starting area at 6 m/s');
    await opening.page.evaluate(()=>__AN_HOA__.setAIEnabled(false));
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
