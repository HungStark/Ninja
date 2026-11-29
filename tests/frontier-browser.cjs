const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');

(async()=>{
  const {newJourney}=await import('../src/adventure-data.js');
  const {promiseMother,chooseStarter}=await import('../src/journey-story.js');
  const {gainExperience}=await import('../src/progression.js');
  const save=newJourney();promiseMother(save);chooseStarter(save,'fire-volley');
  save.story.stage='infiltrate';save.story.guardianRestored=true;save.bosses.nameless=true;
  gainExperience(save.progression,'dark',10000);
  save.learnedSpells.push('dark-reflect','dark-domain');
  save.fieldLoadout=['fire-volley','dark-reflect','dark-domain'];save.gold=420;save.position=[0,7];save.equipment.ammo.iron=4;
  const port=4419,server=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:String(port)},windowsHide:true});
  let browser;
  try{
    await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);});
    browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:1280,height:820}}),errors=[];
    page.on('console',m=>{if(m.type()==='error'&&/shader|webgl/i.test(m.text()))errors.push(m.text());});
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    await page.addInitScript(seed=>{if(!localStorage.getItem('anhoa-adventure-v1'))localStorage.setItem('anhoa-adventure-v1',JSON.stringify(seed));},save);
    const enter=async()=>{await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});await page.locator('#continueJourney').click({timeout:90000});await page.waitForFunction(()=>__AN_HOA__.adventure().phase==='explore'&&!__AN_HOA__.adventure().loading,null,{timeout:90000});};
    const journey=()=>page.evaluate(()=>__AN_HOA__.adventure());
    const pose=()=>page.evaluate(()=>__AN_HOA__.combatTest.fieldHeroPose());
    const advance=t=>page.evaluate(t=>__AN_HOA__.advance(t),t);
    await page.goto('http://127.0.0.1:'+port+'/?test=1&adventure=1');await enter();await advance(.02);
    let start=await journey();assert.equal(start.camera.view,'third-person');assert.equal(start.camera.pitch,Math.PI/4);assert.ok(start.camera.height>8);
    const mini=page.locator('#localMap .village-map-photo'),photo=await mini.getAttribute('href');
    assert.match(photo,/^data:image\/(webp|png);base64,/);
    assert.ok(photo.length>10000,'the map contains a screenshot');
    await page.mouse.move(530,420);await page.mouse.down();await page.mouse.move(650,454);
    await advance(.02);
    const rotated=await journey();
    assert.ok(Math.abs(rotated.camera.yaw-start.camera.yaw)>.4);
    assert.equal(rotated.camera.pitch,Math.PI/4);assert.deepEqual(rotated.position,start.position);
    assert.equal(rotated.camera.heroYaw,start.camera.heroYaw,'orbiting keeps the stationary character facing its current direction');
    await page.mouse.move(530,420);await page.mouse.up();await advance(.02);
    assert.ok(Math.abs((await journey()).camera.yaw-start.camera.yaw)<.0001);
    assert.equal(await page.locator('#world').evaluate(c=>c.hasPointerCapture(1)),false);
    await page.keyboard.press('n');
    const big=page.locator('#villageMapPhoto');
    assert.equal(await big.locator('image').getAttribute('href'),photo,'both displays share the same scene photo');
    const viewport=await page.locator('#villageMapViewport').boundingBox(),middle=[viewport.x+viewport.width/2,viewport.y+viewport.height/2];
    await page.mouse.move(...middle);await page.mouse.wheel(0,-480);
    await page.mouse.down();await page.mouse.move(middle[0]+50,middle[1]-32);await page.mouse.up();
    const clickOnMap=async(mapId,x,z)=>{
      const p=await page.locator(mapId).evaluate((svg,[x,z])=>{
        const p=new DOMPoint(x,z).matrixTransform(svg.getScreenCTM());
        return {x:p.x,y:p.y};
      },[x,z]);
      await page.mouse.click(p.x,p.y,{button:'right'});
    };
    await page.screenshot({path:'test-results/adventure-field-combat/aerial-village-map.png'});
    await clickOnMap('#villageMapPhoto',2,4);
    assert.equal((await journey()).phase,'explore','valid map travel closes the modal');
    assert.ok(Math.hypot(...(await journey()).path.at(-1).map((n,i)=>n-[2,4][i]))<.2,'click uses the panned and zoomed map coordinates');
    await advance(.6);
    assert.ok(Math.hypot(...(await journey()).position.map((n,i)=>n-[2,4][i]))<.2,'the character physically reaches the point selected on the large map');
    await clickOnMap('#localMap',...start.position);
    const miniGoal=(await journey()).path.at(-1);
    assert.ok(miniGoal&&Math.hypot(...miniGoal.map((n,i)=>n-start.position[i]))<1.5,'right click on the small map picks the intended area at minimap resolution');
    await advance(.85);start=await journey();
    assert.ok(Math.hypot(...start.position.map((n,i)=>n-miniGoal[i]))<.12,'the character reaches the small map destination');
    assert.equal(await page.locator('#landmarkIntro').count(),0);
    await page.keyboard.press('2');assert.equal((await journey()).phase,'progression');
    await page.keyboard.press('2');assert.equal((await journey()).phase,'explore');
    await page.keyboard.press('3');assert.equal((await journey()).phase,'equipment');
    await page.keyboard.press('3');assert.equal((await journey()).phase,'explore');
    await page.keyboard.press('4');assert.equal((await journey()).phase,'field-loadout');
    await page.keyboard.press('Escape');assert.equal((await journey()).phase,'explore');await advance(.02);
    assert.equal(await page.locator('.field-spells .spell-blocked .chakra-cover').first().evaluate(el=>getComputedStyle(el).display),'block','a domain prerequisite shows the locked overlay');
    await page.waitForFunction(()=>!!__AN_HOA__.combatTest.fieldHeroPose().joints[0]);
    const idle=await pose();
    await page.keyboard.press('q');await advance(.15);
    const clasp=await pose();assert.equal(clasp.action,'seal');assert.notDeepEqual(clasp.joints,idle.joints);
    assert.ok(Math.abs(clasp.wrists[0][0]-clasp.wrists[1][0])<.5,'the visible model brings both hands together');
    await page.keyboard.press('f');await advance(.15);assert.notDeepEqual((await pose()).joints[2],clasp.joints[2],'a different seal curls the actual index finger');
    await page.keyboard.press('Backspace');
    await page.keyboard.down('ArrowUp');await advance(.25);await page.keyboard.up('ArrowUp');
    let run=await journey();
    const runDistance=Math.hypot(run.position[0]-start.position[0],run.position[1]-start.position[1]);
    assert.ok(Math.abs(runDistance-2)<.1,'one key press runs at 8 m/s on open ground: '+runDistance);
    await page.keyboard.down('ArrowDown');await advance(.25);await page.keyboard.up('ArrowDown');await advance(.02);
    async function diagonal(vertical,horizontal){
      await page.keyboard.down(vertical);await page.keyboard.down(horizontal);await advance(.25);
      await page.keyboard.up(vertical);await page.keyboard.up(horizontal);
      return journey();
    }
    const diagonalRun=await diagonal('ArrowUp','ArrowRight'),angle=start.camera.yaw;
    const [dx,dz]=diagonalRun.position.map((value,i)=>value-start.position[i]);
    assert.ok(Math.abs(-dx*Math.sin(angle)-dz*Math.cos(angle)-Math.SQRT2)<.08,'forward component of a normalized diagonal');
    assert.ok(Math.abs(dx*Math.cos(angle)-dz*Math.sin(angle)-Math.SQRT2)<.08,'sideways component of a normalized diagonal');
    assert.equal(diagonalRun.camera.yaw,angle,'diagonal keys do not spin the tactical camera');
    await diagonal('ArrowDown','ArrowLeft');
    console.log('CHECK: field seal rig, default sprint and campaign camera');
    await page.keyboard.press('i');assert.ok(await page.locator('#journalCampaign').isVisible());
    await page.keyboard.press('i');assert.equal((await journey()).phase,'explore');
    await page.keyboard.press('m');assert.ok(await page.locator('#atlasScreen').isVisible());
    assert.ok(await page.locator('#atlasCampaignRoute path').count()>0);
    await page.keyboard.press('m');assert.equal((await journey()).phase,'explore');
    await page.screenshot({path:'test-results/adventure-field-combat/lane-camera.png'});
    const monster=start.infiltrators.find(s=>s.monsterType==='wolf'),shop=start.shops[0];
    assert.ok(monster&&start.infiltrators.some(s=>!s.monsterType)&&start.infiltrators.length>=5);
    const point=await page.evaluate(()=>__AN_HOA__.explore.project(2,3));
    await page.mouse.click(point.left,point.top,{button:'right'});
    const jumpStart=await journey();
    await page.keyboard.press('Space');await advance(.017);
    assert.equal((await journey()).physics.grounded,true,'Space without a ready spell does not jump');
    assert.equal((await journey()).save.equipment.ammo.iron,jumpStart.save.equipment.ammo.iron,'Space does not throw a shuriken');
    await page.keyboard.press('Shift');await advance(.1);
    const airborne=await journey();
    assert.equal(airborne.physics.grounded,false);
    assert.deepEqual(airborne.path.at(-1),jumpStart.path.at(-1),'jumping preserves the mouse destination');
    assert.ok(Math.hypot(...airborne.position.map((p,i)=>p-jumpStart.position[i]))>.65,'the jump travels along the route');
    await advance(.6);
    const moved=await journey();assert.ok(Math.hypot(moved.position[0]-start.position[0],moved.position[1]-start.position[1])>3,'right click runs on the map');
    console.log('CHECK: mouse navigation');await page.keyboard.press('b');await advance(.05);
    assert.equal((await journey()).save.equipment.ammo.iron,moved.save.equipment.ammo.iron,'B interacts without throwing');
    const aim=async(x)=>{await page.mouse.move(x,460);return page.evaluate(()=>__AN_HOA__.combatTest.fieldAim().direction);};
    const left=await aim(470),right=await aim(760);assert.ok(Math.abs(right[0]-left[0])>.15,'shots follow the cursor');
    const seals=await page.evaluate(()=>SealGameCore.spells.find(s=>s.id==='fire-volley').sequence);
    async function previewAt(x,y){
      await page.mouse.move(x,y);await advance(.017);
      return page.evaluate(()=>{
        const {practiceOverhead}=__AN_HOA__.state();
        return {preview:practiceOverhead.preview,...__AN_HOA__.combatTest.fieldAim()};
      });
    }
    function sameDirection({preview,direction}){
      assert.equal(preview?.spellId,'fire-volley','the field renders the ready spell guide');
      const length=Math.hypot(direction[0],direction[2]);
      assert.ok(Math.hypot(preview.direction[0]-direction[0]/length,preview.direction[2]-direction[2]/length)<.002,'preview matches the current cast direction');
    }
    for(const key of seals)await page.keyboard.press(key);
    const previewLeft=await previewAt(470,460),previewRight=await previewAt(760,460);
    sameDirection(previewLeft);sameDirection(previewRight);
    assert.ok(Math.abs(previewLeft.preview.direction[0]-previewRight.preview.direction[0])>.15);
    await page.keyboard.press('Space');await advance(.017);
    const volley=await page.evaluate(()=>__AN_HOA__.state().projectiles.filter(s=>s.owner==='player'&&s.style==='volley'));
    assert.ok(volley.length>0&&volley.every(s=>Math.hypot(...s.target.map((v,i)=>v-previewRight.preview.target[i]))<.02),'casting uses the endpoint shown on the guide');
    assert.ok(Math.hypot(...previewRight.preview.target.map((v,i)=>v-previewRight.point[i]))>2,'the aim endpoint is distinct from the cursor');
    const cooldown=page.locator('.field-spells .on-cooldown');
    assert.ok((await cooldown.first().locator('[data-cooldown]').textContent()).length>0);
    assert.equal(await cooldown.first().locator('.cooldown-sweep').evaluate(el=>getComputedStyle(el).display),'block');
    const domainSeals=await page.evaluate(()=>SealGameCore.spells.find(s=>s.id==='dark-domain').sequence);
    for(const key of domainSeals)await page.keyboard.press(key);
    const domainAim=await previewAt(520,410),hero=(await journey()).position;
    assert.equal(domainAim.preview?.kind,'self');
    assert.equal(domainAim.preview.radius,16);
    assert.ok(Math.hypot(domainAim.preview.target[0]-hero[0],domainAim.preview.target[2]-hero[1])<.1);
    await page.keyboard.press('Backspace');

    const launch=async(id,dt)=>page.evaluate(([id,dt])=>{
      __AN_HOA__.combatTest.launch(id);__AN_HOA__.advance(dt);
      return {zones:__AN_HOA__.combatTest.fieldZones(),status:__AN_HOA__.state()};
    },[id,dt]);
    const opening=await launch('wood-reflect',.017);
    assert.equal(opening.zones[0].style,'woodseed');
    assert.ok(opening.zones[0].expansion<.35);
    assert.ok(Math.hypot(opening.zones[0].center[0]-hero[0],opening.zones[0].center[2]-hero[1])<.1);
    assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('field-spell-arena')),true);
    await advance(2);
    const garden=(await page.evaluate(()=>__AN_HOA__.state())).natureArt.wood.gardens[0];
    assert.ok(garden.plants.length>10&&garden.plants.every(plant=>Math.hypot(plant.position[0]-hero[0],plant.position[2]-hero[1])<=16));
    await page.screenshot({path:'test-results/adventure-field-combat/domain-wood.png'});

    const snow=await launch('ice-reflect',.65);
    assert.deepEqual(snow.zones.map(zone=>zone.style),['snowstorm']);
    assert.equal(snow.zones[0].expansion,1);
    assert.ok(snow.zones[0].rocks>=12);
    assert.equal(snow.status.natureArt.wood.gardens.length,0);
    await page.screenshot({path:'test-results/adventure-field-combat/domain-snow.png'});

    const dark=await launch('dark-domain',.65);
    assert.deepEqual(dark.zones.map(zone=>zone.style),['domain']);
    assert.equal(dark.status.darkDomain.intro.coating,false);
    const mist=await launch('ice-volley',.35);
    assert.equal(mist.status.natureArt.fogs[0].cloudCount,5);
    await page.keyboard.down('ArrowUp');await advance(2.3);await page.keyboard.up('ArrowUp');
    const confined=(await journey()).position,distance=Math.hypot(confined[0]-hero[0],confined[1]-hero[1]);
    assert.ok(distance>14&&distance<16,'the perimeter stops the caster while running');
    async function resumeAt(x,z){
      await page.evaluate(([x,z])=>{const s=JSON.parse(localStorage.getItem('anhoa-adventure-v1'));s.position=[x,z];s.elevation=null;sessionStorage.setItem('frontier-resume',JSON.stringify(s));},[x,z]);
      await page.addInitScript(()=>{const s=sessionStorage.getItem('frontier-resume');if(s){localStorage.setItem('anhoa-adventure-v1',s);sessionStorage.removeItem('frontier-resume');}});
      await page.reload();await enter();
    }
    await resumeAt(shop.x,shop.z);
    await page.keyboard.press('b');
    await page.locator('[data-shop-tab=book]').click();
    const book=page.locator('[data-buy=book-water-barrier]');await book.click();assert.equal(await book.isDisabled(),true);
    await page.locator('#closeShop').click();
    console.log('CHECK: guild purchase');const bought=await journey();assert.ok(bought.save.progression.books.includes('water-barrier'));assert.equal(bought.save.gold,375);
    await resumeAt(monster.x,monster.z+2);
    await advance(.18);
    const fight=await journey();assert.ok(fight.fieldBattle);assert.equal(fight.encounter.monsterType,'wolf');assert.ok(!fight.dialogue?.active);
    const status=()=>page.evaluate(()=>__AN_HOA__.state());
    console.log('CHECK: proximity combat');assert.equal((await status()).enemyAppearance.kind,'monster');const hp=(await status()).health;
    await page.keyboard.press('q');await advance(.15);assert.equal((await pose()).action,'seal','the same model makes the seal in combat');
    await advance(2.1);
    assert.ok((await status()).health<hp,'a monster hits with its melee attack');
    await page.keyboard.press('Backspace');
    for(const key of seals)await page.keyboard.press(key);
    const fightAim=await previewAt(720,530);sameDirection(fightAim);
    assert.ok(Math.abs(fightAim.point[0])>16||fightAim.point[2]<-26||fightAim.point[2]>12,'the test aims beyond the practice arena');
    sameDirection(await previewAt(545,500));
    const here=await journey();
    const destination=await page.evaluate(()=>{
      const [x,z]=__AN_HOA__.adventure().position;
      for(const [dx,dz] of [[2,-3],[-2,-3],[0,-4],[3,-2],[-3,-2]]){
        const point=__AN_HOA__.explore.project(x+dx,z+dz);
        if(point.visible&&document.elementFromPoint(point.left,point.top)?.id==='world'&&__AN_HOA__.explore.routeTo([x+dx,z+dz])?.length)return point;
      }
    });
    assert.ok(destination,'a visible walkable point in the combat area');
    await page.mouse.click(destination.left,destination.top,{button:'right'});await advance(.22);
    const before=await journey();assert.ok(Math.hypot(before.position[0]-here.position[0],before.position[1]-here.position[1])>.1,'right click moves during combat');

    const enemyPoint=await page.evaluate(()=>{
      const [x,,z]=__AN_HOA__.state().enemyPosition;
      const base=__AN_HOA__.explore.project(x,z),bar=document.querySelector('.enemy-health-bar[data-enemy-id=primary]');
      const rect=bar.getBoundingClientRect();
      return [base.left,base.top*.47+(rect.top+rect.height/2)*.53];
    });
    await page.mouse.move(...enemyPoint);
    assert.ok(await page.locator('#world').evaluate(el=>el.classList.contains('field-attack-cursor')),'hovering a hostile model changes the cursor');
    await page.mouse.click(...enemyPoint,{button:'left'});
    assert.equal((await journey()).save.equipment.ammo.iron,before.save.equipment.ammo.iron-1);
    assert.deepEqual((await status()).sequence,seals,'throwing preserves the prepared spell');
    const shuriken=(await status()).projectiles.find(s=>s.owner==='player'&&s.style==='shuriken');
    assert.equal(shuriken?.homingTargetId,'primary','clicking the hostile model throws at that enemy');
    await page.mouse.move(destination.left,destination.top);
    assert.equal(await page.locator('#world').evaluate(el=>el.classList.contains('field-attack-cursor')),false,'ground keeps the movement cursor');

    const battleDomain=await launch('ice-reflect',.1);
    assert.equal(battleDomain.zones[0].style,'snowstorm');
    await page.evaluate(()=>{__AN_HOA__.setHealth('enemy',0);__AN_HOA__.advance(.05);});
    assert.deepEqual(await page.evaluate(()=>__AN_HOA__.combatTest.fieldZones()),[]);
    const done=await journey();assert.equal(done.fieldBattle,false);assert.ok(done.save.clearedRoads.includes(monster.id));assert.ok(done.save.gold>before.save.gold&&done.save.xp>before.save.xp);
    assert.ok(await page.locator('#fieldRewards').isVisible());await page.reload();await enter();
    const restored=await journey();assert.ok(!restored.infiltrators.some(x=>x.id===monster.id));assert.ok(restored.save.progression.books.includes('water-barrier'));
    const tree=start.solids.find(s=>s.name==='war-tree-trunk');assert.ok(tree);
    const rookie=newJourney(),yaw=start.camera.yaw;
    rookie.position=[tree.x-3.8*Math.sin(yaw),tree.z-3.8*Math.cos(yaw)];
    await page.evaluate(s=>sessionStorage.setItem('frontier-resume',JSON.stringify(s)),rookie);await page.reload();await enter();
    await advance(.1);const nearTrees=await journey();
    assert.ok(Math.hypot(nearTrees.position[0]-tree.x,nearTrees.position[1]-tree.z)<5,'the save loaded next to the tree');
    assert.equal(nearTrees.camera.pitch,Math.PI/4);assert.ok(Math.abs(nearTrees.camera.distance-start.camera.distance)<.01,'tree preserves outdoor camera distance');
    assert.deepEqual(nearTrees.save.learnedSpells,[]);
    await page.keyboard.press('r');await advance(.15);assert.equal((await pose()).action,'seal','practice a gesture before learning a spell');
    await advance(.5);assert.equal((await pose()).action,null);
    await page.locator('#world').dispatchEvent('wheel',{deltaY:100});
    await advance(.65);assert.ok((await journey()).camera.distance>start.camera.distance+1,'mouse wheel still controls zoom next to a tree');
    assert.deepEqual(errors,[]);console.log('PASS: camera, character seals, running, cursor aim, spell arenas and containment, guild purchase, automatic monster encounter, rewards and reload');
  }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
