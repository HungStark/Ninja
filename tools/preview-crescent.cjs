// Render through the in-game skinning and animation paths.
const {chromium}=require('playwright');
const js=require('esbuild').buildSync({stdin:{contents:`
  import * as T from 'three';
  import {createHero} from './src/hero.js';
  Object.assign(window,{T,createHero});`,resolveDir:process.cwd()},bundle:true,format:'iife',write:false}).outputFiles[0].text;
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1100,height:960}});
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
    let actor=createHero({crescentModel:'crescent-leader',outlineWidth:.85});
    await actor.ready;
    if(!actor.modelReady)throw Error('Leader did not load');
    const scene=new T.Scene(),renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
    const light=new T.DirectionalLight(0xfff7f2,1.45);light.position.set(-3,5,4);
    scene.add(actor.root,light,new T.HemisphereLight(0xffffff,0xd7d8ed,1.75));
    function render(angle,w=550,h=960,center=1.435,height=3.23){
      const a=height*w/h/2,camera=new T.OrthographicCamera(-a,a,height/2,-height/2,.01,15);
      camera.position.set(0,center,6);
      actor.root.rotation.y=angle;
      renderer.setSize(w,h);actor.setInkViewport(w,h);
      renderer.render(scene,camera);
      const image=document.createElement('img');image.src=renderer.domElement.toDataURL();document.body.appendChild(image);
    }
    window.lineup=async(close)=>{
      document.body.replaceChildren();
      for(const [i,crescentModel] of ['crescent-deputy-light','crescent-deputy-wood','crescent-deputy-ice','crescent-leader'].entries()){
        scene.remove(actor.root);
        actor=createHero({crescentModel,outlineWidth:.8});
        await actor.ready;
        if(!actor.modelReady)throw Error('Cannot render '+crescentModel);
        scene.add(actor.root);actor.update(0,false,null,0);
        if(close)render(.13-i*.08,380,480,2.5,1.11);
        else render(0,380,780,1.48,3.32);
      }
    };
    actor.update(0,false,null,0);render(0);render(Math.PI);
    window.poses=()=>{
      document.body.replaceChildren();
      actor.root.rotation.y=0;
      actor.playCombatAction('seal');actor.update(.2,false,null,.2,false,{pose:1,ready:true});render(-.3,480,780);
      actor.playCombatAction('cast');actor.update(.3,false,null,.13,false,{});render(.65,480,780);
      actor.resetCombat();actor.root.rotation.y=0;
      for(let i=0;i<47;i++)actor.update(i/60,true,{x:0,z:6},1/60,true);
      render(1.17,480,780);
    };
  });
  if(process.argv.includes('--officers')){
    for(const close of [true,false]){
      await page.setViewportSize({width:1520,height:close?480:780});
      await page.evaluate(close=>window.lineup(close),close);
      await page.screenshot({path:'assets/crescent-officers-'+(close?'faces':'lineup')+'.png'});
    }
    return;
  }
  await page.screenshot({path:'assets/crescent-leader-preview.png'});
  await page.setViewportSize({width:1440,height:780});await page.evaluate(()=>window.poses());
  await page.screenshot({path:'assets/crescent-leader-motion.png'});
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
