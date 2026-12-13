import * as T from 'three';
import {createHero} from './hero.js';
import {equipmentState} from './equipment.js';
import {STAGES,tr,zones} from './road-stages.js';

const paths={
  road:'M4 21 10 3h4l6 18M12 6v2m0 4v3m0 4v2',
  play:'M6 3.5 20 12 6 20.5Z',
  practice:'M2 5h20M4 9h16M6 5v16M18 5v16M11 5v4M13 5v4M4 21h4M16 21h4',
  next:'M3 12h17m-6-6 6 6-6 6',
  pen:'m4 15-1 6 6-1L21 8l-5-5L4 15Zm9-9 5 5M4 15l5 5',
  audio:'M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6m3-9q6 6 0 12',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z',
  pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z'
};
function titleIcon(id){
  return '<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[id]+'"/></svg>';
}
export function titleMarkup(){
  const action=(id,icon,label,type='button')=>'<button type="'+type+'" id="'+id+'">'+titleIcon(icon)+'<span>'+tr(label)+'</span>'+titleIcon('next')+'</button>';
  return `<section id="journeyHome" aria-labelledby="journeyTitle">
    <div id="titleSettings" class="journey-intro"></div>
    <form id="heroForm">
      <div class="title-logo">
        <h1 id="journeyTitle">CỬU ẤN</h1><i aria-hidden="true">印</i>
      </div>
      <div class="title-sub"><b></b>${tr('saga')}<b></b></div>
      <label for="heroName" class="title-name"><span>DANH XƯNG</span><input id="heroName" maxlength="24" autocomplete="off" required>${titleIcon('pen')}</label>
      <div class="title-actions">
        ${action('continueJourney','play','resumeJourney')}
        ${action('newJourney','road','startJourney','submit')}
        ${action('duelMode','practice','practice')}
      </div>
    </form>
    <div id="titleProgress">
      <div>${titleIcon('pin')}<span id="titleVillage"></span><b id="titleStep"></b></div>
      <strong id="titleZone"></strong>
      <div id="titleTrack" aria-hidden="true"><i></i></div>
    </div>
  </section>`;
}

export function decorateTitleSettings(){
  const settings=document.getElementById('titleSettings');
  const audio=settings.querySelector('#homeAudioSettings');
  audio.title=audio.textContent.replace('♪','').trim();
  audio.setAttribute('aria-label',audio.title);
  audio.innerHTML=titleIcon('audio');
  const language=settings.querySelector('.journey-language');
  language.insertAdjacentHTML('afterbegin',titleIcon('globe'));
}
export function updateTitle(save){
  const get=id=>document.getElementById(id),n=save.road?.n||1,stage=STAGES[n-1];
  get('heroName').value=save.hero.name;
  get('continueJourney').hidden=!save.road;
  get('titleVillage').textContent=tr(save.road?.done||n<=10?'villageHome':stage.village);
  get('titleZone').textContent=tr(save.road?.done?'home':zones[stage.zone]);
  get('titleStep').textContent=save.road?.done?tr('complete'):tr('step')+' '+String(n).padStart(2,'0')+' / '+STAGES.length;
  get('titleTrack').style.setProperty('--progress',100*n/STAGES.length+'%');
}

// A dusk view of the mountain pass. The hero uses the same rig and wardrobe as the road.
export function createTitleScene(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.05,180);
  const hero=createHero(),sunlight=new T.DirectionalLight(0xffcf9c,2.6);
  sunlight.position.set(-6,7,-6);
  const fill=new T.DirectionalLight(0xffc4aa,1.25);fill.position.set(-4,4,2);
  scene.add(hero.root,new T.HemisphereLight(0xffe9dd,0xdca79b,1.05),sunlight,fill);
  scene.fog=new T.FogExp2(0xffb481,.026);
  let seed=119;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const sky=new T.Mesh(new T.SphereGeometry(130,48,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;
      void main(){
        vec3 d=normalize(dir);
        float h=smoothstep(-.04,.39,d.y);
        vec3 col=mix(vec3(1.,.51,.18),vec3(.80,.115,.062),h);
        col=mix(col,vec3(.09,.045,.11),smoothstep(.18,.5,d.y));
        float r=distance(d,normalize(vec3(-.026,.128,-1.)));
        col+=vec3(.95,.54,.14)*exp(-9.*r);
        col=mix(col,vec3(1.,.93,.62),1.-smoothstep(.089,.091,r));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));scene.add(sky);
  const batches=new Map(),dummy=new T.Object3D();
  const shapes={box:new T.BoxGeometry(),leaf:new T.DodecahedronGeometry(.5),log:new T.CylinderGeometry(.5,.5,1,10),spire:new T.ConeGeometry(.5,1,5)};
  function put(shape,color,x,y,z,w,h,d,rz=0,ry=0,rx=0){
    const key=shape+color;
    if(!batches.has(key))batches.set(key,{shape,color,items:[]});
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();
    batches.get(key).items.push(dummy.matrix.clone());
  }
  const box=(...p)=>put('box',...p),log=(...p)=>put('log',...p),leaf=(...p)=>put('leaf',...p);
  const ink='#211b29',rail='#492834',red='#90281e',brass='#d39a54';
  // Jagged ridges behind the gate, with haze increasing at each depth.
  for(let row=0;row<4;row++){
    const points=[],z=-25-row*14;
    for(let i=0;i<=220;i++){
      const x=i*.84-92,side=Math.min(1,Math.abs(x)/32);
      const y=-2+row*1.9+side*10+Math.sin(i*.21+row)*1.3+Math.sin(i*.062+row*4)*2.6+random()*1.25;
      points.push(x,y,z,x,-20,z);
    }
    const g=new T.BufferGeometry(),indices=[];
    for(let j=0;j<points.length/3-2;j+=2)indices.push(j,j+1,j+2,j+1,j+3,j+2);
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);
    scene.add(new T.Mesh(g,new T.MeshBasicMaterial({color:ink,side:T.DoubleSide})));
  }
  for(const sign of [-1,1]){
    for(let i=0;i<50;i++){
      const x=sign*(4+random()*26),z=-12-random()*25,h=2+random()*6;
      for(let t=0;t<3;t++)put('spire',ink,x,h*(.35+.21*t)-1,z,h*(.64-.12*t),h*.65,h*(.64-.12*t));
    }
  }
  // Tiled causeway, lacquered bridge railings and paired lanterns.
  box(ink,0,-.23,-9,15,.4,45);
  for(let j=0;j<39;j++)for(let i=-6;i<=6;i++){
    const c=['#644447','#715151','#61464a','#825852'][Math.floor(random()*4)];
    box(c,i*1.18+(j%2)*.59,-.057,6-j*.86,1.167,.11,.845);
  }
  function lantern(x,z){
    const y=1.22;
    box(ink,x,.18,z,.67,.36,.67);box(rail,x,.68,z,.35,.86,.35);
    box(ink,x,y-.23,z,.57,.11,.57);box('!#ffb143',x,y+.09,z,.43,.59,.43);
    for(const k of [-1,1])for(const l of [-1,1])box(ink,x+k*.21,y+.1,z+l*.21,.047,.64,.047);
    for(let i=0;i<4;i++)box(ink,x,y+.44+i*.072,z,.74-i*.14,.09,.74-i*.14);
    log(brass,x,y+.8,z,.1,.16,.1);
  }
  for(const sign of [-1,1]){
    for(let k=0;k<12;k++){
      const z=2-k*2.34,x=sign*3.25;
      box(rail,x,.51,z,.24,1.02,.24);box(brass,x,1.03,z,.29,.08,.29);
      if(k%3===0)lantern(x,z);
    }
    for(const y of [.36,.85])box(rail,sign*3.25,y,-10,.16,.14,28);
    for(const z of [-9,-23]){
      const x=sign*2.63;
      log(red,x,2.88,z,.38,5.76,.38);log(ink,x,.41,z,.48,.82,.48);
      for(const y of [.87,4.28,5.46])log(brass,x,y,z,.42,.1,.42);
      if(sign<0){
        box(red,0,4.56,z,6.65,.25,.33);box(red,0,5.55,z,7.58,.35,.48);
        box(rail,0,5.04,z,.76,1.21,.42);box(brass,0,5.04,z+.23,.35,.35,.025,Math.PI/4);
        for(let i=-10;i<=10;i++)box(ink,i*.39,5.83+.0033*i*i,z,.43,.22,.75,.017*i);
      }
    }
  }
  function limb(a,b,width){
    const [x,y,z]=a,[u,v,w]=b;
    log(ink,(x+u)/2,(y+v)/2,(z+w)/2,width,Math.hypot(x-u,y-v)*1.05,width,Math.atan2(v-y,u-x)-Math.PI/2);
  }
  // Keep the center of the bridge open at every distance.
  for(const k of [-1,1])for(let i=0;i<3;i++){
    const z=-i*7-1.15,base=k*(5+i*2.7),scale=1+i*.5;
    const root=[base,-.8,z],elbow=[base-k*.5,2*scale,z],fork=[base+k*.32,3.8*scale,z];
    limb(root,elbow,.92);limb(elbow,fork,.65);
    for(let j=0;j<9;j++){
      const upper=j<5,a=upper?fork:elbow;
      const x=k*(upper?1.1+j*.94:3.65+(j-5)*.83)*scale;
      const y=(upper?4.56+random()*.81:3.08+random()*.73)*scale;
      const joint=[(a[0]+x)*.5,(a[1]+y)*.5+.34*scale,z];
      limb(a,joint,.26);limb(joint,[x,y,z],.16);
      for(let t=0;t<125;t++){
        const angle=random()*Math.PI*2,r=Math.sqrt(random());
        const c=['#751621','#9b2220','#d54016','#722031','#fc681c'][Math.floor(random()*5)];
        const size=scale*(.1+random()*.27);
        leaf(c,x+Math.cos(angle)*r*scale*1.13,y+Math.sin(angle)*r*scale*.54,z+(random()-.5)*1.62,size,.45*size,.75*size,random()-.5,random()*3);
      }
    }
  }
  for(let i=0;i<370;i++)leaf(i%3?'#b13822':'#ee8931',(random()-.5)*7,.013,4-random()*19,.06+random()*.13,.024,.09,0,random()*6);
  for(const {shape,color,items} of batches.values()){
    const material=color.startsWith('!')?new T.MeshBasicMaterial({color:color.slice(1)}):new T.MeshStandardMaterial({color,flatShading:true,roughness:.9});
    const mesh=new T.InstancedMesh(shapes[shape],material,items.length);
    items.forEach((m,i)=>mesh.setMatrixAt(i,m));scene.add(mesh);
  }
  const leaves=new T.InstancedMesh(shapes.leaf,new T.MeshBasicMaterial({color:0xff8237}),70);
  leaves.frustumCulled=false;scene.add(leaves);
  const shadow=new T.Mesh(new T.CircleGeometry(1,32),new T.MeshBasicMaterial({color:0x120f23,transparent:true,opacity:.46,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.scale.set(.74,.47,1);scene.add(shadow);
  let clock=0;
  function update(dt,reduced){
    const w=innerWidth,h=innerHeight,aspect=w/h,portrait=w<=620&&h>w;
    const distance=portrait?14.6:7.4;
    const shift=portrait?-.08:.065;
    if(!reduced)clock+=dt;
    camera.aspect=aspect;
    camera.setViewOffset(w,h,-w*shift,portrait?h*.274:0,w,h);
    camera.position.set(.055*Math.sin(clock*.22),1.92,distance);
    camera.lookAt(0,1.63,0);
    hero.root.position.set(Math.min(2.5,(portrait?.22:.142)*aspect*distance*.728),0,0);
    hero.root.rotation.y=Math.PI+.44;hero.setInkViewport(w,h);
    hero.update(clock,false,null,reduced?0:dt);
    shadow.position.set(hero.root.position.x,.018,.03);
    for(let i=0;i<leaves.count;i++){
      const t=clock*(.55+(i%6)*.07)+i*12.59;
      dummy.position.set(8-(t*.85)%16,6-(t*.69)%6,-10+(i*3.43)%15);
      dummy.scale.set(.096,.017,.054);dummy.rotation.set(t*2,i+t,t*.7);
      dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix);
    }
    leaves.instanceMatrix.needsUpdate=true;
  }
  return {scene,camera,ready:hero.ready,update,dress(save){hero.setEquipment(equipmentState(save));}};
}
