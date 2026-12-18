// These identities are shared by the campaign cast, road scenes and portraits.
const guides={
  water:'moc-an',lightning:'tu-khang',wind:'thanh-vu',wood:'linh-chi',
  ice:'tuyet-nghi',light:'dieu-minh',dark:'van-da'
};
export function guideNinja(village){
  const storyIdentity=guides[village];
  return storyIdentity?{id:'story-guide-'+village,kind:'ninja',village,storyIdentity,
    female:['wood','ice','dark'].includes(village)}:null;
}
export function roadNinja(stage){
  const {n,village}=stage;
  if([11,19,21,71,91,101,121,161,189,191,211,231].includes(n))return guideNinja(village);
  if([171,173,175,180].includes(n))return {id:'academy-master',village,storyIdentity:'academy-master'};
  return null;
}
