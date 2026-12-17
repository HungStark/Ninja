import * as T from 'three';
import {COMBAT_RING} from './road-layout.js';

// Paint one ground decal for both surfaces. The outer stroke ends at the
// collision radius. Leave the village road and the training ground visible.
export function createCombatRing(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1536;
  const ctx=canvas.getContext('2d'),r=COMBAT_RING.radius;
  ctx.translate(768,768);ctx.scale(768/r,768/r);
  const line=(radius,width,color)=>{
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
    ctx.arc(0,0,radius,0,Math.PI*2);ctx.stroke();
  };
  line(r-.22,.44,'#263736df');
  line(r-.05,.065,'#ffe69e');
  line(r-.38,.05,'#e5c886');
  line(r-.62,.04,'#3c352b91');
  for(let i=0;i<96;i++){
    ctx.rotate(Math.PI/48);
    if(i%12){ctx.fillStyle='#e6cd93ba';ctx.fillRect(-.024,r-.29,.048,.15);continue;}
    ctx.save();ctx.translate(0,r-.48);ctx.rotate(Math.PI/4);
    ctx.fillStyle='#293734';ctx.fillRect(-.32,-.32,.64,.64);
    ctx.strokeStyle='#f8dc97';ctx.lineWidth=.05;ctx.strokeRect(-.26,-.26,.52,.52);
    ctx.fillStyle='#f5ce76';ctx.fillRect(-.1,-.1,.2,.2);ctx.restore();
  }
  line(1.8,.06,'#49392b66');line(1.65,.04,'#49392b66');
  for(let i=0;i<8;i++){
    ctx.rotate(Math.PI/4);ctx.beginPath();ctx.moveTo(0,1.53);
    ctx.lineTo(.23,.65);ctx.lineTo(0,.34);ctx.lineTo(-.23,.65);ctx.closePath();
    ctx.fillStyle='#49392b55';ctx.fill();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const ring=new T.Mesh(new T.PlaneGeometry(2*r,2*r),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.position.fromArray(COMBAT_RING.center);ring.position.y=.018;
  ring.name='combat-ring';ring.visible=false;
  return ring;
}
