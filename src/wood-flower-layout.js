// Twelve flowers share the disk. Stagger the inner triangle by half an
// outer sector so there are no radial pairs of closely spaced blooms.
export function flowerSites({center:[x,,z],radius},owner){
  return Array.from({length:12},(_,i)=>{
    const inner=i<3,r=radius*(inner?4.75:12.5)/16;
    const angle=(inner?i*2*Math.PI/3+Math.PI/9:(i-3)*2*Math.PI/9)+(owner==='player'?Math.PI:0);
    return [x+Math.sin(angle)*r,0,z+Math.cos(angle)*r];
  });
}
