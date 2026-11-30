import {FIELD_PATIENCE_SECONDS} from './field-pursuit.js';

export function createFieldPatienceHud(root,world){
  const layer=document.createElement('div');layer.id='fieldPatience';layer.hidden=true;
  root.append(layer);
  const bars=new Map();
  return function update(targets){
    const shown=new Set();
    for(const target of targets){
      const recovery=target.pursuit?.returning?target.pursuit.fighter:null;
      if(!(target.patience>0)&&!recovery)continue;
      const [x,y,z]=target.pos;
      const point=world.project(x,z,y+target.height*.46-world.heightAt(x,z));
      const onScreen=target.visible!==false&&point.visible&&point.left>=28&&point.left<=innerWidth-28&&point.top>=30&&point.top<=innerHeight-21;
      if(!onScreen&&!target.inCombat)continue;
      let bar=bars.get(target.id);
      if(!bar){
        bar=document.createElement('div');bar.className='field-patience';
        bar.append(document.createElement('span'),document.createElement('progress'));
        layer.append(bar);bars.set(target.id,bar);
      }
      shown.add(target.id);bar.classList.toggle('in-combat',!!target.inCombat);
      bar.classList.toggle('offscreen',!onScreen);
      bar.classList.toggle('recovering',!!recovery);
      bar.style.left=(onScreen?point.left:innerWidth/2)+'px';bar.style.top=(onScreen?point.top:70)+'px';
      const [label,progress]=bar.children,text=recovery?'Đang hồi máu':'Kiên nhẫn';
      if(label.textContent!==text){label.textContent=text;progress.setAttribute('aria-label',text);}
      progress.max=recovery?.maxHp??FIELD_PATIENCE_SECONDS;
      progress.value=recovery?.hp??target.patience;
    }
    for(const [id,bar] of bars)if(!shown.has(id)){bar.remove();bars.delete(id);}
    layer.hidden=!shown.size;
  };
}
