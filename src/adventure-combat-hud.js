import {carriedSpellMarkup,updateSpellAvailability} from './battle-scroll.js';

export function createAdventureCombatHud({onLoadout,onDash,onHeal,onAttack,onSeal,onAmmo}){
  const root=document.createElement('section');
  root.id='fieldCombatHud';
  root.setAttribute('aria-label','Thông tin chiến đấu');
  root.hidden=true;
  root.innerHTML=`
    <div class="field-target" hidden><strong></strong><span></span><progress max="1" value="1"></progress><small></small></div>
    <div class="field-keyboard" hidden><span><kbd>Shift</kbd> Nhảy</span><span><kbd>5</kbd> Bám hoặc đổi mục tiêu</span><span><kbd>←→</kbd> <span data-horizontal></span></span></div>
    <div class="field-vitals">
      <label><span>Sinh lực</span><output></output><progress max="1" value="1"></progress></label>
      <label><span>Mana</span><output></output><progress max="1" value="1"></progress></label>
      <div class="field-supplies"><button type="button" data-heal><kbd>T</kbd> <span></span></button><button type="button" data-ammo title="Đổi loại phi tiêu (Tab)">✦ <span></span></button></div>
    </div>
    <div class="field-actions">
      <div class="field-cast"><span data-combo></span><button type="button" data-attack hidden><kbd>Space</kbd> <span>Thi triển</span></button></div>
      <div class="field-spell-row"><div class="field-spells"></div><button type="button" data-dash><kbd>G</kbd> <span>Lướt</span><small></small></button><button type="button" data-loadout><kbd>4</kbd> Quyển trục</button></div>
      <p class="field-message" hidden></p>
    </div>`;
  document.getElementById('journeyHud').append(root);
  const target=root.querySelector('.field-target'),spells=root.querySelector('.field-spells');
  const vitals=[...root.querySelectorAll('.field-vitals label')].map(el=>({value:el.querySelector('output'),bar:el.querySelector('progress')}));
  const heal=root.querySelector('[data-heal]'),ammo=root.querySelector('[data-ammo]'),dash=root.querySelector('[data-dash]'),loadout=root.querySelector('[data-loadout]'),attack=root.querySelector('[data-attack]');
  const combo=root.querySelector('[data-combo]'),message=root.querySelector('.field-message'),keyboard=root.querySelector('.field-keyboard'),horizontal=keyboard.querySelector('[data-horizontal]');
  let spellList='',spellButtons=[];
  const setText=(element,text)=>{if(element.textContent!==text)element.textContent=text;};
  function bar(el,value,max){const text=Math.ceil(value)+' / '+Math.round(max);setText(el.value,text);el.bar.value=max?value/max:0;}
  heal.onclick=onHeal;ammo.onclick=onAmmo;dash.onclick=onDash;loadout.onclick=onLoadout;attack.onclick=onAttack;
  return {hide(){root.hidden=true;},update(s){
    root.hidden=false;root.classList.toggle('in-combat',s.battle);root.classList.toggle('field-aim',s.enabled);
    target.hidden=!s.target;keyboard.hidden=!s.battle;setText(horizontal,s.strafe?'Bước ngang':'Quay hướng');
    if(s.target){const {name,hp,maxHp,action}=s.target;setText(target.children[0],name);bar({value:target.children[1],bar:target.children[2]},hp,maxHp);setText(target.children[3],action||'');}
    bar(vitals[0],s.hp,s.maxHp);bar(vitals[1],s.mana,s.maxMana);
    heal.hidden=!s.flask.owned;heal.disabled=!s.canHeal;setText(heal.lastElementChild,'Bình thuốc '+s.flask.charges+'/'+s.flask.maxCharges);
    ammo.hidden=!s.ammo;ammo.disabled=!s.ammo?.count;setText(ammo.lastElementChild,s.ammo?s.ammo.shuriken.name+' · '+s.ammo.available:'');
    dash.disabled=!s.canDash;setText(dash.lastElementChild,s.dashCooldown>0?s.dashCooldown.toFixed(1)+'s':'');
    loadout.hidden=s.battle;attack.hidden=!s.enabled;attack.disabled=!s.canAttack;
    attack.querySelector('kbd').hidden=s.touch&&!s.ready&&!s.mounted;
    setText(attack.lastElementChild,s.mounted?'Phóng thuyền':s.ready?'Thi triển':s.touch?'Phi tiêu':'Chém kiếm');
    const swordBuff=s.swordCharges?'Kiếm khí × '+s.swordCharges:'';
    setText(combo,s.sequence.join('  ')||swordBuff);message.hidden=!s.message;setText(message,s.message||'');
    const ids=s.spells.map(spell=>spell.id).join('|');
    if(ids!==spellList){
      spellList=ids;
      spells.innerHTML=s.spells.map((spell,index)=>carriedSpellMarkup(spell,index,s.selected)).join('');
      spellButtons=[...spells.children];
      spellButtons.forEach((button,index)=>{delete button.dataset.spell;button.onclick=()=>onSeal(index);});
    }
    spellButtons.forEach((button,index)=>{
      const spell=s.spells[index];
      updateSpellAvailability(button,spell,s.remaining(spell.id),s.mana,s.available(spell));
      button.disabled=!s.enabled;
      button.classList.toggle('selected',s.enabled&&(s.battle||s.sequence.length>0)&&index===s.selected);
      button.querySelectorAll('kbd').forEach((key,i)=>key.classList.toggle('done',index===s.selected&&s.sequence[i]===key.textContent));
    });
  }};
}
