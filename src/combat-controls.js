// Combat controls are fixed. Ignore preferences left over from older saves.
export function readCombatControls(){
  return {aimAssist:false,predictionLines:true,view:'first-person',adventureView:'first-person',movement:'mouse'};
}
export function mouseDirection(button){
  return button===0?-1:button===2?1:0;
}
