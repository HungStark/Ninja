import * as T from 'three';
import {sunburstMaterial} from './sunburst.js';

const uniform=(coat,accent,motif)=>Object.freeze({coat,accent,motif,skin:'#f6b592',hair:'#50392e',hairStyle:'Hair'});
export const VILLAGE_NINJA_STYLES=Object.freeze({
  nameless:uniform('#87745e','#ffe2a6','knot'),
  water:uniform('#426d99','#b5edff','wave'),
  fire:uniform('#a25043','#ffce88','flame'),
  lightning:uniform('#735d9e','#ffe080','bolt'),
  wind:uniform('#36867d','#c0ffe0','spiral'),
  earth:uniform('#975f3e','#ffda9b','ridge'),
  wood:uniform('#507549','#c3ed97','leaf'),
  ice:uniform('#78adc4','#efffff','snowflake'),
  light:uniform('#c89c4b','#fff3b9','sun'),
  dark:uniform('#514463','#ebc6fc','moon')
});
export const CRESCENT_NINJA_STYLE=uniform('#302e3b','#e44952','crescent-legion');
const training=uniform('#808b73','#ece8ce','target');
export function ninjaUniform({id,village,faction}){
  if(faction==='crescent')return CRESCENT_NINJA_STYLE;
  if(id==='duel')return training;
  return VILLAGE_NINJA_STYLES[village]||VILLAGE_NINJA_STYLES.nameless;
}
const badgeCache=new Map();
function badge(style){
  if(badgeCache.has(style.motif))return badgeCache.get(style.motif);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d');
  c.fillStyle=new T.Color(style.coat).multiplyScalar(.42).getStyle();c.strokeStyle=style.accent;c.lineWidth=8;c.beginPath();c.arc(128,128,116,0,Math.PI*2);c.fill();c.stroke();c.lineWidth=13;c.lineCap=c.lineJoin='round';
  const path=points=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();};
  switch(style.motif){
    case 'crescent-legion':{
      // A filled crescent stays legible on small mobile characters.
      c.fillStyle="#fff3e8";c.beginPath();c.arc(124,128,86,0,Math.PI*2);c.fill();
      c.fillStyle=new T.Color(style.coat).multiplyScalar(.42).getStyle();c.beginPath();c.arc(170,112,78,0,Math.PI*2);c.fill();
      c.fillStyle=style.accent;c.beginPath();c.arc(124,128,78,0,Math.PI*2);c.fill();
      c.fillStyle=new T.Color(style.coat).multiplyScalar(.42).getStyle();c.beginPath();c.arc(170,112,85,0,Math.PI*2);c.fill();break;
    }
    case 'target':for(const r of [35,75]){c.beginPath();c.arc(128,128,r,0,Math.PI*2);c.stroke();}break;
    case 'wave':for(const y of [85,128,171]){c.beginPath();c.moveTo(55,y);c.bezierCurveTo(90,y-35,105,y+35,138,y);c.bezierCurveTo(165,y-30,180,y+25,202,y-7);c.stroke();}break;
    case 'flame':c.beginPath();c.moveTo(128,45);c.bezierCurveTo(160,95,194,111,180,162);c.bezierCurveTo(159,210,79,205,75,156);c.bezierCurveTo(71,126,107,99,102,83);c.lineTo(126,113);c.bezierCurveTo(146,90,118,69,128,45);c.stroke();break;
    case 'bolt':path([[149,45],[80,139],[128,139],[105,211],[182,111],[138,111],[149,45]]);break;
    case 'ridge':path([[51,171],[104,83],[137,134],[163,97],[209,171],[51,171]]);path([[79,195],[181,195]]);break;
    case 'spiral':c.beginPath();for(let i=0;i<100;i++){const a=i/99*Math.PI*4,r=8+i*.7,x=128+Math.cos(a)*r,y=128+Math.sin(a)*r;i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();break;
    case 'sun':c.beginPath();c.arc(128,128,39,0,Math.PI*2);c.stroke();for(let i=0;i<8;i++){const a=i*Math.PI/4;path([[128+Math.cos(a)*64,128+Math.sin(a)*64],[128+Math.cos(a)*88,128+Math.sin(a)*88]]);}break;
    case 'snowflake':for(let i=0;i<6;i++){const a=i*Math.PI/3,tip=[128+Math.cos(a)*85,128+Math.sin(a)*85],base=[128+Math.cos(a)*55,128+Math.sin(a)*55];path([[128,128],tip]);for(const sign of [-1,1])path([base,[base[0]+Math.cos(a+sign*.9)*25,base[1]+Math.sin(a+sign*.9)*25]]);}break;
    case 'leaf':c.beginPath();c.moveTo(70,186);c.bezierCurveTo(54,76,129,69,190,59);c.bezierCurveTo(195,130,169,207,70,186);c.stroke();path([[76,181],[166,88]]);path([[105,154],[99,112]]);path([[132,126],[165,130]]);break;
    case 'moon':c.beginPath();c.arc(132,128,77,Math.PI*.29,Math.PI*1.71);c.bezierCurveTo(90,100,88,159,179,188);c.stroke();break;
    default:path([[128,53],[201,128],[128,203],[55,128],[128,53]]);path([[87,128],[128,87],[169,128],[128,169],[87,128]]);
  }
  const texture=new T.CanvasTexture(canvas);texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;badgeCache.set(style.motif,texture);return texture;
}

// The identity is independent of the uniform, so a named ninja keeps the same
// face in dialogue, on the road, and when a fight begins.
const faces=[
  ['Sweep','#263548',.90,.95,-.002,'#32718a'],
  ['Hair','#48283a',1.12,.84,-.004,'#835824'],
  ['Tie','#362929',.91,1.07,.002,'#476759'],
  ['Sweep','#775335',1.08,.9,.001,'#6c432c'],
  ['Tie','#25263c',.84,1.13,.004,'#71629e'],
  ['Long','#98a9c0',.89,1.05,.002,'#375e8b'],
  ['Hair','#201e2b',1.16,.83,-.003,'#7b2930'],
  ['Sweep','#aca69f',.98,.82,-.004,'#5e576b'],
  ['Long','#392b47',.9,1.07,.002,'#9067ac']
];
const cast={'moc-an':0,'tu-khang':1,'thanh-vu':2,'academy-master':3,'linh-chi':4,'tuyet-nghi':5,'dieu-minh':6,'van-da':8,
  'plot-unknown':7,'plot-illusion':6,'crescent-infiltrator':1};
function identity(id){
  if(!id)return null;
  const hash=Array.from(id).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,13);
  return faces[cast[id]??hash%faces.length];
}
function shapeFace(o,[,,jaw,eye,brow,iris]){
  const {position:p,color}=o.geometry.attributes;
  const tint=new T.Color(iris);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i);
    if(o.userData.name==='Face'){
      p.setX(i,x*(1+(jaw-1)*T.MathUtils.smoothstep(1.605-y,0,.062)));
      if(y>1.65&&y<1.68&&color.getX(i)<.1)p.setY(i,y+brow*(1.7-20*Math.abs(x)));
    }else{
      p.setY(i,1.634+(y-1.634)*eye);
      const r=color.getX(i);
      if(r>.12&&r<.5)color.setXYZ(i,tint.r*r*6,tint.g*r*6,tint.b*r*6);
    }
  }
  o.geometry.computeVertexNormals();
}
function dye(m,color,base){
  const c=new T.Color(base);
  m.color.set(color);m.color.r/=c.r;m.color.g/=c.g;m.color.b/=c.b;
}
export function applyVillageNinjaStyle(model,profile){
  const style=ninjaUniform(profile),face=identity(profile.storyIdentity);
  const [hairStyle,hair]=face||[style.hairStyle,style.hair];
  const unused=[];
  model.traverse(o=>{
    if(!o.isMesh)return;
    const part=o.userData.name;
    if(['Hair','Sweep','Tie','Long'].includes(part)&&part!==hairStyle){unused.push(o);return;}
    o.castShadow=o.receiveShadow=true;
    o.frustumCulled=false;
    if(o.name.startsWith('NinjaVillageBadge')){
      o.material=new T.MeshBasicMaterial({name:'Badge',map:badge(style),alphaTest:.4,side:T.DoubleSide,toneMapped:false});
      o.userData.faction=profile.faction;
      o.castShadow=false;
      return;
    }
    o.material=sunburstMaterial(o.name);
    if(o.name==='Vest')dye(o.material,style.coat,training.coat);
    if(part===hairStyle)dye(o.material,hair,training.hair);
    if(face&&['Face','Blink'].includes(part)){
      o.geometry=o.geometry.clone();
      o.userData.privateGeometry=true;
      shapeFace(o,face);
    }
  });
  for(const o of unused)o.removeFromParent();
  model.userData.villageStyle={village:profile.village,faction:profile.faction,...style,hair,hairStyle,storyIdentity:profile.storyIdentity};
}
