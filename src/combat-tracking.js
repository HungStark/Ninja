// Visual tracking only. Spell casts still use the live position of the target.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const angle=v=>Math.atan2(Math.sin(v),Math.cos(v));
const approach=(delta,dt,rate,limit)=>clamp(delta*(1-Math.exp(-rate*dt)),-limit*dt,limit*dt);

export function createCombatTracking(){
  let close=false,turn=0,ready=false;
  const view={distance:0,height:0,eyePitch:0,
    update(camera,dt,delta,eyeDelta,beast,flightDir,reduced){
      const [x,y,z]=delta,distance=Math.hypot(x,z);
      const near=beast?1.55:.85;
      // Use separate entry/exit distances so wing and head motion cannot
      // flip the view back and forth while the two bodies intersect.
      close=distance<(close?near+.55:near);
      const limit=reduced?5:8;
      if(flightDir){
        camera.yaw=Math.atan2(-flightDir[0],-flightDir[2]);
        turn=0;
      }else if(!close){
        let error=angle(Math.atan2(-x,-z)-camera.yaw);
        // Commit to one side of a U-turn through the +/- pi discontinuity.
        if(Math.abs(error)>2.65){
          turn ||= Math.sign(error);
          if(error*turn<0)error+=turn*2*Math.PI;
        }else turn=0;
        camera.yaw=angle(camera.yaw+(ready?approach(error,dt,32,limit):error));
      }
      const pitchDepth=Math.max(distance,beast?3:1.65);
      const pitch=clamp(Math.atan2(y,pitchDepth),-1.1,1.1);
      const eye=clamp(Math.atan2(eyeDelta,pitchDepth),-1.1,1.1);
      const damp=ready?1-Math.exp(-dt*18):1;
      view.distance+=(distance-view.distance)*damp;
      view.height+=(y-view.height)*damp;
      camera.pitch=ready?camera.pitch+approach(pitch-camera.pitch,dt,18,4):pitch;
      view.eyePitch=ready?view.eyePitch+approach(eye-view.eyePitch,dt,18,4):eye;
      ready=true;
    }
  };
  return view;
}
