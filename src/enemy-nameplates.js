import * as T from 'three';
import {renderEnemySeals} from './battle-scroll.js';

export function createParasiteMeter(healthBar){
  const bar=document.createElement('div'),fill=document.createElement('i'),label=document.createElement('span'),value=document.createElement('b');
  bar.className='parasite-meter';bar.hidden=true;
  label.textContent='Lõi ký sinh';
  bar.append(fill,label,value);healthBar.after(bar);
  let previous;
  return node=>{
    const active=node&&!node.dead&&node.hp>0;
    const text=active?Math.ceil(node.hp)+' / '+Math.ceil(node.maxHp):'';
    if(previous===text)return;
    previous=text;bar.hidden=!active;
    if(active){
      fill.style.width=Math.min(100,100*node.hp/node.maxHp)+'%';
      value.textContent=text;
    }
  };
}

function stackMarkup(fighter){
  const burn=fighter.burns.length,staticStacks=fighter.staticStacks;
  const poison=fighter.flowerHealScale===.5?'<span class="poison-heal">'+ 'Hồi máu −50%' +'</span>':'';
  return poison+(burn?`<span class="burn-stacks" title="Số tầng bỏng">♨ ${burn}/5</span>`:'')+(staticStacks?`<span class="static-stacks" title="Điểm tĩnh điện">ϟ ${staticStacks}/3</span>`:'');
}

// Reserve a separate row for fire/lightning stacks below the information panel.
export function projectEnemyLabel(camera,position,height,{width,height:viewportHeight},panelHeight,badgeHeight=0){
  camera.updateMatrixWorld();const head=new T.Vector3(position[0],position[1]+height+.12,position[2]),local=head.clone().applyMatrix4(camera.matrixWorldInverse),p=head.project(camera);
  if(local.z>=0||p.z< -1||p.z>1||Math.abs(p.x)>1.08||p.y>1.12||p.y< -1.1)return null;
  const x=(p.x+1)*width/2,headY=(1-p.y)*viewportHeight/2,badgeBottom=headY-12,aboveBottom=badgeBottom-(badgeHeight>0?badgeHeight+12:0);
  // Keep visible enemies' information on screen when the camera leaves too little room above them.
  const beside=aboveBottom-panelHeight<3,panelBottom=Math.max(panelHeight+3,aboveBottom);
  return {x,headY,badgeBottom,panelBottom,beside};
}
export function createEnemyNameplates(hud,primary){
  const layer=document.createElement('div');layer.id='enemyNameplates';layer.setAttribute('aria-label','Thông tin trên đầu đối thủ');hud.append(layer);layer.append(primary);primary.classList.add('enemy-nameplate');
  const badges=new Map(),panels=new Map([['primary',primary]]),healthBars=new Map(),compactMetrics=new Map();let compactMode=false;
  function badge(id){if(!badges.has(id)){const b=document.createElement('div');b.className='enemy-afflictions';b.dataset.enemyId=id;layer.append(b);badges.set(id,b);}return badges.get(id);}
  function extra(actor){if(!panels.has(actor.id)){const el=document.createElement('section');el.className='enemy-nameplate squad-nameplate panel';el.innerHTML='<div class="enemy-health-row"><span data-health></span><span data-chakra></span></div><div class="meter enemy"><div data-fill></div></div><div class="enemy-seals"></div>';el.dataset.enemyId=actor.id;layer.append(el);panels.set(actor.id,el);}return panels.get(actor.id);}
  return {layer,update(camera,actors,enabled,options={}){compactMode=!!options.compact;layer.hidden=!enabled;layer.classList.toggle('multiple-enemies',actors.length>1);for(const el of [...panels.values(),...badges.values(),...healthBars.values()])el.hidden=true;if(!enabled)return;
    const player=options.player;
    if(player?.visible&&player.fighter.hp>0){
      const status=stackMarkup(player.fighter),pos=status&&projectEnemyLabel(camera,player.position,player.height,{width:innerWidth,height:innerHeight},0);
      if(pos){const b=badge('player');b.classList.add('player-afflictions');if(b.innerHTML!==status)b.innerHTML=status;b.hidden=false;b.style.left=pos.x+'px';b.style.top=pos.badgeBottom+'px';}
    }
    for(const actor of actors){if(!actor.visible||actor.fighter.hp<=0)continue;const panel=actor.id==='primary'?primary:extra(actor),f=actor.fighter,b=badge(actor.id),status=stackMarkup(f);b.classList.toggle('compact-afflictions',compactMode);if(b.innerHTML!==status)b.innerHTML=status;b.hidden=!status;
      if(compactMode){
        if(!healthBars.has(actor.id)){const bar=document.createElement('button');bar.className='enemy-health-bar';bar.dataset.enemyId=actor.id;bar.innerHTML='<span></span>';bar.setAttribute('aria-label','Chọn đối thủ');layer.append(bar);healthBars.set(actor.id,bar);}
        const bar=healthBars.get(actor.id),point=new T.Vector3(actor.position[0],actor.position[1]+actor.height+.18,actor.position[2]).project(camera);
        if(point.z< -1||point.z>1||Math.abs(point.x)>1||Math.abs(point.y)>1){b.hidden=true;continue;}
        bar.hidden=false;const key=status+'|'+innerWidth+'|'+innerHeight;let metrics=compactMetrics.get(actor.id);
        if(metrics?.key!==key){metrics={key,barHeight:bar.offsetHeight||6,badgeHeight:status?b.offsetHeight:0,halfWidth:Math.max(bar.offsetWidth/2,status?b.offsetWidth/2:0)};compactMetrics.set(actor.id,metrics);}
        const {barHeight,badgeHeight,halfWidth}=metrics,x=Math.max(halfWidth+4,Math.min(innerWidth-halfWidth-4,(point.x+1)*innerWidth/2)),y=Math.max(barHeight+(status?badgeHeight+8:4),(1-point.y)*innerHeight/2);
        bar.style.left=x+'px';bar.style.top=y+'px';bar.querySelector('span').style.width=Math.max(0,Math.min(100,f.hp/f.maxHp*100))+'%';bar.classList.toggle('selected',actor.id===options.selectedId);b.style.left=x+'px';b.style.top=(y-barHeight-4)+'px';
        bar.onpointerdown=e=>{
          if(e.button===2&&options.onAttack){e.preventDefault();e.stopPropagation();options.onAttack(actor.id,e);}
          else if(e.button===0){e.preventDefault();e.stopPropagation();options.onSelect?.(actor.id);}
        };
        bar.oncontextmenu=options.onAttack?e=>e.preventDefault():null;
        bar.onclick=e=>{if(e.detail===0)options.onSelect?.(actor.id);};continue;
      }
      if(actor.id!=='primary'){panel.querySelector('[data-health]').textContent=Math.ceil(f.hp)+' / '+f.maxHp;panel.querySelector('[data-chakra]').textContent=Math.floor(actor.chakra)+' MANA';panel.querySelector('[data-fill]').style.width=Math.max(0,Math.min(100,f.hp/f.maxHp*100))+'%';renderEnemySeals(panel.querySelector('.enemy-seals'),actor.sequence,actor.cast);}
      panel.hidden=false;const pos=projectEnemyLabel(camera,actor.position,actor.height,{width:innerWidth,height:innerHeight},panel.offsetHeight,status?b.offsetHeight:0);
      if(!pos){panel.hidden=b.hidden=true;continue;}const halfWidth=panel.offsetWidth/2,side=pos.x>innerWidth/2?-1:1,clearance=status?Math.max(24,b.offsetWidth/2+12):24,panelX=pos.x+(pos.beside?side*(halfWidth+clearance):0);panel.style.left=Math.max(halfWidth+8,Math.min(innerWidth-halfWidth-8,panelX))+'px';panel.style.top=pos.panelBottom+'px';
      b.style.left=pos.x+'px';b.style.top=pos.badgeBottom+'px';panel.dataset.headY=pos.headY.toFixed(2);
    }
  },state:()=>[...(compactMode?healthBars:panels)].map(([id,p])=>({id,compact:compactMode,visible:!layer.hidden&&!p.hidden,left:parseFloat(p.style.left)||0,bottom:parseFloat(p.style.top)||0,headY:Number(p.dataset.headY)||0}))};
}
