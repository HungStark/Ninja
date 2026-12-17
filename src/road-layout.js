export const SEGMENT_LENGTH=36;
export const PLAYER_Z=7;
export const ENCOUNTER_DISTANCE=27;
export const ENEMY_Z=PLAYER_Z-ENCOUNTER_DISTANCE;
export const ARENA_RADIUS=16;
export const ARENA_CENTER_Z=(PLAYER_Z+ENEMY_Z)/2;
export const ARENA_HALF_WIDTH=ARENA_RADIUS;
export const COMBAT_RING={center:[0,0,ARENA_CENTER_Z],radius:ARENA_RADIUS};
// Ranged attacks must be able to cross the clearing diagonally as well.
export const ARENA_RANGE=2*ARENA_RADIUS;
const PATH_HALF_WIDTH=3.2;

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
    // Sample both sides of a stop so the same circular clearing appears
    // during the approach, the fight and the run to the next stage.
    const i=segment(d);
    for(const stop of [i,i+1]){
      if(stages[n-1+stop]?.kind!=='fight')continue;
      const along=d-stop*SEGMENT_LENGTH-ENCOUNTER_DISTANCE/2;
      const radius=ARENA_RADIUS+1;
      if(Math.abs(along)<radius)return Math.max(PATH_HALF_WIDTH,Math.sqrt(radius**2-along**2));
    }
    return PATH_HALF_WIDTH;
  }
  return {halfWidth,spread};
}
