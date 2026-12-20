// Positions use the arena floor at the caster as origin, +Z towards the aim.
// Only the camera, cinematic props and the caster's presentation rig are driven
// here. No shot updates, enemy simulation or damage are run by these timelines.
const pi=Math.PI,tau=2*pi,floor=[-pi/2,0,0];
const ease=(p,l=0,h=1)=>{const t=Math.min(1,Math.max(0,(p-l)/(h-l)));return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const offset=([x,y,z],i,j,k)=>[x+i,y+j,z+k];
const lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const overhead=(s,a,id,center,t,altitude)=>s.shot(a,id,offset(center,Math.sin(t)*5,altitude,-altitude*.38),center,57,-1,.12*(1-t));
function cast(s,a,p,focus,eye){
  const t=ease(p,0,.22);
  s.shot(a,'seal',offset(eye,-.7*t,.28*t,.3*t),focus,48+t*8);
  s.glow(focus,.36+t*1.42,a.color,.58);
}
function clouds(s,a,p,y){
  for(let i=0;i<17;i++){
    const angle=i*2.4,r=12+i%4*5;
    s.item('cloud'+i,'Ball',a.style==='thunder'?0x3e4160:0xdee6f1,[Math.cos(angle)*r,y+Math.sin(i*3.1)*3,Math.sin(angle)*r],[6+i%5,1.8+i%3,6],.35+p*.18);
  }
}
function bolt(s,p,id,from,to,width){
  const seed=id*9+Math.floor(p*42);
  s.ribbon(19,t=>{
    const d=Math.sin(t*pi),x=Math.sin(t*135+seed)*d;
    return [mix(from[0],to[0],t)+x*width*5,mix(from[1],to[1],t),mix(from[2],to[2],t)+d*Math.sin(seed+t*84)*width*4,width,.022,width*.6];
  });
}
function meteor(s,a,p){
  const up=ease(p,.12,.45),fire=ease(p,.56,.71);
  const ring=[0,32,4];
  if(p<.28){
    const tilt=ease(p,.1,.28);
    s.shot(a,'call',[2.2-tilt*1.7,.95+tilt*2,-3.05+tilt*2],[0,1.85+tilt*20,1+tilt*2],52+tilt*22);
    s.scatter(a,p,[0,0,0],1.6,3+p*10);
    s.glow([.48,3,.35],1.9,0xff8d28);
  }else if(p<.45){
    s.shot(a,'ascent',[.23,2+up**3*26,-1+up*4],[0,49,4],82,-1,.21*up);
  }
  if(p<.45){
    const r=1+ease(p,.08,.31)*12;
    s.item('solar','Seal',0xffab42,ring,r,1,[pi/2,0,p]);
    s.item('solarIn','Seal',0xffef93,offset(ring,0,-.3,0),r*.65,1,[pi/2,0,-p*1.7]);
    s.glow(ring,r*2,0xff7d32,.85);
    s.ribbon(1,t=>[.45*(1-t),3+t*29,.26+3.74*t,.06+.24*t,0]);
    clouds(s,a,p,35);return;
  }
  // Arrive at the real sky origin with the projectile's incoming speed.
  const rock=a.prop,progress=Math.max(0,(p-.48)/.52),dist=91*(1-progress**1.2);
  const pos=offset(a.skyStart,-a.axis.x*dist,-a.axis.y*dist,-a.axis.z*dist);
  rock.visible=true;rock.position.fromArray(pos);rock.quaternion.copy(a.aimRotation);
  rock.scale.setScalar(a.spell.size*1.35);
  rock.userData.ribbons.rotation.z=a.time*2+p*8;
  for(const child of rock.children)if(child===rock.userData.ribbons||child.isSprite||child.geometry===a.cone)child.visible=fire>.12;
  const orbit=ease(p,.56,.89),dive=ease(p,.76,.98);
  const cam=offset(pos,9*Math.cos(orbit*2.1),2.5-orbit*6+9*dive,-7+orbit*2);
  s.shot(a,p<.62?'orbit':p<.82?'reentry':'descent',cam,lerp(pos,a.target,dive*.33),53+fire*18,p<.815?0:-1,-.19+.28*orbit);
  s.glow(offset(pos,0,2,0),8+10*fire,0xff6428,.18+fire*.7);
  for(let i=0;i<16;i++)s.ribbon(14,t=>{
    const r=1.65*(1-t),angle=i*2.4+t*2+p*12,l=t*(10+i%6)*fire;
    return [pos[0]-a.axis.x*l+Math.cos(angle)*r,pos[1]-a.axis.y*l,pos[2]-a.axis.z*l+Math.sin(angle)*r,.26*(1-t)*fire,0,.12*(1-t)*fire];
  });
  if(p>.81)s.scatter(a,p,offset(pos,0,-8,0),5,12);
}
function tsunami(s,a,p){
  const rise=ease(p,.46,.79),sub=ease(p,.17,.35);
  if(p<.16)cast(s,a,p,[0,1.12,.58],[3.5,1.27,3.1]);
  else if(p<.35)s.shot(a,'pool',[1.8-1.7*sub,1.35-1.23*sub,-1+sub*2],[0,.04,2.45],62);
  else if(p<.56){
    const t=ease(p,.35,.56);
    s.shot(a,'underwater',[.3,-4+t*3,1],[0,3,3],72,1,.37-t*.52);
    s.vortex(p,[0,-4,2],2.5,7);
    s.scatter(a,p,[0,-3,3],2.8,7);
    s.glow([0,3,3],7,0x99ffff,.91);
    for(let i=0;i<29;i++){
      const x=Math.sin(i*7)*2.4,y=(p*14+i*.71)%6-3,z=1.8+Math.cos(i)*1.8;
      s.item('bubble'+i,'Ball',0xb5ffff,[x,y,z],.039+i%6*.018,.37);
    }
    return;
  }else{
    const top=ease(p,.56,.82),crest=ease(p,.79,.98);
    s.shot(a,'crest',[mix(-7.8,2.5,top),1+top*5.8,-1.7+top*5.2],lerp([0,2.8,4.6],a.target,crest*.68),64,-1,.13*(1-top));
  }
  s.item('tide','Pool',0x279ad7,[0,.09,1],.05+sub*5,.72,floor);
  for(let i=0;i<5;i++)s.item('wash'+i,'Ring',0xc2ffff,[0,.11,1],.1+sub*((i+p*8)%5),.77,floor);
  if(p>=.56){
    a.prop.visible=true;a.prop.position.set(0,.02,4.5*rise);a.prop.scale.set(.5+.5*rise,rise,.42+.58*rise);
    s.scatter(a,p,[0,4.36*rise,5],4,1.6);
  }
}
function thunder(s,a,p){
  if(p<.17)cast(s,a,p,[.28,2.58,.43],[2.5,1.53,2.45]);
  const climb=ease(p,.15,.37);
  if(p<.37){
    const end=[.25,3+climb*23,2];
    bolt(s,p,0,[.41,2.45+.43*climb,.5],end,.036);
    if(p>=.17)s.shot(a,'conductor',[1.45,2+climb*18,-1],end,69);
    s.glow(end,3,0xded5ff);return;
  }
  const [x,,z]=a.target,top=[x,13,z],t=ease(p,.35,.76);
  s.shot(a,p<.72?'storm':'strike',offset(top,7-3*t,1+9*t,-9+6*t),lerp(top,a.target,t*.85),66,p<.64?3:-1,.17*(1-t));
  for(let i=0;i<6;i++){
    const angle=tau*i/6+p*.83,point=offset(top,Math.cos(angle)*5,Math.sin(i*2.6),Math.sin(angle)*5);
    const power=ease(p,.37+i*.039,.45+i*.039);
    s.item('bolt'+i,'Ball',0xf0eaff,point,.22*power);
    s.glow(point,4*power,0xac83ff);
    if(power>.5)bolt(s,p,i,point,top,.09*power);
  }
  s.glow(top,7,0xb599ff);
  if(p>.74)bolt(s,p,10,top,[x,13-ease(p,.74,.99)*6.3,z],.17);
}
function windspirit(s,a,p){
  const t=ease(p,.13,.68),turn=ease(p,.51,.89),center=[-1.15,1.92,3.7];
  const leaf=[Math.sin(t*8)*1.25, .22+t*2,1+t*2.7+Math.cos(t*8)*.52];
  if(p<.16)cast(s,a,p,[0,1.82,.7],[3.55,1.66,1.6]);
  else if(p<.56)s.shot(a,'leaf',offset(leaf,1.4,.28,-1.27),leaf,54,-1,-.36*Math.sin(t*6));
  else s.shot(a,'guardian',offset(center,Math.sin(turn*2.65)*2.68,.34,-1.52-turn*2.08),center,51+turn*11);
  s.item('leaf','Leaf',0x9af954,leaf,.24*(1-turn),1,[.32,p*10,p*7]);
  s.vortex(p,[-1.15,0,3.7],.7+t*1.6,2+t*2,.32-turn*.16);
  s.scatter(a,p,[-1.15,0,3.7],1.7,4);
  if(p>.48){
    const model=a.prop;
    model.body.visible=true;model.body.position.fromArray(center);
    model.body.scale.setScalar(.32*ease(p,.48,.72));model.body.rotation.y=pi;
    a.spirit.update(model,a.time+p*2.3,turn>.7);
    s.glow(offset(center,0,0,1),3.3,0x76ffc8,.72);
  }
}
function earthgravity(s,a,p){
  const lift=ease(p,.13,.45),fracture=ease(p,.46,.74);
  const core=lerp([0,1.86,.74],offset(a.target,0,a.spell.liftHeight+1.72,0),lift);
  core[1]+=Math.sin(lift*pi)*.9;
  if(p<.16)cast(s,a,p,core,[1.35,1.91,2.85]);
  else if(p<.48)s.shot(a,'gravity',offset(core,1.8+lift*1.7,.72+lift*.75,-2.36),core,54,-1,-.18*lift);
  else if(p<.69)s.shot(a,'fracture',offset(core,1.36,.52,1),a.target,70,-1,-.23+fracture*.35);
  else{
    const run=ease(p,.68,.96);
    s.shot(a,'uplift',offset(a.target,4-run*5,.53+run*2.9,-3.8),offset(a.target,0,1+run*a.spell.liftHeight,0),68);
  }
  s.item('gravity','Ball',0x090417,core,.23+lift*.35);
  for(let i=0;i<3;i++)s.item('gravityRing'+i,'Ring',i===1?0xffae42:0xffe4a5,core,(.37+.46*lift)*(1+i*.35),.91,[i*.9+p*2,p*2-i,0]);
  s.glow(core,3,0xff8c2d,.64);
  if(p<.46)return;
  for(let i=0;i<22;i++){
    const r=.9+(i*1.3)%4.25,angle=i*2.4,dx=Math.cos(angle)*r,dz=Math.sin(angle)*r;
    s.ribbon(10,t=>[a.target[0]+fracture*t*dx+.13*Math.sin(i+t*18),a.target[1]+.06,a.target[2]+fracture*t*dz,.059,.023,.05]);
    const h=ease(p,.61+(i%5)*.04,1);
    s.item('stone'+i,'Basalt',i%2?0x735845:0x513b36,offset(a.target,dx,h*5-r*.05,dz),(.19+i%5*.14)*fracture,1,[i+h,i*4,h*3]);
  }
}
function woodseed(s,a,p){
  const seed=[0,1.4-ease(p,0,.2)*1.31,.86],rise=ease(p,.51,.84);
  if(p<.19)cast(s,a,p,seed,[1.9,1.07,2.32]);
  else if(p<.63){
    const run=ease(p,.22,.61);
    s.shot(a,'below-ground',[2.9-run*1.2,2.9-run*1.35,-3.2+run*6],[0,.15,1+run*4.8],63,2,-.26*run);
  }else overhead(s,a,'sprout',a.center,rise,5+rise*18);
  s.item('kernel','Ball',0xeaff8d,seed,[.14,.23,.15]);
  s.glow(seed,1.1,0x98ff49,.7);
  const center=p<.63?[0,0,1]:a.center;
  const radius=p<.63?ease(p,.17,.61)*8:a.radius*ease(p,.53,.94);
  s.item('roots','Root',0x735125,offset(center,0,.12,0),Math.max(.01,radius),1,floor);
  for(let i=0;i<12;i++){
    const angle=i*tau/12,x=Math.cos(angle)*radius,z=Math.sin(angle)*radius;
    s.ribbon(22,t=>[center[0]+x*t+.12*Math.sin(t*14+i),.13+center[1]+.11*Math.sin(i+t*9),center[2]+z*t,.048,.027,.047]);
    s.glow(offset(center,x,.2,z),3.1,0xb1ff57);
    if(rise>0)s.item('bud'+i,'Leaf',0xa5ef3a,offset(center,x,rise,z),rise*.74,.95,[.44,i,.66]);
  }
}
function snowstorm(s,a,p){
  const freeze=ease(p,.21,.42),fall=ease(p,.46,.76),spread=ease(p,.71,.99);
  const flake=[.04+.45*Math.sin(fall*5),2.08-1.97*fall,.87+fall*2];
  if(p<.16)cast(s,a,p,flake,[1.12,2.19,2.33]);
  else if(p<.46)s.shot(a,'crystal',offset(flake,.65-freeze*.63,.06,1.31-freeze*.64),flake,43,3,-.18*freeze);
  else if(p<.75)s.shot(a,'snowfall',offset(flake,.6,.42,-1.18),flake,51,-1,.13*fall);
  else overhead(s,a,'frost',lerp(flake,a.center,spread),spread,2.3+spread*25);
  s.item('drop','Ball',0xaee9ff,flake,.128*(1-freeze),.87);
  s.item('flake','Crystal',0xe9ffff,flake,(.18+.14*freeze)*freeze,.98,[fall*pi*.5,.08,p*4]);
  s.glow(flake,1.7,0x7acfff,.64);
  if(freeze>.95)s.scatter(a,p,offset(flake,0,-.6,0),1+spread*13,3+spread*7,true);
  if(spread>0){
    const r=spread*a.radius;
    s.item('freeze','Pool',0x78ccff,offset(a.center,0,.065,0),r,.59,floor);
    s.item('fieldFlake','Crystal',0xdbffff,offset(a.center,0,.086,0),r,.92,floor);
    s.item('frost','Ring',0xffffff,offset(a.center,0,.1,0),r,1,floor);
  }
}
function jacob(s,a,p){
  const climb=ease(p,.12,.45),align=ease(p,.46,.8),strike=ease(p,.79,.99);
  const spark=lerp([.42,2.03,.81],offset(a.target,0,82,0),climb);
  if(p<.16)cast(s,a,p,spark,[1.17,2.29,2.61]);
  else if(p<.4)s.shot(a,'ascent',offset(spark,1.34,-1.05,-2.5),spark,55,p>.27?3:-1);
  else{
    const eye=offset(a.target,14*(1-align)+.4,88-strike*38,-13+align*10);
    s.shot(a,'alignment',eye,offset(a.target,0,64-53*align,0),64,p<.58?3:-1,.3-.43*align);
  }
  s.item('sun','Ball',0xfffbd4,spark,.11+climb*.46);
  s.glow(spark,2+climb*12,0xffe479);
  for(let i=0;i<5;i++){
    const r=ease(p,.35+i*.049,.57+i*.041)*(3+i*1.75);
    const center=offset(a.target,(1-align)*Math.sin(i*3)*4,78-i*7,0);
    s.item('gate'+i,'Seal',i%2?0xffb735:0xffffca,center,r,1,[pi/2,0,p*(i%2?1:-1)]);
    s.glow(center,r*2.5,0xffdb82,.35);
  }
  if(strike>0){
    s.item('pillar','Ball',0xfffee0,offset(a.target,0,82-strike*19,0),[.68,19*strike,.68]);
    s.glow(offset(a.target,0,82-strike*38,0),14,0xffde72);
  }
}
function domain(s,a,p){
  const pool=ease(p,.09,.34),night=ease(p,.38,.61),returning=ease(p,.64,.8),spread=ease(p,.72,.97);
  if(p<.14)cast(s,a,p,[0,1.31,.51],[1.85,1.4,-2.85]);
  else if(p<.34)s.shot(a,'shadow',[1.28-pool,.12+(1-pool)*1.53,-1.3+pool*2],[0,.03,1.64],58,-1,-.25*pool);
  else if(p<.48)s.shot(a,'reflection',[.3,1.47,2],[0,1.7,6],68,-1,pi);
  else if(p<.74){
    s.shot(a,'abyss',[.1,1.77,night*1.48+returning*2],[0,1.58,7],62,3,pi*(1-night));
    for(let i=0;i<7;i++){
      const x=Math.sin(i*7)*3.8,y=Math.sin(i*17)*.29,z=6+i*.68;
      s.hound(i,x,y,z);
      s.glow([x,y+1,z+1.2],3,0x9f2be3,.72);
    }
    return;
  }else overhead(s,a,'eclipse',a.center,spread,3+spread*25);
  const center=lerp([0,0,.25],a.center,spread),r=pool*2.6+(a.radius-2.6)*spread;
  s.item('ink','Pool',0x080416,offset(center,0,.063,0),r,.91,floor);
  s.item('edge','Seal',0xa24fed,offset(center,0,.088,0),r,.77,[-pi/2,0,p]);
  s.scatter(a,p,center,r,1.2+2*spread);
}
export const shots={
  meteor:[2.8,0xff712c,meteor],tsunami:[2.2,0x36ccff,tsunami],thunder:[2,0xb58fff,thunder],
  windspirit:[2.3,0x68ffbc,windspirit],earthgravity:[2.5,0xffb34d,earthgravity],woodseed:[2.4,0xa4f363,woodseed],
  snowstorm:[2.2,0x81dcff,snowstorm],jacob:[2.5,0xffd169,jacob],domain:[2.7,0xa64fff,domain]
};
