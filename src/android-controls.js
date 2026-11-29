import {SHURIKEN_TYPES} from './equipment.js';
import {setupMobileLayout} from './mobile-layout.js';
import {sprintTargetOffset,sprintTargetClearance} from './mobile-sprint.js';
import {setupMobileTacticalControls} from './mobile-tactical-controls.js';
export const androidInterface=()=>document.documentElement.dataset.android==='true'||(navigator.maxTouchPoints>0&&matchMedia('(pointer:coarse)').matches);
export function setupAndroidControls({canvas,getState,seal,sealSpell,cast,pinAndCast,holdStep,releaseStep,boost,look,pause,selectAmmo,toggleGuide,sprint,exploreMove,tacticalMove,tacticalAim,tacticalCast,selectTarget,heal,resume,handsImage}){
  if(!androidInterface())return null;
  if(!document.querySelector('link[href$="android.css"]')){const css=document.createElement('link');css.rel='stylesheet';css.href='android.css';document.head.append(css);}
  document.body.classList.add('android-ui');
  const root=document.createElement('div');root.id='androidControls';root.innerHTML=`<div id="androidCombatControls"><button id="androidSettings" class="android-action" aria-label="Tạm dừng và cài đặt">Ⅱ<small>Tạm dừng</small></button><button id="androidStepLeft" class="android-action android-step" aria-label="Né hoặc lướt sang trái">‹<small>Né trái</small></button><button id="androidStepRight" class="android-action android-step" aria-label="Né hoặc lướt sang phải">›<small>Né phải</small></button><button id="androidClearSeals" aria-label="Xóa chuỗi kết ấn">⌫</button><details id="androidAmmo"><summary><span class="android-ammo-label">✦<small>Chọn phi tiêu</small></span><span id="androidAmmoCurrent"></span></summary><div>${SHURIKEN_TYPES.map((s,i)=>`<button data-touch-ammo="${s.id}" style="--ammo:${s.color}"><b>${i+1}</b><span>${s.name.replace('Phi tiêu ','')}</span><small>0</small></button>`).join('')}</div></details></div><div id="androidExploreControls" hidden><div id="androidJoystick" aria-label="Giữ và kéo để di chuyển"><span class="android-sprint-hint">↑ Kéo lên để chạy</span><i></i></div><button id="androidSprintLock" hidden aria-label="Thả tay tại đây để khóa chạy nhanh" aria-pressed="false"><b>⇈</b><small>Chạy nhanh</small></button><div class="android-explore-actions"><button data-mobile-key="b">B<small>Tương tác</small></button><button data-mobile-key="shift">↑<small>Nhảy</small></button><button data-mobile-key="2">2<small>Tu luyện</small></button><button data-mobile-key="3">3<small>Trang bị</small></button></div></div><div id="androidRotateNotice">↻<span>Xoay ngang điện thoại để chơi</span></div>`;
  document.body.append(root);const combat=root.querySelector('#androidCombatControls'),explore=root.querySelector('#androidExploreControls'),ammo=root.querySelector('#androidAmmo');
  const feedback=document.createElement('div');feedback.className='android-explore-messages';
  for(const id of ['journeyToast','waypointHint','journeyTravel'])feedback.append(document.getElementById(id));
  document.getElementById('journeyHud').append(feedback);
  for(const id of ['openJournal','openAtlas','journeyMenu']){const b=document.getElementById(id);b.setAttribute('aria-label',b.title.replace(/ \(.*?\)/,''));}
  const castButton=document.getElementById('castButton'),dashButton=document.getElementById('dashBoostButton');combat.append(castButton,dashButton);castButton.classList.add('android-cast');dashButton.classList.add('android-boost');
  castButton.querySelector('kbd').textContent='⌖';castButton.setAttribute('aria-label','Ghim vào đối thủ gần nhất và tấn công');castButton.title='Ghim vào đối thủ gần nhất và tấn công';
  const castStatus=document.createElement('small');castStatus.id='androidCastStatus';castButton.append(castStatus);
  const attackButton=document.createElement('button');attackButton.id='androidAttack';attackButton.className='android-action';attackButton.innerHTML='<b aria-hidden="true">✦</b><span>Tấn công</span>';attackButton.setAttribute('aria-label','Tấn công theo tâm hiện tại');attackButton.title='Tấn công theo tâm hiện tại';combat.append(attackButton);
  const settings=document.createElement('div');settings.className='android-pause-settings';for(const id of ['qualityButton','soundButton'])settings.append(document.getElementById(id));document.querySelector('#pauseScreen .pause-card').append(settings);
  const guide=document.getElementById('guide'),initialExpanded=true;document.getElementById('guideToggle').title='Chạm biểu tượng chiêu để kết từng ấn';guide.classList.toggle('is-expanded',initialExpanded);for(const id of ['guideToggle','helpButton'])document.getElementById(id).setAttribute('aria-expanded',String(initialExpanded));
  const quest=document.querySelector('.journey-quest');document.querySelector('.journey-top nav').prepend(quest);
  // Start collapsed on every mobile session, keeping the underlying toggle state in sync.
  if(document.getElementById('campaignToggle').getAttribute('aria-expanded')==='true')document.getElementById('campaignToggle').click();
  let phase='',drag=null,joystick=null,sprintArmed=false,padBiasX=0,padBiasY=0,hudSampleAt=-Infinity;const held=new Set(),stepPointers=new Map(),actionPointers=new Map();
  // Hide an object's label while it passes under a fixed control or message.
  // Keep its dimensions so it can reappear without changing the projected position.
  function clearCoveredLabels(){
    if(performance.now()-hudSampleAt<100)return;hudSampleAt=performance.now();
    const occupied=[...document.querySelectorAll('.journey-top,.journey-checkpoint,.journey-left-rail,.journey-minimap,.android-explore-messages>[id],#nearbyAction,#androidJoystick,.android-explore-actions')].filter(el=>!el.hidden&&el.getClientRects().length).map(el=>el.getBoundingClientRect());
    const labels=[...document.querySelectorAll('#worldLabels button')].filter(el=>!el.hidden).map(el=>({el,rect:el.getBoundingClientRect()}));
    for(const {el,rect:r} of labels)el.classList.toggle('android-hud-covered',occupied.some(o=>r.left<o.right+4&&r.right>o.left-4&&r.top<o.bottom+4&&r.bottom>o.top-4));
  }
  window.addEventListener('resize',()=>{hudSampleAt=-Infinity;});document.getElementById('campaignToggle').addEventListener('click',()=>{hudSampleAt=-Infinity;});
  const emit=(key,down)=>{const code=key===' '?'Space':key==='shift'?'ShiftLeft':key==='backspace'?'Backspace':/^\d$/.test(key)?'Digit'+key:'Key'+key.toUpperCase();window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key,code,bubbles:true,cancelable:true}));};
  const sprintButton=root.querySelector('#androidSprintLock');
  const cancelSprint=()=>{sprintArmed=false;sprint(false);root.querySelector('#androidJoystick').classList.remove('sprint-armed','sprint-locked');sprintButton.hidden=true;sprintButton.classList.remove('sprint-armed');sprintButton.setAttribute('aria-pressed','false');sprintButton.querySelector('small').textContent='Chạy nhanh';};
  const release=()=>{releaseStepButtons();for(const button of actionPointers.values())button.classList.remove('pressed');actionPointers.clear();cancelSprint();resetFloating();for(const key of held)exploreMove(key,false);held.clear();drag=null;joystick=null;root.querySelector('#androidJoystick i').style.transform='translate(0,0)';};
  const live=()=>{const s=getState();return s.started&&!s.paused&&!s.won;};
  function press(button,e,action){
    if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();e.stopPropagation();
    if(!live()||mobileLayout.editing||button.disabled||actionPointers.has(e.pointerId))return;
    actionPointers.set(e.pointerId,button);button.classList.add('pressed');try{button.setPointerCapture(e.pointerId);}catch{}action();
  }
  function endAction(e){const button=actionPointers.get(e.pointerId);if(!button)return;actionPointers.delete(e.pointerId);if(![...actionPointers.values()].includes(button))button.classList.remove('pressed');}
  function keyboardClick(button,e,action){e.preventDefault();e.stopPropagation();if(e.detail===0&&live()&&!mobileLayout.editing&&!button.disabled)action();}
  function tap(button,action){button.addEventListener('pointerdown',e=>press(button,e,action));button.addEventListener('click',e=>keyboardClick(button,e,action));}
  for(const event of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(event,endAction);
  function endStep(e){const button=stepPointers.get(e.pointerId);if(!button)return;stepPointers.delete(e.pointerId);releaseStep('touch-step-'+e.pointerId);if(![...stepPointers.values()].includes(button))button.classList.remove('pressed');}
  function releaseStepButtons(){for(const [id,button]of stepPointers){releaseStep('touch-step-'+id);button.classList.remove('pressed');}stepPointers.clear();}
  for(const [id,direction]of [['androidStepLeft',-1],['androidStepRight',1]]){
    const button=root.querySelector('#'+id);button.setAttribute('aria-label',direction<0?'Giữ để di chuyển liên tục sang trái':'Giữ để di chuyển liên tục sang phải');
    button.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(!live()||mobileLayout.editing||stepPointers.has(e.pointerId))return;if(!holdStep(direction,'touch-step-'+e.pointerId))return;stepPointers.set(e.pointerId,button);button.classList.add('pressed');try{button.setPointerCapture(e.pointerId);}catch{}});
    button.addEventListener('lostpointercapture',endStep);
  }
  window.addEventListener('pointerup',endStep);window.addEventListener('pointercancel',endStep);
  // Use pointerdown exactly once; the synthesized click must not cast twice.
  castButton.onclick=null;dashButton.onclick=null;tap(castButton,pinAndCast);tap(attackButton,cast);tap(dashButton,boost);tap(root.querySelector('#androidSettings'),pause);tap(root.querySelector('#androidClearSeals'),()=>emit('backspace',true));
  root.querySelectorAll('[data-touch-ammo]').forEach(b=>tap(b,()=>{selectAmmo(b.dataset.touchAmmo);ammo.open=false;}));
  tap(ammo.querySelector('summary'),()=>{ammo.open=!ammo.open;});
  const guideToggle=document.getElementById('guideToggle');guideToggle.onclick=null;tap(guideToggle,toggleGuide);
  // Compatibility clicks are only emitted for the primary finger. Seal on each
  // pointerdown so a second or third finger works while movement is held.
  guide.addEventListener('pointerdown',e=>{const button=e.target.closest('[data-spell]');if(button&&guide.contains(button))press(button,e,()=>sealSpell(Number(button.dataset.spell)));});
  guide.addEventListener('click',e=>{const button=e.target.closest('[data-spell]');if(button&&guide.contains(button))keyboardClick(button,e,()=>sealSpell(Number(button.dataset.spell)));});
  canvas.addEventListener('pointerdown',e=>{if(getState().tactical||!live()||drag)return;e.preventDefault();drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(getState().tactical||!drag||e.pointerId!==drag.id||!live())return;look(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;});
  const pad=root.querySelector('#androidJoystick'),knob=pad.querySelector('i');
  function resetFloating(){const p=root.querySelector('#androidJoystick');p.style.removeProperty('--joystick-float-x');p.style.removeProperty('--joystick-float-y');p.classList.remove('floating-active');padBiasX=padBiasY=0;}
  function homePad(){const x=pad.style.getPropertyValue('--joystick-float-x'),y=pad.style.getPropertyValue('--joystick-float-y');pad.style.setProperty('--joystick-float-x','0px');pad.style.setProperty('--joystick-float-y','0px');const r=pad.getBoundingClientRect();pad.style.setProperty('--joystick-float-x',x||'0px');pad.style.setProperty('--joystick-float-y',y||'0px');return r;}
  function floatingZone(){const r=homePad(),s=mobileLayout.safeArea();return {left:Math.max(s.left,r.left-r.width*.8),right:Math.min(innerWidth-s.right,r.right+r.width*.8),top:Math.max(s.top+72,r.top-r.height*.5),bottom:innerHeight};}
  function syncSprintTarget(){const r=pad.getBoundingClientRect(),h=Math.max(44,Math.min(56,innerHeight*.13));sprintButton.style.left=(r.left+r.width/2)+'px';sprintButton.style.top=(r.top+r.height/2-sprintTargetOffset(r.height,h)-h/2)+'px';sprintButton.style.bottom='auto';}
  function startJoystick(e){
    if(getState().phase!=='explore'||joystick!==null||mobileLayout.editing)return;
    e.preventDefault();release();const r=homePad(),zone=floatingZone(),s=mobileLayout.safeArea(),cx=Math.max(r.width/2+s.left,Math.min(innerWidth-r.width/2-s.right,Math.max(zone.left+r.width/2,Math.min(zone.right-r.width/2,e.clientX)))),cy=Math.max(r.height/2+s.top+sprintTargetClearance(r.height,Math.max(44,Math.min(56,innerHeight*.13))),Math.min(innerHeight-r.height/2-s.bottom,e.clientY));
    padBiasX=e.clientX-cx;padBiasY=e.clientY-cy;
    pad.style.setProperty('--joystick-float-x',(cx-r.left-r.width/2)+'px');pad.style.setProperty('--joystick-float-y',(cy-r.top-r.height/2)+'px');pad.classList.add('floating-active');joystick=e.pointerId;pad.setPointerCapture(e.pointerId);syncSprintTarget();movePad(e);
  }
  const end=e=>{
    if(drag?.id===e.pointerId)drag=null;
    if(joystick!==e.pointerId)return;
    if(e.type==='pointerup')movePad(e);
    joystick=null;
    if(e.type==='pointerup'&&sprintArmed){sprint(true,true);pad.classList.add('sprint-locked');sprintButton.hidden=false;sprintButton.setAttribute('aria-pressed','true');sprintButton.querySelector('small').textContent='Đang chạy';}
    else{cancelSprint();resetFloating();}
    for(const key of held)exploreMove(key,false);held.clear();knob.style.transform='translate(0,0)';
  };
  window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);canvas.addEventListener('lostpointercapture',end);
  root.querySelectorAll('[data-mobile-key]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();if(getState().phase!=='explore')return;if(b.dataset.mobileKey!=='shift')release();emit(b.dataset.mobileKey,true);emit(b.dataset.mobileKey,false);}));
  function movePad(e){
    syncSprintTarget();
    const r=pad.getBoundingClientRect(),rawX=(e.clientX-padBiasX-r.left-r.width/2)/(r.width*.35),rawY=(e.clientY-padBiasY-r.top-r.height/2)/(r.height*.35),x=Math.max(-1,Math.min(1,rawX)),y=Math.max(-1,Math.min(1,rawY)),wanted=new Set();
    const above=e.clientY<r.top&&Math.abs(e.clientX-r.left-r.width/2)<r.width*.6;
    sprintButton.hidden=!above;
    const target=sprintButton.getBoundingClientRect();
    // The forward lane extends beyond the target, so overshooting still locks running.
    sprintArmed=above&&e.clientY<=target.bottom;
    sprintButton.classList.toggle('sprint-armed',sprintArmed);pad.classList.toggle('sprint-armed',sprintArmed);
    if(x<-.27)wanted.add('ArrowLeft');if(x>.27)wanted.add('ArrowRight');if(y<-.27)wanted.add('ArrowUp');if(y>.27)wanted.add('ArrowDown');
    for(const key of [...held])if(!wanted.has(key)){exploreMove(key,false);held.delete(key);}
    for(const key of wanted)if(!held.has(key)){exploreMove(key,true);held.add(key);}
    sprint(sprintArmed);knob.style.transform=`translate(${x*r.width*.24}px,${y*r.height*.24}px)`;
  }
  sprintButton.addEventListener('pointerdown',e=>{e.preventDefault();if(joystick===null&&getState().phase==='explore')release();});
  pad.addEventListener('pointerdown',startJoystick);
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||getState().phase!=='explore'||mobileLayout.editing)return;const z=floatingZone();if(e.clientX>=z.left&&e.clientX<=z.right&&e.clientY>=z.top&&e.clientY<=z.bottom){e.stopImmediatePropagation();startJoystick(e);}},true);
  pad.addEventListener('pointermove',e=>{if(joystick===e.pointerId)movePad(e);});pad.addEventListener('lostpointercapture',end);
  window.addEventListener('blur',release);document.addEventListener('visibilitychange',()=>{if(document.hidden)release();});
  window.addEventListener('resize',release);
  document.querySelector('.center-status').append(root.querySelector('#androidClearSeals'));
  const tactical=setupMobileTacticalControls({canvas,getState,move:tacticalMove,aim:tacticalAim,cast:tacticalCast,dash:boost,selectTarget,heal,selectAmmo,sealSpell,pause,resume});
  const mobileLayout=setupMobileLayout({getState,pause,handsImage,release:()=>{release();tactical.release();}});
  return {enabled:true,get aiming(){return tactical.aiming||drag!==null;},tacticalState:()=>tactical.state(),update(){const s=getState();if(phase!==s.phase){release();phase=s.phase;hudSampleAt=-Infinity;}if(!live()&&(stepPointers.size||actionPointers.size||drag))release();combat.hidden=!s.started||s.won||s.paused||s.phase==='explore'||s.tactical;explore.hidden=s.phase!=='explore';if(s.phase==='explore')clearCoveredLabels();
    root.querySelectorAll('[data-touch-ammo]').forEach(b=>{const n=s.equipment?.ammo[b.dataset.touchAmmo]??(b.dataset.touchAmmo==='iron'?Infinity:0);b.disabled=n<=0;b.querySelector('small').textContent=n===Infinity?'∞':n;b.classList.toggle('selected',s.equipment?s.equipment.shuriken.id===b.dataset.touchAmmo:b.dataset.touchAmmo==='iron');});
    root.querySelector('#androidAmmoCurrent').textContent=s.equipment?s.equipment.shuriken.name.replace('Phi tiêu ',''):'sắt';
    tactical.update(s);
  },release(){release();tactical.release();}};
}
