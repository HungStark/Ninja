export const SEGMENT_LENGTH=36;
export const PLAYER_Z=7;
export const ENCOUNTER_DISTANCE=27;
export const ENEMY_Z=PLAYER_Z-ENCOUNTER_DISTANCE;
export const ARENA_HALF_WIDTH=11;
// Ranged attacks must be able to cross the clearing diagonally as well.
export const ARENA_RANGE=Math.ceil(Math.hypot(ENCOUNTER_DISTANCE,2*ARENA_HALF_WIDTH));
const PATH_HALF_WIDTH=3.2;

function smooth(t){
  t=Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
}

// Each fork has two distinct routes, a common exit and a short straight
// approach to the next stop. The camera and runner sample the same curve.
export function forkOffset(distance){
  const d=Math.min(distance,30-distance);
  if(d<=0)return 0;
  if(d<2)return d*d/4;
  if(d<9)return d-1;
  return 11-(15-d)**2/12;
}

// Sample each stretch by its two stops. Rebuilding at the next stop keeps
// the same surface beneath the camera, even for back-to-back fights.
export function roadLayout(stages,n){
  const segment=d=>Math.floor(d/SEGMENT_LENGTH);
  function spread(d){
    const i=segment(d);
    return stages[n-1+i]?.kind==='fork'?forkOffset(d-i*SEGMENT_LENGTH):0;
  }
  function halfWidth(d){
    const i=segment(d),local=d-i*SEGMENT_LENGTH;
    const from=stages[n-1+i]?.kind,to=stages[n+i]?.kind;
    if(from==='fight'&&to==='fight')return ARENA_HALF_WIDTH;
    const exit=from==='fight'?smooth((SEGMENT_LENGTH-local)/6):0;
    const approach=from==='fork'?26:17;
    const entry=to==='fight'?smooth((local-approach)/(SEGMENT_LENGTH-2-approach)):0;
    return PATH_HALF_WIDTH+(ARENA_HALF_WIDTH-PATH_HALF_WIDTH)*Math.max(exit,entry);
  }
  return {halfWidth,spread};
}
