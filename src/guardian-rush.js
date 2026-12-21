// Keep the body behind the strike. The telegraph and hit sweep still end at the target.
const reach={earth:3,ice:3,wood:3,light:3,wind:2.8};
export function rushLanding(id,from,to){
  const dx=to[0]-from[0],dz=to[2]-from[2],distance=Math.hypot(dx,dz);
  const gap=reach[id]??2.5;
  if(distance<=gap)return [...from];
  return [to[0]-gap*dx/distance,from[1],to[2]-gap*dz/distance];
}
