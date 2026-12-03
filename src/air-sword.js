import {SWORD_SWINGS,smooth} from './sword-combo.js';

export const AIR_SWORD_HITS=[.195,.420,.645,.885];
const sides=[0,Math.PI,Math.PI*.5,-Math.PI*.5];
const choreography=[0,1,0,2];
const mix=(a,b,t)=>a+(b-a)*t;

export function airSwordFrame(combo,target,time){
  const index=AIR_SWORD_HITS.findIndex((contact,i)=>i===3||time<=contact+.048);
  const impact=AIR_SWORD_HITS[index],start=index?AIR_SWORD_HITS[index-1]+.048:0;
  const u=smooth((time-start)/((impact-start)*.85)),angle=index?mix(sides[index-1],sides[index],u):sides[0];
  const [x,,z]=combo.forward,radius=1.58+(index?Math.sin(Math.PI*u)*.28:0);
  const offset=[(x*Math.cos(angle)+z*Math.sin(angle))*radius,0,(z*Math.cos(angle)-x*Math.sin(angle))*radius];
  const destination=[target[0]+offset[0],target[1]+.13+Math.sin(Math.PI*u)*.19,target[2]+offset[2]];
  if(index===0&&time<impact){
    for(let i=0;i<3;i++)destination[i]=mix(combo.from[i],destination[i],u);
    destination[1]+=Math.sin(Math.PI*u)*.55;
  }
  const dx=target[0]-destination[0],dz=target[2]-destination[2],length=Math.hypot(dx,dz)||1;
  const facing=[dx/length,0,dz/length],swing=SWORD_SWINGS[choreography[index]];
  const age=time<=impact?swing.contact*Math.max(0,(time-start)/(impact-start)):
    mix(swing.contact,swing.active[1]+.05,smooth((time-impact)/.05));
  return {index:choreography[index],side:index,age,facing,destination,air:true,linked:true};
}
