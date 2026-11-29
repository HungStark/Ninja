export const FIRE_PRISON_SITE={x:-12,z:20};
export const FIRE_MOTHER_SITE={x:2.4,z:17};
export const FIRE_MEDICINE_SITE={x:0,z:25};
export function insidePlot(plot,x,z,padding=0){return Math.abs(x-plot.x)<(plot.reserveW||plot.w)/2+padding&&Math.abs(z-plot.z)<(plot.reserveD||plot.d)/2+padding;}
