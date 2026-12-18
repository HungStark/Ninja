import {roadStage,tournamentStage,STAGES,SHOPS,CLINICS,zones,routeBattle,tr} from './road-stages.js';
import {SEGMENT_LENGTH,PLAYER_Z} from './road-layout.js';
import {TOURNAMENT_PLAYER,tournamentRecord,pendingTournamentMatch} from './wood-tournament.js';
import {skipTournament,currentPath,resolveStage,collectDrop,respawn,nextStage,study} from './road-progress.js';
import {createRoadScene} from './road-scene.js';
import {flaskState,useFlask,upgradeFlask} from './healing-flask.js';
import {shopStock,buyEquipment,equipmentState,equipItem,ARMORS,ARM_GUARDS} from './equipment.js';
import {combatStats,spendPoint,requiredLevel,systemLevel} from './progression.js';

const node=(tag,text,cls)=>{
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text)el.textContent=text;
  return el;
};
function button(parent,label,fn,primary=false){
  const b=node('button',label,primary?'main':'');
  b.type='button';b.onclick=fn;parent.append(b);return b;
}
const sequence=n=>n===8?'ASD':n<=40?'DSAW':['SWDA','ADSW','DWASD','WSADA','DAWSW','SADWA','AWDSA','DSAWDS'][Math.floor((n-41)/30)];
export function createRoad({write,battle,home,sign,roadVillage}){
  const root=node('section');root.id='road';root.hidden=true;
  const bar=node('div',null,'road-bar'),panel=node('section',null,'road-card'),progress=node('div',null,'road-progress');
  const fill=node('i');progress.append(fill);
  const notice=node('small',tr('storage'),'road-warning');notice.hidden=true;
  panel.setAttribute('aria-live','polite');
  root.append(bar,progress,panel,notice);document.body.append(root);
  let s,scene,stage,endingTime=0,walk=0,pickupTime=0,tab='',message='',trace='',fast=false,ready=false;
  function persist(){notice.hidden=write(s);}
  function start(save){
    s=save;scene??=createRoadScene(roadVillage);
    arrive(s.road.cleared.includes(s.road.n));
  }
  function arrive(stopped=false){
    stage=roadStage(s);walk=stopped?1:0;tab=message=trace='';ready=false;
    pickupTime=endingTime=0;
    const trail=s.road.trail;
    if(!stopped&&trail?.n===stage.n-1)walk=(PLAYER_Z-trail.z)/SEGMENT_LENGTH;
    scene.setup(s,stopped);scene.update(0,walk,false);show();
  }
  function show(){
    root.hidden=false;scene.setBattle(false);refresh();
  }
  function hide(){root.hidden=true;}
  function tabTo(name){tab=name;message='';refresh();}
  function header(){
    const stats=combatStats(s.progression),f=flaskState(s),{n}=stage;
    const zone=node('div',null,'road-location');
    if(s.road.done){zone.append(node('small',tr('epilogue')),node('strong',tr('home')));bar.replaceChildren(node('span'),zone,node('span'));return;}
    zone.append(node('small',tr(stage.village)+'   /   '+tr('step')+' '+n+' · '+STAGES.length),node('strong',tr(zones[stage.zone])));
    const meters=node('div',null,'road-life');
    for(const [label,val,max] of [['HP',s.healthFraction,stats.maxHp],['MP',s.road.mana,stats.maxChakra]]){
      const row=node('div',label+'   '+Math.ceil(val*max)+' / '+max);
      row.style.setProperty('--value',val*100+'%');meters.append(row);
    }
    const ally=s.story.companion;
    if(ally?.recruited&&!ally.sacrificed&&ally.phase!=='separated')meters.append(node('small','Hạ Ly  '+Math.ceil(ally.hp)+' / '+ally.maxHp));
    const tools=node('div',null,'road-tools');
    tools.append(node('b',s.gold+' '+tr('coins')));
    if(f.owned)button(tools,tr('flask')+' '+f.charges+'/'+f.maxCharges,()=>{
      const res=useFlask(s,s.healthFraction,1);
      if(res.ok){s.healthFraction=res.hp;persist();refresh();}
    }).disabled=!f.charges||s.healthFraction>=1;
    button(tools,tr('bag'),()=>tabTo(tab==='bag'?'':'bag'));
    button(tools,fast?'2x':'1x',()=>{fast=!fast;header();});
    button(tools,tab==='pause'?'▶':'Ⅱ',()=>tabTo(tab==='pause'?'':'pause')).title=tr('pause');
    bar.replaceChildren(meters,zone,tools);
  }
  function card(title,body,detail){
    panel.replaceChildren();
    if(detail)panel.append(node('small',detail));
    panel.append(node('h2',title));
    if(body)panel.append(node('p',body));
    if(message)panel.append(node('b',message,'road-feedback'));
    const actions=node('div',null,'road-actions');panel.append(actions);return actions;
  }
  const nation=()=>stage.n<=10?'water':stage.village;
  function inventory(shop){
    const e=equipmentState(s),f=flaskState(s),stats=combatStats(s.progression);
    const names=ids=>ids.map(id=>globalThis.SealGameCore.spells.find(p=>p.id===id)?.name||id).join(' · ');
    const actions=card(tr(shop?'shop':'bag'),shop?tr('shopHelp'):
      e.armor.name+' / '+e.armguard.name+' · '+e.count+'/'+e.bag.capacity+' '+tr('ammo')+' · '+s.xp+' XP',tr('step')+' '+stage.n);
    const list=node('div',null,'road-list');panel.insertBefore(list,actions);
    function change(ok,text){
      if(ok)scene.dress(s);
      message=ok?text:tr('poor');if(ok)persist();refresh();
    }
    if(shop){
      for(const item of shopStock(s.village)){
        const b=button(list,item.name+(item.kind==='shuriken'?' x10':'')+'   ·   '+item.price,()=>{
          const res=buyEquipment(s,item.id);
          if(!res.ok){message=res.reason;refresh();return;}
          const learned=study(s);
          change(true,learned.join(' · ')||item.name);
        });
        b.disabled=item.price>s.gold;
      }
      button(list,tr('charge')+' · 25',()=>{
        if(s.gold>=25&&f.charges<f.maxCharges){s.gold-=25;s.flask.charges++;change(true,tr('charge'));}
      }).disabled=s.gold<25||f.charges>=f.maxCharges;
    }else{
      list.append(node('p',tr('known')+' · '+(names(s.learnedSpells)||'—')));
      for(const id of s.progression.books)list.append(node('p',names([id])+' · '+tr('level')+' '+requiredLevel(id)));
      list.append(node('p',tr('system')+' '+tr(nation())+' '+systemLevel(s.progression,nation())+'   /   '+tr('points')+' '+stats.points));
      for(const k of ['health','strength','mana'])button(list,tr(k)+' +'+s.progression.attributes[k],()=>change(spendPoint(s.progression,k),tr(k))).disabled=!stats.points;
      for(const [kind,items,owned] of [['armor',ARMORS,s.equipment.ownedArmor],['armguard',ARM_GUARDS,s.equipment.ownedArmguards]]){
        for(const item of items.filter(i=>owned.includes(i.id)))button(list,item.name,()=>change(equipItem(s,kind,item.id),item.name)).disabled=item.id===s.equipment[kind];
      }
    }
    button(actions,tr('back'),()=>tabTo(''),true);
  }
  function complete(choice){
    const registering=stage.n===171&&s.arena.status!=='active';
    message=resolveStage(s,choice);scene.dress(s);persist();
    if(!message&&!stage.shop&&!stage.clinic&&!registering){proceed();return;}
    refresh();
  }
  function proceed(){
    nextStage(s);persist();arrive(s.road.done);
  }
  function depart(){
    hide();home();
  }
  function begin(direct){
    const enemy=routeBattle(stage,currentPath(s),s);
    hide();battle(enemy,direct);
  }
  function press(key){
    if(!'WASD'.includes(key))return;
    sign(key);trace+=key;
    if(trace===sequence(stage.n)){trace='';complete();return;}
    message='';
    if(!sequence(stage.n).startsWith(trace)){message=tr('retry');trace='';}
    refresh();
  }
  function drawBoard(actions){
    const arena=s.arena,pending=pendingTournamentMatch(arena);
    const board=node('div',null,'draw-board');
    // The simulator already knows the NPC results. Reveal them only after our match.
    for(let round=arena.round;round>=0;round--){
      const current=pending?.round===round;
      const group=node('section');
      group.append(node('small',tr('drawRound'+round)+' · '+tr(current?'drawPairs':'drawResults')));
      for(const m of arena.matches.filter(m=>m.round===round)){
        const row=node('div',null,'draw-pair');
        if(m.a===TOURNAMENT_PLAYER||m.b===TOURNAMENT_PLAYER)row.classList.add('own');
        const side=id=>node('span',tr(id),!current&&m.winner===id?'winner':'');
        row.append(side(m.a),node('i',current?'VS':m.winner===m.a?'1 – 0':'0 – 1'),side(m.b));
        group.append(row);
      }
      board.append(group);
    }
    actions.before(board);
    panel.classList.add('expanded','tournament');
    panel.scrollTop=0;
  }
  function tournamentCard(n,clear,detail){
    const arena=s.arena;
    if(n===171&&arena.status!=='active'){
      const out=arena.status==='eliminated';
      const a=card(out?tr('drawOut'):stage.title,out?tr('drawAgain'):stage.text,detail);
      if(out){
        drawBoard(a);
        button(a,tr('drawSkip'),()=>{if(skipTournament(s)){persist();arrive();}});
      }
      button(a,tr(out?'drawRetry':'drawJoin'),()=>complete(),true);
      return true;
    }
    if([171,173,175].includes(n)){
      const {wins,losses}=tournamentRecord(arena,TOURNAMENT_PLAYER);
      const next=pendingTournamentMatch(arena);
      const rival=next.a===TOURNAMENT_PLAYER?next.b:next.a;
      const a=card(tr('drawRound'+next.round)+' · '+tr('nameless')+' vs '+tr(rival),
        tr('drawRecord')+' '+wins+' – '+losses+'  ·  '+tr(n===171?(losses?'drawLastChance':'drawFirst'):next.round===2?'drawDecider':'s'+n),
        tr('step')+' '+n+' / '+tr('drawCup'));
      drawBoard(a);
      button(a,tr(n===175?'clinic':'drawFight')+'  →',clear?proceed:()=>complete(),true);
      return true;
    }
    if(n===180&&!clear){
      const a=card(stage.title,stage.text,detail);
      drawBoard(a);
      button(a,tr('drawClaim'),()=>complete(),true);
      return true;
    }
    return false;
  }
  function refresh(){
    header();panel.hidden=false;
    panel.className='road-card'+(tab?' expanded':'');
    const {n,kind,shop,clinic,title,text}=stage;
    const clear=s.road.cleared.includes(n);
    if(tab==='pause'){
      const a=card(tr('pause'),tr('checkpoint')+' '+s.road.checkpoint,tr('step')+' '+n);
      button(a,tr('resume'),()=>tabTo(''),true);button(a,tr('menu'),depart);return;
    }
    if(tab){inventory(tab==='shop');return;}
    if(s.road.done){
      const bad=s.story.ending==='bad';
      if(endingTime<12){
        panel.classList.add('walking');
        panel.replaceChildren(node('small',tr('epilogue')),node('h2',tr(endingTime<6?'ep1':'ep2')));
        button(panel,'»',()=>{endingTime=12;refresh();}).title=tr('continue');
      }else{
        const a=card(tr(bad?'endBad':'endGood'),tr(bad?'endingBad':'endingGood'),s.hero.name+'   /   '+STAGES.length+' · '+STAGES.length);
        button(a,tr('menu'),depart,true);
      }
      return;
    }
    if(s.road.drop){
      panel.classList.add('walking');
      panel.replaceChildren(node('small',tr('victory')+(message?' · '+message:'')),node('h2',tr('pickingUp')));
      return;
    }
    if(walk<1){
      panel.classList.add('walking');
      const next=(table,label)=>{const value=table.find(i=>i>=n);return value?tr(label)+' '+value:'';};
      panel.replaceChildren(node('small',[next(SHOPS,'shop'),next(CLINICS,'clinic')].filter(Boolean).join('   /   ')),node('h2',title));
      return;
    }
    const detail=tr(clear?'complete':stage.rank||stage.actor||kind)+'   /   '+tr('step')+' '+n;
    if(tournamentStage(n)&&tournamentCard(n,clear,detail))return;
    const after=n%10===0?tr('after'+n):'';
    const path=currentPath(s);
    const a=card(title,clear?after||tr('done'):text+(path===1&&kind==='fight'?' '+tr('risk'):''),detail);
    if(n===178&&!clear)drawBoard(a);
    if(shop)button(a,tr('shop'),()=>tabTo('shop'));
    if(clear){
      if(clinic){
        const f=flaskState(s);
        if(f.nextPrice)button(a,tr('upgrade')+' · '+f.nextPrice,()=>{
          const result=upgradeFlask(s);message=result.ok?tr('upgraded'):result.reason;persist();refresh();
        }).disabled=s.gold<f.nextPrice;
        button(a,tr('full')+' · 35',()=>{
          if(s.gold>=35&&s.healthFraction<1){s.gold-=35;s.healthFraction=1;persist();refresh();}
        }).disabled=s.healthFraction>=1||s.gold<35;
      }
      button(a,tr(n===STAGES.length?'endingButton':'next')+'  →',proceed,true);return;
    }
    if(kind==='fight'){
      button(a,tr('scroll'),()=>begin(false));
      button(a,tr('battle'),event=>begin(event),true);
    }else if(kind==='fork'){
      panel.classList.add('choosing');
      button(a,'↖  '+tr('left'+n)+' · '+tr('safe'),()=>complete(0));
      button(a,tr('right'+n)+' · '+tr('risky')+'  ↗',()=>complete(1));
    }else if(kind==='seal'){
      const row=node('strong',sequence(n).split('').map((key,i)=>i<trace.length?'✓':key).join('   '));a.before(row);
      for(const key of 'WASD')button(a,key,()=>press(key));
    }else if(n===19){
      button(a,tr('blue'),()=>{message=tr('wrong');refresh();});
      button(a,tr('red'),()=>complete());
    }else button(a,tr(clinic?'clinic':kind==='chest'?'open':n===2?'receive':'continue'),()=>complete(),true);
  }
  function finish(victory,position){
    if(victory){
      message=resolveStage(s,null,Math.random,position);
      persist();pickupTime=0;
      if([190,250,280].includes(stage.n))scene.setup(s,true);
      else scene.loot.show(s.road.drop);
      scene.update(0,walk,false);show();
    }
    else{
      const tournament=tournamentStage(stage.n);
      respawn(s);persist();arrive(true);
      if(!tournament){message=tr('revived');refresh();}
    }
  }
  window.addEventListener('keydown',e=>{
    if(root.hidden||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
    if(s.road.done)return;
    if(e.key==='Escape'){e.preventDefault();tabTo(tab?'':'pause');}
    if(!tab&&stage.kind==='seal'&&walk===1&&!s.road.cleared.includes(stage.n)&&/^Key[WASD]$/.test(e.code)){
      e.preventDefault();press(e.code.slice(3));
    }
  });
  function tick(dt,reduced){
    const active=!tab&&!document.hidden;
    if(s.road.done){
      const before=endingTime;
      if(active)endingTime=Math.min(12,endingTime+dt*(fast?2:1));
      if(Math.floor(before/6)!==Math.floor(endingTime/6))refresh();
      scene.update(active?dt:0,1,reduced,0,endingTime);
      fill.style.width='100%';return active;
    }
    const drop=s.road.drop;
    if(drop){
      if(active)pickupTime+=dt*(fast?2:1);
      const distance=Math.hypot(drop.x-drop.startX,drop.z-drop.startZ);
      const progress=Math.min(1,Math.max(0,pickupTime-.55)*6/Math.max(.1,distance));
      scene.update(active?dt:0,walk,reduced,progress);
      if(progress===1){
        message=tr('pickedUp')+' '+collectDrop(s);
        persist();scene.loot.collect();scene.dress(s);refresh();
      }
      return active;
    }
    const moving=walk<1&&active;
    if(moving)walk=Math.min(1,walk+dt*(fast?2:1)/6);
    fill.style.width=((stage.n-1+walk)/STAGES.length*100)+'%';
    if(walk===1&&!ready){ready=true;refresh();}
    scene.update(tab?0:dt,walk,reduced);return moving;
  }
  return {start,show,hide,tick,finish,persist,get done(){return !!s?.road.done;},get view(){return scene;},get progress(){return walk;}};
}
