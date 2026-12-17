const viewKey='anhoa-combat-camera';
export function readCombatControls(){
  let view='first-person';
  try{if(localStorage.getItem(viewKey)==='third-person')view='third-person';}catch{}
  return {aimAssist:true,predictionLines:true,view,adventureView:'first-person',movement:'arrows'};
}
export function setCombatView(options,view){
  options.view=view==='third-person'?view:'first-person';
  try{localStorage.setItem(viewKey,options.view);}catch{}
}
export const arrowAxes={arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]};

// Convert screen input to the horizontal basis of the locked camera.
export function combatDirection(keys,stick,yaw){
  let [x,z]=stick;
  for(const key of keys){
    const axis=arrowAxes[key];
    if(axis){x+=axis[0];z+=axis[1];}
  }
  const length=Math.hypot(x,z);
  if(length<.001)return null;
  const s=Math.sin(yaw),c=Math.cos(yaw),scale=1/Math.max(1,length);
  return [(x*c+z*s)*scale,0,(z*c-x*s)*scale];
}
