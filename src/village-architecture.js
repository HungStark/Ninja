import * as T from 'three';
import architecture from '../assets/architecture-kit.json' with {type:'json'};

const templates = new Map();
const paints = new WeakMap();
const twoSidedPaints = new WeakMap();
const echoDeck = architecture['echo-stone-bridge'].deckProfile;

function bytes(encoded) {
  const raw = atob(encoded);
  return Uint8Array.from(raw, char => char.charCodeAt(0));
}

function architectureGeometry(name) {
  if (!templates.has(name)) {
    const source = architecture[name];
    const geometry = new T.BufferGeometry();
    geometry.name = name;
    const position = new Int16Array(bytes(source.position).buffer);
    const uv = new Int16Array(bytes(source.uv).buffer);
    geometry.setAttribute('position', new T.Float32BufferAttribute(Float32Array.from(position, value => value / 1024), 3));
    geometry.setAttribute('normal', new T.BufferAttribute(new Int8Array(bytes(source.normal).buffer), 3, true));
    geometry.setAttribute('color', new T.BufferAttribute(bytes(source.color), 3, true));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(Float32Array.from(uv, value => value / 4096), 2));
    geometry.setIndex(new T.BufferAttribute(new Uint16Array(bytes(source.index).buffer), 1));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    templates.set(name, geometry);
  }
  return templates.get(name).clone();
}

export function addArchitecture(parent, name, paint, {doubleSided=false}={}) {
  const cache = doubleSided ? twoSidedPaints : paints;
  if (!cache.has(paint)) cache.set(paint, new T.MeshStandardMaterial({
    color: paint.color, roughness: .88, vertexColors: true, side: doubleSided ? T.DoubleSide : T.FrontSide,
  }));
  const model = new T.Mesh(architectureGeometry(name), cache.get(paint));
  model.name = name;
  model.userData.noCollision = true;
  model.castShadow = model.receiveShadow = true;
  parent.add(model);
  return model;
}

export function buildEchoBridge(c, root, stone) {
  addArchitecture(root, 'echo-stone-bridge', c.M('#ffffff'));
  const collision = (name, x, y, z, w, h, d, stepable) => {
    const box = c.box(root, stone, x, y, z, w, h, d);
    box.visible = false;
    c.solidMesh?.(box, {name, stepable});
  };
  echoDeck.forEach(([z,top], index) => {
    collision('stone-bridge-deck', 0, top-.18, z, 4.74, .36, 1.47, true);
    for (const side of [-1,1]) {
      if (index < 1 || index > 13 || (index+(side>0?2:0))%6===3) continue;
      const height = index%4===2 ? .24 : .62;
      collision('stone-bridge-rail', side*2.29, top+height*.44, z, .37, height, 1.4, false);
    }
  });
}

export function echoBridgeHeight(z) {
  const first = echoDeck[0][0], spacing = echoDeck[1][0]-first;
  return echoDeck[Math.round(T.MathUtils.clamp((z-first)/spacing,0,echoDeck.length-1))][1];
}

export function buildVillageGate(c, root, roof, accent, stone) {
  addArchitecture(root,'village-gate-stone',c.M('#ffffff'));
  addArchitecture(root,'village-gate-timber',roof);
  addArchitecture(root,'village-gate-crest',accent);
  for (const side of [-1,1]) {
    const post = c.box(root,roof,side*2.8,3.21,0,.51,5.61,.51);
    const footing = c.box(root,stone,side*2.8,.35,0,1.03,.70,1);
    post.visible = footing.visible = false;
    c.solidMesh(post,{name:'village-gate-post',stepable:false});
    c.solidMesh(footing,{name:'village-gate-footing'});
  }
  const lintel = c.box(root,roof,0,6.33,0,7.4,1.16,1.12);
  lintel.visible = false;
  c.solidMesh(lintel,{name:'village-gate-lintel',stepable:false});
}

const waterVertex = `
  varying vec2 vWaterUv;
  #include <fog_pars_vertex>
  void main() {
    vWaterUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position,1.);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const curtainFragment = `
  varying vec2 vWaterUv;
  uniform float uTime;
  #include <fog_pars_fragment>
  void main() {
    vec2 p = vWaterUv;
    float flow = p.y + uTime * .46;
    float broad = sin(p.x*94. + sin(p.x*19.+flow*16.)*2.1);
    float threads = sin(p.x*227. + sin(flow*24.+p.x*18.)*1.7);
    float crest = smoothstep(.4,.99,broad*.75+threads*.25);
    float wave = .5+.5*sin(flow*79.+p.x*24.+broad);
    float impact = 1.-smoothstep(.01,.23,p.y);
    vec3 deep = vec3(.10,.33,.43);
    vec3 pale = vec3(.59,.83,.88);
    vec3 color = mix(deep,pale,clamp(.18+.45*crest+.41*impact+.12*wave,0.,1.));
    gl_FragColor = vec4(color,.84+.10*crest);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

const poolFragment = `
  varying vec2 vWaterUv;
  uniform float uTime;
  #include <fog_pars_fragment>
  void main() {
    vec2 p = (vWaterUv-.5)*2.;
    float bank = length(p);
    float radius = length((p+vec2(0.,.06))*vec2(1.,1.22));
    float turbulence = .023*sin(p.x*12.+p.y*17.+uTime)+.018*sin(p.y*24.-p.x*9.);
    float ring = .5+.5*sin((radius+turbulence)*49.-uTime*6.);
    float eddy = .5+.30*sin(p.x*23.+p.y*19.+uTime*1.7)+.18*sin(p.y*29.-p.x*13.+uTime*2.6);
    float foam = smoothstep(.84,.99,ring)*smoothstep(.22,.76,eddy)*(1.-smoothstep(.20,.95,radius))*.77;
    float base = (1.-smoothstep(.07,.38,radius))*(.24+.40*eddy);
    vec3 color = mix(vec3(.065,.24,.28),vec3(.63,.85,.88),clamp(foam+base,0.,1.));
    gl_FragColor = vec4(color,.90*(1.-smoothstep(.88,1.,bank)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

export function buildLiuLiFalls(c, root, stone) {
  root.name = 'liu-li-falls';
  c.reserveYard?.({x:root.position.x,z:root.position.z+4.40,r:4.7});
  addArchitecture(root,'liu-li-cliff',c.M('#ffffff'));
  for (const [x,height] of [[-4.55,7.5],[0,15.4],[4.55,9]]) {
    const collider = c.box(root,stone,x,height/2,-1.45,4.5,height,3.6);
    collider.visible = false;
    c.solidMesh?.(collider,{name:'liu-li-cliff-wall',stepable:false});
  }
  const water = (geometry, fragmentShader, name) => {
    const material = new T.ShaderMaterial({
      vertexShader:waterVertex, fragmentShader, side:T.DoubleSide, transparent:true, depthWrite:false, forceSinglePass:true, fog:true,
      uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{uTime:{value:0}}]),
    });
    const mesh = new T.Mesh(geometry,material);
    mesh.name = name;
    mesh.userData.noCollision = true;
    root.add(mesh);
    c.animated.push({kind:'waterfall',mesh});
    return mesh;
  };
  const pool = water(new T.CircleGeometry(1,48),poolFragment,'liu-li-pool-surface');
  pool.rotation.x = -Math.PI/2;
  pool.position.set(0,.06,4.40);
  pool.scale.set(4.48,3.53,1);
  pool.renderOrder = 1;
  water(architectureGeometry('liu-li-water-sheet'),curtainFragment,'liu-li-water-curtain').renderOrder = 2;
}
