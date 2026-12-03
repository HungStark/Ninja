import {buildRoadScenery} from './road-scenery.js';
import {buildLaneLandscape,lanePalette} from './lane-landscape.js';
import {createFieldVision} from './field-vision.js';
import {createFieldLootDisplay} from './field-loot-display.js';
import {planSavePoints} from './save-points.js';
import {islandOccupied,islandCenterLocked,beastCaptured,beastRescued,legionGuard,crescentEmblem,buildOccupationBanners} from './island-occupation.js';
import {waterChannelPaths,waterFootprintDry,nearestDryWaterPoint} from './water-network.js';
import {planWaterFerries} from './water-crossings.js';
import {createTreatmentEffect} from './treatment-effect.js';
import {guardianOrdered} from './village-confrontation.js';
import {planVillageExits} from './village-exits.js';
import {oreState} from './spirit-mines.js';
import {buildVillageHarbor,planHarbor,harborDistance,harborDeckAt,harborGroundHeight,createHarborPassage} from './village-harbor.js';
import {updateIntroSkirmish} from './intro-skirmish.js';
import {INTERIORS,interiorForSave,buildInterior} from './adventure-interiors.js';
import {createVillageStoryActors} from './village-story-actors.js';
import {createFieldRouteScene} from './field-route-scene.js';
import {createResidentRoutes} from './resident-routes.js';
import {createStoryCamera} from './story-camera.js';
import {createStoryPerformance} from './story-performance.js';
import {stageIceCapture} from './story-reveal-props.js';
import {FIELD_ROUTE_REVISION,fireRescueMission} from './field-route.js';
const mainResident=p=>['nameless-resident-war-cemetery','fire-dan','fire-resident-summit-lotus'].includes(p.id);
import {placeVillageGuards} from './guard-placement.js';
import {createGuardAmbush} from './guard-ambush.js';
import {createTransformationSmoke} from './transformation-smoke.js';
import {HOME,INTRO_SQUAD,villageGuards} from './journey-story.js';
import {createInfiltration} from './crescent-infiltration.js';
import * as T from 'three';
import {sceneryGeometry} from './fantasy-scenery.js';
import {withWind,windyDepth} from './materials.js';
import {landscapeWater} from './landscape-water.js';
import {createVillageSky} from './village-sky.js';
import {createObstacleIndex} from './obstacle-index.js';
import {disposeSceneResources} from './scene-disposal.js';
import {createStaticInstanceCuller} from './static-instance-culling.js';
import {batchStaticScenery,splitTerrainForCulling} from './scenery-batches.js';
import {buildHouse,buildDistrict,buildBoss} from './adventure-landmarks.js';
import {addArchitecture,buildVillageGate} from './village-architecture.js';
import {village,VILLAGES,INTERACTION_RANGE,findPath} from './adventure-data.js';
import {REGIONS,regionMetrics,terrainHeight,riverAt,isDeepWater,waterwayAt,waterDepthAt} from './adventure-world.js';
import {traversalDefinitions,buildBiome,createStorm,traversalComponent} from './adventure-biomes.js';
import {addWarVegetation} from './adventure-ruins.js';
import {createVillageGrass} from './adventure-grass.js';
import {createCharacterPhysics} from './adventure-physics.js';
import {registerSceneryColliders,colliderFromGeometry} from './adventure-colliders.js';
import {createVillageSurfaces} from './adventure-materials.js';
import {planNamelessClinics,buildSmallClinics,planVillageCivic,civicPoint,civicReserved,buildVillageCivic,buildGateWatch} from './village-civic.js';
import {buildTournamentNoticeboard} from './tournament-board.js';
import {TOURNAMENT_VILLAGES} from './wood-tournament.js';
import {HOUSE_WIDTH_SCALE} from './adventure-building-scale.js';
import {createAdventureCreature,encounterAppearance} from './encounter-appearance.js';
import {planVillageShop,buildVillageShop} from './village-shop.js';
import {createHero} from './hero.js';
import {equipmentState} from './equipment.js';
import {createVillager} from './villager.js';
import {createNinja} from './ninja.js';
import {villagerAppearance} from './villager-appearance.js';
import {createCameraHeight} from './camera-height.js';
import {createContactShadows,villageLighting} from './adventure-presentation.js';
import {dressVillage} from './adventure-dressing.js';
import {createQuestItem} from './quest-items.js';
import {createCharacterBudget} from './character-budget.js';
import {captureVillagePhoto} from './village-map.js';
import {projectIntoSpellZone} from './field-spell-zones.js';

const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.95,flatShading:true,...extra});
const overheadObstructions=new Set(['interior-ceiling','arena-ceiling-beam','arena-ceiling-lamp']);
function mesh(g,m,parent,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
const box=(p,m,x,y,z,w,h,d)=>mesh(new T.BoxGeometry(w,h,d),m,p,x,y,z);
const cyl=(p,m,x,y,z,r,h,n=8)=>mesh(new T.CylinderGeometry(r,r,h,n),m,p,x,y,z);
function seeded(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}

export function createAdventureScene({view='third-person',onRoadMove,onRoadSpeed}={}){
  const staticInstanceCullers=[];
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,innerWidth/innerHeight,.1,340),land=new T.Group();scene.add(land);
  const atmosphere=createVillageSky(scene);
  const ambient=new T.HemisphereLight('#dfe8f0','#51554b',1.35);scene.add(ambient);
  const sun=new T.DirectionalLight('#ffe5b9',3.1);sun.position.set(-35,65,28);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-65,right:65,top:65,bottom:-65,near:1,far:180});sun.shadow.bias=-.0005;sun.shadow.normalBias=.03;scene.add(sun);
  const fill=new T.DirectionalLight('#a9c9ed',.36);fill.position.set(20,25,-35);scene.add(fill);scene.add(sun.target);
  const hero=createHero(),previousHeroPosition=new T.Vector3();scene.add(hero.root);
  const lootDisplay=createFieldLootDisplay(scene,hero.root);
  const contacts=createContactShadows(scene),reliefMaps=new WeakMap(),characterBudget=createCharacterBudget();let dressingCount=0,visualQuality=1;
  const shadowOffset=new T.Vector3(-38,62,26);
  function focusSun(){const p=hero.root.position,texel=64/sun.shadow.mapSize.x,x=Math.round(p.x/texel)*texel,z=Math.round(p.z/texel)*texel,y=Math.round(p.y/2)*2;sun.target.position.set(x,y,z);sun.position.copy(sun.target.position).add(shadowOffset);}
  function setQuality(index){
    visualQuality=index;characterBudget.setQuality(index);contacts.setRound(index===2);const size=[2048,1024,512][index]||1024;sun.castShadow=index!==2;
    if(sun.shadow.mapSize.x!==size){sun.shadow.mapSize.set(size,size);sun.shadow.map?.dispose();sun.shadow.map=null;}sun.shadow.needsUpdate=true;
    for(const m of Object.values(surfaces||{}).flat())if(m?.isMaterial){if(m.bumpMap&&!reliefMaps.has(m))reliefMaps.set(m,m.bumpMap);const bump=index===2?null:reliefMaps.get(m)||null;if(m.bumpMap!==bump){m.bumpMap=bump;m.needsUpdate=true;}}
    groundCover?.update(camera,index,time);
  }
  const obstacles=[],interactives=[],animated=[],citizens=[],party=[],residents=[],introFighters=[],materials=new Map(),questActors=new Map();let skirmishTime=0;
  let pausedFrame=false;let room=null,oreNodes=new Map(),miningTime=0;const pickaxe=new T.Group();pickaxe.visible=false;pickaxe.position.set(0,-.45,.05);hero.arms[1].elbow.add(pickaxe);const pickWood=mat('#7c6545'),pickIron=mat('#8c9b9a');cyl(pickaxe,pickWood,0,0,0,.045,1.1,6);box(pickaxe,pickIron,0,.5,0,.95,.14,.15);
  let shopPlot=null,civicPlan=null,npc,guard,boss,localBeast,terrain,foliage,groundCover=null,gates=[],bridges=[],routes=[],ride=null,surface=null,randomEnemy=null,current='nameless',time=0,corridors=[];
  let sacredTree=null,tournamentBoard=null;let loadedKey=null,mapPhoto=null,harborPlans=[],harbors=new Map();
  // Only structural story changes require rebuilding the current map.
  const mapKey=(id,save)=>JSON.stringify([id,interiorForSave(save)?.id,islandOccupied(save,id),beastCaptured(save,id),!!save.story?.guardianRestored,guardianOrdered(save,id),!!save.bosses?.[id]]);
  const storm=createStorm(scene),guardSmoke=createTransformationSmoke(scene);let roadGuards=[],jailerCombatEnabled=false,infiltratorCaught=null;const guardCharacters=new Set();
  const infiltration=createInfiltration({land,interactives,blocked,constrainMovement:onRoadMove,movementSpeed:onRoadSpeed,floor:(x,z)=>physics.floorAt(x,z,standingHeightAt(x,z)+.5),findPath,hero,hasSight:(p,h)=>vision.sees(p,h),playerSight:p=>vision.visible(p.x,p.z,p.y)});
  const metrics=()=>room?{scale:1,limit:64,size:Math.max(room.bounds.x*2,room.bounds.maxZ-room.bounds.minZ),area:room.bounds.x*2*(room.bounds.maxZ-room.bounds.minZ),gateRadius:0,arrivalRadius:0}:regionMetrics(current);
  function villageMapPhoto(renderer){
    if(mapPhoto)return mapPhoto;
    const size=room?metrics().size+6:metrics().limit*2+8,centerZ=room?(room.bounds.minZ+room.bounds.maxZ)/2:0,half=size/2;
    const overhead=new T.OrthographicCamera(-half,half,half,-half,.1,1000);
    overhead.up.set(0,0,-1);overhead.position.set(0,400,centerZ);overhead.lookAt(0,0,centerZ);
    const temporarilyHidden=[...new Set([
      ...scene.children.filter(o=>o!==land&&!o.isLight),...citizens.map(c=>c.root),
      ...infiltration.characters().map(c=>c.root),groundCover?.root
    ])].filter(o=>o?.visible);
    if(room)land.traverse(object=>{if(object.visible&&overheadObstructions.has(object.name))temporarilyHidden.push(object);});
    const fog=scene.fog,hiddenCrowns=foliage?.items.flatMap((item,i)=>item.hidden?[i]:[])||[];
    try{
      scene.fog=null;
      for(const object of temporarilyHidden)object.visible=false;
      for(const culler of staticInstanceCullers)culler.update(overhead);
      for(const i of hiddenCrowns)foliage.mesh.setMatrixAt(i,foliage.items[i].matrix);
      if(hiddenCrowns.length)foliage.mesh.instanceMatrix.needsUpdate=true;
      const url=vision.withoutShading(()=>captureVillagePhoto(renderer,scene,overhead));
      return mapPhoto={url,x:-half,z:centerZ-half,size};
    }finally{
      scene.fog=fog;
      for(const object of temporarilyHidden)object.visible=true;
      for(const culler of staticInstanceCullers)culler.update(camera);
      if(hiddenCrowns.length){
        const matrix=new T.Matrix4().makeScale(0,0,0);
        for(const i of hiddenCrowns)foliage.mesh.setMatrixAt(i,matrix);
        foliage.mesh.instanceMatrix.needsUpdate=true;
      }
    }
  }
  const cemetery=REGIONS.nameless.zones.find(z=>z.id==='war-cemetery');
  const reservedLandscape=(x,z,padding=0,solids=physics.solids)=>civicReserved(civicPlan,x,z,padding)||current==='nameless'&&Math.hypot(x-HOME.x,z-HOME.z)<6+padding||current==='nameless'&&Math.hypot(x-cemetery.x,z-cemetery.z)<cemetery.radius+1+padding||solids.some(s=>physics.touches(s,x,z,padding));
  const hallSteps=[];
  const stairFloor=(x,z,floor)=>{for(const step of hallSteps)if(physics.touches(step,x,z,0))floor=Math.max(floor,step.top);return floor;};
  let clinicPlans=[],surfaces=null,settlementPaths=[],settlementYards=[];
  let orbitYaw=view==='third-person'?Math.PI/5:0,orbitPitch=0,orbitDistance=17,boomLength=17,firstPersonFov=68;
  const cameraHeight=createCameraHeight(),cameraAnchor=new T.Vector2();
  const groundHeight=(x,z)=>room?0:harborGroundHeight(harborPlans,x,z,terrainHeight(current,x,z));
  const vision=createFieldVision({groundAt:groundHeight,blockersAt:(x,z)=>physics.sightSpans(x,z)});
  const bridgeAt=(x,z,padding=0)=>bridges.find(b=>Math.abs((x-b.x)*b.dx+(z-b.z)*b.dz)<=b.half+padding&&Math.abs((x-b.x)*b.dz-(z-b.z)*b.dx)<=b.width/2+padding);
  const bridgeHeight=.035;
  const heightAt=(x,z)=>{const deck=harborPlans.find(h=>harborDeckAt(h,x,z));if(deck)return deck.deckY;const bridge=bridgeAt(x,z);if(bridge)return bridgeHeight;if(current==='water'&&groundHeight(x,z)<.1&&routes.some(r=>[r.from,r.to].some(p=>Math.abs(x-p[0])<1.3&&Math.abs(z-p[1])<1.65)))return -.35;if(current==='ice'){const river=riverAt(current,z);if(Math.abs(x-river.x)<=river.width)return river.y+.025;}return groundHeight(x,z);};
  const platformFor=key=>routes.find(r=>r.platform?.id===key);
  const standingHeightAt=(x,z)=>{const b=bridgeAt(x,z,.25);return b?bridgeHeight:stairFloor(x,z,heightAt(x,z));};
  const heroHeightAt=(x,z)=>inArena(x,z)?spellArena.ground:surface?platformFor(surface)?.toY??standingHeightAt(x,z):standingHeightAt(x,z);
  let spellArena=null,arenaEntry=null;
  const blackArena=new T.Color(0);
  const inArena=(x,z,margin=0)=>!!spellArena&&Math.hypot(x-spellArena.center[0],z-spellArena.center[2])<=spellArena.radius-margin;
  const physics=createCharacterPhysics({
    position:hero.root.position,
    baseFloor:(x,z)=>inArena(x,z)?spellArena.ground:surface?platformFor(surface)?.toY??groundHeight(x,z):current==='ice'?heightAt(x,z):groundHeight(x,z),
    staticBlocked:(x,z)=>spellArena?!inArena(x,z,.28):surface?platformBlocked(surface,x,z):boundaryBlocked(x,z)||current==='water'&&isDeepWater(x,z)&&!waterDeckAt(x,z,hero.root.position.y+.4),
    ignoreScenery:inArena,
    traceBarrier:(start,x,z)=>inArena(start[0],start[2])!==inArena(x,z)
  });
  function setSpellArena(zone){
    if(zone===spellArena)return;
    const p=hero.root.position;
    if(zone&&!spellArena)arenaEntry=physics.safePosition();
    spellArena=zone;vision.setArena(zone);
    if(zone){
      const [x,,z]=projectIntoSpellZone(zone,p.toArray(),.55);
      p.set(x,zone.ground,z);physics.reset(zone.ground);
    }else{
      physics.reset(heroHeightAt(p.x,p.z));
      if((boundaryBlocked(p.x,p.z)||physics.overlaps(p.x,p.z,p.y)||current==='water'&&isDeepWater(p.x,p.z))&&!physics.recover()&&arenaEntry){
        p.set(arenaEntry.x,arenaEntry.y,arenaEntry.z);physics.reset(p.y);
      }
      arenaEntry=null;
    }
    previousHeroPosition.copy(p);
  }
  function renderSpellArena(combatRoot,includeRoadActors,draw){
    if(!spellArena)return draw();
    const road=includeRoadActors?infiltration.characters().map(c=>c.root).filter(root=>root.parent===land&&root.visible&&inArena(root.position.x,root.position.z)).map(root=>({root,y:root.position.y})):[];
    const hidden=scene.children.filter(o=>o.visible&&o!==hero.root&&o!==combatRoot&&!o.isLight);
    const background=scene.background,fog=scene.fog;
    try{
      for(const object of hidden)object.visible=false;
      for(const {root} of road){scene.add(root);root.position.y=spellArena.ground;}
      scene.background=blackArena;scene.fog=null;
      return draw();
    }finally{
      for(const {root,y} of road){land.add(root);root.position.y=y;}
      scene.background=background;scene.fog=fog;
      for(const object of hidden)object.visible=true;
    }
  }
  const storyActors=createVillageStoryActors({scene,hero,blocked,localGuardian:id=>id===current?localBeast?.post:null,addSolid:physics.addBox,removeSolid:physics.removeBox,floor:(x,z,ceiling)=>physics.floorAt(x,z,ceiling??standingHeightAt(x,z)+.55,current==='ice'?heightAt(x,z):groundHeight(x,z)),canFollow:p=>!(p.riding?false:p.surface?platformBlocked(p.surface,p.x,p.z):boundaryBlocked(p.x,p.z)||!p.riding&&current==='water'&&isDeepWater(p.x,p.z)&&!waterDeckAt(p.x,p.z,p.y+.4))&&!physics.overlaps(p.x,p.z,p.y,2.85,.32,true)});
  const contactFloor=(x,z,ceiling)=>physics.floorAt(x,z,ceiling,current==='ice'?heightAt(x,z):groundHeight(x,z));
  const waterDeckAt=(x,z,ceiling=Infinity)=>physics.floorAt(x,z,ceiling)>=waterwayAt(x,z).y-.15;
  function platformBlocked(key,x,z,padding=0){const p=platformFor(key)?.platform;if(!p)return true;const dx=x-p.x,dz=z-p.z,outside=p.ellipse?(dx/(p.width/2-.5))**2+(dz/(p.depth/2-.5))**2>1:Math.abs(dx)>=p.width/2-.25||Math.abs(dz)>=p.depth/2-.25;
    const notch=p.stairNotch&&dx>2.4&&dz>1.5&&!(Math.abs(dz-3)<.8&&dx<5.05);
    return outside||notch||(p.ellipse||p.customLayout?(p.obstacles||[]).some(o=>Math.hypot(x-o.x,z-o.z)<o.r+padding):Math.abs(dx)<2.65+padding&&Math.abs(dz)<2.15+padding);}
  let combatFlight=false;
  function canHeroMove(x,z){return physics.canMoveTo(x,z);}
  function blinkHero(x,z){
    const p=hero.root.position,nav=navigationBlocked(surface),floor=physics.floorAt(x,z,heroHeightAt(x,z)+.35);
    if(ride||nav(x,z)||physics.overlaps(x,z,floor,2.85,.36,true))return false;
    p.set(x,floor,z);physics.reset(floor);previousHeroPosition.copy(p);return true;
  }
  function moveCombatFlight(x,y,z){
    if(ride||navigationBlocked(surface)(x,z)||physics.overlaps(x,z,y,2.58,.34,true))return false;
    combatFlight=true;
    hero.root.position.set(x,y,z);
    physics.restore({grounded:false,verticalSpeed:0});
    previousHeroPosition.copy(hero.root.position);
    return true;
  }
  function endCombatFlight(){combatFlight=false;}
  function navigationBlocked(key=null){if(spellArena)return (x,z)=>!inArena(x,z,.42);return key?(x,z)=>platformBlocked(key,x,z,.3)||physics.overlaps(x,z,platformFor(key)?.toY??0,2.85,.65,true):blocked;}
  function startTraversal(id,side=0){if(ride||!physics.state().grounded)return false;const route=routes.find(r=>r.id===id);if(!route)return false;const p=side?route.to:route.from,y=side?route.toY:route.fromY;if(Math.hypot(hero.root.position.x-p[0],hero.root.position.z-p[1])>INTERACTION_RANGE||Math.abs(hero.root.position.y-y)>4)return false;physics.reset();ride={route,side,progress:side?1:0,moved:false};if(route.carved){const point=side?route.carved.path.at(-1):route.carved.path[0];hero.root.position.set(point.x,point.y,point.z);physics.reset(point.y);}if(route.ledges){ride.rock=true;ride.index=side?route.ledges.length-1:0;ride.mode='perch';ride.axis=1;const point=route.ledges[ride.index];hero.root.position.set(point.x,point.y,point.z);physics.reset(point.y);}if(route.boat){route.boat.position.set(p[0],-.56,p[1]);route.boat.rotation.y=Math.atan2(route.to[0]-route.from[0],route.to[1]-route.from[1])+(side?Math.PI:0);route.boat.visible=true;for(const boat of route.idleBoats||[])boat.visible=false;}return true;}
  function rockJump(){if(!ride?.rock)return false;if(ride.mode==='hang'){ride.mode='mantle';ride.jumpFrom=hero.root.position.clone();ride.jumpTime=0;return true;}if(ride.mode!=='perch')return false;const direction=(ride.side?-1:1)*(ride.axis<0?-1:1),target=ride.index+direction;if(target<0||target>=ride.route.ledges.length)return false;ride.target=target;ride.jumpFrom=hero.root.position.clone();ride.jumpTime=0;ride.mode='jump';return true;}
  function releaseCliff(){if(!ride?.rock)return false;ride=null;physics.reset(hero.root.position.y);previousHeroPosition.copy(hero.root.position);return true;}
  function tryGrabLedge(){
    if(ride){if(!ride.rock||ride.mode!=='jump'||ride.jumpTime<.28)return false;ride.mode='hang';}
    else {if(physics.state().grounded)return false;const route=routes.find(r=>r.ledges);if(!route)return false;const p=hero.root.position,point=route.ledges.filter(l=>Math.abs(l.y-p.y-2.3)<1.15&&Math.hypot(l.x-p.x,l.z+1.4-p.z)<3).sort((a,b)=>Math.abs(a.y-p.y-2.3)-Math.abs(b.y-p.y-2.3))[0];if(!point)return false;ride={route,side:0,rock:true,index:Math.max(0,point.index-1),target:point.index,mode:'hang',progress:point.index/(route.ledges.length-1),moved:true,axis:1};}
    const point=ride.route.ledges[ride.target];hero.root.position.set(point.x,point.y-2.25,point.z+point.front+.42);hero.root.rotation.y=Math.PI;return true;
  }
  function advanceRock(dt,axis,automatic){
    const r=ride,points=r.route.ledges;r.axis=axis;
    if(r.mode==='hang'){if(axis<0){releaseCliff();return null;}if(axis>0||automatic)rockJump();else return null;}
    if(r.mode==='perch'){if(automatic)rockJump();else return null;}
    r.jumpTime+=dt;const duration=r.mode==='mantle'?.6:.8,t=Math.min(1,r.jumpTime/duration),target=points[r.target],p=hero.root.position,arc=r.mode==='mantle'?.35:1.5;
    p.set(r.jumpFrom.x+(target.x-r.jumpFrom.x)*t,r.jumpFrom.y+(target.y-r.jumpFrom.y)*t+4*arc*t*(1-t),r.jumpFrom.z+(target.z-r.jumpFrom.z)*t);hero.root.rotation.y=Math.atan2(target.x-r.jumpFrom.x,target.z-r.jumpFrom.z);r.progress=(r.index+(r.target-r.index)*t)/(points.length-1);
    if(t===1){r.index=r.target;r.mode='perch';r.moved=true;physics.reset(target.y);if(r.index===(r.side?0:points.length-1)){const result={id:r.route.id,side:r.side?0:1,surface:null};ride=null;surface=null;previousHeroPosition.copy(p);return result;}}return null;
  }
  function recoverHero(){if(ride?.route.boat){ride.route.boat.visible=false;for(const boat of ride.route.idleBoats||[])boat.visible=true;}ride=null;if(!physics.recover({force:true})){surface=null;hero.root.position.set(room?.spawn[0]||0,room?0:heightAt(0,7),room?.spawn[1]||7);physics.reset(hero.root.position.y);}previousHeroPosition.copy(hero.root.position);followCamera(1,true,false);return true;}
  function jumpHero(){if(ride?.route.carved){ride=null;physics.reset(physics.floorAt(hero.root.position.x,hero.root.position.z,hero.root.position.y+.4));}return ride?.rock?rockJump():!ride&&physics.jump();}
  function advanceCarved(dt,axis,automatic){
    const r=ride.route,stairs=r.carved,direction=ride.side?-1:1,amount=dt*(r.speed||4)/stairs.length*(automatic?direction:axis*direction);
    ride.progress=Math.max(0,Math.min(1,ride.progress+amount));ride.walking=!!amount;if(amount)ride.moved=true;
    const distance=ride.progress*stairs.length;let lo=0,hi=stairs.path.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(stairs.distances[m]<=distance)lo=m;else hi=m;}
    const a=stairs.path[lo],b=stairs.path[lo+1],t=(distance-stairs.distances[lo])/Math.max(.001,stairs.distances[lo+1]-stairs.distances[lo]),p=hero.root.position;
    p.x=a.x+(b.x-a.x)*t;p.z=a.z+(b.z-a.z)*t;const floor=stairs.heightAt(p.x,p.z);p.y=Number.isFinite(floor)?floor:a.y+(b.y-a.y)*t;ride.cameraY=a.y+(b.y-a.y)*t;
    if(amount){hero.root.rotation.y=Math.atan2((b.x-a.x)*Math.sign(amount),(b.z-a.z)*Math.sign(amount));const target=hero.root.rotation.y-Math.PI,delta=Math.atan2(Math.sin(target-orbitYaw),Math.cos(target-orbitYaw));orbitYaw+=delta*(1-Math.exp(-dt*5));}
    if(ride.moved&&(ride.progress===0||ride.progress===1)){const side=ride.progress;ride=null;surface=side?r.platform?.id||null:null;physics.reset(p.y);previousHeroPosition.copy(p);return {id:r.id,side,surface};}return null;
  }
  function advanceTreeLadder(dt){
    const r=ride.route,direction=ride.side?-1:1;ride.progress=Math.max(0,Math.min(1,ride.progress+dt*(r.speed||3.5)/r.ladderLength*direction));ride.moved=true;ride.walking=true;
    const distance=ride.progress*r.ladderLength;let index=0;while(index<r.ladderPath.length-2&&r.ladderDistances[index+1]<distance)index++;
    const a=r.ladderPath[index],b=r.ladderPath[index+1],t=(distance-r.ladderDistances[index])/Math.max(.001,r.ladderDistances[index+1]-r.ladderDistances[index]);hero.root.position.copy(a).lerp(b,t);hero.root.rotation.y=Math.PI;ride.mode=index===1?'climbing':'stepping';
    if(ride.progress===0||ride.progress===1){const side=ride.progress;surface=side?r.platform.id:null;ride=null;physics.reset(hero.root.position.y);previousHeroPosition.copy(hero.root.position);return {id:r.id,side,surface};}return null;
  }
  function advanceWallClimb(dt,axis,automatic){
    const {route,side}=ride,{path,distances,length}=route.climbPath,direction=side?-1:1;
    const amount=dt*route.speed/length*direction*(automatic?1:axis);
    if(!amount)return null;
    ride.climbTime=(ride.climbTime||0)+dt;
    ride.progress=T.MathUtils.clamp(ride.progress+amount,0,1);
    const distance=length*ride.progress;
    let i=0;while(i<path.length-2&&distances[i+1]<distance)i++;
    hero.root.position.copy(path[i]).lerp(path[i+1],(distance-distances[i])/(distances[i+1]-distances[i]));
    hero.root.rotation.y=Math.PI;
    orbitYaw-=Math.atan2(Math.sin(orbitYaw),Math.cos(orbitYaw))*(1-Math.exp(-dt*5));
    if(ride.progress>0&&ride.progress<1)return null;
    const end=ride.progress;ride=null;surface=end?route.platform.id:null;
    physics.reset(hero.root.position.y);previousHeroPosition.copy(hero.root.position);
    return {id:route.id,side:end,surface};
  }
  function advanceTraversal(dt,axis=0,automatic=false){if(!ride)return null;if(ride.route.ladderPath)return advanceTreeLadder(dt);if(ride.route.climbPath)return advanceWallClimb(dt,axis,automatic);if(ride.route.carved)return advanceCarved(dt,axis,automatic);if(ride.rock)return advanceRock(dt,axis,automatic);const r=ride.route,direction=ride.side?-1:1,length=Math.max(1,Math.hypot(r.spiral?r.spiral.radius*r.spiral.turns*Math.PI*2:r.to[0]-r.from[0],r.spiral?0:r.to[1]-r.from[1],r.toY-r.fromY)),amount=dt*(r.kind==='raft'?7:r.speed||3.5)/length*(['raft','cave'].includes(r.kind)||automatic?direction:axis*direction);ride.progress=Math.max(0,Math.min(1,ride.progress+amount));if(amount)ride.moved=true;ride.walking=!!amount;const t=ride.progress,p=hero.root.position;p.x=r.from[0]+(r.to[0]-r.from[0])*t;p.z=r.from[1]+(r.to[1]-r.from[1])*t;p.y=r.kind==='raft'?-.28:r.fromY+(r.toY-r.fromY)*t;if(r.boat)r.boat.position.set(p.x,p.y-.28,p.z);
    if(r.spiral){const a=r.spiral.angle+t*r.spiral.turns*Math.PI*2;p.x=r.spiral.x+Math.sin(a)*r.spiral.radius;p.z=r.spiral.z+Math.cos(a)*r.spiral.radius;if(amount){hero.root.rotation.y=Math.atan2(Math.cos(a)*Math.sign(amount),-Math.sin(a)*Math.sign(amount));const target=hero.root.rotation.y-Math.PI,delta=Math.atan2(Math.sin(target-orbitYaw),Math.cos(target-orbitYaw));orbitYaw+=delta*(1-Math.exp(-dt*8));}}
    if(r.boat)r.boat.position.set(p.x,p.y-.28,p.z);
    if(ride.moved&&(t===0||t===1)){surface=t===1?r.platform?.id||null:null;if(r.boat){r.boat.visible=false;for(const boat of r.idleBoats||[])boat.visible=true;}ride=null;physics.reset(heroHeightAt(p.x,p.z));previousHeroPosition.copy(p);return {id:r.id,side:t,surface};}return null;
  }
  const destination=mesh(new T.RingGeometry(.3,.5,40),new T.MeshBasicMaterial({color:'#f7dca3',side:T.DoubleSide,transparent:true,opacity:.9}),scene);destination.rotation.x=-Math.PI/2;destination.visible=false;
  const M=(color,emission=0)=>{const key=color+':'+emission;if(!materials.has(key))materials.set(key,mat(color,emission?{emissive:color,emissiveIntensity:emission}:{}));return materials.get(key);};
  const group=(x=0,z=0)=>{const g=new T.Group();g.position.set(x,heightAt(x,z),z);land.add(g);return g;};
  function solidMesh(object,{name='landscape-solid',stepable=true}={}){
    object.userData.collider=true;
    object.updateWorldMatrix(true,false);object.geometry.computeBoundingBox();const bounds=object.geometry.boundingBox,m=object.matrixWorld,yaw=Math.atan2(m.elements[8],m.elements[10]),cos=Math.cos(yaw),sin=Math.sin(yaw),center=new T.Vector3().setFromMatrixPosition(m);let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity,bottom=Infinity,top=-Infinity;
    for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){const p=new T.Vector3(x,y,z).applyMatrix4(m),dx=p.x-center.x,dz=p.z-center.z,lx=dx*cos-dz*sin,lz=dx*sin+dz*cos;minX=Math.min(minX,lx);maxX=Math.max(maxX,lx);minZ=Math.min(minZ,lz);maxZ=Math.max(maxZ,lz);bottom=Math.min(bottom,p.y);top=Math.max(top,p.y);}
    const solid=physics.addBox({name,x:center.x,z:center.z,w:maxX-minX,d:maxZ-minZ,yaw,bottom,top,stepable});if(name.startsWith('hall-entry-step-'))hallSteps.push(solid);return solid;
  }
  function solidGeometry(object,{name='landscape-solid',flat=false,blocksSight=false}={}){object.updateWorldMatrix(true,false);const collider=colliderFromGeometry(object.geometry,object.matrixWorld,name);if(collider){if(flat){delete collider.topAt;delete collider.bottomAt;}object.userData.collider=true;return physics.addBox({...collider,blocksSight});}}
  let residentRoutes=null,patrols=null;
  const taskScene={scene,hero,interactives,blocked,findPath,dispose:disposeObject,floor:(x,z,ceiling)=>physics.floorAt(x,z,ceiling??standingHeightAt(x,z)+.55)};
  const fieldRoute=createFieldRouteScene({...taskScene,residentRoot:id=>citizens.find(c=>c.root.userData.villager?.id===id)?.root}),sideRoute=createFieldRouteScene({...taskScene,side:true,residentRoot:id=>residents.find(r=>r.person.id===id)?.char.root});
  const storyCamera=createStoryCamera({camera,hero,resolveActor:storyActors.dialogueActor,onFrame:()=>scene.userData.dialogueRevision=(scene.userData.dialogueRevision||0)+1,occluded:(from,to)=>{
    const sample=new T.Vector3();for(let t=.15;t<=1;t+=.12){sample.lerpVectors(from,to,t);if(sample.y<groundHeight(sample.x,sample.z)+.3||physics.overlaps(sample.x,sample.z,sample.y-.18,.36,.18))return true;}return false;
  }});
  const storyPerformance=createStoryPerformance({hero,resolveActor:storyActors.dialogueActor,walkPoint:(point,startY)=>{
    const {x,z}=point;
    if(blocked(x,z))return false;
    point.y=physics.floorAt(x,z,startY+.22);
    return Math.abs(point.y-startY)<=.22&&!physics.overlaps(x,z,point.y,2.75,.29);
  }});
  let storySavePoint=null,storyTarget=null,iceCapture=null;
  function stageDialogue(speakers,reveal){
    endDialogue();if(boss&&!localBeast?.borrowed)localBeast.root.visible=true;
    const {x,y,z}=physics.safePosition();
    storySavePoint={position:[x,z],surface,elevation:y};
    storyActors.stageDialogue(speakers,true);
    const iceHarbor=reveal==='ice-capture-boat'?harbors.get('light'):null;
    if(iceHarbor)iceCapture=stageIceCapture(iceHarbor);
    if(reveal)storyTarget=scene.getObjectByName(reveal)||null;
    storyCamera.begin(speakers);
    storyPerformance.begin(speakers,[hero,...citizens,...storyActors.actors()]);
  }
  function playDialogueBeat({shot,speaker,wake}){
    if(shot==='reaction'&&speaker){storyCamera.reactTo(speaker);if(wake)storyPerformance.wake(speaker);return;}
    storyPerformance.lookAt(storyTarget);
    storyCamera.visual(shot,storyTarget);
  }
  function playDialogueLine(line,index,seconds,next){
    const {shot}=line.cue||{};
    if(line.cue?.patientDown)storyActors.firePatientDown();
    if(line.cue?.motherCare)storyActors.fireMotherCare();
    if(shot==='insert')iceCapture?.depart();
    const target=shot==='insert'||shot==='thought'?storyTarget:null;
    storyCamera.line(line,index,seconds,next,target);
    storyPerformance.line(line,seconds,target);
  }
  function endDialogue(){
    storyCamera.end();storyPerformance.end();storyActors.clearDialogue();
    iceCapture?.dispose();iceCapture=null;storyTarget=null;storySavePoint=null;
  }
  function syncStoryActors(save,id){
    storyActors.sync(save,id,interactives,room?.id||null);
    fieldRoute.sync(save,id,room?.id||null);
  }
  function disposeObject(root,extraMaterials=[]){return disposeSceneResources(root,{materials:extraMaterials,textures:extraMaterials.map(m=>reliefMaps.get(m)).filter(Boolean)});}
  function disposeLand(){lootDisplay.clear();endDialogue();fieldRoute.reset();sideRoute.reset();residentRoutes=null;patrols=null;infiltration.clear();randomEnemy=null;infiltratorCaught=null;for(const h of harbors.values()){h.skipper.dispose();h.skipper.root.removeFromParent();}harbors.clear();harborPlans=[];for(const c of new Set([...citizens,...party.map(p=>p.char),...(randomEnemy?[randomEnemy]:[])])){c.dispose?.();c.root.removeFromParent();}oreNodes.clear();miningTime=0;pickaxe.visible=false;disposeObject(land,Object.values(surfaces||{}).flat().filter(m=>m?.isMaterial));land.clear();questActors.clear();physics.clear();obstacles.length=0;interactives.length=0;animated.length=0;citizens.length=0;party.length=0;residents.length=0;introFighters.length=0;skirmishTime=0;bridges=[];routes=[];ride=null;surface=null;materials.clear();randomEnemy=null;boss=null;localBeast=null;foliage=null;groundCover=null;}
  function segmentDistance(x,z,target){const dot=Math.max(0,Math.min(1,(x*target.x+z*target.z)/(target.x*target.x+target.z*target.z||1)));return Math.hypot(x-target.x*dot,z-target.z*dot);}
  const laneDistance=(x,z,p)=>{const dx=p.b[0]-p.a[0],dz=p.b[1]-p.a[1],t=Math.max(0,Math.min(1,((x-p.a[0])*dx+(z-p.a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-p.a[0]-dx*t,z-p.a[1]-dz*t);};
  const harborClear=(x,z,padding)=>harborPlans.some(h=>harborDistance(h,x,z)<4+padding);
  const harborWaterBlocked=(x,z)=>harborPlans.some(h=>harborDistance(h,x,z)<.4&&!harborDeckAt(h,x,z));
  const clearCorridor=(x,z,padding=0)=>harborClear(x,z,padding)||bridgeAt(x,z,padding)||current==='water'&&routes.some(r=>[r.from,r.to].some(p=>Math.hypot(p[0]-x,p[1]-z)<padding+3))||civicReserved(civicPlan,x,z,padding)||shopPlot&&Math.abs(x-shopPlot.x)<8+padding&&Math.abs(z-shopPlot.z-2)<10+padding||settlementYards.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+padding)||settlementPaths.some(p=>laneDistance(x,z,p)<p.width/2+padding)||Math.hypot(x,z)<9+padding||corridors.some(t=>segmentDistance(x,z,t)<2.25+padding)||interactives.some(t=>Math.hypot(x-t.x,z-t.z)<3.2+padding);
  function obstacle(x,z,w,d){const halfW=w/2+.7,halfD=d/2+.7;if(clearCorridor(x,z,Math.hypot(halfW,halfD)))return false;obstacles.push({x,z,w:halfW,d:halfD});return true;}
  function boundaryBlocked(x,z){if(room)return Math.abs(x)>room.bounds.x-.55||z<room.bounds.minZ+.55||z>room.bounds.maxZ-.55;return harborWaterBlocked(x,z)||Math.abs(x)>metrics().limit-1||Math.abs(z)>metrics().limit-1||(current==='earth'&&Math.abs(x)<4.5&&z<-13.2&&z>-23);}
  let obstacleIndex=null;
  function baseBlocked(x,z){return boundaryBlocked(x,z)||(current==='water'&&isDeepWater(x,z)&&!waterDeckAt(x,z))||(obstacleIndex?obstacleIndex.query(x,z):obstacles).some(o=>Math.abs(x-o.x)<o.w&&Math.abs(z-o.z)<o.d);}
  function blocked(x,z){return !inArena(x,z)&&(baseBlocked(x,z)||physics.overlaps(x,z,standingHeightAt(x,z),2.85,.36,true,.19));}
  function planBridge(target,width){
    if(current==='water')return;
    const length=Math.hypot(target.x,target.z),dx=target.x/length,dz=target.z/length;
    const side=t=>target.x*t-riverAt(current,target.z*t).x;
    let previous=side(0),previousT=0;
    for(let k=1;k<=80;k++){
      const t=k/80,value=side(t);
      if(value*previous<0){
        let low=previousT,high=t;
        for(let j=0;j<18;j++){
          const mid=(low+high)/2;
          if(side(low)*side(mid)<=0)high=mid;else low=mid;
        }
        const crossing=target.z*(low+high)/2,origin=riverAt(current,crossing).x;
        if(!bridges.some(b=>Math.hypot(b.x-origin,b.z-crossing)<5)){
          for(const offset of [0,4,-4,8,-8,12,-12,18,-18,24,-24,32,-32]){
            const z=crossing+offset,river=riverAt(current,z),x=river.x;
            const tangent=(riverAt(current,z+.1).x-riverAt(current,z-.1).x)/.2;
            const normal=Math.abs(dx-dz*tangent)/Math.hypot(1,tangent);
            if(normal<=.25||bridges.some(b=>Math.hypot(b.x-x,b.z-z)<5))continue;
            const half=Math.min(30,(river.width+2.2)/normal),limit=metrics().limit-2;
            if(Math.abs(x)+Math.abs(dx)*(half+2)>limit||Math.abs(z)+Math.abs(dz)*(half+2)>limit)continue;
            const samples=Math.ceil(half+2);
            let clear=true;
            for(let i=0;i<=samples;i++){
              const along=(half+2)*(2*i/samples-1),px=x+dx*along,pz=z+dz*along;
              if(civicReserved(civicPlan,px,pz,1.5)||harborClear(px,pz,1.5)){clear=false;break;}
            }
            if(!clear)continue;
            bridges.push({x,z,dx,dz,half,width:width+.65});
            break;
          }
        }
      }
      previous=value;previousT=t;
    }
  }
  function addBridges(){
    const openingAt=p=>interactives.some(i=>Math.hypot(p.x-i.x,p.z-i.z)<1.9);
    const openingBetween=(a,b)=>[0,.5,1].some(t=>openingAt({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}));
    for(const b of bridges)physics.addBox({name:'bridge-deck',x:b.x,z:b.z,w:b.width,d:b.half*2,yaw:Math.atan2(b.dx,b.dz),top:bridgeHeight,bottom:bridgeHeight-.18});
    const paint=M(current==='ice'?'#e2f2f5':current==='fire'?'#dfc9b6':'#ffffff');
    const timber=M('#514c44');
    for(const b of bridges){
      const g=new T.Group(),worn=current==='nameless',yaw=Math.atan2(b.dx,b.dz);
      g.name='river-bridge';g.userData.weathered=worn;land.add(g);
      const rows=Math.ceil(b.half*2/2.4),length=b.half*2/rows;
      for(let k=0;k<rows;k++){
        const along=-b.half+(k+.5)*length,deck=addArchitecture(g,'footbridge-deck',paint);
        deck.position.set(b.x+b.dx*along,bridgeHeight,b.z+b.dz*along);
        deck.rotation.y=yaw+(k%2?Math.PI:0);
        deck.scale.set(b.width/4,1,length/2.4);
      }
      for(const end of [-1,1]){
        const along=end*(b.half-.50),abutment=addArchitecture(g,'footbridge-abutment',paint);
        abutment.position.set(b.x+b.dx*along,bridgeHeight,b.z+b.dz*along);
        abutment.rotation.y=yaw;abutment.scale.x=b.width/4;
      }
      for(const side of [-1,1]){let previous;
        for(let k=0;k<=Math.ceil(b.half);k++){
          const along=-b.half+k*(2*b.half/Math.ceil(b.half)),x=b.x+b.dx*along+b.dz*side*(b.width/2-.12),z=b.z+b.dz*along-b.dx*side*(b.width/2-.12);
          const ground=groundHeight(x,z),broken=worn&&(k+(side===1?2:0))%5===2,topY=bridgeHeight+(broken?.24:.88),opening=openingAt({x,z});
          if(!opening){
            const height=topY+.12-ground,post=box(g,timber,x,ground+height/2,z,.16,height,.16);
            if(worn)post.rotation.z=side*Math.sin(k*2)*.09;
            solidMesh(post,{name:'bridge-post',stepable:false});post.visible=false;
            const model=addArchitecture(g,'footbridge-post',paint);
            model.position.copy(post.position);model.quaternion.copy(post.quaternion);model.scale.y=height;
          }
          const top=new T.Vector3(x,topY,z);
          if(previous&&!opening&&!broken&&!(worn&&k%5===3)&&!openingBetween(previous,top)){
            const delta=top.clone().sub(previous),length=delta.length(),center=top.clone().add(previous).multiplyScalar(.5);
            const rail=box(g,timber,...center.toArray(),.13,.13,length);
            rail.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),delta.normalize());
            solidMesh(rail,{name:'bridge-rail',stepable:false});rail.visible=false;
            const model=addArchitecture(g,'footbridge-rail',paint);
            model.position.copy(center);model.quaternion.copy(rail.quaternion);model.scale.z=length;
          }
          previous=opening||broken?null:top;
        }
      }
    }
  }
  function arch(target,v){
    const g=group(target.x,target.z);g.rotation.y=target.yaw;g.name='village-road-gate';
    buildVillageGate({M,box,solidMesh},g,M(v.roof),M(v.color),M('#acae9c'));
  }
  function addTerrain(v){
    const lanes=[...gates,...REGIONS[current].zones.filter(z=>!z.platform).slice(0,5)].map(r=>{
      const span=Math.hypot(r.x,r.z)||1;return {x:r.x/span,z:r.z/span,span};
    });
    const [moss,,rockTint]=lanePalette(current),verge=new T.Color(moss),paving=new T.Color(v.path).lerp(new T.Color('#cfb88e'),.48),edge=new T.Color(rockTint);
    const resolution=metrics().scale===2?256:192,geo=new T.PlaneGeometry(metrics().limit*2+40,metrics().limit*2+40,resolution,resolution);geo.rotateX(-Math.PI/2);const p=geo.attributes.position,colors=[],base=new T.Color(v.ground),warm=new T.Color(v.path),shade=new T.Color(v.ground).multiplyScalar(.76),stone=new T.Color(current==='fire'?'#655751':current==='ice'?'#d2dddd':'#999382');
    const scars=current==='nameless'?[[-10,16],[13,-15],[-34,-11],[35,29],[-41,35],[24,-45]]:[];
    for(let k=0;k<p.count;k++){const x=p.getX(k),z=p.getZ(k),h=groundHeight(x,z),river=riverAt(current,z),bank=Math.abs(x-river.x)-river.width,slope=Math.hypot(groundHeight(x+.5,z)-groundHeight(x-.5,z),groundHeight(x,z+.5)-groundHeight(x,z-.5)),variation=(Math.sin(x*.17)*Math.cos(z*.13)+Math.sin(x*.39+z*.25)*.3+1.3)/2.6,c=base.clone().lerp(shade,variation*.28).lerp(warm,Math.max(0,1-Math.abs(bank-1.5)/4)*.48).lerp(stone,Math.min(.6,Math.max(0,slope-.3)*.65));if(current==='nameless'){c.lerp(warm,Math.max(0,Math.sin(x*.26+z*.17)*Math.cos(z*.23))*.45);const scar=Math.min(...scars.map(([sx,sz])=>Math.hypot(x-sx,z-sz)));c.lerp(new T.Color('#4d4b3d'),Math.max(0,1-scar/5)*.7);}p.setY(k,h);colors.push(c.r,c.g,c.b);}
    const paint=new T.Color();
    for(let k=0;k<p.count;k++){
      const x=p.getX(k),z=p.getZ(k);let d=Infinity;
      for(const lane of lanes){
        const along=x*lane.x+z*lane.z;
        if(along>=0&&along<=lane.span)d=Math.min(d,Math.abs(x*lane.z-z*lane.x));
      }
      const width=2.5+.38*Math.sin(x*.31+z*.15),road=1-T.MathUtils.smoothstep(d,width-.9,width+.3);
      const bank=T.MathUtils.smoothstep(d,width,width+2),mottle=.5+.5*Math.sin(x*.47+z*.29)*Math.cos(z*.34-x*.18);
      paint.fromArray(colors,k*3).lerp(verge,bank*(.26+.24*mottle)).lerp(edge,(1-bank)*.28).lerp(paving,road*(.69+.17*mottle));
      colors[k*3]=paint.r;colors[k*3+1]=paint.g;colors[k*3+2]=paint.b;
    }
    if(current==='earth'){const indices=[];for(let k=0;k<geo.index.count;k+=3){const a=geo.index.getX(k),b=geo.index.getX(k+1),c=geo.index.getX(k+2),x=(p.getX(a)+p.getX(b)+p.getX(c))/3,z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3;if(!(Math.abs(x)<4.5&&z<-13&&z>-23))indices.push(a,b,c);}geo.setIndex(indices);}
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();if(surfaces){const uv=geo.attributes.uv;for(let k=0;k<p.count;k++)uv.setXY(k,p.getX(k)/5,p.getZ(k)/5);uv.needsUpdate=true;}
    terrain=mesh(geo,surfaces?.ground||new T.MeshStandardMaterial({vertexColors:true,roughness:1}),land);terrain.name='village-terrain';terrain.castShadow=false;terrain.userData.cellCount=splitTerrainForCulling(terrain);
  }
  function addVegetation(v,rand){
    if(current==='nameless'){addWarVegetation({group,box,mesh,M,heightAt,clearCorridor,obstacles,obstacle,reserved:reservedLandscape,inRiver:(x,z,pad)=>Math.abs(x-riverAt(current,z).x)<riverAt(current,z).width+pad},rand);return;}
    const count=({water:20,wind:14,earth:9,fire:20,light:23,ice:0,wood:78,dark:29,lightning:13})[current]*metrics().scale;
    const largeShare=current==='wood'?.74:.5,geometry=sceneryGeometry('branching-trunk');
    const trunks=new T.InstancedMesh(geometry,surfaces.bark,Math.ceil(count*largeShare));
    const saplings=new T.InstancedMesh(geometry,surfaces.bark,Math.ceil(count*(1-largeShare)));
    const crowns=new T.InstancedMesh(sceneryGeometry('layered-crown'),withWind(new T.MeshStandardMaterial({color:v.tree,vertexColors:true,roughness:.92,side:T.DoubleSide})),count);
    const rocks=new T.InstancedMesh(sceneryGeometry('weathered-rock-0'),surfaces.rock,100),dummy=new T.Object3D(),items=[],treeBases=[];
    const isDryland=['earth','lightning','fire'].includes(current);
    const canPlant=(x,z,pad)=>!clearCorridor(x,z,pad)&&!obstacles.some(o=>Math.abs(x-o.x)<o.w+2&&Math.abs(z-o.z)<o.d+2);
    let n=0,largeCount=0,smallCount=0;
    for(let k=0;k<count*5&&n<count;k++){
      let x=(rand()-.5)*(metrics().limit*2+6),z=(rand()-.5)*(metrics().limit*2+6);
      const large=Math.floor((n+1)*largeShare)>largeCount,s=(1.2+rand()*2.3)*(large?1:.76);
      const leafScale=s*(isDryland?.65:current==='water'?.75:1.25)*(large?1:.56);
      if(current==='water'&&!waterFootprintDry(x,z,{w:1,d:1,padding:.8})){
        const place=nearestDryWaterPoint(x,z,{w:1,d:1,padding:.8,valid:(x,z)=>canPlant(x,z,leafScale+1)});
        if(!place)continue;
        x=place.x;z=place.z;
      }
      const river=riverAt(current,z);
      if(Math.abs(x-river.x)<river.width+.8||!canPlant(x,z,leafScale+1))continue;
      const y=heightAt(x,z),stemWidth=s*(large?.8:.25),leafY=leafScale*(current==='water'?.75:1);
      dummy.position.set(x,y+s*.7,z);dummy.scale.set(stemWidth,s*1.4,stemWidth);
      dummy.rotation.set(0,rand()*6,0);dummy.updateMatrix();
      if(large){trunks.setMatrixAt(largeCount++,dummy.matrix);obstacle(x,z,.9,.9);}
      else saplings.setMatrixAt(smallCount++,dummy.matrix);
      treeBases.push({x,z,y,s});
      dummy.position.set(x,y+s*1.4+leafY*.65,z);dummy.scale.set(leafScale,leafY,leafScale);
      dummy.updateMatrix();crowns.setMatrixAt(n++,dummy.matrix);
      items.push({matrix:dummy.matrix.clone(),center:dummy.position.clone(),radius:leafScale*1.2,hidden:false});
    }
    trunks.count=largeCount;saplings.count=smallCount;crowns.count=n;foliage={mesh:crowns,items};
    for(let k=0;k<rocks.count;k++){
      let x=(rand()-.5)*(metrics().limit*2+10),z=(rand()-.5)*(metrics().limit*2+10);
      const s=.24+rand()*.6;
      if(current==='water'&&!waterFootprintDry(x,z,{w:s*2,d:s*2,padding:.4})){
        const place=nearestDryWaterPoint(x,z,{w:s*2,d:s*2,padding:.4});
        if(place){x=place.x;z=place.z;}
      }
      dummy.position.set(x,groundHeight(x,z)+s*.13,z);dummy.scale.set(s,s*.35,s);
      dummy.rotation.set(0,rand()*6,.1);dummy.updateMatrix();rocks.setMatrixAt(k,dummy.matrix);
    }
    // Ferns inherit the local foliage dye and occupy the already reserved
    // tree footprints. Their placement does not consume the map's random seed.
    if(['wood','water','wind','light','dark'].includes(current)){
      const fernMaterial=withWind(new T.MeshStandardMaterial({color:v.tree,vertexColors:true,roughness:.92,side:T.DoubleSide}));
      const ferns=new T.InstancedMesh(sceneryGeometry('forest-fern'),fernMaterial,treeBases.length*3);let f=0;
      ferns.name='forest-understory';ferns.userData.noCollision=true;ferns.receiveShadow=true;
      for(let k=0;k<treeBases.length;k++)for(let j=0;j<3;j++){
        const tree=treeBases[k],a=k*2.4+j*Math.PI*2/3,r=.85+j*.36,x=tree.x+Math.sin(a)*r,z=tree.z+Math.cos(a)*r;
        if(clearCorridor(x,z,.8)||Math.abs(heightAt(x,z)-tree.y)>.45)continue;
        dummy.position.set(x,heightAt(x,z),z);dummy.rotation.set(0,a,0);dummy.scale.setScalar(.7+(k%4)*.14);dummy.updateMatrix();ferns.setMatrixAt(f++,dummy.matrix);
      }
      ferns.count=f;land.add(ferns);staticInstanceCullers.push(createStaticInstanceCuller(ferns));
    }
    trunks.userData.blocksSight=false;saplings.userData.noCollision=true;rocks.userData.noCollision=true;
    trunks.material.userData.vegetationCutaway=true;crowns.material.userData.vegetationCutaway=true;
    crowns.customDepthMaterial=windyDepth();trunks.name='vegetation-trunks';saplings.name='vegetation-saplings';crowns.name='vegetation-crowns';rocks.name='scenery-rocks';
    for(const object of [trunks,saplings,crowns,rocks]){object.castShadow=object.receiveShadow=true;land.add(object);}
  }
  function addBackdrop(v,rand){
    for(let k=0;k<23;k++){const a=k/23*Math.PI*2,r=metrics().limit+28+rand()*19,h=(current==='earth'||current==='ice'?24:13)+rand()*23,x=Math.sin(a)*r,z=Math.cos(a)*r;if(harborPlans.some(h=>harborDistance(h,x,z)<20))continue;let geo;
      if(current==='wood')geo=new T.CylinderGeometry(2,4,h,6);else if(current==='earth')geo=new T.CylinderGeometry(4+rand()*3,8,h,5);else geo=new T.ConeGeometry(8+rand()*11,h,5);
      const p=mesh(geo,M(new T.Color(v.ground).multiplyScalar(.72).getStyle()),land,x,heightAt(x,z)+h/2-4,z);p.rotation.y=rand()*6;p.name='distant-backdrop';
      if(current==='ice'){const snow=mesh(new T.ConeGeometry(5+rand()*3,h*.4,5),M('#e4eae6'),land,x,p.position.y+h*.3,z);snow.rotation.y=p.rotation.y;}
      if(current==='wood'){const crown=mesh(new T.IcosahedronGeometry(13,0),M(v.tree),land,x,p.position.y+h*.45,z);crown.scale.y=.5;}
    }
  }
  function addWater(v){
    if(current==='water'){
      const positions=[],indices=[];
      for(const channel of waterChannelPaths(metrics().limit+20,1.5)){const offset=positions.length/3;for(const p of channel.points)for(const side of [-1,1])positions.push(p.x+(channel.axis==='z'?side*p.width:0),-.675,p.z+(channel.axis==='x'?side*p.width:0));for(let k=0;k<channel.points.length-1;k++){const n=offset+k*2;indices.push(...(channel.axis==='z'?[n,n+2,n+1,n+1,n+2,n+3]:[n,n+1,n+2,n+1,n+3,n+2]));}for(const p of [channel.points[0],channel.points.at(-1)])if(Math.abs(p.x)<metrics().limit+10&&Math.abs(p.z)<metrics().limit+10){const cap=positions.length/3;positions.push(p.x,-.675,p.z);for(let k=0;k<=16;k++){const a=k*Math.PI/8;positions.push(p.x+Math.cos(a)*p.width,-.675,p.z+Math.sin(a)*p.width);}for(let k=0;k<16;k++)indices.push(cap,cap+k+2,cap+k+1);}}
      const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();const water=mesh(geometry,landscapeWater('#67aab2'),land);water.name='river-surface';water.userData.riverNetwork=true;water.castShadow=false;water.userData.channels=waterChannelPaths().map(c=>c.id);return;
    }
    const color=current==='fire'?'#db692f':current==='ice'?'#a2cbd4':current==='dark'?'#655a86':current==='nameless'?'#737e70':'#67aab2',positions=[],indices=[];
    for(let k=0;k<=metrics().limit*2+20;k++){const z=-metrics().limit-10+k,river=riverAt(current,z);for(const side of [-1,1])positions.push(river.x+side*river.width,river.y+.025,z);if(k<metrics().limit*2+20){const n=k*2;indices.push(n,n+2,n+1,n+1,n+2,n+3);}}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();const material=landscapeWater(color,{frozen:current==='ice',lava:current==='fire'});const water=mesh(geo,material,land);water.name='river-surface';water.castShadow=false;if(current!=='ice')animated.push({kind:'ripple',mesh:water});
    const shimmer=M(current==='fire'?'#f5af56':current==='ice'?'#d7eeea':current==='nameless'?'#a2a892':'#b4d7d1',.08);
    for(let k=0;k<46;k++){const z=-metrics().limit+k*metrics().limit*2/46,river=riverAt(current,z),x=river.x+Math.sin(k*2.4)*river.width*.6;const line=box(land,shimmer,x,river.y+.04,z,.35+(k%4)*.17,.012,.05);line.rotation.y=Math.sin(k)*.4;}
  }
  function addGroundDetails(rand){
    const gravelBudget=1500*metrics().scale;
    const gravel=new T.InstancedMesh(sceneryGeometry('weathered-rock-2'),surfaces.rock,gravelBudget),boulders=new T.InstancedMesh(sceneryGeometry('weathered-rock-1'),surfaces.rock,65),reeds=new T.InstancedMesh(new T.CylinderGeometry(.025,.045,1,4),M(current==='fire'?'#9e7150':current==='nameless'?'#8a7e5b':'#87936b'),180),dummy=new T.Object3D();
    let pebbles=0,stones=0,stems=0;
    for(let cluster=0;cluster<32;cluster++){const z=-metrics().limit+5+rand()*(metrics().limit*2-10),river=riverAt(current,z),side=rand()>.5?1:-1,shore=cluster<22,cx=shore?river.x+side*(river.width+.8+rand()*3):((rand()-.5)*metrics().limit*1.6),cz=z;
      for(let k=0;k<20&&pebbles<460;k++){const a=rand()*Math.PI*2,r=rand()*3.6,s=.09+rand()*.25;let x=cx+Math.sin(a)*r,pz=cz+Math.cos(a)*r;if(current==='water'&&!waterFootprintDry(x,pz,{padding:.5})){const point=nearestDryWaterPoint(x,pz,{padding:.5,valid:(x,z)=>!reservedLandscape(x,z,.5)&&!clearCorridor(x,z,.4)});if(!point)continue;x=point.x;pz=point.z;}if(reservedLandscape(x,pz,.5)||clearCorridor(x,pz,.4)||obstacles.some(o=>Math.abs(x-o.x)<o.w+.3&&Math.abs(pz-o.z)<o.d+.3)||bridgeAt(x,pz))continue;dummy.position.set(x,groundHeight(x,pz)+s*.23,pz);dummy.rotation.set(rand()*.4,rand()*6,rand()*.3);dummy.scale.set(s*(1+rand()),s*.45,s);dummy.updateMatrix();gravel.setMatrixAt(pebbles++,dummy.matrix);}
      if(stones<65&&(current!=='water'||waterFootprintDry(cx,cz,{w:4,d:4,padding:.4}))&&!reservedLandscape(cx,cz,2.5)&&!clearCorridor(cx,cz,2.3)&&!obstacles.some(o=>Math.abs(cx-o.x)<o.w+2.5&&Math.abs(cz-o.z)<o.d+2.5)){const s=.35+rand()*.58;dummy.position.set(cx,groundHeight(cx,cz)+s*.13,cz);dummy.rotation.set(.1,rand()*6,rand()*.15);dummy.scale.set(s*1.2,s*.38,s);dummy.updateMatrix();boulders.setMatrixAt(stones++,dummy.matrix);}
      if(shore&&current!=='fire'&&current!=='ice')for(let k=0;k<7&&stems<180;k++){const x=cx+(rand()-.5)*2,pz=cz+(rand()-.5)*2;if(reservedLandscape(x,pz,.5)||clearCorridor(x,pz,.6)||obstacles.some(o=>Math.abs(x-o.x)<o.w&&Math.abs(pz-o.z)<o.d))continue;const h=.5+rand()*.65;dummy.position.set(x,groundHeight(x,pz)+h/2,pz);dummy.scale.set(1,h,1);dummy.rotation.set((rand()-.5)*.2,rand()*6,(rand()-.5)*.25);dummy.updateMatrix();reeds.setMatrixAt(stems++,dummy.matrix);}
    }
    // Small, flat stones also break up open ground away from the river banks.
    const scatter=seeded(VILLAGES.indexOf(village(current))*3571+7243),limit=metrics().limit-1;
    for(let cluster=0;cluster<gravelBudget/3&&pebbles<gravelBudget;cluster++){
      const cx=(scatter()-.5)*limit*2,cz=(scatter()-.5)*limit*2,count=3+Math.floor(scatter()*3);
      for(let k=0;k<count&&pebbles<gravelBudget;k++){
        const a=scatter()*Math.PI*2,r=scatter()*1.6,x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r,s=.1+scatter()*.25,river=riverAt(current,z);
        if(Math.abs(x)>limit||Math.abs(z)>limit||Math.abs(x-river.x)<river.width+.6||current==='water'&&isDeepWater(x,z)||reservedLandscape(x,z,.55)||clearCorridor(x,z,.55)||bridgeAt(x,z,.55)||obstacles.some(o=>Math.abs(x-o.x)<o.w+.55&&Math.abs(z-o.z)<o.d+.55))continue;
        dummy.position.set(x,groundHeight(x,z)+s*.23,z);dummy.rotation.set(scatter()*.18,scatter()*Math.PI*2,scatter()*.12);dummy.scale.set(s*(1+scatter()*.8),s*.45,s);dummy.updateMatrix();
        gravel.setMatrixAt(pebbles++,dummy.matrix);
      }
    }
    gravel.count=pebbles;boulders.count=stones;reeds.count=stems;gravel.name='river-gravel';boulders.name='landscape-boulders';boulders.userData.noCollision=true;reeds.name='river-reeds';for(const object of [gravel,boulders,reeds]){object.castShadow=object!==gravel;object.receiveShadow=true;land.add(object);}staticInstanceCullers.push(createStaticInstanceCuller(gravel));
  }
  function batchScenery(){
    obstacleIndex=createObstacleIndex(obstacles);obstacleIndex.rebuild();
    const moving=new Set([...routes.flatMap(r=>[r.boat,...(r.idleBoats||[])]).filter(Boolean),...animated.map(a=>a.mesh),...citizens.flatMap(c=>[c.root,c.workstation]).filter(Boolean),...party.map(p=>p.char.root),...[...questActors.values()].map(a=>a.root),...roadGuards.map(g=>g.disguise),...infiltration.characters().map(a=>a.root)]);
    if(room)land.traverse(object=>{if(overheadObstructions.has(object.name))moving.add(object);});
    for(const house of land.getObjectsByProperty('name','village-house')){
      house.traverse(part=>{for(const m of [].concat(part.material||[]))m.userData.cameraCutaway=true;});
    }
    batchStaticScenery(land,{moving,terrain});
  }
  function addSidequestActor(entry){
    let root,char=null;
    if(entry.questType==='combat'){char=createNinja(encounterAppearance({kind:entry.kind,village:current}));root=char.root;root.position.set(entry.x,entry.y,entry.z);root.rotation.y=Math.atan2(-entry.x,-entry.z);citizens.push(char);}
    else{root=createQuestItem({model:entry.targetModel,name:entry.label});root.position.set(entry.x,entry.y+.04,entry.z);}
    root.userData.questActor=true;root.userData.questId=entry.id;land.add(root);questActors.set(entry.id,{root,char});
  }
  const treatment=createTreatmentEffect(hero.root);
  function syncSidequests(save){if(room)return;
    const active=new Map();
    if(current==='fire'&&(save.expeditions.fire||0)<2&&!save.story.questItems?.includes('fire:hong-lien')){
      const rescue=fireRescueMission(save)?.task;
      if(['duel','grant'].includes(rescue?.action)||save.story.fieldRouteRevision!==FIELD_ROUTE_REVISION){
        const summit=platformFor('fire-summit');
        if(summit)active.set('fire:hong-lien',{id:'fire:hong-lien',kind:'expedition-goal',type:rescue?'dialogue':'retrieve',targetModel:'lotus',x:88,z:-96,y:summit.toY,platform:summit.platform.id,targetName:rescue?.label||'Hái Hồng Liên trên đỉnh núi'});
      }
    }
    for(let i=interactives.length-1;i>=0;i--){const entry=interactives[i];if(!['sidequest-target','expedition-goal'].includes(entry.kind)||active.has(entry.id))continue;
      const actor=questActors.get(entry.id);if(actor){actor.root.removeFromParent();if(actor.char){const index=citizens.indexOf(actor.char);if(index>=0)citizens.splice(index,1);actor.char.dispose();}else disposeObject(actor.root);questActors.delete(entry.id);}interactives.splice(i,1);
    }
    for(const q of active.values())if(!questActors.has(q.id)){let entry=interactives.find(i=>i.id===q.id);if(!entry){entry={kind:q.kind||'sidequest-target',id:q.id,questType:q.type,targetModel:q.targetModel,x:q.x,z:q.z,y:q.y,platform:q.platform,label:q.targetName};interactives.push(entry);}addSidequestActor(entry);}
    const lotus=interactives.find(i=>i.id==='fire:hong-lien');
    if(lotus&&active.has(lotus.id))lotus.label=active.get(lotus.id).targetName;
  }
  function syncJailers(save){
    jailerCombatEnabled=current!=='fire'||save.story?.villageEvents?.fire===1;
    if(current!=='fire'||(save.story?.villageEvents?.fire||0)<2)return;
    for(let i=roadGuards.length-1;i>=0;i--){const g=roadGuards[i];if(g.entry.guardRole!=='jailer')continue;g.dismiss();g.dispose();g.char.dispose();g.char.root.removeFromParent();disposeObject(g.disguise);g.disguise.removeFromParent();guardCharacters.delete(g.char);const citizen=citizens.indexOf(g.char);if(citizen>=0)citizens.splice(citizen,1);const item=interactives.indexOf(g.entry);if(item>=0)interactives.splice(item,1);roadGuards.splice(i,1);}
  }
  let boarding=null;
  function beginBoarding(dock){
    const harbor=harbors.get(dock.id);if(boarding||ride||!harbor)return false;
    boarding=createHarborPassage(harbor,hero.root,{passengers:storyActors.harborPassengers()});followCamera(1,true);return true;
  }
  function beginHarborArrival(from){
    const harbor=harbors.get(from);if(!harbor||boarding)return false;
    boarding=createHarborPassage(harbor,hero.root,{incoming:true,passengers:storyActors.harborPassengers()});followCamera(1,true);return true;
  }
  function advanceBoarding(dt){
    if(!boarding)return null;const result=boarding.advance(dt);
    if(result.complete&&result.incoming){const shore=boarding.shore;hero.root.position.copy(shore);boarding=null;storyActors.finishHarbor();physics.reset(shore.y);previousHeroPosition.copy(shore);followCamera(1,true);}
    return result;
  }
  function load(id,save,{preserveHero=false}={}){
    endCombatFlight();
    setSpellArena(null);
    staticInstanceCullers.length=0;
    obstacleIndex=null;
    boarding=null;hallSteps.length=0;treatment.clear();clinicPlans=id==='nameless'?planNamelessClinics():planVillageCivic(id).clinics;
    loadedKey=null;mapPhoto=null;
    const standing=preserveHero?{position:hero.root.position.clone(),surface,physics:physics.state(),yaw:hero.root.rotation.y}:null;
    pausedFrame=false;sacredTree=tournamentBoard=null;storyActors.reset();disposeLand();guardSmoke.reset();roadGuards=[];guardCharacters.clear();shopPlot=null;civicPlan=null;settlementPaths=[];settlementYards=[];room=interiorForSave(save);surfaces=room?null:createVillageSurfaces(id);current=id;const v=village(id),region=REGIONS[id],rand=seeded(VILLAGES.indexOf(v)*913+1049);
    setQuality(visualQuality);
    routes=room?[]:traversalDefinitions(id);storm.reset();blocked.limit=metrics().limit;
    Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:150});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00015;sun.shadow.normalBias=.035;
    const lighting=villageLighting(id);ambient.color.set(lighting.sky);ambient.groundColor.set(lighting.ground);ambient.intensity=lighting.ambient;fill.intensity=lighting.fill;sun.color.set(lighting.sun);sun.intensity=lighting.intensity;
    atmosphere.setVillage(v);scene.background=new T.Color(v.sky);scene.fog=new T.Fog(v.sky,55*metrics().scale,200*metrics().scale);
    if(room){loadRoom(save);loadedKey=mapKey(id,save);return;}
    if(id!=='nameless'){civicPlan=planVillageCivic(id);shopPlot=civicPlan.shop;Object.assign(region.boss,civicPlan.guardian);routes=traversalDefinitions(id);}
    gates=planVillageExits(v,village);
    harborPlans=gates.filter(g=>g.kind==='dock').map(g=>planHarbor(g,metrics().limit,0));
    interactives.push(...gates,...planSavePoints(id).map(p=>({...p})),...(id==='nameless'?[{kind:'npc',x:-4,z:5,label:'Trưởng làng'}]:[]));
    for(const zone of region.zones.filter(z=>z.platform!=='earth-cave'))interactives.push({kind:'landmark',id:zone.id,x:zone.x,z:zone.z,platform:zone.platform,label:zone.name});
    for(const person of region.npcs.filter(mainResident))interactives.push({kind:person.kind,id:person.id,x:person.x,z:person.z,label:person.name,...(person.platform?{platform:person.platform}:{}),...(person.elevation!==undefined?{y:person.elevation}:{})});
    if(id!=='nameless'&&!guardianOrdered(save,id)&&!save.bosses?.[id]&&!beastCaptured(save,id))interactives.push({kind:'boss',id:region.boss.id,x:region.boss.x,z:region.boss.z,label:id==='earth'?'Sơn Quy · Thử thách trước biển':region.boss.name});
    if(id==='nameless'){
      interactives.push({kind:'home',id:'family-home',x:HOME.spawn[0],z:HOME.spawn[1],label:'Ngôi nhà của gia đình'});
      if(!save.story?.guardianRestored)interactives.push({kind:'intro-guardian',id:'broken-guardian',x:region.boss.x,z:region.boss.z+5,label:'Hộ vệ bị phá hỏng · Ba ninja đột kích'});
    }
    const guardDefinitions=villageGuards(id).map(g=>islandOccupied(save,id)?legionGuard(g,id):g).filter(g=>!(id==='fire'&&g.guardRole==='jailer'&&(save.story?.villageEvents?.fire||0)>=2));if(civicPlan)gates.forEach((gate,index)=>{const g=guardDefinitions.filter(g=>g.id.includes('-sentry-')&&!g.id.includes('-guardian-'))[index];if(!g)return;const a=gate.yaw??Math.atan2(gate.x,gate.z);Object.assign(g,{label:'Lính gác cổng · '+village(gate.id).name,name:'Lính gác cổng',guardRole:'gate',disguise:null,x:gate.x-Math.sin(a)*6+Math.cos(a)*5,z:gate.z-Math.cos(a)*6-Math.sin(a)*5});});if(civicPlan){let guardianIndex=0,jailerIndex=0;for(const g of guardDefinitions){if(g.guardRole==='guardian')Object.assign(g,civicPlan.guardianPosts[guardianIndex++],{courtBounds:civicPlan.campuses.hall});if(g.guardRole==='jailer')Object.assign(g,id==='fire'?civicPlan.military.jailers[jailerIndex++]:civicPlan.military.gate,{courtBounds:civicPlan.military});}}for(const g of guardDefinitions)if(g.occupation){g.name=g.guardRole==='jailer'?'Cai ngục':id==='dark'?'Tinh binh Trăng Khuyết':'Binh đoàn Trăng Khuyết';g.label=g.name;}if(id==='water')for(const g of guardDefinitions)if(!waterFootprintDry(g.x,g.z,{w:1.5,d:1.5,padding:.8})){const p=nearestDryWaterPoint(g.x,g.z,{w:1.5,d:1.5,padding:.8,valid:(x,z)=>!civicReserved(civicPlan,x,z,2)});if(p)Object.assign(g,p);}for(const g of guardDefinitions)if(!save.story?.defeatedGuards.includes(g.id))interactives.push({...g});
    shopPlot=shopPlot||planVillageShop(id,[...clinicPlans,...interactives,...region.npcs,...(id==='wood'?routes.flatMap(r=>[{x:r.from[0],z:r.from[1]},{x:r.to[0],z:r.to[1]}]):[]),...guardDefinitions.filter(g=>save.story?.defeatedGuards.includes(g.id))]);// Keep the porch above the highest ground under its walkable surface.
    let porchTop=shopPlot.base+.45;
    for(let x=-7;x<=7;x+=1)for(let z=4;z<=8;z++)porchTop=Math.max(porchTop,groundHeight(shopPlot.x+x,shopPlot.z+z)+.06);
    shopPlot={...shopPlot,base:porchTop-.45};
    interactives.push({kind:'shop',id:'village-shop',...shopPlot.entry,area:{x1:shopPlot.x-6.5,x2:shopPlot.x+6.5,z1:shopPlot.z+4.5,z2:shopPlot.z+12,y:shopPlot.base+.45},label:'Thương hội · '+v.name});
    if(id==='water')routes=planWaterFerries({heightAt,valid:(x,z,w,d)=>Math.abs(x)+w/2<137&&Math.abs(z)+d/2<137&&!civicPlan.plots.some(p=>Math.abs(x-p.x)<(w+(p.reserveW||p.w))/2+3&&Math.abs(z-p.z)<(d+(p.reserveD||p.d))/2+3)&&!interactives.some(i=>Math.abs(i.x-x)<w/2+3&&Math.abs(i.z-z)<d/2+3)});
    corridors=[...clinicPlans,...interactives,...(civicPlan?[civicPlan.hall.entry,civicPlan.guardian,...civicPlan.houses]:[]),...guardDefinitions,...routes.flatMap(r=>[{x:r.from[0],z:r.from[1]},{x:r.to[0],z:r.to[1]}])];for(const g of gates)planBridge(g,3.7);if(civicPlan)for(const p of [...Object.values(civicPlan.campuses).map(p=>p.gate),shopPlot.entry])planBridge(p,3);for(const zone of region.zones)if(!zone.platform)planBridge(zone,2.5);for(const b of bridges)for(const side of id==='water'?[-1,1]:[1])corridors.push({x:b.x+b.dx*side*(b.half+3),z:b.z+b.dz*side*(b.half+3)});addTerrain(v);addWater(v);
    for(const g of gates){if(g.kind==='gate')arch(g,v);else harbors.set(g.id,buildVillageHarbor({id,land,box,cyl,mesh,M,solidMesh},g,harborPlans.find(h=>h.id===g.id)));}addBridges();
    const setpieceSpot=zone=>{const a=Math.atan2(zone.x,zone.z);let best,score=-Infinity;for(const side of [-1,1])for(const distance of civicPlan?[14,20,30,40]:[14,20]){const p={x:zone.x+Math.cos(a)*distance*side,z:zone.z-Math.sin(a)*distance*side};const clearance=Math.min(Math.hypot(p.x-shopPlot.x,p.z-shopPlot.z)-15,...(civicPlan?.plots||[]).map(b=>Math.hypot(Math.max(0,Math.abs(p.x-b.x)-(b.reserveW||b.w)/2),Math.max(0,Math.abs(p.z-b.z)-(b.reserveD||b.d)/2))-12),...corridors.map(t=>segmentDistance(p.x,p.z,t)),metrics().limit-5-Math.abs(p.x),metrics().limit-5-Math.abs(p.z));if(clearance>score){score=clearance;best=p;}}if(id==='water'){const dry=nearestDryWaterPoint(best.x,best.z,{w:25,d:23,padding:1.5,valid:(x,z)=>!civicReserved(civicPlan,x,z,13)&&!bridges.some(b=>Math.hypot(b.x-x,b.z-z)<b.half+10)&&Math.hypot(x-zone.x,z-zone.z)>10});if(!dry)throw Error('No dry landmark: '+zone.id);best=dry;}return best;};
    const c={id,v,save,land,physics,obstacles,group,box,cyl,mesh,M,obstacle,clearCorridor,animated,setpieceSpot,heightAt,solidMesh,solidGeometry,surfaces,authoredArchitecture:true,mainRoads:corridors.filter(t=>!t.platform),setSacredTree:tree=>{sacredTree=tree;},reserveLane:p=>settlementPaths.push(p),reserveYard:p=>settlementYards.push(p)};
    buildVillageShop(c,shopPlot);
    if(civicPlan){interactives.push(...buildVillageCivic(c,civicPlan));buildGateWatch(c,gates.filter(g=>g.kind==='gate'));if(id==='wood')buildOutdoorTournament(c,save);}else interactives.push(...buildSmallClinics(c,clinicPlans));
    if(islandOccupied(save,id)&&civicPlan)buildOccupationBanners(c,gates,civicPlan);interactives.push(...buildBiome(c,routes));
    for(const i of interactives)if(i.platform){i.y=platformFor(i.platform)?.toY;if(i.kind==='landmark'&&!['earth-cave','fire-summit'].includes(i.platform))i.z+=3;}
    region.zones.filter(z=>z.platform!=='earth-cave').forEach((zone,index)=>{if(!zone.platform&&!['red-cliff','summit-lotus'].includes(zone.id))buildDistrict(c,zone,(zone.civicOriginalIndex??index)%4);const g=group(zone.x,zone.z);if(id==='fire'&&zone.id==='red-cliff')g.userData.noCollision=true;if(zone.platform)g.position.y=platformFor(zone.platform).toY;if(id==='nameless'){g.name='cracked-landmark-marker';for(let k=0;k<7;k++){const a=k*2.4,r=1+k%3*.5,x=Math.sin(a)*r,z=Math.cos(a)*r,paver=mesh(new T.DodecahedronGeometry(.48,0),M('#8c8268'),g,x,heightAt(zone.x+x,zone.z+z)-g.position.y+.025,z);paver.scale.set(1,.12,.7);paver.rotation.y=a;}}else for(let k=0;k<2;k++)cyl(g,M(v.path),0,.015+k*.035,0,3.5-k*.35,.035,32);const mark=mesh(new T.OctahedronGeometry(.28),M(v.color,.65),g,0,2.8,0);animated.push({kind:'float',mesh:mark,base:2.8});});
    const houseInRiver=(x,z,w,d)=>id==='nameless'&&Math.hypot(x-region.boss.x,z-region.boss.z)<24+Math.hypot(w,d)/2||id==='fire'&&Math.hypot(x-88,z+96)<30+Math.hypot(w,d)/2||reservedLandscape(x,z,Math.hypot(w,d)/2+1)||!['water','wood'].includes(id)&&Math.abs(x-riverAt(id,z).x)<riverAt(id,z).width+Math.hypot(w,d)/2+1||id==='nameless'&&(()=>{const h=[[-1,-1],[-1,1],[1,-1],[1,1]].map(([sx,sz])=>heightAt(x+sx*(w/2+.2),z+sz*(d/2+.2)));return Math.max(...h)-Math.min(...h)>.85;})();
    let houses=0;for(const [x,z,rawW,rawD] of id==='nameless'?region.houses:[]){const w=rawW*HOUSE_WIDTH_SCALE,d=rawD*HOUSE_WIDTH_SCALE;if(clearCorridor(x,z,Math.hypot(w/2,d/2)+.7)||houseInRiver(x,z,w,d))continue;buildHouse(c,x,z,rawW,rawD,houses++);}
    // A village can grow around its own districts, without ever borrowing the
    // same six central house positions from the other nine maps.
    for(let k=0;id==='nameless'&&k<800&&houses<18;k++){const zone=region.zones[k%region.zones.length],a=rand()*Math.PI*2,r=8+rand()*12,x=zone.x+Math.sin(a)*r,z=zone.z+Math.cos(a)*r,w=3.4+rand()*2.3,d=3.2+rand()*2.1;if(Math.abs(x)>metrics().limit-7||Math.abs(z)>metrics().limit-7||clearCorridor(x,z,4*HOUSE_WIDTH_SCALE)||houseInRiver(x,z,w*HOUSE_WIDTH_SCALE,d*HOUSE_WIDTH_SCALE)||obstacles.some(o=>Math.abs(x-o.x)<o.w+4&&Math.abs(z-o.z)<o.d+4))continue;buildHouse(c,x,z,w,d,houses++);}
    if(id==='nameless')buildHouse(c,HOME.x,HOME.z,4.4,3.8,1);
    addVegetation(v,rand);
    // River scenery has its own seed so changes to ground cover cannot move it.
    addGroundDetails(seeded(VILLAGES.indexOf(v)*2371+1049));addBackdrop(v,rand);
    for(const point of interactives.filter(i=>i.kind==='save')){const shrine=group(point.x,point.z-2);shrine.name='checkpoint-shrine-'+point.id;const stone=M('#89958a');for(let k=0;k<3;k++)cyl(shrine,stone,0,.15+k*.18,0,1.4-k*.3,.2,8);cyl(shrine,M('#475c5f'),0,1,0,.38,1.1);box(shrine,M('#c1c8ae'),0,1.7,0,1,.24,1);const seal=mesh(new T.OctahedronGeometry(.42),M('#96e6cc',.85),shrine,0,2.35,0);animated.push({kind:'float',mesh:seal,base:2.35});
    const halo=mesh(new T.RingGeometry(1.7,1.78,48),M('#a7ead6',.6),shrine,0,.08,0);halo.rotation.x=-Math.PI/2;}
    if(id==='nameless'){npc=createVillager(villagerAppearance(id,{kind:'chief'}));npc.root.position.set(-4,heightAt(-4,4),4);npc.root.rotation.y=.4;land.add(npc.root);citizens.push(npc);}
    region.npcs.filter(mainResident).forEach((source,index)=>{const person=source;const char=createVillager(villagerAppearance(id,person,index));char.root.position.set(person.x,person.platform?platformFor(person.platform)?.toY??heightAt(person.x,person.z):person.elevation??heightAt(person.x,person.z),person.z);char.root.rotation.y=person.yaw??Math.atan2(-person.x,-person.z);land.add(char.root);citizens.push(char);if(person.activity)residents.push({person,char});if(person.kind==='mentor'){const rune=mesh(new T.TorusGeometry(.8,.04,4,24),M(v.color,.7),char.root,0,3.5,0);rune.rotation.x=Math.PI/2;animated.push({kind:'halo',mesh:rune});}});
    guard=null;
    if(id==='nameless'||beastRescued(save,id)||!save.bosses?.[id]&&!beastCaptured(save,id)){
      boss=buildBoss(c,region.boss,.5);localBeast=createAdventureCreature(id,boss.body,boss.root);
      const motion=animated.find(a=>a.kind==='boss'&&a.mesh===boss.body);motion.guardian=localBeast;
      if(civicPlan){boss.root.rotation.y=civicPlan.hall.yaw;boss.root.userData.pacified=!!save.bosses?.[id];}
      if(id==='nameless'&&!save.story?.guardianRestored){boss.body.rotation.z=-.48;boss.body.position.y=-.65;motion.kind='broken-guardian';motion.base=-.65;boss.body.traverse(o=>{if(o.isMesh){o.userData.restoredGuardianMaterial=o.material;o.material=o.material.clone();o.material.color?.multiplyScalar(.55);if(o.material.emissive)o.material.emissive.set('#000000');}});}
      if(guardianOrdered(save,id)&&!beastRescued(save,id))syncGuardianOrder(save);
    }
    if(id==='nameless'&&!save.story?.guardianRestored)for(let i=0;i<3;i++){
      const n=INTRO_SQUAD[i],char=createNinja(encounterAppearance({kind:'intro-trio',...n})),angle=i*Math.PI*2/3-Math.PI/2,x=region.boss.x+Math.sin(angle)*2,z=region.boss.z+7+Math.cos(angle)*2;char.root.position.set(x,heightAt(x,z),z);land.add(char.root);citizens.push(char);introFighters.push({char,x,z,element:n.element});
    }
    registerSceneryColliders(land,physics,{limit:metrics().limit,moving:[...routes.flatMap(r=>[r.boat,...(r.idleBoats||[])]).filter(Boolean),...animated.map(a=>a.mesh),...citizens.map(c=>c.root)],leafColors:[v.tree,'#507747','#658b53','#7d9b77','#656c49','#7c7a50']});
    // Resolve authored residents against the finished scenery, including decks,
    // the cave floor and elevated houses. Repeated loads choose the same spot.
    for(const {person,char} of residents){
      const zone=region.zones.find(z=>z.id===person.landmark),yaw=char.root.rotation.y,platform=person.platform&&platformFor(person.platform),candidates=[[person.x,person.z]];
      for(const r of [1.3,2.6,4,5.5,7.5,10])for(let k=0;k<16;k++){const a=k*Math.PI/8;candidates.push([person.x+Math.sin(a)*r,person.z+Math.cos(a)*r]);}
      const chosen=candidates.map(([x,z])=>{if(civicPlan&&!platform){x=Math.round(x);z=Math.round(z);}const y=platform?platform.toY:person.elevation??physics.floorAt(x,z,heightAt(x,z)+.55);return {x,z,y};}).find(p=>{
        if(!person.civicResident&&!person.waterRelocated&&Math.hypot(p.x-zone.x,p.z-zone.z)>zone.radius+1||Math.abs(p.x)>metrics().limit-2||Math.abs(p.z)>metrics().limit-2)return false;
        if(platform?platformBlocked(person.platform,p.x,p.z,.25):baseBlocked(p.x,p.z))return false;
        if(physics.overlaps(p.x,p.z,p.y,2.9,.7,true,.2))return false;
        if(person.elevation!==undefined&&Math.abs(physics.floorAt(p.x,p.z,p.y+.3)-p.y)>.65)return false;
        if(citizens.some(other=>other!==char&&Math.hypot(other.root.position.x-p.x,other.root.position.z-p.z)<1.25&&Math.abs(other.root.position.y-p.y)<2))return false;
        const hasBench=['forging','repair','repairing','pottery','mining','market','sorting','warming','observing'].includes(person.activity),front={x:p.x+Math.sin(yaw)*1.1,z:p.z+Math.cos(yaw)*1.1};
        if(hasBench&&citizens.some(other=>other!==char&&Math.hypot(other.root.position.x-front.x,other.root.position.z-front.z)<2.1&&Math.abs(other.root.position.y-p.y)<2))return false;
        if(hasBench&&interactives.some(i=>i.id!==person.id&&['save','mentor','traversal','shop','npc'].includes(i.kind)&&Math.hypot(i.x-front.x,i.z-front.z)<2.1&&Math.abs((i.y??heightAt(i.x,i.z))-p.y)<2))return false;
        return !hasBench||((id!=='water'||waterFootprintDry(front.x,front.z,{w:1.6,d:1.6,padding:.3}))&&!physics.overlaps(front.x,front.z,p.y,1.9,.8,true,.15));
      });
      if(chosen)char.root.position.set(chosen.x,chosen.y,chosen.z);
      char.root.userData.landmark=person.landmark;char.update(0,false);char.root.updateMatrixWorld(true);
      const entry=interactives.find(i=>i.id===person.id);Object.assign(entry,{x:char.root.position.x,z:char.root.position.z,y:char.root.position.y});
      if(char.workstation){land.attach(char.workstation);registerSceneryColliders(char.workstation,physics,{limit:metrics().limit});}
    }
    if(id==='fire'){const nurse=interactives.find(i=>i.id==='fire-dan'),giver=interactives.find(i=>i.kind==='expedition-giver');if(nurse&&giver)Object.assign(giver,{x:nurse.x,z:nurse.z,y:nurse.y});}
    const guardPositions=placeVillageGuards(guardDefinitions,{limit:metrics().limit,boss:region.boss,campuses:civicPlan?Object.values(civicPlan.campuses):[],shelters:interactives.filter(i=>['save','clinic','shop','intro-guardian'].includes(i.kind)),heightAt:(x,z)=>physics.floorAt(x,z,heightAt(x,z)+.5),valid:(x,z,y)=>!bridgeAt(x,z,1.2)&&!blocked(x,z)&&!physics.overlaps(x,z,y,2.9,.6,true)&&!citizens.some(c=>Math.hypot(c.root.position.x-x,c.root.position.z-z)<2.1)});
    for(const entry of interactives.filter(i=>i.kind==='village-guard')){
      Object.assign(entry,guardPositions.get(entry.id));
      const char=createNinja(encounterAppearance({kind:id==='fire'&&entry.guardRole==='jailer'?'infiltrator':entry.kind,element:entry.element,village:id,occupation:entry.occupation}));entry.appearance={...char.profile};if(entry.occupation||id==='fire'&&entry.guardRole==='jailer'){char.root.name='crescent-legion-'+entry.id;crescentEmblem(char.root);}char.root.position.set(entry.x,entry.y,entry.z);char.root.rotation.y=Math.atan2(-entry.x,-entry.z);land.add(char.root);citizens.push(char);guardCharacters.add(char);roadGuards.push(createGuardAmbush({entry,char,land,physics,heightAt:(x,z)=>physics.floorAt(x,z,standingHeightAt(x,z)+.55),blocked,findPath,smoke:guardSmoke,hasSight:(from,to)=>vision.sees(from,to),constrainMovement:onRoadMove,movementSpeed:onRoadSpeed}));
    }
    surface=platformFor(save.surface)?.platform?.id||(id==='fire'&&save.elevation>=35.9&&!platformBlocked('fire-summit',...save.position)?'fire-summit':null);
    hero.setEquipment(equipmentState(save));hero.cloth.color.set(save.hero.coat);hero.hair.color.set(save.hero.hair);let pos=save.position;if(id==='water'&&!waterFootprintDry(...pos,{padding:.1})&&!bridgeAt(...pos)){const p=nearestDryWaterPoint(...pos,{w:1,d:1,padding:.5,valid:(x,z)=>!blocked(x,z)});if(p)pos=[p.x,p.z];}let y=heroHeightAt(...pos);if(Number.isFinite(save.elevation)){const supported=physics.floorAt(...pos,save.elevation+.03);if(Math.abs(supported-save.elevation)<.08)y=supported;}if((surface?platformBlocked(surface,...pos):boundaryBlocked(...pos)||id==='water'&&isDeepWater(...pos)&&!waterDeckAt(...pos,y+.4))||!surface&&physics.overlaps(...pos,y,2.85,.36,true)){pos=[0,7];surface=null;y=heroHeightAt(...pos);}y=physics.floorAt(...pos,y+.3);hero.root.position.set(pos[0],y,pos[1]);physics.reset(y);previousHeroPosition.copy(hero.root.position);hero.root.rotation.y=orbitYaw+Math.PI;destination.visible=false;
    dressingCount=dressVillage({...c,limit:metrics().limit,physics,blocked,interactives},region,rand);
    // Register the new props once, after all NPC/guard positions are resolved.
    for(const cluster of land.children.filter(o=>o.name==='village-prop-cluster'))registerSceneryColliders(cluster,physics,{limit:metrics().limit});
    const laneRoutes=[...gates,...region.zones.filter(z=>!z.platform).slice(0,5)];
    const landscape=buildLaneLandscape({id,routes:laneRoutes,floor:groundHeight,blocked,
      protectedAt:(x,z,r)=>clearCorridor(x,z,r)||reservedLandscape(x,z,r),
      dry:(x,z,r)=>Math.abs(x)<metrics().limit-r&&Math.abs(z)<metrics().limit-r&&!bridgeAt(x,z,r)&&
        (id==='water'?waterFootprintDry(x,z,{w:r*2,d:r*2,padding:.1}):Math.abs(x-riverAt(id,z).x)>riverAt(id,z).width+r),
      rand:seeded(VILLAGES.indexOf(v)*433+1297)});
    land.add(landscape);vision.reset();
    populateRoads(save);
    residentRoutes=createResidentRoutes({residents,interactives,findPath,blocked,floor:(x,z,ceiling)=>physics.floorAt(x,z,ceiling)});
    if(physics.overlaps(hero.root.position.x,hero.root.position.z,hero.root.position.y)){physics.recover();previousHeroPosition.copy(hero.root.position);}
    if(standing){surface=standing.surface;hero.root.position.copy(standing.position);hero.root.rotation.y=standing.yaw;physics.restore(standing.physics);previousHeroPosition.copy(standing.position);}
    syncStoryActors(save,id);syncJailers(save);sacredTree?.sync(save);tournamentBoard?.sync(save);
    // Query nearby collider footprints once per tuft instead of scanning the village.
    const grassSolids=new Map(),grassCell=12;
    for(const solid of physics.solids){
      const cos=Math.abs(Math.cos(solid.yaw||0)),sin=Math.abs(Math.sin(solid.yaw||0));
      const hx=(cos*solid.w+sin*solid.d)/2+.5,hz=(sin*solid.w+cos*solid.d)/2+.5;
      for(let x=Math.floor((solid.x-hx)/grassCell);x<=Math.floor((solid.x+hx)/grassCell);x++)for(let z=Math.floor((solid.z-hz)/grassCell);z<=Math.floor((solid.z+hz)/grassCell);z++){
        const key=x+','+z;if(!grassSolids.has(key))grassSolids.set(key,[]);grassSolids.get(key).push(solid);
      }
    }
    groundCover=createVillageGrass({id,limit:metrics().limit-1,heightAt,rand:seeded(VILLAGES.indexOf(v)*7919+4831),allowed:(x,z,pad)=>{
      if(clearCorridor(x,z,pad)||reservedLandscape(x,z,pad,grassSolids.get(Math.floor(x/grassCell)+','+Math.floor(z/grassCell))||[])||bridgeAt(x,z,pad)||obstacles.some(o=>Math.abs(x-o.x)<o.w+pad&&Math.abs(z-o.z)<o.d+pad))return false;
      const river=riverAt(current,z);
      return Math.abs(x-river.x)>river.width+.6+pad&&(current!=='water'||!isDeepWater(x,z));
    }});land.add(groundCover.root);
    syncSidequests(save);batchScenery();vision.shade(land);vision.update(hero.root.position,true,true);focusSun();contacts.update([hero,...citizens,...party.map(p=>p.char),...storyActors.actors()],contactFloor);
    scene.updateMatrixWorld(true);camera.far=340*metrics().scale;camera.fov=view==='first-person'?firstPersonFov:46;camera.updateProjectionMatrix();followCamera(1,true,false);atmosphere.update(camera);groundCover?.update(camera,visualQuality,time);
    loadedKey=mapKey(id,save);
  }
  function syncGuardianOrder(save){
    if(room||!boss||!guardianOrdered(save,current))return;
    // The guardian leaves its post; keep the village and its existing actors.
    // Rebuilding every house/character here stalls the next short conversation.
    boss.root.visible=false;boss=null;
    for(let i=interactives.length-1;i>=0;i--)if(interactives[i].kind==='boss')interactives.splice(i,1);
    loadedKey=mapKey(current,save);
  }
  function populateRoads(save){
    if(room)return;
    const sites=infiltration.populate(current,gates,REGIONS[current].zones,save,interactives.filter(i=>['save','clinic','shop','dock','gate','intro-guardian','boss','village-event'].includes(i.kind)));
    if(sites&&!land.getObjectByName('frontier-road-signs')){const signs=buildRoadScenery(sites,standingHeightAt,village(current).color);land.add(signs);vision.shade(signs);}
  }
  function resume(id,save,{preserveHero=true}={}){
    if(loadedKey!==mapKey(id,save))return false;
    pausedFrame=false;destination.visible=false;
    for(let i=roadGuards.length-1;i>=0;i--){const g=roadGuards[i];if(!save.story?.defeatedGuards.includes(g.entry.id))continue;
      g.dismiss();g.dispose();g.char.dispose();g.char.root.removeFromParent();disposeObject(g.disguise);g.disguise.removeFromParent();guardCharacters.delete(g.char);
      const citizen=citizens.indexOf(g.char);if(citizen>=0)citizens.splice(citizen,1);
      const entry=interactives.indexOf(g.entry);if(entry>=0)interactives.splice(entry,1);roadGuards.splice(i,1);
    }
    if(!preserveHero){
      for(const g of roadGuards)g.reset();guardSmoke.reset();
      ride=null;surface=room?null:platformFor(save.surface)?.platform?.id||null;
      const p=save.position,y=room?0:heroHeightAt(...p);hero.root.position.set(p[0],y,p[1]);physics.reset(y);physics.recover();previousHeroPosition.copy(hero.root.position);hero.root.rotation.y=orbitYaw+Math.PI;
      followCamera(1,true,false);
    }
    hero.setEquipment(equipmentState(save));hero.cloth.color.set(save.hero.coat);hero.hair.color.set(save.hero.hair);
    vision.update(hero.root.position,true,true);populateRoads(save);syncSidequests(save);syncMines(save);syncStoryActors(save,id);syncJailers(save);sacredTree?.sync(save);tournamentBoard?.sync(save);
    focusSun();contacts.update([hero,...citizens,...party.map(p=>p.char),...storyActors.actors()],contactFloor);return true;
  }
  function buildOutdoorTournament(c,save){
    const school=civicPlan.campuses.school,y=school.base+.1,root=new T.Group();root.name='school-outdoor-tournament';root.position.set(school.x,y,school.z);root.rotation.y=school.yaw;land.add(root);
    const host=createVillager(villagerAppearance('wood',{id:'arena-referee',kind:'envoy'}));host.root.name='arena-referee';root.add(host.root);citizens.push(host);
    for(const [i,id] of TOURNAMENT_VILLAGES.entries()){
      const char=createNinja({id:'arena-contestant-'+id,village:id,kind:'ninja',coat:village(id).color});char.root.name='arena-contestant-'+id;
      char.root.position.set(i%2?10:-10,0,2+Math.floor(i/2)*4);char.root.rotation.y=i%2?-Math.PI/2:Math.PI/2;root.add(char.root);citizens.push(char);
    }
    tournamentBoard=buildTournamentNoticeboard(c,root,[6,0,-6]);tournamentBoard.sync(save);
    for(const [kind,id,x,z,label] of [['arena-host','wood-arena-host',0,1.8,'Trọng tài · Đăng ký giải đấu'],['tournament-board','school-tournament-board',6,-4,'Bảng cặp đấu và kết quả']])interactives.push({kind,id,...civicPoint(school,x,z),y,label});
  }
  function loadRoom(save){
    atmosphere.hide();gates=[];terrain=null;dressingCount=0;ambient.intensity=room.ambient;ambient.color.set('#dedac5');ambient.groundColor.set('#514b41');sun.intensity=.6;fill.intensity=.5;scene.background=new T.Color(room.sky);scene.fog=new T.Fog(room.sky,35,95);orbitYaw=0;orbitPitch=.12;
    const built=buildInterior({land,box,cyl,mesh,M,physics,solidMesh,save},room);interactives.push(...built.fixtures);oreNodes=built.oreNodes;tournamentBoard=built.tournamentBoard;tournamentBoard?.sync(save);syncMines(save);
    if(room.kind==='treehouse'||room.kind==='council'&&current!=='wood'&&!islandOccupied(save,current)&&!(current==='dark'&&save.story?.villageEvents?.dark===8)){npc=createVillager(villagerAppearance(current,{kind:'chief'}));npc.root.name=current+'-chief';npc.root.position.set(room.kind==='treehouse'?2.7:0,0,room.kind==='treehouse'?-3.6:-12);land.add(npc.root);citizens.push(npc);}
    if(room.id==='wood-tournament'){
      const host=createVillager(villagerAppearance('wood',{id:'arena-referee',kind:'envoy'}));host.root.position.set(0,0,16);land.add(host.root);citizens.push(host);
    }
    hero.setEquipment(equipmentState(save));hero.cloth.color.set(save.hero.coat);hero.hair.color.set(save.hero.hair);const p=save.position;
    const valid=Array.isArray(p)&&!blocked(...p);hero.root.position.set(valid?p[0]:room.spawn[0],0,valid?p[1]:room.spawn[1]);hero.root.rotation.y=Math.PI;physics.reset(0);previousHeroPosition.copy(hero.root.position);destination.visible=false;
    guard={root:new T.Group()};syncStoryActors(save,current);batchScenery();vision.reset();vision.shade(land);vision.update(hero.root.position,true,true);focusSun();contacts.update([hero,...citizens,...storyActors.actors()],contactFloor);scene.updateMatrixWorld(true);camera.far=130;camera.fov=view==='first-person'?firstPersonFov:46;camera.updateProjectionMatrix();followCamera(1,true,false);
  }
  function syncMines(save,now=Date.now()){let changed=false;for(const [id,node] of oreNodes){const state=oreState(save,id,now),visible=state.hits<5,entry=interactives.find(i=>i.id===id);if(node.visible!==visible||entry.hits!==state.hits)changed=true;node.visible=visible;entry.depleted=!visible;entry.hits=state.hits;entry.label='Mỏ linh thạch · '+state.hits+'/5';}return changed;}
  function miningStrike(id){const entry=interactives.find(i=>i.id===id);if(!entry)return;miningTime=.4;hero.root.rotation.y=Math.atan2(entry.x-hero.root.position.x,entry.z-hero.root.position.z);pickaxe.visible=true;}
  const hiddenCombatActors=new Map();
  function opponentGuardian(battle){
    if(!battle||!localBeast)return null;
    const {kind,storyBeast,storyBoss,guardianVillage,village}=battle;
    return (storyBeast||storyBoss||kind==='boss')&&(guardianVillage||village)===localBeast.id?localBeast:null;
  }
  function supportingGuardians(battle){
    if(!battle?.field||battle.pursuit||battle.friendlyTrial||battle.kind==='lotus-duel')return [];
    const guardians=battle.coalition?storyActors.battleGuardians().map(model=>({model,hostile:false})):[];
    if(localBeast&&localBeast!==opponentGuardian(battle)&&(localBeast.post.visible||battle.guardianChain)){
      guardians.unshift({model:localBeast,hostile:!!battle.guardianChain||battle.kind==='village-guard'&&!battle.occupation&&localBeast.id!=='nameless'&&!localBeast.post.userData.pacified});
    }
    return guardians;
  }
  function combatActors(battle,trigger){
    if(battle.storyBeast&&opponentGuardian(battle))return [opponentGuardian(battle).post];
    if(battle.kind==='intro-trio')return battle.squad.map(profile=>introFighters.find(a=>a.element===profile.element)?.char.root);
    if(battle.guardId)return (battle.guardIds||[battle.guardId]).map(id=>roadGuards.find(g=>g.entry.id===id)?.char.root);
    if(battle.infiltrationId)return [infiltration.actor(battle.infiltrationId)];
    if(battle.questId)return [questActors.get(battle.questId)?.root];
    if(trigger?.kind==='boss')return [boss?.root];
    if((battle.kind==='boss'||battle.kind==='lotus-duel')&&trigger){
      return [citizens.find(c=>Math.hypot(c.root.position.x-trigger.x,c.root.position.z-trigger.z)<.6)?.root];
    }
    return [];
  }
  function setFieldCombat(actors=[],replaceCompanion=false){
    for(const [actor,visible] of hiddenCombatActors)actor.visible=visible;
    hiddenCombatActors.clear();
    const companion=replaceCompanion?storyActors.actors().find(actor=>actor.root.name==='ha-ly-companion')?.root:null;
    for(const actor of [...actors,companion].filter(Boolean)){hiddenCombatActors.set(actor,actor.visible);actor.visible=false;}
  }
  function guardOnRoad(id){return roadGuards.find(guard=>guard.entry.id===id);}
  function roadTargets(returningOnly=false){
    const targets=infiltration.roadTargets(returningOnly);
    for(const {entry,char,pursuit} of roadGuards){
      if(!pursuit||returningOnly&&!pursuit.returning||!entry.revealed||!char.root.visible||!vision.visible(entry.x,entry.z,entry.y))continue;
      const height=char.height||3;
      targets.push({id:entry.id,entry,pursuit,pos:[entry.x,entry.y+height*.55,entry.z],height,patience:pursuit.active?pursuit.left:null});
    }
    return targets;
  }
  function battlePursuit(battle){
    return battle.infiltrationId?infiltration.pursuit(battle.infiltrationId):guardOnRoad(battle.guardId)?.pursuit;
  }
  function disengage(battle,position,fighter){
    if(battle.infiltrationId)infiltration.disengage(battle.infiltrationId,position,fighter);
    else guardOnRoad(battle.guardId)?.returnHome(position,fighter);
  }
  function advanceGuards(dt,enabled=true,hostile=true){
    return roadGuards.filter(g=>g.update(dt,{hero:hero.root.position,
      enabled:enabled&&(hostile||g.entry.fieldPatrol)&&g.entry.guardRole!=='jailer',riding:!!ride,surface})).map(g=>g.entry.id);
  }
  function spawnEnemy(x,z,element=current==='nameless'?'wind':current,mode='survey'){const char=infiltration.spawn(x,z,element,mode);randomEnemy=infiltration.first;return char;}
  function clearEnemy(id){if(id)infiltration.remove(id);else infiltration.clearTransient();randomEnemy=infiltration.first;infiltratorCaught=null;}
  function faceMovement(dx,dz,dt){
    if(Math.hypot(dx,dz)<.001)return;
    const delta=Math.atan2(dx,dz)-hero.root.rotation.y;
    hero.root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-18*dt));
  }
  function trackCombatTarget(target,dt){
    const heroPosition=hero.root.position,dx=target[0]-heroPosition.x,dz=target[2]-heroPosition.z,distance=Math.hypot(dx,dz);
    if(distance<1.5||distance>30)return;
    const yaw=Math.atan2(-dx,-dz),angle=Math.atan2(Math.sin(yaw-orbitYaw),Math.cos(yaw-orbitYaw));
    if(view==='third-person'){faceMovement(dx,dz,dt);return;}
    orbitYaw+=T.MathUtils.clamp(angle*(1-Math.exp(-dt*5)),-2.4*dt,2.4*dt);
    const pitch=T.MathUtils.clamp(Math.atan2(cameraHeight.value+2.35-target[1],distance),-.4,.6);
    orbitPitch=T.MathUtils.damp(orbitPitch,pitch,4,dt);
    hero.root.rotation.y=orbitYaw+Math.PI;
  }
  function followCamera(dt,snap=false,menu=false){
    if(boarding){
      const h=boarding.harbor,p=hero.root.position,sign=boarding.incoming?-1:1,frame=Math.max(1,1.35/camera.aspect),aim=p.clone().add(new T.Vector3(h.dx*sign*1.5,1.5,h.dz*sign*1.5));
      const desired=p.clone().add(new T.Vector3(h.dz*9-h.dx*sign*8,6.5,-h.dx*9-h.dz*sign*8).multiplyScalar(frame));
      camera.position.lerp(desired,snap?1:1-Math.exp(-dt*6));camera.lookAt(aim);hero.root.visible=true;return;
    }
    const p=hero.root.position,planned=ride?.route.carved?ride.cameraY??p.y:p.y,eyeY=cameraHeight.update(planned,dt,snap),head=new T.Vector3(p.x,eyeY+2.35,p.z);
    if(menu){hero.root.visible=true;const target=head.clone().add(new T.Vector3(-4,0,0));camera.position.lerp(target.clone().add(new T.Vector3(12,12,17)),snap?1:1-Math.exp(-dt*5));camera.lookAt(target);return;}
    if(view==='first-person'){
      camera.position.set(p.x,Math.max(head.y,p.y+1.3),p.z);
      camera.rotation.set(-orbitPitch,orbitYaw,0,'YXZ');
      hero.root.visible=false;
      return;
    }
    // Follow short collision slides without passing every lateral correction to the lens.
    cameraAnchor.x=snap?p.x:T.MathUtils.damp(cameraAnchor.x,p.x,16,dt);
    cameraAnchor.y=snap?p.z:T.MathUtils.damp(cameraAnchor.y,p.z,16,dt);
    const pivot=new T.Vector3(cameraAnchor.x,eyeY+.95,cameraAnchor.y);
    const boom=new T.Vector3(Math.sin(orbitYaw),1,Math.cos(orbitYaw));
    let distance=orbitDistance;
    // Enclosed spaces need a shorter boom. Outdoor scenery yields visually to the hero instead.
    if(!spellArena&&(room||surface==='earth-cave')){
      const probe=new T.Vector3();
      for(let d=.65;d<=orbitDistance;d+=.4){
        probe.copy(pivot).addScaledVector(boom,d);
        const solid=surface==='earth-cave'?platformBlocked(surface,probe.x,probe.z):
          boundaryBlocked(probe.x,probe.z)&&probe.y<heightAt(probe.x,probe.z)+8||
          probe.y<groundHeight(probe.x,probe.z)+.22||physics.overlaps(probe.x,probe.z,probe.y-.18,.36,.18);
        if(solid){distance=Math.max(1,d-.4);break;}
      }
    }
    boomLength=snap||distance<boomLength?distance:T.MathUtils.damp(boomLength,distance,7,dt);
    camera.position.copy(pivot).addScaledVector(boom,boomLength);
    camera.rotation.set(-Math.PI/4,orbitYaw,0,'YXZ');hero.root.visible=true;
  }
  function setCameraView(mode){
    if(mode===view)return;
    view=mode;
    if(storyCamera.active||boarding)return;
    camera.fov=view==='first-person'?firstPersonFov:46;
    camera.updateProjectionMatrix();followCamera(0,true);camera.updateMatrixWorld();
  }
  function zoom(delta){
    if(view==='third-person'){orbitDistance=T.MathUtils.clamp(orbitDistance+delta*.012,10,24);return;}
    firstPersonFov=T.MathUtils.clamp(firstPersonFov+delta*.025,56,82);
    camera.fov=firstPersonFov;camera.updateProjectionMatrix();
  }
  function update(dt,moving,menu=false,paused=false,sprinting=false,combat=null,heroPose=combat){if(!paused&&!menu)lootDisplay.update(dt);treatment.update(dt);
    if(storyCamera.active){
      vision.update(hero.root.position,false);time+=dt;
      iceCapture?.update(dt);
      storyPerformance.update(dt,time);
      storyActors.updateFireCare(dt,time);
      storyCamera.update(dt);
      atmosphere.update(camera);
      groundCover?.update(camera,visualQuality,time);
      for(const culler of staticInstanceCullers)culler.update(camera);
      return;
    }
    if(paused&&!menu&&pausedFrame&&!boarding)return;
    pausedFrame=paused&&!menu;time+=dt;if(menu)hero.root.rotation.y=.6;if(!combatFlight&&!ride&&!boarding&&!menu&&!paused)physics.step(dt);
    if(!room&&current==='wood'&&!ride&&!surface){const r=routes[0],p=hero.root.position;if(r&&p.y>=r.toY-.12&&!platformBlocked('heart-tree',p.x,p.z)){surface='heart-tree';physics.reset(r.toY);}}
    vision.update(hero.root.position,!menu&&!boarding,false,view==='third-person'&&!room&&surface!=='earth-cave');
    const velocity={x:dt>0?(hero.root.position.x-previousHeroPosition.x)/dt:0,z:dt>0?(hero.root.position.z-previousHeroPosition.z)/dt:0};previousHeroPosition.copy(hero.root.position);
    const airborne=boarding?boarding.state().walking:ride?.mode==='jump'||!physics.state().grounded;hero.setAirborne(airborne,physics.state().verticalSpeed);hero.update(time,moving||boarding?.state().walking||(ride?.route.kind==='stairs'||ride?.route.automatic&&ride.mode==='stepping')&&ride.walking,velocity,dt,sprinting&&!paused&&!ride&&physics.state().grounded,heroPose);characterBudget.begin();patrols?.update(dt,paused||menu,hero.root.position);const residentMotion=residentRoutes?.update(dt,paused||menu,hero.root.position);citizens.forEach(c=>{const slot=characterBudget.prepare(c,hero.root.position,dt);if(slot.tick&&!guardCharacters.has(c)){const patrol=patrols?.guards.find(g=>g.char===c);c.update(time,patrol?.moving||residentMotion?.get(c)||false,patrol?.velocity||null,slot.dt,hero.root.position);}});for(const g of roadGuards){const slot=characterBudget.slot(g.char);if(slot){slot.group.visible=slot.group.visible&&vision.visible(g.entry.x,g.entry.z,g.entry.y);g.char.root.userData.renderBudgetVisible=slot.group.visible;}g.animate(time,paused?0:slot?.dt||dt,!!slot?.tick);}guardSmoke.update(paused?0:dt);infiltratorCaught=infiltration.update(dt,time,paused||menu||!!ride||!!surface||!!combat);randomEnemy=infiltration.first;
    if(!combat)vision.revealActors(infiltration.characters().filter(({root})=>root.visible).map(({root})=>root.position));
    if(introFighters.length&&!combat){for(const {char} of introFighters){const p=char.root.position;char.root.visible=vision.visible(p.x,p.z,p.y);}if(!paused&&!menu)skirmishTime+=dt;updateIntroSkirmish(introFighters,skirmishTime,heightAt);}
    if(ride?.rock){if(['hang','mantle'].includes(ride.mode))hero.climbPose(time);else if(ride.mode==='jump')hero.airPose(1-ride.jumpTime*2);}
    else if(ride&&['ladder','climb'].includes(ride.route.kind)&&!hero.root.userData.carryingCompanion&&(!ride.route.automatic||ride.mode==='climbing'))hero.climbPose(ride.route.climbPath?ride.climbTime||0:time);else if(!physics.state().grounded&&!heroPose?.swordMotion)hero.airPose(physics.state().verticalSpeed);
    if(miningTime>0){miningTime=Math.max(0,miningTime-(paused?0:dt));hero.arms[1].pivot.rotation.x=-1.2-Math.sin((.4-miningTime)/.4*Math.PI)*1.2;pickaxe.visible=miningTime>0;}
    storyActors.update(dt,time,paused,!!ride||!!boarding,characterBudget,{harbor:boarding?.state(),airborne,verticalSpeed:physics.state().verticalSpeed,sprinting:sprinting&&!ride&&physics.state().grounded,surface,airHeight:airborne?Math.max(0,hero.root.position.y-physics.floorAt(hero.root.position.x,hero.root.position.z,hero.root.position.y+.03)):0});
    storm.update(dt,!room&&current==='lightning'&&!menu,hero.root.position);
    for(const {char,offset} of party){const target=new T.Vector3(hero.root.position.x+offset[0],0,hero.root.position.z+offset[1]),p=char.root.position,walking=Math.hypot(p.x-target.x,p.z-target.z)>.2;p.x+=(target.x-p.x)*(1-Math.exp(-dt*3));p.z+=(target.z-p.z)*(1-Math.exp(-dt*3));p.y=heightAt(p.x,p.z);if(walking)char.root.rotation.y=Math.atan2(target.x-p.x,target.z-p.z);char.update(time,walking,null,dt);}
    for(const a of animated){if(a.kind==='float'){a.mesh.rotation.y=time*.55;a.mesh.position.y=a.base+Math.sin(time*1.6)*.2;}if(a.kind==='balloon'){a.mesh.position.y=a.base+Math.sin(time*1.3+a.base)*.25;a.mesh.rotation.z=Math.sin(time*.7)*.035;}if(a.kind==='windmill')a.mesh.rotation.z=time*.45;if(a.kind==='halo')a.mesh.rotation.y+=dt*.24;if(a.kind==='boss'&&!a.guardian.borrowed){a.mesh.position.y=a.base+Math.sin(time*1.1)*.09;a.mesh.rotation.y=Math.sin(time*.35)*.08;}if(a.kind==='pulse')a.mesh.scale.setScalar(1+Math.sin(time*2)*.08);if(a.kind==='flag')a.mesh.rotation.y=Math.sin(time*2.4)*.15;if(a.kind==='ripple')a.mesh.material.opacity=.76+Math.sin(time)*.04;if(a.kind==='waterfall')a.mesh.material.uniforms.uTime.value=time;}
    for(const h of harbors.values()){h.skipper.update(time,false,null,dt);h.sail.rotation.y=Math.sin(time*1.6)*.025;}
    if(localBeast?.post&&!localBeast.borrowed&&boss){const p=boss.root.position;localBeast.root.visible=menu||vision.visible(p.x,p.z,p.y);}
    for(const actor of hiddenCombatActors.keys())actor.visible=false;
    focusSun();contacts.update([hero,...citizens,...party.map(p=>p.char),...storyActors.actors(),...infiltration.characters()],contactFloor);
    if(!paused||menu||boarding)followCamera(dt,false,menu);atmosphere.update(camera);groundCover?.update(camera,visualQuality,time);for(const culler of staticInstanceCullers)culler.update(camera);destination.rotation.z=time;
    const target=hero.root.position.clone().add(new T.Vector3(0,2,0));
    if(foliage){const sight=new T.Line3(camera.position,target),nearest=new T.Vector3(),hiddenMatrix=new T.Matrix4().makeScale(0,0,0);let changed=false;foliage.items.forEach((item,index)=>{sight.closestPointToPoint(item.center,true,nearest);const hidden=nearest.distanceTo(item.center)<item.radius+1;if(hidden!==item.hidden){foliage.mesh.setMatrixAt(index,hidden?hiddenMatrix:item.matrix);item.hidden=hidden;changed=true;}});if(changed)foliage.mesh.instanceMatrix.needsUpdate=true;}
  }
  function project(x,z,y=3){camera.updateMatrixWorld();const p=new T.Vector3(x,heightAt(x,z)+y,z).project(camera);return {left:(p.x+1)*innerWidth/2,top:(1-p.y)*innerHeight/2,visible:p.z<1&&Math.abs(p.x)<1.1&&Math.abs(p.y)<1.1};}
  const pointerCaster=new T.Raycaster(),pointerNdc=new T.Vector2(),probePoint=new T.Vector3();
  const actorBase=new T.Vector3(),actorHead=new T.Vector3(),rayContact=new T.Vector3();
  function pointerRay(clientX,clientY,canvas){
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height||clientX<rect.left||clientX>rect.right||clientY<rect.top||clientY>rect.bottom)return null;
    camera.updateMatrixWorld();pointerNdc.set((clientX-rect.left)/rect.width*2-1,1-(clientY-rect.top)/rect.height*2);
    pointerCaster.setFromCamera(pointerNdc,camera);return pointerCaster.ray;
  }
  function findPointerActor(ray,actors){
    let hit=null,distance=Infinity;
    for(const actor of actors){
      const height=actor.height||3,radius=Math.max(.48,Math.min(2.2,height*.24));
      actorBase.fromArray(actor.pos);actorHead.copy(actorBase);
      actorBase.y-=height*.36;actorHead.y+=height*.25;
      if(ray.distanceSqToSegment(actorBase,actorHead,rayContact)>radius*radius)continue;
      const along=rayContact.sub(ray.origin).dot(ray.direction);
      if(along>0&&along<distance){hit=actor;distance=along;}
    }
    return {actor:hit,distance};
  }
  function pointerActor(x,y,canvas,actors){
    const ray=pointerRay(x,y,canvas);
    return ray?findPointerActor(ray,actors).actor:null;
  }
  function pointerPoint(clientX,clientY,canvas,{walk=false,targets=[]}={}){
    const ray=pointerRay(clientX,clientY,canvas);if(!ray)return null;
    const {actor,distance:targetDistance}=findPointerActor(ray,targets),target=actor?.pos;
    const ground=(x,z)=>spellArena?spellArena.ground:room?0:surface&&!platformBlocked(surface,x,z)?platformFor(surface).toY:standingHeightAt(x,z);
    let lo=0;
    for(let t=1;t<=100;t+=1.5){
      if(target&&t>targetDistance)return [...target];
      const p=ray.at(t,probePoint);
      if(p.y<=ground(p.x,p.z)){
        let hi=t;
        for(let j=0;j<6;j++){const mid=(lo+hi)/2,q=ray.at(mid,probePoint);if(q.y>ground(q.x,q.z))lo=mid;else hi=mid;}
        const q=ray.at(hi,probePoint);return [q.x,ground(q.x,q.z)+.08,q.z];
      }
      lo=t;
    }
    return walk?null:target?[...target]:ray.at(72,probePoint).toArray();
  }
  function pick(x,y,canvas){const p=pointerPoint(x,y,canvas,{walk:true});return p?[p[0],p[2]]:null;}
  return {scene,camera,hero,vision,villageMapPhoto,setSpellArena,renderSpellArena,get spellArena(){return spellArena;},showLoot:lootDisplay.show,get cameraView(){return view;},setCameraView,faceMovement,trackCombatTarget,combatActors,opponentMonster:id=>infiltration.monster(id),opponentGuardian,supportingGuardians,setFieldCombat,combatFloor:(x,z,feet)=>physics.floorAt(x,z,feet+.5),traceSolid:physics.traceSolid,fieldRoute,sideRoute,storyCamera,playDialogueBeat,playDialogueLine,patrolState:()=>patrols?.state()||[],residentRouteState:()=>residentRoutes?.state()||[],stageDialogue,endDialogue,startTreatment:seconds=>treatment.start(seconds),stopTreatment:()=>treatment.clear(),beginBoarding,beginHarborArrival,advanceBoarding,harborPassageState:()=>boarding?.state()||null,harborsState:()=>[...harbors.values()].map(h=>({id:h.id,waterY:h.waterY,deckY:h.deckY,edge:h.edge,length:h.length,boat:h.boat.getWorldPosition(new T.Vector3()).toArray(),skipper:h.skipper.root.getWorldPosition(new T.Vector3()).toArray(),skipperReady:h.skipper.modelReady,waterBounds:new T.Box3().setFromObject(h.water).getSize(new T.Vector3()).toArray()})),charactersReady:()=>Promise.all([hero,...citizens,...party.map(p=>p.char),...storyActors.actors(),...[...harbors.values()].map(h=>h.skipper)].map(c=>c.ready)).then(values=>values.every(value=>value!==false)),characterBudgetState:characterBudget.state,skirmishState:()=>introFighters.map(({char,element,action,target})=>({element,action,target,position:char.root.position.toArray(),arms:char.arms.map(a=>a.pivot.rotation.x)})),syncMines,miningStrike,get clinics(){return clinicPlans;},get civic(){return civicPlan;},get military(){return room?null:civicPlan?.military||null;},get interior(){return room;},syncVillageEvents:save=>{populateRoads(save);syncGuardianOrder(save);syncStoryActors(save,current);const seal=land.getObjectByName('crescent-center-seal');if(seal)seal.visible=islandCenterLocked(save,current);syncJailers(save);sacredTree?.sync(save);tournamentBoard?.sync(save);},sacredTreeState:()=>sacredTree?.state()||null,storyState:storyActors.state,senseSeal:storyActors.senseSeal,obstacles,interactives,syncSidequests,setQuality,presentationState:()=>({dressingClusters:dressingCount,contactShadows:contacts.mesh.count,quality:visualQuality,lighting:{ambient:ambient.intensity,sun:sun.intensity,fill:fill.intensity,shadowExtent:sun.shadow.camera.right,shadowMap:sun.shadow.mapSize.x}}),guardsState:()=>roadGuards.map(g=>g.state()),guardSmokeState:guardSmoke.state,advanceGuards,caughtGuard:()=>roadGuards.find(g=>g.caught())?.entry||null,dismissGuard(id){roadGuards.find(g=>g.entry.id===id)?.dismiss();},sabotageState:()=>null,infiltrationState:infiltration.state,caughtInfiltrator:()=>infiltratorCaught,residentsState:()=>residents.map(({person,char})=>({id:person.id,name:person.name,landmark:person.landmark,activity:person.activity,expression:char.root.userData.expression,platform:person.platform||null,position:char.root.position.toArray(),armPose:char.arms.map(a=>a.rotation.x),headPose:char.head.rotation.toArray().slice(0,3),bodyLean:char.body.rotation.x})),blocked,physicsState:physics.state,get solids(){return physics.solids;},moveHero:(dx,dz)=>physics.move(dx,dz),jump:jumpHero,tryGrabLedge,releaseCliff,recoverHero,heightAt,heroHeightAt,canHeroMove,navigationBlocked,startTraversal,advanceTraversal,unlockAudio(){storm.unlock();guardSmoke.unlock();},get surface(){return surface;},get riding(){return !!ride;},get routes(){return routes;},get metrics(){return metrics();},weatherState:storm.state,traversalState:()=>ride?{id:ride.route.id,kind:ride.route.kind,automatic:!!ride.route.automatic,progress:ride.progress,side:ride.side,mode:ride.mode,ledge:ride.index}:null,safeSave:()=>{if(storySavePoint)return storySavePoint;if(boarding)return {position:[boarding.shore.x,boarding.shore.z],surface:null,elevation:boarding.shore.y};if(ride?.rock){const p=ride.route.ledges[ride.index];return {position:[p.x,p.z],surface:null,elevation:p.y};}if(ride)return {position:[...(ride.side?ride.route.to:ride.route.from)],surface:ride.side?ride.route.platform?.id||null:null,elevation:ride.side?ride.route.toY:ride.route.fromY};const p=physics.safePosition();return {position:[p.x,p.z],surface,elevation:p.y};},load,resume,update,blinkHero,moveCombatFlight,endCombatFlight,project,pick,pointerPoint,pointerActor,roadTargets,battlePursuit,disengage,spawnEnemy,clearEnemy,orbit(dx,dy){orbitYaw=Math.atan2(Math.sin(orbitYaw-dx*.005),Math.cos(orbitYaw-dx*.005));if(view==='first-person'){orbitPitch=Math.max(-.95,Math.min(1.1,orbitPitch+dy*.003));hero.root.rotation.y=orbitYaw+Math.PI;}},faceView(){hero.root.rotation.y=orbitYaw+Math.PI;},followHeading(yaw,dt){const target=yaw-Math.PI,delta=Math.atan2(Math.sin(target-orbitYaw),Math.cos(target-orbitYaw));orbitYaw+=delta*(1-Math.exp(-dt*8));},zoom,movementAxes(){return {forward:[-Math.sin(orbitYaw),-Math.cos(orbitYaw)],right:[Math.cos(orbitYaw),-Math.sin(orbitYaw)]};},cameraState:()=>({view,anchorHeight:cameraHeight.value,heroVisible:hero.root.visible,yaw:orbitYaw,heroYaw:hero.root.rotation.y,pitch:view==='third-person'?Math.PI/4:orbitPitch,distance:Math.hypot(camera.position.x-hero.root.position.x,camera.position.z-hero.root.position.z),position:camera.position.toArray(),height:camera.position.y-hero.root.position.y}),get guard(){return guard;},get boss(){return boss;},get gates(){return gates;},get bridges(){return bridges;},get randomEnemy(){return randomEnemy;},destination,resize(){pausedFrame=false;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();hero.setInkViewport(innerWidth,innerHeight);for(const char of citizens)char.setInkViewport?.(innerWidth,innerHeight);for(const h of harbors.values())h.skipper.setInkViewport(innerWidth,innerHeight);}};
}
