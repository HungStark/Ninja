import {createParasiteMeter} from './enemy-nameplates.js';
import {shurikenIcon} from './shuriken-icon.js';
import {spellImage} from './spell-art.js';
import {renderEnemySeals} from './battle-scroll.js';
import {SHURIKEN_TYPES} from './equipment.js';

const icon=content=>`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${content}</svg>`;
const scroll=icon('<path d="M8 6h17a3 3 0 0 1 3 3v2h-5m-1 15H7a3 3 0 0 1-3-3v-2h14v2a3 3 0 0 0 6 0V9a3 3 0 0 1 1-3M8 21V6a3 3 0 0 1 2-1M12 11h8m-8 5h6"/>');
const potion=icon('<path d="M12 4h8v4h-8zm1 4v4a9 9 0 1 0 6 0V8"/><path d="M9 19q3-2 7 0t7 0a7 7 0 1 1-14 0" fill="#f47361" stroke="none"/><path d="M16 18v6m-3-3h6" stroke="#fff"/>');
const knifeHand=icon('<g transform="rotate(-40 16 16)"><path d="M10 29v-5l-4-8q-1-3 1-3l4 4V6a1.5 1.5 0 0 1 3 0v8V4a1.5 1.5 0 0 1 3 0v10-9a1.5 1.5 0 0 1 3 0v10-6a1.5 1.5 0 0 1 3 0v10l-2 5v5" fill="currentColor" fill-opacity=".24" stroke-width="1.5"/></g><path d="M3 24Q16 23 29 7M12 26q9-3 15-11"/>');
const keys=letters=>[...letters].map(k=>`<button data-seal="${k}">${k.toUpperCase()}</button>`).join('');
const meter=(type,label)=>`<div class="tactical-meter ${type}"><b>${label}</b><i></i><span></span></div>`;

const shuriken=shurikenIcon();

export function setupMobileTacticalControls({getState,move,cast,dash,seal,clear,heal,selectAmmo,pause,resume}){
  const root=document.createElement('section');root.id='mobileTacticalHUD';root.hidden=true;
  root.innerHTML=`
    <section id="tacticalVitals" class="tactical-panel">${meter('health','HP')}${meter('mana','MP')}<div id="tacticalStatus"></div></section>
    <section id="tacticalEnemy" class="tactical-panel"><strong></strong>${meter('enemy','')}<div class="tactical-enemy-seals"></div></section>
    <button id="tacticalScroll" aria-label="Quyển trục">${scroll}</button>
    <button id="tacticalSettings" aria-label="Tạm dừng">${icon('<path d="M11 8v16M21 8v16" stroke-width="5"/>')}</button>
    <div class="seal-pad" id="leftSeals">${keys('qwaszx')}</div>
    <div class="seal-pad" id="rightSeals">${keys('erdfcv')}</div>
    <div id="combatStick" role="group" aria-label="Cần di chuyển chiến đấu"><i></i></div>
    <button id="tacticalDash" aria-label="Lướt">G<small></small></button>
    <button id="tacticalPotion" aria-label="Dùng bình máu">${potion}<small></small></button>
    <section id="tacticalCombo"><strong></strong><div></div></section>
    <button id="tacticalClear" aria-label="Xóa chuỗi kết ấn">${icon('<path d="M12 6h16v20H12L3 16zm3 6 8 8m0-8-8 8"/>')}</button>
    <button id="tacticalCast" aria-label="Ném phi tiêu"><span>${shuriken}</span><small></small></button>
    <button id="tacticalAmmo" aria-label="Chọn phi tiêu">${shurikenIcon({tinted:true})}<small></small></button>
    <div id="tacticalAmmoMenu" hidden></div>
    <div id="tacticalNotice" hidden></div>`;
  document.body.append(root);
  const menu=document.createElement('section');menu.id='tacticalSettingsMenu';menu.hidden=true;menu.setAttribute('role','dialog');menu.setAttribute('aria-modal','true');menu.setAttribute('aria-label','Cài đặt');
  menu.innerHTML='<nav><button data-tactical-tab="scroll" aria-pressed="true">Quyển trục</button><button data-tactical-tab="general" aria-pressed="false">Cài đặt chung</button></nav><div class="tactical-settings-body"><div data-tactical-pane="scroll"></div><div data-tactical-pane="general" hidden></div></div><button id="tacticalCloseSettings" aria-label="Đóng cài đặt">×</button>';
  document.body.append(menu);
  const get=id=>document.getElementById(id),attack=get('tacticalCast'),stick=get('combatStick');
  const updateParasiteMeter=createParasiteMeter(get('tacticalEnemy').querySelector('.tactical-meter'));
  const guide=get('guide'),guideHome=guide.parentElement,pauseCard=document.querySelector('#pauseScreen .pause-card'),pauseHome=pauseCard.parentElement;
  const ammoMenu=get('tacticalAmmoMenu'),ammo=get('tacticalAmmo'),combo=get('tacticalCombo');
  const taps=new Map(),buttons=[...root.querySelectorAll('[data-seal]')];
  let enabled=false,menuOpen=false,wasExpanded=false,stickId=null,lastState=null;
  let comboKey='',attackKey='',enemyKey='',noticeTimer;
  const live=()=>enabled&&!menuOpen&&!root.hidden&&!document.body.classList.contains('mobile-layout-editing');
  const capture=(el,e)=>{e.preventDefault();e.stopPropagation();try{el.setPointerCapture(e.pointerId);}catch{}};
  function tap(button,callback){
    button.addEventListener('pointerdown',e=>{
      if(e.button!==0||button.disabled||!live()||taps.has(e.pointerId))return;
      capture(button,e);taps.set(e.pointerId,button);button.classList.add('pressed');
      callback();
    });
    button.addEventListener('click',e=>{e.preventDefault();if(!e.detail&&live()&&!button.disabled)callback();});
  }
  function stopStick(){
    stickId=null;stick.firstElementChild.style.transform='';move(0,0);
  }
  function steer(e){
    if(stickId!==e.pointerId||!live())return;
    const r=stick.getBoundingClientRect(),dx=e.clientX-r.x-r.width/2,dy=e.clientY-r.y-r.height/2;
    const len=Math.hypot(dx,dy),radius=r.width*.31,scale=Math.min(1,radius/(len||1));
    stick.firstElementChild.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)';
    const speed=Math.max(0,Math.min(1,(len/radius-.14)/.86));
    move(dx*speed/(len||1),dy*speed/(len||1));
  }
  stick.addEventListener('pointerdown',e=>{
    if(!live()||stickId!==null)return;
    capture(stick,e);stickId=e.pointerId;steer(e);
  });
  stick.addEventListener('pointermove',steer);
  function release(){
    for(const b of taps.values())b.classList.remove('pressed');
    taps.clear();stopStick();ammoMenu.hidden=true;
  }
  function showTab(tab){
    menu.querySelectorAll('[data-tactical-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tacticalTab===tab)));
    menu.querySelectorAll('[data-tactical-pane]').forEach(p=>p.hidden=p.dataset.tacticalPane!==tab);
  }
  function openMenu(tab,shouldPause=true){
    if(menuOpen)return;
    release();menuOpen=true;wasExpanded=guide.classList.contains('is-expanded');guide.classList.add('is-expanded');
    for(const row of guide.querySelectorAll('[data-spell]')){
      const spell=lastState.loadout[Number(row.dataset.spell)];
      if(spell)row.querySelector('.spell-title').textContent=spell.name+' · '+spell.cost+' MP · '+spell.cooldown+'s';
    }
    menu.querySelector('[data-tactical-pane="scroll"]').append(guide);
    menu.querySelector('[data-tactical-pane="general"]').append(pauseCard);
    menu.hidden=false;root.hidden=true;document.body.classList.add('mobile-tactical-menu-open');
    showTab(tab);if(shouldPause)pause();get('tacticalCloseSettings').focus({preventScroll:true});
  }
  function closeMenu(shouldResume=true){
    if(!menuOpen)return;
    menuOpen=false;guideHome.append(guide);guide.classList.toggle('is-expanded',wasExpanded);
    pauseHome.append(pauseCard);menu.hidden=true;document.body.classList.remove('mobile-tactical-menu-open');
    if(shouldResume)resume();
  }
  menu.querySelectorAll('[data-tactical-tab]').forEach(b=>b.onclick=()=>showTab(b.dataset.tacticalTab));
  // The close button can overlap Pause. Ignore the compatibility click
  // generated after the press that opened the menu.
  get('tacticalCloseSettings').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();closeMenu();});
  get('tacticalCloseSettings').onclick=e=>{if(e.detail===0)closeMenu();};
  tap(get('tacticalSettings'),()=>openMenu('general'));tap(get('tacticalScroll'),()=>openMenu('scroll'));
  tap(get('tacticalPotion'),heal);tap(get('tacticalClear'),()=>{clear();update();});
  tap(get('tacticalDash'),dash);
  for(const b of buttons)tap(b,()=>{
    if(seal(b.dataset.seal)&&!matchMedia('(prefers-reduced-motion: reduce)').matches)navigator.vibrate?.(18);
    update();
  });
  ammoMenu.innerHTML=SHURIKEN_TYPES.map(s=>`<button data-tactical-ammo="${s.id}"><span style="color:${s.color}">✦</span><span>${s.name}</span><small></small></button>`).join('');
  tap(ammo,()=>{ammoMenu.hidden=!ammoMenu.hidden;});
  ammoMenu.querySelectorAll('button').forEach(b=>tap(b,()=>{selectAmmo(b.dataset.tacticalAmmo);ammoMenu.hidden=true;}));
  window.addEventListener('pointerdown',e=>{if(!ammoMenu.hidden&&!ammoMenu.contains(e.target)&&!ammo.contains(e.target))ammoMenu.hidden=true;},true);

  tap(attack,()=>{cast();update();});
  function end(e){
    const b=taps.get(e.pointerId);taps.delete(e.pointerId);
    if(b&&![...taps.values()].includes(b))b.classList.remove('pressed');
    if(stickId===e.pointerId)stopStick();
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(name,end);
  window.addEventListener('blur',release);window.addEventListener('resize',release);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)release();});
  function notice(message){
    if(!live())return;
    const n=get('tacticalNotice');n.textContent=message;n.hidden=false;
    clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>n.hidden=true,1500);
  }
  function update(s=getState()){
    lastState=s;const next=!!s.tactical&&s.started;
    if(enabled!==next){
      get('tacticalNotice').hidden=true;release();enabled=next;
      document.body.classList.toggle('mobile-tactical',enabled);
      const companion=get('campaignAllyHud');
      if(companion)(enabled?get('tacticalVitals'):document.body).append(companion);
      if(!enabled)closeMenu(false);
    }
    root.hidden=!enabled||s.won||s.paused;
    if(!enabled)return;
    if(s.paused&&!s.won&&!menuOpen)openMenu('general',false);
    else if(menuOpen&&(!s.paused||s.won))closeMenu(false);
    if(root.hidden){if(stickId!==null||taps.size)release();get('tacticalNotice').hidden=true;return;}
    for(const [selector,value,max] of [['.health',s.health,s.maxHealth],['.mana',s.chakra,s.maxChakra]]){
      const bar=root.querySelector('#tacticalVitals '+selector);
      bar.querySelector('i').style.width=Math.max(0,Math.min(100,value/(max||1)*100))+'%';
      bar.querySelector('span').textContent=Math.ceil(value)+' / '+max;
    }
    const bottle=get('tacticalPotion');bottle.disabled=!s.canHeal;bottle.querySelector('small').textContent=s.flask?.charges??0;
    get('tacticalStatus').textContent=s.status;
    const target=s.target,enemy=get('tacticalEnemy');enemy.hidden=!target;
    updateParasiteMeter(target?.parasite);
    if(target){
      enemy.dataset.enemyId=target.id;enemy.querySelector('strong').textContent=target.name;
      enemy.querySelector('i').style.width=Math.max(0,Math.min(100,target.hp/target.maxHp*100))+'%';
      enemy.querySelector('.tactical-meter span').textContent=Math.ceil(target.hp)+' / '+target.maxHp;
      const k=target.sequence.join('')+target.casting;
      if(k!==enemyKey){enemyKey=k;renderEnemySeals(enemy.querySelector('.tactical-enemy-seals'),target.sequence,target.casting);}
    }
    const {sequence,ready,candidate}=s;
    const key=sequence.join('')+'|'+candidate?.id+'|'+s.next.join('');
    if(comboKey!==key){
      comboKey=key;
      combo.classList.toggle('complete',!!ready);
      combo.querySelector('strong').textContent=ready?.name||candidate?.name||'';
      const chain=candidate?.sequence||sequence;
      combo.querySelector('div').replaceChildren(...chain.map((k,i)=>{
        const cell=document.createElement('kbd');cell.textContent=k.toUpperCase();
        cell.className=i<sequence.length?'done':i===sequence.length?'next':'';return cell;
      }));
      buttons.forEach(b=>b.classList.toggle('next',s.next.includes(b.dataset.seal)));
    }
    const art=ready?.id||(s.charges?'sword':'shuriken');
    if(art!==attackKey){
      attackKey=art;attack.dataset.action=art;
      attack.querySelector('span').innerHTML=ready?spellImage(ready):s.charges?knifeHand:shuriken;
      attack.style.setProperty('--aura',ready?.color||'#e9bc76');
      attack.setAttribute('aria-label',ready?.name||(s.charges?'Chém bằng tay':'Ném phi tiêu'));
    }
    attack.querySelector('small').textContent=ready?(s.cooldown>.01?s.cooldown.toFixed(1)+'s':ready.cost+' MP'):s.charges||'';
    attack.disabled=!s.canAttack;
    get('tacticalClear').disabled=!sequence.length;
    const riding=s.boatTime>0,dashButton=get('tacticalDash');
    dashButton.disabled=!s.canDash;
    if(dashButton.firstChild.nodeValue!==(riding?'↗':'G')){
      dashButton.firstChild.nodeValue=riding?'↗':'G';
      dashButton.setAttribute('aria-label',riding?'Phóng thuyền':'Lướt');
    }
    dashButton.querySelector('small').textContent=riding?s.boatTime.toFixed(1)+'s':s.dashCooldown>.01?s.dashCooldown.toFixed(1)+'s':'5 MP';
    ammo.hidden=!s.equipment;
    if(s.equipment){
      ammo.style.color=s.equipment.shuriken.color;
      ammo.querySelector('small').textContent=s.equipment.available===Infinity?'∞':s.equipment.available;
      if(!ammoMenu.hidden)ammoMenu.querySelectorAll('button').forEach(b=>{
        const id=b.dataset.tacticalAmmo,n=s.equipment.ammo[id]??0;
        b.disabled=n<=0;b.classList.toggle('selected',s.equipment.shuriken.id===id);
        b.querySelector('small').textContent=n===Infinity?'∞':n;
      });
    }else ammoMenu.hidden=true;
  }
  return {update,release,notice,state:()=>({enabled,menuOpen,selectedTarget:lastState?.target?.id||null,manualAim:false,moving:stickId!==null})};
}
