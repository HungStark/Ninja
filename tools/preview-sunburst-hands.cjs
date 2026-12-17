const fs=require('node:fs/promises'),assert=require('node:assert/strict'),{chromium}=require('playwright'),{build}=require('esbuild');
(async()=>{
  const out='test-results/first-person-hands';await fs.mkdir(out,{recursive:true});
  const entry=`import * as T from 'three';
  import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
  import {createHands} from './src/hands.js';
  import {installForge} from './src/sunburst.js';
  import {ARM_GUARDS} from './src/equipment.js';
  window.run=async()=>{
    const rig=await createHands(),gltf=await new GLTFLoader().loadAsync('/hero.glb');
    installForge(gltf.scenes[1]);
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    const w=1200,h=720,cam=new T.PerspectiveCamera(68,w/h,.02,10);
    renderer.setSize(w,h);renderer.setClearColor('#958e83');rig.setInkViewport(w,h);
    cam.projectionMatrix.elements[9]=-.14;cam.layers.set(1);
    rig.root.traverse(o=>{if(o.isMesh)o.layers.set(1);});
    const rows=['bare-wrists','water-bracers','fire-bracers-elite','divine-ninja-bracers'];
    const c=document.createElement('canvas');c.width=1600;c.height=rows.length*409;
    const ctx=c.getContext('2d');
    for(const [i,id] of rows.entries()){
      const item=ARM_GUARDS.find(g=>g.id===id);rig.setArmguard(item);
      for(const [j,pose] of [-1,2].entries()){
        rig.update(pose<0?.12:.06,1,pose,false,false,0,true);
        renderer.render(rig.scene,cam);
        ctx.drawImage(renderer.domElement,140,288,920,432,j*800,409*i+39,800,376);
      }
      ctx.fillStyle='#292731';ctx.fillRect(0,i*409,1600,39);
      ctx.fillStyle='#ffdc98';ctx.font='bold 21px Arial';ctx.fillText(i===0?'Áo khoác · Chưa đeo giáp':item.name,22,i*409+27);
    }
    rig.setArmguard(null);
    const grid=document.createElement('canvas'),draw=grid.getContext('2d');
    const examples=[
      ['Phi tiêu',0,[.038,.077,.118,.185,.29]],
      ['Hỏa cầu','volley',[.046,.11,.175,.26,.34]],
      ['Lôi','lance',[.048,.109,.18,.265,.36]],
      ['Triệu hồi','thunder',[.055,.13,.21,.315,.42]],
      ['Chém ngang',1,[.064,.116,.15,.203,.285]],
      ['Chém ngược',2,[.064,.11,.175,.241,.328]],
      ['Bổ xuống',3,[.082,.163,.25,.318,.422]]
    ];
    grid.width=1800;grid.height=examples.length*205;
    for(const [row,[name,kind,times]] of examples.entries()){
      rig.clearEffects();rig.update(.52,0,-1,false,false,0,false);
      let last=0;
      if(!kind)rig.throwWeapon();
      if(typeof kind==='string')rig.cast({style:kind});
      for(const [col,age] of times.entries()){
        const swing=kind>0?{index:kind-1,age,serial:kind}:null;
        rig.update(age-last,age,-1,false,false,0,false,swing);
        last=age;
        renderer.render(rig.scene,cam);
        const x=col*360,y=row*205;
        draw.drawImage(renderer.domElement,0,55,1200,665,x,y,360,205);
        draw.fillStyle='#16242f';draw.fillRect(x,y,360,21);
        draw.fillStyle='#ffda92';draw.font='bold 14px Arial';draw.fillText(col===0?name:Math.round(age*1000)+' ms',x+10,y+15);
      }
    }
    const actions=grid.toDataURL().split(',')[1];
    return {actions,data:c.toDataURL().split(',')[1],bare:rig.hands.every(h=>!h.armguard&&h.wrapper.getObjectByName('wrist_cuff').visible)};
  }`;
  const bundle=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,write:false,format:'iife'});
  const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.route('**/*',route=>route.fulfill(route.request().url().endsWith('/hero.glb')?{path:'assets/hero-sunburst.glb'}:{contentType:'text/html',body:'<html></html>'}));
    await page.goto('http://localhost/hands');await page.addScriptTag({content:bundle.outputFiles[0].text});
    const r=await page.evaluate(()=>run());assert.deepEqual(errors,[]);assert.ok(r.bare);
    await fs.writeFile(out+'/actions.png',Buffer.from(r.actions,'base64'));
    await fs.writeFile(out+'/cuffs.png',Buffer.from(r.data,'base64'));console.log('PASS first-person rendering, armor swaps and cuff restoration');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
