// Render through the in-game skinning and animation paths.
const {chromium}=require('playwright');
const js=require('esbuild').buildSync({stdin:{contents:`
  import * as T from 'three';
  import {createNinja} from './src/ninja.js';
  import {createVillager} from './src/villager.js';
  import {villagerAppearance} from './src/villager-appearance.js';
  import {HA_LY} from './src/village-events.js';
  Object.assign(window,{T,createNinja,createVillager,villagerAppearance,HA_LY});`,resolveDir:process.cwd()},bundle:true,format:'iife',write:false}).outputFiles[0].text;
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:820}});
  page.on('pageerror',console.error);
  page.on('console',m=>{if(m.type()!=='warning'||m.text().includes('Could not load'))console.log(m.text())});
  await page.route('http://preview.local/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/')return route.fulfill({contentType:'text/html',body:'<style>body{margin:0;display:flex;background:linear-gradient(#dedbd6,#f5f1eb 78%,#e0dad3)}img{background:radial-gradient(ellipse 39% 1.5% at 50% 94.5%,#38243142,transparent)}</style><body></body>'});
    if(/^\/assets\/[\w.-]+\.glb$/.test(path))return route.fulfill({path:path.slice(1)});
    return route.abort();
  });
  await page.goto('http://preview.local/');
  await page.addScriptTag({content:js});
  await page.evaluate(async()=>{
    const ally=createNinja(HA_LY),mother=createVillager(villagerAppearance('nameless',{id:'nameless-resident-war-cemetery',kind:'lore'}));
    let actor=ally;
    if(!(await Promise.all([ally.ready,mother.ready])).every(Boolean))throw Error('Character load failed');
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
    for(const character of [ally,mother]){
      scene.remove(actor.root);actor=character;scene.add(actor.root);
      actor.update(1,false,null,0);render(0);render(Math.PI);
    }
    window.poses=()=>{
      document.body.replaceChildren();scene.remove(actor.root);
      actor=ally;scene.add(actor.root);actor.root.rotation.y=0;
      actor.setStoryPose('captive');actor.update(1,false);render(.49,500,720,1.05,2.62);
      actor.setStoryPose('standing');actor.root.rotation.y=0;
      for(let i=0;i<47;i++)actor.update(i/60,true,{x:0,z:6},1/60);
      render(1.18,500,720,1.44,3.32);
      scene.remove(actor.root);actor=mother;scene.add(actor.root);
      actor.root.rotation.y=0;actor.update(1.2,false);render(-.63,500,720);
    };
  });
  await page.screenshot({path:'assets/ha-ly-lien-preview.png'});
  await page.setViewportSize({width:1500,height:720});await page.evaluate(()=>window.poses());
  await page.screenshot({path:'assets/ha-ly-lien-motion.png'});
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
