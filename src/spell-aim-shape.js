import {COMBAT_RING} from './road-layout.js';
// Shared ground silhouette for player aiming and ninja pre-launch warnings.
export function spellAimShape(spell,position,cursor,target=cursor,field=false){
  const dx=cursor[0]-position[0],dz=cursor[2]-position[2],length=Math.hypot(dx,dz),direction=length>.001?[dx/length,0,dz/length]:[0,0,-1];
  const self=['lightning-volley','fire-volley','wind-orb','wind-barrier','wood-barrier'].includes(spell.id)||
    ['domain','shadowclone','shadowdive','snowstorm','icefog','flowerpoison'].includes(spell.style);
  const wall=['firewall','waterwall','windwall','icewall','earthwall','lightmirror'].includes(spell.style)||field&&spell.style==='walnutwall';
  const area=spell.id==='water-lance'||['meteor','thunder','jacob','waterbubbles','shadowbind','lightdome','earthgravity','earthquake','earthcraterspikes','stormfield','lightsphere','ignite','discharge','woodseed','aircombo'].includes(spell.style);
  const fixed=spell.style==='lightmirror'?2.4:spell.style==='icewall'?3.2:spell.style==='walnutwall'&&field?3.1:wall?3:spell.style==='stormfield'?1.5:spell.style==='lightsphere'?3:null;
  const range=field?(spell.range||31):31;
  const center=spell.style==='lightdome'?[...COMBAT_RING.center]:self?[...position]:fixed!==null?[position[0]+direction[0]*fixed,0,position[2]+direction[2]*fixed]:area?[...target]:[position[0]+direction[0]*range,field?position[1]:0,position[2]+direction[2]*range];
  const selfRadius={'lightning-volley':1.5,'fire-volley':1.4,'wind-barrier':2.15,'wind-orb':1,'wood-barrier':1}[spell.id];
  const radius=spell.style==='lightdome'?COMBAT_RING.radius:(field||spell.style==='bird')&&selfRadius?selfRadius:spell.style==='lightsphere'?.8:spell.blastRadius||spell.domeRadius||spell.fieldRadius||spell.radius||spell.domainRadius||2.2;
  return {kind:self||area?'area':wall?'wall':'direction',self,position,center,direction,width:spell.id==='water-volley'?10.4:spell.id==='lightning-volley'?3:wall?(spell.wallWidth||spell.width||4):Math.max(.22,spell.waveWidth||((spell.size||.25)*2)),radius};
}
