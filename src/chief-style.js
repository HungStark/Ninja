// The reference red is baked into the Mantle vertex colors in Blender.
export const CHIEF_ASSET='village-chief.glb';
export const CHIEF_COATS=Object.freeze({
  nameless:'#79706a', water:'#2965a6', fire:'#a3474d', lightning:'#7952af',
  wind:'#258d86', earth:'#ad663a', wood:'#417645', ice:'#76b6d2',
  light:'#ce972e', dark:'#41395c'
});

export function tintChief(material,village){
  // Apply the ratio in linear space to preserve the painted shadows and lining.
  const base=material.color.clone().set(CHIEF_COATS.fire);
  material.color.set(CHIEF_COATS[village]);
  material.color.r/=base.r;
  material.color.g/=base.g;
  material.color.b/=base.b;
}
