// One palette per stretch. All placement is relative to the outside edge
// of the road so that even the widest junctions keep their sight lines.
const palettes=[
  // horizon, ground, road, mountains, timber, accent, particles
  'ffb075 81422d b38360 512b41 852226 ffbb48 ff8d25',
  'dd8055 573534 815245 482e42 942d25 ff9f32 ffd851',
  '71304a f45818 533b44 382639 79232d ffac36 ffd049',
  '978db4 514464 807695 372e56 5b498e 97dcff c9d9ff',
  '716898 393b59 605e81 383354 513e88 c6acff c6d9f9',
  'b3aecf 756799 817aa2 594b74 65519d eacfff ddeafa',
  'b9e5ec 87b84d d9b875 70a384 32776c ffe398 fffcc9',
  '8ed9dc 74a95f d2ad7e 467967 236a68 ffd17a f6eebe',
  'ffdeb4 8cb194 9d7457 487470 306d62 ffd481 fffedf',
  'ffce8e c77d46 ecb576 b45636 8f4431 ffd380 ffcb89',
  'ecac6e 994738 c28a5b 763c33 783f30 f4c073 f8aa60',
  '403958 28273d 574e64 29233a 654453 61f4e1 86ffff',
  'b5d799 49733f b38e56 285543 61452a d5fb6d d0ff68',
  '9bbf85 274a3b 92623b 214534 4e5636 fdeb7a fff77d',
  '497f78 294b47 638078 233f46 41533c a8fa6c 8cff9b',
  'e1f3ff d6e7f1 eef6fc 82a7c0 536486 ffcd72 ffffff',
  '879dc4 93bbdc c6dff1 506481 443856 ffd273 ffffff',
  '334d7c 265174 839fc1 223559 323253 60ffdb e5ffff',
  'ffedb7 85cdd1 e8d9ae b5a476 b98a41 fffff4 ffffbb',
  'c9a084 b59779 c8b899 836765 725168 ffe790 ffc06c',
  'ffe4a0 87c0cb ece7c9 b99f73 c08b3b ffffaa fff9da',
  '674472 302538 544361 241e39 4d294e c888fc f48de3',
  '543453 251d35 46354c 291933 552036 e05091 fd6ca7',
  '452043 281632 382b4a 21132b 752745 ff5685 ff699d'
].map(row=>row.split(' ').map(hex=>'#'+hex));

const bridges=new Set([6,9,12,15,17,21,22,24,27]);
export function regionStyle(zone){
  if(zone<4)return null;
  const [fog,lawn,road,ridge,paint,accent,motes]=palettes[zone-4];
  const plank=({6:'#66464f',9:'#8b86b2',12:'#a97e5c',15:'#5d5369',17:'#a06f49',21:'#8daacb',22:'#eddfb5',24:'#e6e2c6',27:'#403553'})[zone];
  return {fog,lawn,road,ridge,paint,accent,motes,plank,bridge:bridges.has(zone),night:[6,7,8,15,18,20,21,25,26,27].includes(zone)};
}

export function dressRegion(ctx){
  const {stage,style,land,kit,box,rock,log,put,rand,light,sun}=ctx;
  const {zone:q,village:v,n}=stage;
  const {lawn,ridge,paint,accent}=style;
  const shine='!'+accent,ink='#261c34',gold='#e6ac59';
  const sails=[];
  const place=(model,x,y,z,scale=1,angle=-Math.sign(x)*Math.PI/2)=>kit.place(land,model,x,y,z,angle,scale);
  const disc=(c,x,y,z,size)=>log(c,x,y,z,size,.12,size,0,0,Math.PI/2);
  const hoop=(c,x,y,z,size,rz=0)=>put(4,c,x,y,z,size,size,1,rz);
  const crystal=(x,z,size,color=shine)=>{
    for(let i=-1;i<=1;i++)put(5,i?accent:color,x+i*size*.22,size*.36,z+i*.23,size*.15,size*(i?.41:.71),size*.17,-i*.36);
  };
  const banner=(x,z,occupied=false)=>{
    log(ink,x,2.8,z,.14,5.6,.14);
    box(gold,x,5.45,z,1.6,.11,.11);
    box(occupied?ink:paint,x,3.97,z,1.28,2.87,.09);
    disc(shine,x,4.21,z+.064,.75);
    if(occupied)disc(ink,x+.14,4.34,z+.09,.69);
    box(gold,x,2.76,z+.05,1.29,.07,.08);
  };
  const pillar=(x,z,h)=>{
    log('#ffeac1',x,h/2,z,1.22,h,1.22);
    for(const y of [.45,h-.83,h-.34])log(gold,x,y,z,1.62,.35,1.62);
    put(5,shine,x,h+.72,z,.51,1.02,.51);
  };
  const pine=(x,z,s)=>place('FrostPine',x,0,z,s,z);
  const oak=(x,z,s)=>place('GreatOak',x,0,z,s,z);
  function side(k,j,i,x,z,h,edge){
    const a=k*(edge+4.6),b=a+k*6,s=.76+rand(i)*.33;
    const r=Math.abs(i),t=r%4;
    if(q!==9&&q!==12&&q!==27&&q!==21){
      const tall=v==='earth'||q===26;
      rock(ridge,b+k*(8+rand(i)*9),0,z,16,h*(tall?5:2.4),16);
    }
    if(v==='fire'){
      if(q===4||q===5&&t===0)place('Maple',a,0,z,s*1.22,i);
      if(q===5&&t!==0){
        place('EmberKeep',a,0,z,s*.91);
        if(t===2){
          log(ink,b,5,z,1.8,10,1.8);
          for(let l=0;l<6;l++)rock('#523540',b-l*.34,10+l*.84,z,1.5+l*.42,1.65+l*.34,1.7+l*.4);
          box('!#ff8621',a-k*2.5,1,z,1,1.35,1.65);
        }
      }
      if(q===6){
        rock(ridge,a,-.3,z,5,h*.7,5);
        if(!t)place('EmberKeep',b,1.2,z,1.42);
        else if(t===1)put(3,ink,a,3,z,2,6,2);
        box('!#ffb02a',x,.01,z,.38,.04,4,.02,.42);
      }
    }else if(v==='lightning'){
      if(q===8&&t!==0)place('StormKeep',a,0,z,s);
      else{
        if(q===9)rock(ridge,a,-3,z,6,6,7);
        if(t%2===0){
          log(ink,a,h*.55,z,.66,h*1.1,.66);
          for(let l=0;l<5;l++)log(l%2?gold:shine,a,h*.8+l*.48,z,2.5-l*.25,.19,2.5-l*.25);
          put(5,shine,a,h+2,z,.44,2.2,.44);
        }else crystal(a,z,q===9?7:3,'!#b08aff');
      }
      if(q===7&&t===1)banner(b,z);
    }else if(v==='wind'){
      if(q!==12&&t===0){
        const angle=-k*.42;
        place('HillMill',a,0,z,s,angle);
        sails.push(place('MillSails',a+2.6*s*Math.sin(angle),6*s,z+2.6*s*Math.cos(angle),s,angle));
      }else if(q===11&&t===2)place('CanopyHall',a,0,z,s);
      else if(q!==12){
        rock('#739840',b,-.8,z,11,4,10);
        if(t===3)oak(b,z,s);
        for(let l=0;l<16;l++)rock(l%3?'#ffe481':'#fffbde',a+k*(rand(i+l)*4-2),.25,z+rand(l-i)*6,.28,.33,.28);
      }else{
        rock(ridge,b,-10,z,8,h*4,8);
        if(!t)for(let m=0;m<9;m++)log('#754431',b,h*2-10+m*.16,z,7+m*.24,.26,7+m*.24,0,m*.66);
      }
      if(q===11||t===2)banner(a-k*1.85,z);
    }else if(v==='earth'){
      if(q!==15){
        for(let m=0;m<4;m++)log(m%2?'#a94c33':ridge,b,m*h*.69,z,11-m,h*.75,10-m);
        if(q===14){
          for(let m=0;m<3;m++){
            box(m===1?'#ce8351':'#d49c6a',a+k*m*.55,1.7+m*3.27,z,5,3.32,5.5);
            box(paint,a+k*m*.55,3.28+m*3.27,z,5.3,.28,5.8);
            for(const dz of [-1.4,0,1.4])box(ink,a+k*(m*.55-2.53),1.98+m*3.27,z+dz,.13,1,.71);
          }
        }else{
          log('#416947',a,1,z,.52,2.3,.52);
          for(const l of [-1,1]){
            log('#557b49',a+l*.32,1+l*.19,z,.28,.94,.28,1.57);
            log('#557b49',a+l*.68,1.4+l*.19,z,.29,.93,.29);
          }
        }
      }else{
        rock(ridge,b,2,z,13,26,14);rock(ridge,a,14,z,18,6,12);
        crystal(a,z,3+t);
        for(const l of [-1,1])box(ink,a-k*2.3+l*.61,.12,z,.1,.16,6.2);
        for(let m=0;m<6;m++)box('#75503c',a-k*2.3,.06,z+m-3,1.8,.13,.21);
      }
    }else if(v==='wood'){
      if(q===17){
        log('#634231',a,-1,z,3,22,3);
        log('#906347',a,1,z,7,.54,7);
        if(t%2===0)place('CanopyHall',a,1.21,z,.91);
        else oak(a,z,1.71);
      }else{
        oak(a,z,1.2+s*.57);oak(b,z,2+s*.59);
        for(let l=0;l<4;l++){
          const p=a+k*(rand(i+l)-2.4);
          log('#e4c67d',p,.35,z+l,.15,.73,.15);
          rock(l%2?shine:'#ff9056',p,.74,z+l,.68,.4,.68);
        }
        if(q===18){
          const c=n>=184&&!ctx.cured?'#51214c':'#5c7545';
          for(const l of [-1,1])log(c,a-k*1.2,1.43,z+l,1,5,1,l*.48,0,l*.72);
        }
      }
    }else if(v==='ice'){
      if(q===20&&t!==0)place('WinterLodge',a,0,z,s);
      else if(q===21){
        rock('#bce4f5',b,-1,z,12,5,9);
        crystal(b,z,h,'#95d6f3');
        if(t===1){
          log('#5e3841',a,0,z,3.6,2,8);log('#442933',a,4,z,.22,8,.22);
          box('#dbcbb3',a,5,z,.12,4,4.2,0,.27);
        }
      }else{pine(a,z,s);pine(b,z-2,s*1.62);}
    }else if(v==='light'){
      if(q===22||q===24){
        if(t%2===0)pillar(a,z,8+t);
        else place('SunHall',b,0,z,s*1.35);
      }else{
        place('SunHall',a,0,z,s*.86);
        if(!ctx.cured)for(let l=0;l<5;l++)box(ink,a-k*2.91,1.85,z-1+l*.41,.1,3.77,.1);
      }
      if(t%2!==0)banner(a-k*1.8,z,!ctx.cured);
    }else{
      if(q===25){
        log('#24192f',a,3,z,.76,7,.7,k*.12);
        for(let l=0;l<6;l++){
          const dir=l%2?1:-1;
          log('#2e1f38',a+dir*1.04,3+l*.71,z,.34,3.35,.33,-dir*.84,0,l*.21);
          log('#24192f',a+dir*2.29,4.88+l*.71,z,.13,1.77,.16,-dir*.15);
        }
      }else if(q===26){
        place('MoonKeep',a,0,z,s*1.14);
        if(t%2)for(let l=0;l<14;l++)hoop(l%2?'#907998':'#544766',a-k*2.8,3+Math.sin(l*.26)*1.9,z+l*.45,.35,l);
      }else{
        rock(ridge,a,2+rand(i)*10,z,3,4.8,3);
        if(!t)put(5,shine,a,5,z,.16,9,.16,.1*k);
      }
      if(t===2)banner(a-k*1.8,z,true);
    }
  }

  // Large silhouettes outside the playable strip.
  if(v==='fire'){
    // Put the cone beyond both paths. Follow the slope with broken lava seams.
    for(let i=0;i<9;i++){
      const radius=24-i*2.25;
      log(i===8?'#361f38':ridge,-34,i*2.96,-64,2*radius,4,2*radius);
      for(const angle of [.16,.47,.85]){
        const a=angle+.04*Math.sin(i*1.8);
        box('!#ff7421',-34+Math.sin(a)*(radius+.48),i*2.96,-64+Math.cos(a)*(radius+.48),.58,4.2,.53,0,a,-.48);
      }
    }
    log('!#ff932a',-34,26,-64,12,1.2,12);
    for(let j=0;j<10;j++)rock('#5d3c50',-34+j*1.5,27+j*1.65,-64,6+j,6+j,6+j);
  }
  if(q===9||q===12||q===17||q===27){
    for(let j=0;j<30;j++)rock(q===27?'#56204c':lawn,(rand(j)-.5)*120,-9-rand(-j)*17,46-j*4,30,11,23);
  }
  if(v==='lightning'){
    for(let j=0;j<20;j++)rock(ridge,(rand(j)-.5)*105,20+rand(-j)*7,-20-j*3,32,9,22);
    for(const k of [-1,1])for(let j=0;j<7;j++)box(shine,k*(19+Math.sin(j)*2),20-2*j,-49,.21,3.2,.27,k*(j%2?.66:-.66));
  }
  if(q===15||q===18)sun.visible=false;
  if(q===18){
    oak(0,-75,7.5);
    if(ctx.cured)for(let i=0;i<28;i++){
      const x=(i%2?1:-1)*(12+rand(i)*2),z=-29+i*1.5;
      log('#66b553',x,.69,z,.18,1.51,.18);
      for(const sign of [-1,1])rock('#c1e85b',x+sign*.36,1.63,z,1.22,.45,.6,sign*.72);
    }
  }
  if(v==='light'){
    place('SunHall',0,0,-66,3.32,0);
    hoop(shine,0,19,-69,18);
    for(let j=0;j<16;j++)box(shine,Math.sin(j*.393)*20,19+Math.cos(j*.393)*20,-69,.43,4,.32,-j*.393);
  }
  if(v==='dark'){
    sun.visible=false;
    const z=q===27?-44:-52,y=q===27?11:15,x=q===27?0:6;
    disc('!#170e27',x,y,z,18);hoop('!#ff8594',x,y,z+.2,9.38);
    if(q===27){
      if(n===280){
        // The processional bridge ends at a circular altar behind the final boss.
        log('#251835',0,-.85,-15,36,1.54,36);
        for(const r of [14,16,17.7])put(4,shine,0,-.069,-15,r,r,1,0,0,-Math.PI/2);
        for(let j=0;j<18;j++){
          const a=j*Math.PI/9;
          if(Math.abs(Math.sin(a))<.58)continue;
          const px=16*Math.sin(a),pz=-15+16*Math.cos(a);
          log('#20122a',px,2.1,pz,1.4,4.3,1.4);
          put(5,shine,px,5,pz,.36,1,.36);
        }
      }
      for(const r of [6,10.8,13.8])hoop(r===6?'!#bc62ec':shine,x,y,z+.45,r);
      for(let j=0;j<24;j++){
        const t=j*Math.PI/12;
        put(5,shine,x+12.3*Math.sin(t),y+12.3*Math.cos(t),z+.64,.46,j%3?.7:1.55,.48,-t);
        rock('#281734',x+16*Math.sin(t),y+16*Math.cos(t),z+2,2.15,2.5,2);
      }
    }
  }
  const base=light.intensity;
  function animate(time){
    for(const m of sails)m.rotation.z=time*.68;
    if(v==='lightning')light.intensity=base+.46*Math.pow(Math.max(0,Math.sin(time*1.16)),16);
  }
  return {side,animate};
}
