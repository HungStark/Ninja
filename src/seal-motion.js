import curves from './seal-motion.json' with {type:'json'};

const clamp=t=>Math.min(1,Math.max(0,t));
const ease=t=>{const u=clamp(t);return u*u*(3-2*u);};
export const hasCast=style=>Object.hasOwn(curves,style);
export const castDuration=style=>Math.min(.62,curves[style]?.[0]/48||.42);

// Channels are authored in tools/author-seal-motion.py. The camera rig and the
// full skeleton sample the same instant, even when a cast is interrupted.
export function sampleCast(style,t){
  const keys=curves[style]?.[1];
  if(!keys)return null;
  const at=clamp(t)*16,i=Math.min(15,Math.floor(at)),a=keys[i],b=keys[i+1];
  const v=k=>a[k]+(b[k]-a[k])*(at-i);
  const arm=(k,sign)=>({pitch:v(k),spread:v(k+1)*sign,flex:v(k+2)});
  const drop=v(8);
  return {arms:[arm(0,1),arm(3,-1)],lean:v(6),twist:v(7),drop,weight:ease(t*9)*ease((1-t)*3.6),
    phase:t<.29?'gather':t<.62?'release':'recover',
    legs:[0,1].map(i=>({hip:-drop*1.55+(i?1:-1)*drop*.32,knee:drop*3.1,ankle:-drop*1.55}))};
}

export function castHand(frame,pose,index){
  const side=index?1:-1,{pitch,spread,flex}=pose.arms[1-index];
  const open=spread*side,up=clamp(-pitch/2.8),reach=clamp(-Math.sin(pitch)*(1-flex*.48));
  frame[0]=Math.max(.06,.21+open*.25-flex*.046+pose.twist*side*.13);
  frame[1]=-.39+up*.44+flex*.075-pose.drop*.21;
  frame[2]=-.73-reach*.44+flex*.054;
  frame[3]=up*1.08-.41+flex*.18;
  frame[4]=.35-open*.45+pose.twist*side*.38;
  frame[5]=.51+open*.39-flex*.21;
  frame[6]=.05+flex*.48;
  frame[7]=.112-flex*.045;
  frame[8]=.12-reach*.2;
}
