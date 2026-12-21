import * as T from 'three';
import {createEffectPool} from './technique-meshes.js';

const raise=(p,y)=>[p[0],p[1]+y,p[2]];
const clamp=x=>Math.max(0,Math.min(1,x));
const groundPoint=(p,y=.035)=>[p[0],y,p[2]];
const projectiles={volley:['fire-volley',.36],dragon:['fire-lance',.92],meteor:['fire-meteor',1.8],
  boat:['water-volley',2.09],lance:['lightning-lance',.76],windslash:['wind-orb',1.18],
  tornado:['wind-volley',1.25],icebind:['ice-lance',.55],bambooleaf:['stag-leaves',.39]};
const impactArt={fire:'fire-barrier',water:'dragon-submerge',lightning:'lightning-barrier',
  wind:'eagle-turn',earth:'earth-volley',wood:'wood-orb',light:'gold-hunt',dark:'dark-reflect',ice:'tiger-shatter'};

// Read positions from simulation objects. No duplicate timers for projectiles,
// reflected rays, staggered detonations or the outbound and return flight.
export function createSealEffects(scene){
  const pool=createEffectPool(scene),{draw,line}=pool,bursts=[],position=new T.Vector3(),facing=new T.Vector3();
  const latest=new Map();
  let clock=0;
  function emit(id,pos,size,life=.44,dir=null){
    if(!id||!pos||bursts.length>=28)return;
    bursts.push({id,p:[...pos],size,life,age:0,dir:dir&&[...dir]});
  }
  function impact(shot,pos){
    const id=impactArt[shot.element];
    if(!id||shot.style==='shuriken'||!pos)return;
    // Damage-over-time ticks should not bury the target in overlapping effects.
    if(clock-(latest.get(id)??-1)<.115)return;
    latest.set(id,clock);
    emit(id,raise(pos,-.37),Math.min(1.75,Math.max(.68,(shot.blastRadius||shot.size||.72)*.8)));
  }
  function cast(spell,pos,dir){
    if(!impactArt[spell.element]||!spell.id)return;
    const origin=pos.map((v,i)=>v+dir[i]*1.84);
    origin[1]-=.49;
    emit(spell.id,origin,.32,.243,dir);
  }
  function flying(s){
    const {p,style,v}=s;
    if(style==='tsunami'){
      const h=(s.height||4)*(s.growth??1);
      if(h>.08)draw('water-tsunami',raise(p,h*.775),[s.width*.49,h*.49,2.1],.84,s.normal);
    }else if(style==='jacob'){
      draw('light-volley',raise(s.target,5.74),2.17,.86);
      if(s.age>=s.strikeTime)line('light-orb',s.target,s.cloudPoint,1.38,.75);
    }else if(style==='thunder'){
      draw('lightning-thunder',s.target,[1.2,3.98,1.2],s.age>s.strikeTime?.96:.29);
    }else if(projectiles[style]){
      const [id,size]=projectiles[style];
      if(style==='tornado')draw(id,raise(p,-1.3),[size,2.21,size],.84);
      else if(style==='boat')draw(id,raise(p,.16),[size,.96,size*1.46],.78,v);
      else if(style==='bambooleaf'&&s.phase==='blooming')return;
      else draw(id,p,style==='meteor'?Math.max(.3,s.size||size):size,.88,v);
    }
  }
  function revised(a){
    const {root,spell,age,lifetime}=a,id=spell.id,p=root.position;
    const fade=clamp(age*9)*clamp((lifetime-age)*8);
    if(id==='fire-volley'){
      for(const orb of root.children)if(orb.visible)draw(id,orb.getWorldPosition(position),.433,.85*fade);
    }else if(id==='fire-lance'||id==='lightning-volley'){
      if(!root.children[0].visible)return;
      const m=draw(id,p,id==='fire-lance'?.85:1.039,.75*fade);
      if(m)m.quaternion.copy(root.quaternion);
    }else if(id==='water-lance'){
      const orb=root.children[2];
      if(orb.visible){
        const m=draw(id,orb.getWorldPosition(position),.794,.86);
        if(m)orb.getWorldQuaternion(m.quaternion);
      }
      else draw('dragon-submerge',p,[2.19,.51,2.19],fade*.82);
    }else if(id==='wind-barrier'||id==='wood-barrier'){
      const r=id==='wind-barrier'?1.44:.939;
      draw(id,p,[r,1.29,r],fade*(a.owner==='player'?.37:.81));
    }else if(id==='lightning-thunder'){
      draw(id,p,[1.42,.51,1.42],fade*.76);
    }
  }
  function earth(e,earthArts){
    const id=e.spell.id,center=e.center;
    if(e.kind==='wall'){
      // The amber seam flashes on emergence, then exposes the stone faces.
      const y=1.47-(1-clamp(e.age*4))*3.28;
      draw(id,raise(center,y),[2.96,1.93,.8],.65*clamp((.56-e.age)*4),e.axis);
    }else if(e.kind==='gravity'){
      // Visual objects are updated at render time, after the simulation tick.
      // Follow the actual core instead of reading a stale mesh transform.
      if(e.age<e.throwEnd)draw(id,earthArts.corePosition(e),.82,.67);
      else if(e.age<e.holdEnd)draw(id,e.orb,1+3.55*clamp((e.age-e.chargeTime)/(e.pullEnd-e.chargeTime)),.53*clamp((e.holdEnd-e.age)*4));
    }else if(e.phase==='tunneling'){
      if(e.head?.visible){
        const [x,,z]=e.headPosition;
        draw('earth-volley',[x,earthArts.heightAt(x,z)+.04,z],.72,.76);
      }
    }else if(e.kind==='quake'){
      draw(id,center,[e.spell.radius,.98,e.spell.radius],.6*clamp(e.life*3));
    }else{
      const age=e.age-(e.eruptedAt||0),r=e.spell.radius||2.27;
      draw(id,raise(center,-1.8*(1-clamp(age*5))),[r,.98,r],.68*clamp((.63-age)*3));
    }
  }
  function update(dt,time,low,reduced,state){
    const {shots,walls,fields,revisedArts,waterBubbles,earthArts,lightArts,natureArts,windArts,darkDomain}=state;
    pool.begin(time,reduced,low);
    clock+=dt;
    for(let i=bursts.length-1;i>=0;i--){
      const e=bursts[i];e.age+=dt;
      const t=e.age/e.life;
      if(t>=1){bursts.splice(i,1);continue;}
      const r=e.size*(reduced?.83:.39+.71*Math.sin(t*1.93));
      draw(e.id,e.p,r,(1-t*t)*.8,e.dir);
    }
    for(const a of revisedArts.active)revised(a);
    for(const ray of lightArts.pulses)for(const leg of ray.path)
      line(ray.spell.id,leg.start,leg.end,ray.spell.style==='rainbowray'?.319:.212,.94);
    for(const o of lightArts.optics){
      if(o.kind!=='dome')draw(o.spell.id,o.center,o.radius*clamp(o.age/.2),.828,o.normal);
    }
    for(const e of earthArts.effects)earth(e,earthArts);
    for(const b of waterBubbles.bubbles)draw('water-barrier',b.p,.659,.798);
    for(const w of walls){
      if(w.element==='fire')draw('fire-reflect',raise(w.p,w.height*.51),[w.width*.5,w.height*.66,.82],.819,w.normal);
      if(w.element==='water')draw('water-reflect',w.p,w.radius,.86,w.normal);
    }
    for(const f of fields)draw('lightning-reflect',f.p,[f.radius,1.14,f.radius],.795);
    for(const e of windArts.spirits)draw('wind-reflect',e.root.position,1.168,.79,e.normal);
    for(const e of windArts.cuts){
      const m=draw('wind-lance',e.root.position,1.255,.87);
      if(m)m.quaternion.copy(e.root.quaternion);
    }
    for(const c of darkDomain.clones){
      if(c.mode==='charging')draw('dark-lance',raise(c.p,.626),.823,.86,c.root.getWorldDirection(facing));
      else draw('dark-orb',c.p,.645,c.mode==='rising'?.91:.42);
    }
    for(const b of darkDomain.bindings)draw('dark-volley',b.p,1.3,.744);
    for(const d of darkDomain.dives)draw('dark-reflect',d.root.position,1.24,.757);
    for(const s of darkDomain.summoning){
      if(s.region?.split)continue;
      const m=draw('dark-domain',groundPoint(s.center,s.region?.center[1]??.035),[s.radius,1.08,s.radius],.36);
      if(m)m.rotation.y=clock*.23*pool.motion;
    }
    const {wood}=natureArts;
    for(const a of wood.attacks)draw(a.spell.id,raise(a.target,-1.43),[.881,1.41,.881],clamp(a.age*2.4)*.808);
    for(const a of wood.clouds)draw('wood-orb',a.center,[a.radius,.978,a.radius],clamp(a.age*3)*.749);
    for(const g of wood.gardens){
      const r=Math.min(6.5,g.region?.radius||5.95);
      const floor=g.region?.center[1]??.035;
      if(!g.region?.split)draw('wood-reflect',groundPoint(g.p,floor),[r,1.24,r],.56*clamp(g.age*2));
      for(const plant of g.plants)if(plant.kind==='bamboo'&&plant.volleyAge<.85){
        const t=clamp((plant.volleyAge-plant.volleyDelay)/.84);
        draw('wood-volley',plant.p,[.64,.98,.64],Math.sin(t*Math.PI)*.75);
      }
    }
    for(const b of natureArts.balls)draw('ice-orb',b.p,b.spell.radius*1.221*clamp(b.age+.18),.746,b.axis);
    for(const f of natureArts.fogs)if(f.decoy)draw('ice-volley',f.decoy.position.toArray(),[3.66,1.45,3.66],.473);
    for(const w of natureArts.snow){
      if(w.region?.split)continue;
      // Keep arena weather above the sightline and the boosted gust at ankle height.
      const center=w.region?.center||[0,0,0],r=Math.min(15,w.region?.radius||12);
      const boost=natureArts.blizzard(w.owner);
      const high=draw('ice-reflect',raise(center,4.15),[r,2.8,r],.33);
      if(high)high.rotation.y=pool.motion*(w.age*.28+(boost?.age||0)*.42);
      if(boost){
        const gust=draw('ice-barrier',center,[r,.38,r],.37);
        if(gust)gust.rotation.y=-boost.age*1.27*pool.motion;
      }
    }
    for(const s of shots)if(!s.consumedByDefense)flying(s);
    pool.end();
  }
  function reset(){pool.clear();bursts.length=0;latest.clear();clock=0;}
  return {update,reset,emit,impact,cast,dispose:pool.dispose};
}
