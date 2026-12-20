import {STAGES,tr,zones} from './road-stages.js';

export function createPracticeRoadPicker(){
  const dialog=document.createElement('dialog');
  dialog.id='practiceRoad';
  dialog.setAttribute('aria-labelledby','practiceRoadTitle');
  dialog.innerHTML=`<form>
    <div class="training-head"><div><small>${tr('trainingInfo')}</small>
      <h2 id="practiceRoadTitle">${tr('practiceTitle')}</h2></div>
      <button type="button" aria-label="${tr('return')}">×</button></div>
    <div class="training-fields">
      <label>${tr('trainingVillage')}<select name="village"></select></label>
      <label>${tr('step')}<input name="stage" type="number" inputmode="numeric" min="1" max="${STAGES.length}" required></label>
    </div>
    <div class="training-stages"></div>
    <div class="training-footer"><small>${tr('trainingSave')}</small><button type="submit"></button></div>
  </form>`;
  document.body.append(dialog);
  const form=dialog.querySelector('form'),{stage,village}=form.elements;
  const grid=dialog.querySelector('.training-stages'),submit=form.querySelector('[type=submit]');
  const villages=new Map();
  for(const s of STAGES){
    if(!villages.has(s.village))villages.set(s.village,[]);
    villages.get(s.village).push(s);
  }
  for(const [id,list] of villages){
    village.add(new Option(tr(id==='nameless'?'villageHome':id)+'   ·   '+list[0].n+' – '+list.at(-1).n,id));
  }
  let confirm;
  function select(n){
    const item=STAGES[n-1];
    submit.disabled=!item;
    if(!item)return;
    if(grid.dataset.region!==item.village){
      grid.dataset.region=village.value=item.village;
      grid.replaceChildren();
      for(const s of villages.get(item.village)){
        const button=document.createElement('button');
        button.type='button';button.dataset.stage=s.n;
        button.innerHTML='<b>'+String(s.n).padStart(2,'0')+'</b><span></span>';
        button.querySelector('span').textContent=s.title;
        button.title=tr(zones[s.zone])+' · '+s.title;
        button.onclick=()=>{stage.value=s.n;select(s.n);};
        grid.append(button);
      }
    }
    for(const button of grid.children)button.setAttribute('aria-pressed',String(+button.dataset.stage===n));
    const current=grid.querySelector('[aria-pressed=true]');
    if(dialog.open)current.scrollIntoView({block:'nearest'});
  }
  village.onchange=()=>{stage.value=villages.get(village.value)[0].n;select(+stage.value);};
  stage.oninput=()=>select(stage.valueAsNumber);
  form.onsubmit=e=>{
    e.preventDefault();
    if(!form.reportValidity())return;
    dialog.close();confirm(stage.valueAsNumber);
  };
  dialog.querySelector('.training-head button').onclick=()=>dialog.close();
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  return (n,callback,label='scroll')=>{
    confirm=callback;submit.textContent=tr(label)+'  →';
    stage.value=n;dialog.showModal();select(n);
  };
}
