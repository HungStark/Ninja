// Render through the in-game skinning and animation paths.
const {chromium}=require('playwright');
const js=require('esbuild').buildSync({stdin:{contents:`
  import * as T from 'three';
  import {VILLAGE_NINJA_STYLES} from './src/village-ninja-style.js';
  import {createNinja} from './src/ninja.js';
  Object.assign(window,{T,VILLAGE_NINJA_STYLES,createNinja});`,resolveDir:process.cwd()},bundle:true,format:'iife',write:false}).outputFiles[0].text;
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1380,height:840}});
  page.on('pageerror',console.error);
  page.on('console',m=>{if(m.type()!=='warning'||m.text().includes('Could not load'))console.log(m.text())});
  await page.route('http://preview.local/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/')return route.fulfill({contentType:'text/html',body:'<style>body{margin:0;display:flex;flex-wrap:wrap;background:linear-gradient(#dedbd6,#f5f1eb 78%,#e0dad3)}img{background:radial-gradient(ellipse 39% 1.5% at 50% 94.5%,#38243142,transparent)}</style><body></body>'});
    if(/^\/assets\/[\w.-]+\.glb$/.test(path))return route.fulfill({path:path.slice(1)});
    return route.abort();
  });
  await page.goto('http://preview.local/');
  await page.addScriptTag({content:js});
  await page.evaluate(async()=>{
    const ninjas=Object.keys(VILLAGE_NINJA_STYLES).map(village=>createNinja({id:'random-'+village,village}));
    ninjas.push(createNinja({id:'crescent-patrol',village:'dark'}),createNinja({id:'duel',village:'nameless'}));
    const cast=['moc-an','tu-khang','thanh-vu','academy-master','linh-chi','tuyet-nghi','dieu-minh','van-da'].map((id,i)=>createNinja({id,storyIdentity:id,village:['water','lightning','wind','wood','wood','ice','light','dark'][i]}));
    let actor=ninjas.at(-1);
    if(!(await Promise.all([...ninjas,...cast].map(c=>c.ready))).every(Boolean))throw Error('Ninja model failed to load');
    const scene=new T.Scene(),renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
    const light=new T.DirectionalLight(0xfff7f2,1.45);light.position.set(-3,5,4);
    scene.add(actor.root,light,new T.HemisphereLight(0xffffff,0xd7d8ed,1.75));
    function render(angle,w=400,h=820,center=1.44,height=3.24){
      const a=height*w/h/2,camera=new T.OrthographicCamera(-a,a,height/2,-height/2,.01,15);
      camera.position.set(0,center,6);
      actor.root.rotation.y=angle;
      renderer.setSize(w,h);actor.setInkViewport(w,h);
      renderer.render(scene,camera);
      const image=document.createElement('img');image.src=renderer.domElement.toDataURL();document.body.appendChild(image);
    }
    actor.update(1,false,null,0);
    for(const angle of [0,.8,Math.PI])render(angle,460,840,1.47,3.33);
    window.lineup=(story=false)=>{
      document.body.replaceChildren();
      for(const c of story?cast:ninjas){
        scene.remove(actor.root);actor=c;scene.add(actor.root);
        actor.root.scale.setScalar(1);actor.update(1,false,null,1);render(.04,story?352:256,346,2.317,1.51);
      }
    };
    window.poseCheck=async()=>{
      document.body.replaceChildren();
      scene.remove(actor.root);
      actor=ninjas[10];scene.add(actor.root);
      actor.update(1,false);render(.25,460,840,1.47,3.33);
      render(Math.PI+.25,460,840,1.47,3.33);
      actor.root.rotation.y=0;
      for(let i=0;i<47;i++)actor.update(i/60,true,{x:0,z:6},1/60);
      render(1.17,460,840,1.47,3.33);
    };
  });
  await page.screenshot({path:'assets/village-ninja-preview.png'});
  await page.evaluate(()=>window.poseCheck());
  await page.screenshot({path:'assets/village-ninja-motion.png'});
  await page.setViewportSize({width:1536,height:692});
  await page.evaluate(()=>window.lineup());
  await page.screenshot({path:'assets/village-ninja-palettes.png'});
  await page.setViewportSize({width:1408,height:692});
  await page.evaluate(()=>window.lineup(true));
  await page.screenshot({path:'assets/village-ninja-story.png'});
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
