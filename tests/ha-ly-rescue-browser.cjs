const assert=require('node:assert/strict'),fs=require('node:fs/promises'),{spawn}=require('node:child_process');
const {chromium}=require('playwright'),{build}=require('esbuild');
(async()=>{
 const out='test-results/ha-ly-rescue';await fs.mkdir(out,{recursive:true});
 const report=JSON.parse(await fs.readFile('assets/ha-ly-simple.json'));assert.ok(report.triangles<17000&&report.reduction>=.65&&report.rigged);
 const bytes=await fs.readFile('assets/ha-ly-simple.glb'),asset=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
 assert.equal(asset.meshes.reduce((sum,m)=>sum+m.primitives.reduce((n,p)=>n+asset.accessors[p.indices].count/3,0),0),report.triangles);assert.ok(bytes.length<(await fs.stat('assets/ha-ly.glb')).size,'rigged variant stays smaller than the original baked file');assert.equal(bytes.length,report.bytes);
 assert.ok(asset.extensions.VRMC_vrm.meta.authors.length&&asset.extensions.VRMC_vrm.meta.licenseUrl,'source attribution stays in the derivative');
 for(const texture of asset.textures)assert.ok(asset.images[texture.source]);for(const mesh of asset.meshes)for(const p of mesh.primitives)if(p.targets)assert.equal(p.targets.length,mesh.extras.targetNames.length);
 const glb=async name=>{const b=await fs.readFile('assets/'+name+'.glb');return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))};
 const hero=await glb('hero-sunburst');
 for(const id of ['ha-ly-lilac','me-lien']){
   const model=await glb(id);
   assert.deepEqual(model.skins[0].joints,hero.skins[0].joints);
   for(const joint of hero.skins[0].joints)assert.deepEqual(model.nodes[joint],hero.nodes[joint]);
   assert.ok(model.nodes.filter(n=>n.mesh!==undefined).every(n=>n.skin===0));
   const morphs=model.meshes.flatMap(m=>m.extras?.targetNames||[]);
   for(const name of ['Fcl_EYE_Close','Fcl_MTH_A','Trailing'])assert.ok(morphs.includes(name));
   const triangles=model.meshes.reduce((n,m)=>n+model.accessors[m.primitives[0].indices].count/3,0);
   assert.ok(triangles<(id==='ha-ly-lilac'?17000:18000));
 }
 const server=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:'4326'},windowsHide:true,stdio:['ignore','pipe','pipe']});let browser;
 try{
  await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);});
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1200,height:850}}),errors=[];
  page.on('pageerror',e=>errors.push(e.stack));page.on('console',m=>{if(m.type()==='error'||/Could not load/.test(m.text()))errors.push(m.text());});
  await page.route('**/favicon.ico',r=>r.fulfill({status:204,body:''}));await page.route('**/ha-ly-preview.html',r=>r.fulfill({contentType:'text/html',body:'<html><style>body{margin:0}</style></html>'}));await page.goto('http://127.0.0.1:4326/ha-ly-preview.html');
  const entry=`import * as T from 'three';import {createNinja} from './src/ninja.js';import {HA_LY,FIRE_PRISON} from './src/village-events.js';import {createVillageStoryActors} from './src/village-story-actors.js';import {newJourney} from './src/adventure-data.js';import {createAdventureScene} from './src/adventure-scene.js';
  const scene=new T.Scene();scene.background=new T.Color('#aeb3a5');scene.add(new T.HemisphereLight('#eee9d7','#5c6856',2.1));const sun=new T.DirectionalLight('#fff1d6',2.7);sun.position.set(-4,8,5);scene.add(sun);
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(1200,850);renderer.toneMapping=T.ACESFilmicToneMapping;document.body.append(renderer.domElement);const camera=new T.PerspectiveCamera(33,1200/850,.1,90);
  const floor=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:'#877453',roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.015;scene.add(floor);
  const n=createNinja(HA_LY);scene.add(n.root);const hero={root:new T.Group(),setCarrying(value){this.root.userData.carryingCompanion=value;}},entries=[],save=newJourney();save.village='fire';save.story.plotPreview=true;const actors=createVillageStoryActors({scene,hero,blocked:()=>false,floor:()=>0});
  const p=b=>b.getWorldPosition(new T.Vector3()).toArray();function draw(){renderer.render(scene,camera);}
  function single(pose='standing',back=false){actors.reset();n.root.visible=true;n.root.position.set(0,0,0);n.root.rotation.y=back?Math.PI:0;n.setStoryPose(pose);n.update(1,false);n.setInkViewport(1200,850);camera.position.set(4,2.1,6);camera.lookAt(0,1.4,0);draw();return stats(n);}
  function stats(a){scene.updateMatrixWorld(true);const b=a.bones;return {asset:a.root.userData.characterModel.asset,blink:a.model.getObjectByName('Blink').morphTargetInfluences[0],pose:a.root.userData.storyPose,hips:p(b.hips),head:p(b.head),knees:b.knees.map(p),feet:b.feet.map(p),arms:b.arms.map(p),wrists:b.hands.map(p),materials:(()=>{const ms=[];a.model.traverse(o=>{if(o.isMesh&&!o.userData.inkOutline)for(const m of Array.isArray(o.material)?o.material:[o.material])ms.push({name:m.name,type:m.type,emissive:m.emissive?.getHex()||0});});return ms;})()};}
  async function stage(step){n.root.visible=false;save.story.villageEvents.fire=step;save.story.companion.recruited=step>=4;hero.root.position.set(FIRE_PRISON.x+2,0,FIRE_PRISON.z+5);actors.sync(save,'fire',entries);await Promise.all(actors.actors().map(a=>a.ready));actors.update(1/60,2);for(const a of actors.actors())a.setInkViewport?.(1200,850);camera.position.set(FIRE_PRISON.x+5,4.1,FIRE_PRISON.z+8.5);camera.lookAt(FIRE_PRISON.x,1.5,FIRE_PRISON.z);draw();return {state:actors.state(),entries,model:actors.actors().find(a=>a.profile?.id==='ha-ly')?.modelReady};}
  window.haLyReview={ready:n.ready,single,stage,light:value=>{sun.intensity=value;draw();},walk:()=>{n.setStoryPose('standing');for(let i=0;i<80;i++)n.update(i/60,true,{x:0,z:4.9},1/60);draw();return {pose:stats(n),motion:n.motionState()};},world:async()=>{actors.reset();const w=createAdventureScene();save.story.villageEvents.fire=0;save.story.companion.recruited=false;w.load('fire',save);for(let i=0;i<500&&!w.storyState().captive.modelReady;i++)await new Promise(r=>setTimeout(r,10));w.update(.05,false);camera.position.set(-7,4.6,28);camera.lookAt(-12,1.4,20);w.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)o.shadow.mapSize.set(1024,1024);});renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.render(w.scene,camera);return w.storyState();}};`;
  const bundle=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,write:false,format:'iife'});await page.addScriptTag({content:bundle.outputFiles[0].text});assert.equal(await page.evaluate(()=>haLyReview.ready),true);
  const standing=await page.evaluate(()=>haLyReview.single());await page.screenshot({path:out+'/ha-ly-standing.png'});assert.equal(standing.asset,'ha-ly-lilac.glb');assert.ok(standing.materials.every(m=>m.type==='MeshToonMaterial'&&m.emissive===0),'all surfaces use scene lighting');
  await page.evaluate(()=>haLyReview.single('standing',true));await page.screenshot({path:out+'/ha-ly-back.png'});
  const captive=await page.evaluate(()=>haLyReview.single('captive'));await page.screenshot({path:out+'/ha-ly-wounded.png'});assert.ok(captive.head[1]<standing.head[1]-.6,'wounded seated pose lowers the upper body');assert.ok(captive.knees.every((p,i)=>p[2]>captive.hips[2]+.3&&p[1]>captive.feet[i][1]+.25),'knees bend in front of the body');assert.ok(captive.feet.every(p=>p[1]>.13),'seated feet stay above the floor');
  const carried=await page.evaluate(()=>haLyReview.single('carried'));assert.equal(carried.blink,1);
  const walking=await page.evaluate(()=>haLyReview.walk());assert.ok(walking.motion.gait.legs.some(l=>l.knee>.25),'recruited model uses the shared knee gait');assert.ok(walking.pose.knees.some((p,i)=>Math.abs(p[2]-standing.knees[i][2])>.1),'walking actually moves the skinned leg bones');await page.screenshot({path:out+'/ha-ly-walking.png'});
  const stages=[];for(let i=0;i<5;i++){const result=await page.evaluate(i=>haLyReview.stage(i),i);stages.push(result);await page.screenshot({path:out+'/prison-stage-'+i+'.png'});assert.equal(result.state.prison.opened,i>=2);if(i<4){assert.equal(result.state.captive.pose,i<2?'captive':i===2?'wounded':'standing');assert.equal(result.state.captive.modelReady,true);}else{assert.equal(result.state.captive,null);assert.equal(result.state.recruited,true);}}
  assert.equal(stages[0].entries.find(e=>e.kind==='village-event').step,0);assert.ok(stages[0].state.mother);await fs.writeFile(out+'/metrics.json',JSON.stringify({report,standing,captive,stages},null,2));assert.deepEqual(errors,[]);
  const world=await page.evaluate(()=>haLyReview.world());assert.equal(world.captive.modelReady,true);await page.screenshot({path:out+'/fire-village-prison.png'});assert.deepEqual(errors,[]);
  console.log('PASS: Ha Ly and Lien share the hero rig, lit toon materials, seated and carried poses, locked/open prison, adoptive mother and rescued companion.');
 }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
