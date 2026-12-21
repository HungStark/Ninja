// Twelve flowers share the disk. Stagger the inner triangle by half an
// outer sector so there are no radial pairs of closely spaced blooms.
export function flowerSites({center:[x,,z],radius},owner){
  return Array.from({length:12},(_,i)=>{
    const inner=i<3,r=radius*(inner?4.75:12.5)/16;
    const angle=(inner?i*2*Math.PI/3+Math.PI/9:(i-3)*2*Math.PI/9)+(owner==='player'?Math.PI:0);
    return [x+Math.sin(angle)*r,0,z+Math.cos(angle)*r];
  });
}

// Allocate a staggered 5/4/3 pattern once when a rival domain appears.
// Swap crossings to keep each flower close to its original spot on recovery.
export function splitFlowers(g){
  const {center,radius,split:{x,z}}=g.region,scale=radius/16;
  const flowers=g.plants.filter(p=>p.kind==='flower'),sites=[];
  for(const [count,depth,step] of [[5,2.55,6.1],[4,7.65,6.2],[3,12.65,5.8]]){
    for(let i=0;i<count;i++){
      const across=(i-(count-1)/2)*step;
      sites.push([center[0]+scale*(x*depth-z*across),0,center[2]+scale*(z*depth+x*across)]);
    }
  }
  const cost=(i,j)=>{
    const p=flowers[i].fullPosition||flowers[i].p;
    return (p[0]-sites[j][0])**2+(p[2]-sites[j][2])**2;
  };
  for(let pass=0;pass<sites.length;pass++){
    let changed=false;
    for(let i=0;i<sites.length;i++)for(let j=0;j<i;j++){
      if(cost(i,j)+cost(j,i)+1e-6>=cost(i,i)+cost(j,j))continue;
      [sites[i],sites[j]]=[sites[j],sites[i]];
      changed=true;
    }
    if(!changed)break;
  }
  flowers.forEach((p,i)=>{p.halfPosition=sites[i];});
}
