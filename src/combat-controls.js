export const COMBAT_CONTROLS_KEY='anhoa-combat-controls-v1';
export function readCombatControls(storage=globalThis.localStorage){
  let s={};try{s=JSON.parse(storage?.getItem(COMBAT_CONTROLS_KEY))||{};}catch{}
  return {aimAssist:s.aimAssist!==false,predictionLines:s.predictionLines!==false,view:s.view==='first-person'?'first-person':'overhead',adventureView:s.adventureView==='first-person'?'first-person':'third-person',movement:'mouse'};
}
export function arrowMovement(held){const x=Number(held.has('arrowright'))-Number(held.has('arrowleft')),y=Number(held.has('arrowdown'))-Number(held.has('arrowup')),n=Math.hypot(x,y)||1;return [x/n,y/n];}
export function cursorMovement(x,y,width,height){const dx=(x-width/2)/(width*.35),dy=(y-height/2)/(height*.35),n=Math.hypot(dx,dy);return n<.12?[0,0]:[dx/Math.max(1,n),dy/Math.max(1,n)];}
export function setupCombatControls(options,onChange,{onOpen=()=>false,onClose=()=>{},canChangeView=()=>true,getView=()=>null,getViewSetting=()=>'view'}={}){
  const dialog=document.createElement('section');dialog.id='combatSettingsDialog';dialog.className='overlay hidden';dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-labelledby','combatSettingsTitle');
  const panel=document.createElement('div');panel.id='combatSettingsPanel';panel.className='pause-card panel';
  panel.innerHTML='<h2 id="combatSettingsTitle">Tùy chỉnh chiến đấu</h2><label class="combat-setting"><input type="checkbox" id="beginnerAimAssist"><span>Hỗ trợ tự ngắm</span></label><label class="combat-setting"><span>Góc nhìn</span><select id="combatView"><option value="first-person">Góc nhìn thứ nhất</option><option value="overhead">Góc nhìn thứ ba</option></select></label><p class="combat-view-help">Có thể đổi góc nhìn khi trận đấu đang tạm dừng.</p><label class="combat-setting"><input type="checkbox" id="combatPredictionLines"><span>Đường ngắm chiêu của bạn</span></label><button id="closeCombatSettings" class="outline">Đóng</button>';
  dialog.append(panel);document.body.append(dialog);
  const get=id=>panel.querySelector('#'+id);let resume=false,previous=null;
  function sync(){
    const setting=getViewSetting(),select=get('combatView'),adventure=setting==='adventureView';
    const thirdPerson=select.options[1],thirdPersonValue=adventure?'third-person':'overhead';
    if(thirdPerson.value!==thirdPersonValue){thirdPerson.value=thirdPersonValue;thirdPerson.textContent=adventure?'Góc nhìn thứ ba · sau lưng':'Góc nhìn thứ ba';}
    select.value=getView()||options[setting];select.disabled=!canChangeView();
    get('beginnerAimAssist').checked=options.aimAssist;get('combatPredictionLines').checked=options.predictionLines;
  }
  function update(next){const setting=getViewSetting();if(next[setting]===undefined||!canChangeView())next={...next,[setting]:getView()||options[setting]};options={...options,...next};try{localStorage.setItem(COMBAT_CONTROLS_KEY,JSON.stringify(options));}catch{}onChange(options);sync();}
  get('beginnerAimAssist').onchange=e=>update({aimAssist:e.target.checked});get('combatPredictionLines').onchange=e=>update({predictionLines:e.target.checked});get('combatView').onchange=e=>update({[getViewSetting()]:e.target.value});
  function close(){if(dialog.classList.contains('hidden'))return;dialog.classList.add('hidden');onClose(resume);previous?.focus?.({preventScroll:true});}
  function open(){previous=document.activeElement;resume=onOpen();sync();dialog.append(panel);dialog.classList.remove('hidden');get('beginnerAimAssist').focus({preventScroll:true});}
  for(const [id,parent] of [['combatSettingsButton',document.querySelector('header')],['loadoutCombatSettingsButton',document.querySelector('#startScreen .scroll-heading>div')],['pauseCombatSettingsButton',document.querySelector('.android-pause-settings')||document.querySelector('#pauseScreen .pause-card')]]){const button=document.createElement('button');button.id=id;button.type='button';button.className='outline';button.textContent='Tùy chỉnh chiến đấu';button.onclick=open;parent.append(button);}
  const pane=document.querySelector('[data-tactical-pane="combat"]');if(pane)pane.append(panel);
  get('closeCombatSettings').onclick=close;
  window.addEventListener('keydown',e=>{if(dialog.classList.contains('hidden'))return;e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();close();}},true);
  sync();return {update,sync};
}
