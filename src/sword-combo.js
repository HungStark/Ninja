export const SWORD_REACH=2.25;
export const SWORD_SWINGS=[
  {damage:18,contact:.15,duration:.34},
  {damage:22,contact:.17,duration:.37},
  {damage:30,contact:.23,duration:.49},
];

export function createSwordCombo(){
  let pending=null,action=null,lastTarget=null,next=0,window=0;
  return {
    request(id){pending=id;},
    retarget(from,to){
      if(pending===from)pending=to;
      if(lastTarget===from)lastTarget=to;
      if(action?.id===from)action.id=to;
    },
    reset(){pending=action=lastTarget=null;next=window=0;},
    update(dt,{target,reachable,approach,start,hit}={}){
      if(action){
        const previous=action.age;
        action.age+=dt;
        if(previous<action.swing.contact&&action.age>=action.swing.contact)hit(action);
        if(action.age<action.swing.duration)return;
        lastTarget=action.id;
        next=(action.index+1)%SWORD_SWINGS.length;
        window=.65;action=null;
      }else window=Math.max(0,window-dt);
      if(pending===null)return;
      const actor=target(pending);
      if(!actor){pending=null;return;}
      if(!reachable(actor)){
        if(!approach(actor))pending=null;
        return;
      }
      const index=window>0&&pending===lastTarget?next:0;
      action={id:pending,index,age:0,swing:SWORD_SWINGS[index]};
      pending=null;
      start(action,actor);
    },
    state:()=>({active:action&&{id:action.id,index:action.index,age:action.age},pending}),
  };
}
