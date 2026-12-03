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
  save.bosses.nameless=true;save.position=[39,-30];
  const browser=await chromium.launch({
    executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  });
  try{
    const page=await browser.newPage({viewport:{width:1030,height:660},reducedMotion:'no-preference'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(save=>localStorage.setItem('anhoa-adventure-v1',JSON.stringify(save)),save);
    await page.goto(pathToFileURL(path.resolve('index.html')).href+'?test=1&adventure=1');
    await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:80000});
    await page.locator('#continueJourney').click({noWaitAfter:true,timeout:80000});
    await page.waitForFunction(()=>__AN_HOA__.adventure().phase==='explore'&&!__AN_HOA__.adventure().loading,null,{timeout:80000});
    const sample=(frames,step=.04)=>page.evaluate(({frames,step})=>{
      const game=__AN_HOA__,rows=[];
      for(let i=0;i<frames;i++){
        if(step)game.advance(step);
        const battle=game.adventure().fieldBattle,state=game.state();
        rows.push({battle,hp:state.health,movement:state.enemyMovement.mode,ninjas:game.combatTest.fieldNinjas()});
      }
      return rows;
    },{frames,step});
    await page.evaluate(()=>{__AN_HOA__.audio.configure({muted:true,readDialogue:false});__AN_HOA__.advance(1.5);});
    assert.ok((await sample(1,0))[0].battle);
    await page.evaluate(()=>__AN_HOA__.combatTest.position('primary',[53,0,-30]));
    const pursuit=await sample(12);
    assert.ok(pursuit.some(row=>row.movement==='pursuing'&&row.ninjas[0].gait?.speed>3),JSON.stringify(pursuit.map(row=>[row.movement,row.ninjas[0].position,row.ninjas[0].gait?.speed])));

    await page.evaluate(()=>__AN_HOA__.combatTest.position('primary',[44,0,-30]));
    const approach=await sample(22),first=approach[0].ninjas[0],last=approach.at(-1).ninjas[0];
    assert.ok(last.position[0]<first.position[0]-2,'the ninja runs toward the hero at close range');
    for(let i=1;i<approach.length;i++){
      const [x,,z]=approach[i-1].ninjas[0].position,[xx,,zz]=approach[i].ninjas[0].position;
      assert.ok(Math.hypot(x-xx,z-zz)<=.245,'no position snapping during a normal step');
    }
    const running=approach.filter(row=>row.ninjas[0].gait?.speed>3).map(row=>row.ninjas[0]);
    assert.ok(running.length>2&&running.at(-1).gait.stride>running[0].gait.stride);
    assert.ok(running.some(ninja=>ninja.gait.forward>.8),'the rig strides forward in the ninja’s facing direction');
    assert.ok(running[0].shins.every(Boolean),'the GLB skeleton is animating');
    assert.notDeepEqual(running[0].shins,running.at(-1).shins);
    const finish=await sample(16),strike=[...approach,...finish];
    const windup=strike.find(row=>row.ninjas[0].melee&&row.ninjas[0].blade&&row.hp===strike[0].hp);
    assert.ok(windup,'the ninja visibly draws its blade before dealing damage');
    assert.ok(strike.at(-1).hp<windup.hp,'the ninja lands a melee strike on the player');

    await page.evaluate(()=>{
      const game=__AN_HOA__;game.setAIEnabled(false);game.advance(.05);
      game.combatTest.position('primary',[53,0,-30]);game.combatTest.opponents(2);
      game.combatTest.position('squad-1',[40.55,0,-30]);game.setAIEnabled(true);
    });
    const squad=await sample(20);
    assert.ok(squad.some(row=>row.ninjas[1].melee&&row.ninjas[1].blade),'squad ninjas use the same close-range sword attack');
    assert.ok(squad.at(-1).hp<squad[0].hp,'the squad strike registers damage');
    assert.deepEqual(errors,[]);
    console.log('PASS field chase and approach speed, animated GLB gait, and primary and squad melee impact.');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
