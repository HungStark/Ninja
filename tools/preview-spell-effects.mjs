import {build} from 'esbuild';
import fs from 'node:fs/promises';
import '../game-core.js';
import arsenal from '../src/guardian-arsenal.json' with {type:'json'};
const items=SealGameCore.spells.map(({id,name,element})=>({id,name,element}));
for(const [element,group] of Object.entries(arsenal))
  for(const {type:id,name} of group.skills)items.push({id,name,element});
for(const [key,name] of Object.entries({slam:'Thiên giáng chấn địa',columns:'Cổ thạch trồi dậy',breath:'Cổ thạch tức',armor:'Giáp hộ vệ (đang khóa)',lanes:'Thạch trận khe hở'}))
  items.push({id:'nameless-'+key,name,element:'nameless'});
const script=`
import * as T from 'three';
import {createEffectPool} from './src/technique-meshes.js';
const items=${JSON.stringify(items)};
const elements={fire:'Hỏa',water:'Thủy',lightning:'Lôi',wind:'Phong',earth:'Thổ',light:'Quang',dark:'Ám',wood:'Mộc',ice:'Băng',nameless:'Vô Danh'};
const $=id=>document.getElementById(id);
const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
const scene=new T.Scene(),pool=createEffectPool(scene,1);
const camera=new T.OrthographicCamera(-1,1,1,-1,.1,100);
const box=new T.Box3(),center=new T.Vector3(),size=new T.Vector3();
const shot=new URLSearchParams(location.search).get('sheet');
const stage=$('stage'),canvas=renderer.domElement;
let start=0,angle=.41,tilt=.39,playing=!matchMedia('(prefers-reduced-motion:reduce)').matches;
let time=0,previous=0,group=[],current,drag=null;
function draw(item,yaw,pitch,w,h,t){
  if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
  pool.begin(t);const m=pool.draw(item.id,[0,0,0]);pool.end();
  box.setFromObject(m,true).getCenter(center);box.getSize(size);
  const half=Math.max(size.x,size.y,size.z)*.72*Math.max(1,h/w);
  camera.left=-half*w/h;camera.right=-camera.left;camera.top=half;camera.bottom=-half;
  camera.position.setFromSphericalCoords(10,Math.PI*.5-pitch,yaw).add(center);
  camera.lookAt(center);camera.updateProjectionMatrix();renderer.render(scene,camera);
}
function paint(){
  const d=Math.min(devicePixelRatio,1.75);
  draw(current,angle,tilt,Math.round(stage.clientWidth*d),Math.round(stage.clientHeight*d),time);
}
function pick(i){
  current=group[(i+group.length)%group.length];angle=.51;tilt=.46;
  $('title').textContent=current.name;
  $('caption').textContent=elements[current.element]+'   /   '+String(items.indexOf(current)-start+1).padStart(2,'0')+'   ·   '+(start?85:45);
  for(const button of $('list').children)button.classList.toggle('selected',button.dataset.id===current.id);
  if(!shot)paint();
}
const thumbs=new Map();
function load(){
  group=items.slice(start,start?130:45).filter(i=>!$('filter').value||i.element===$('filter').value);
  $('list').replaceChildren();
  for(const item of group){
    if(!thumbs.has(item.id)){
      draw(item,.45,.48,316,180,.42);
      thumbs.set(item.id,canvas.toDataURL());
    }
    const btn=document.createElement('button'),im=new Image();
    im.src=thumbs.get(item.id);btn.dataset.id=item.id;
    btn.append(im,item.name);btn.onclick=()=>pick(group.indexOf(item));$('list').append(btn);
  }
  $('list').scrollTop=0;pick(0);
}
function select(i){
  start=i;
  $('seal').classList.toggle('selected',!i);$('beast').classList.toggle('selected',!!i);
  $('filter').replaceChildren(new Option('Tất cả hệ',''));
  for(const id of new Set(items.slice(start,start?130:45).map(i=>i.element)))$('filter').add(new Option(elements[id],id));
  load();
}
$('seal').onclick=()=>select(0);$('beast').onclick=()=>select(45);$('filter').onchange=load;
function step(d){pick(group.indexOf(current)+d);document.querySelector('#list .selected').scrollIntoView({block:'nearest'});}
$('next').onclick=()=>step(1);$('back').onclick=()=>step(-1);
function label(){$('play').textContent=playing?'Tạm dừng':'Phát';}
$('play').onclick=()=>{playing=!playing;label();};label();
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,angle,tilt];};
canvas.onpointermove=e=>{
  if(!drag)return;
  angle=drag[2]-(e.clientX-drag[0])*.012;
  tilt=T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*.01,-1.49,1.49);paint();
};
canvas.onlostpointercapture=()=>drag=null;
function frame(now){
  const dt=Math.min(.06,(now-previous)*.001);previous=now;
  if(playing){if(!drag)angle+=dt*.39;time+=dt;paint();}
  requestAnimationFrame(frame);
}
if(shot)document.body.classList.add('sheet');else stage.append(canvas);
select(shot==='beast'?45:0);
if(!shot){window.onresize=paint;requestAnimationFrame(frame);}
document.body.dataset.ready='1';
`;
const js=(await build({stdin:{contents:script,resolveDir:process.cwd()},bundle:true,minify:true,write:false})).outputFiles[0].text;
const dir='test-results/spell-effects';
await fs.mkdir(dir,{recursive:true});
await fs.writeFile(dir+'/index.html',`<!doctype html><html lang="vi"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Cửu Ấn · Hiệu ứng 3D</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#090f18;color:#f6ede1;font:15px 'Segoe UI',sans-serif}
header,footer{display:flex;align-items:center;justify-content:center;gap:10px}
header{height:74px;border-bottom:1px solid #253445;padding:0 3%}
b{color:#f2ca89;letter-spacing:.22em;font-size:16px;margin-right:auto}
button,select{font:600 14px 'Segoe UI',sans-serif;color:#c5d2de;background:#111f30;border:1px solid #2b3b50;padding:10px 16px;border-radius:7px;cursor:pointer}
button:hover,.selected{background:#2a2930;border-color:#b69159;color:#ffe2aa}
main{display:grid;grid-template-columns:1fr min(40%,570px);height:calc(100dvh - 74px)}
section{display:grid;grid-template-rows:auto 1fr auto;min-height:0;text-align:center;padding:6vh 0;background:radial-gradient(ellipse,#1c3245,transparent 68%)}
#caption{color:#dfbb82;font-weight:600;text-transform:uppercase;letter-spacing:.18em}
h1{font-size:clamp(22px,3vw,38px);margin:10px 0}
#stage{position:relative;min-height:0}
canvas{display:block;position:absolute;width:100%;height:100%;cursor:grab;touch-action:none}
small{display:block;color:#a3b4c8;margin:14px 0}
#list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(45%,150px),1fr));align-content:start;overflow:auto;gap:9px;padding:16px}
#list button{background:radial-gradient(ellipse at 50% 40%,#1e354b,#0e1724);padding:5px 4px 13px;font-size:13px}
img{width:100%;display:block}
@media(max-width:790px){header{flex-wrap:wrap;height:auto;padding:10px}b{display:none}main{grid-template-columns:100%;grid-template-rows:55% 45%;height:calc(100dvh - 90px)}button,select{padding:7px;font-size:12px}section{padding:10px}small{display:none}}
.sheet section,.sheet select,.sheet header button:not(.selected){display:none}
.sheet main{display:block;height:auto}.sheet #list{grid-template-columns:repeat(5,1fr);overflow:visible}
.sheet #list button{font-size:16px;color:#f9eacc;border-color:#243649}
</style>
<header><b>CỬU ẤN　 /　 HIỆU ỨNG 3D</b><button id="seal">Kết ấn · 45</button><button id="beast">Linh thú · 84 + 1 khóa</button><select id="filter"></select></header>
<main><section><div><div id="caption"></div><h1 id="title"></h1></div><div id="stage"></div>
<div><footer><button id="back" aria-label="Trước">←</button><button id="play"></button><button id="next" aria-label="Sau">→</button></footer>
<small>Kéo để xoay · Chỉ hiển thị lớp hiệu ứng 3D được dựng trong Blender</small></div></section>
<div id="list"></div></main><script>${js.replaceAll('</script>','<\\/script>')}</script></html>`);
