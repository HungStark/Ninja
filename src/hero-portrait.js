import {PORTRAIT_IMAGES} from './portrait-images.js';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function heroPortrait(hero){
  const name=esc(hero.name),file=PORTRAIT_IMAGES['hero/'+hero.armor?.id]||PORTRAIT_IMAGES['hero/traveler'];
  return `<svg viewBox="0 0 160 190" role="img" aria-label="Chân dung ${name}" data-hero="sunburst"><title>${name}</title><image href="assets/portraits/${file}" width="160" height="190" preserveAspectRatio="xMidYMid slice"/></svg>`;
}
