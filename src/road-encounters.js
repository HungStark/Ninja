// Gate approaches receive three successive encounters. District approaches fill out
// villages with a single exit and provide alternate hunting routes.
export function roadSites(village,gates,zones,blocked,shelters=[]){
  const sites=[],destinations=[...gates,...zones.filter(z=>!z.platform).slice(0,5)];
  const ranks=[.38,.63,.85];
  function place(end,index,rank,slot,id=3*index+slot){
    const length=Math.hypot(end.x,end.z);
    if(length<16)return;
    const dx=end.x/length,dz=end.z/length,side=index%2?1:-1;
    for(const offset of [0,3,-3,6,-6,10,-10])for(const shoulder of [2,-2,5,-5,0,8,-8]){
      const r=length*rank+offset,x=Math.round(dx*r+dz*shoulder*side),z=Math.round(dz*r-dx*shoulder*side);
      if(Math.hypot(x,z)<18||Math.hypot(x-end.x,z-end.z)<8||blocked(x,z)||blocked(x+dx,z+dz)||blocked(x-dx,z-dz))continue;
      if(sites.some(s=>Math.hypot(s.x-x,s.z-z)<13)||shelters.some(s=>Math.hypot(s.x-x,s.z-z)<10))continue;
      const monsterType=[null,'wolf',null,'boar'][(index+slot)%4];
      sites.push({id:'road-'+village+'-'+id,x,z,monsterType,heading:Math.atan2(-dx,-dz),route:end.id});
      return;
    }
  }
  destinations.forEach((end,i)=>{if(i<gates.length)ranks.forEach((r,j)=>place(end,i,r,j));else place(end,i,.74,1);});
  destinations.forEach((end,i)=>{
    place(end,i,.52,2,40+i*3);
    place(end,i,.87,3,41+i*3);
  });
  return sites;
}
