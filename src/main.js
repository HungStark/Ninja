import {createDisplacementMotion} from './displacement-motion.js';
import {createUltimateScene,meteorStart} from './ultimate-scene.js';
import {createSealEffects} from './seal-effects.js';
import {decorateTitleSettings} from './journey-title.js';
import {tr as roadText} from './road-stages.js';
import {createCombatRing} from './combat-ring.js';
import {createCombatTracking} from './combat-tracking.js';
import {PLAYER_Z,COMBAT_RING,ARENA_RANGE} from './road-layout.js';
import {createRoadMonsterCombat} from './road-monster-combat.js';
import {createReworkedSpells} from './reworked-spells.js';
import {createWindWardVisual} from './wind-ward-visual.js';
import {bladeTouches,createSwordCombo,SWORD_REACH,SWORD_SWINGS,swordStep} from './sword-combo.js';
import {sampleSwordPose} from './sword-visual.js';
import {createSwordTrails} from './sword-trails.js';
import {airSwordFrame} from './air-sword.js';
import {ROAD_MONSTERS} from './road-monsters.js';
import {createNinjaTelegraphs} from './ninja-telegraphs.js';
import {COMBAT_PREDICTION_LAYER} from './combat-warning-vfx.js';
import {readCombatControls,setCombatView,arrowAxes,combatDirection} from './combat-controls.js';
import {impactArea,impactWave} from './combat-targets.js';
import {setupCheckpointSettings} from './checkpoint-settings.js';
import {storyBossProfile} from './island-occupation.js';
import {createCampaignAlly} from './campaign-ally.js';
import {companionPresent} from './campaign-plot.js';
import {setupLanguageSelector} from './language.js';
import {ENEMY_MOVE_SPEED,PROJECTILE_SPEED_MULTIPLIER,ROAD_PLAYER_STRAFE_SPEED,ENEMY_STRAFE_SPEED} from './game-pace.js';
import {createGuardianArena} from './guardian-arena.js';
import {PRACTICE_CHARACTER_SCALE,actorHitRadius} from './combat-size.js';
import {captureVolleyAim,refreshVolleyLaunchTarget} from './fire-volley-targeting.js';
import {selectShurikenTarget,steerShuriken} from './shuriken-targeting.js';
import {spellAimShape} from './spell-aim-shape.js';
import {spellDescription} from './spell-descriptions.js';
import {setupDesktopBattleLayout} from './desktop-battle-layout.js';
import {createPracticeOpponentPicker,practiceOpponentEncounter} from './practice-opponent.js';
import {createPracticeOverhead,PRACTICE_MOVE_SPEED} from './practice-overhead.js';
import {createPracticeHandInset} from './practice-hand-inset.js';
import {createCharacterDamageFeedback} from './character-damage-feedback.js';
import {createDamageNumbers} from './damage-numbers.js';
import {createBattleIntro} from './battle-intro.js';
import {empowerDarkGuardian} from './guardian-arts.js';
import {PRACTICE_BOT_HP} from './enemy-balance.js';
import {gameAudio} from './game-audio.js';
import {setupAudioSettings} from './audio-settings.js';
import {createNamelessGuardianAlly} from './nameless-guardian-ally.js';
import {createEncounterSquad} from './encounter-squad.js';
import {createNinjaMelee,NINJA_MELEE_SPACING} from './ninja-melee.js';
import {createGuardianPhases,guardianDisplacement} from './guardian-phases.js';
import {createEnemyMovement,turnToward} from './enemy-movement.js';
import {createDashBoost,DASH_DISTANCE,DASH_DURATION,DASH_MANA_COST} from './dash-boost.js';
import {createDashAura} from './dash-aura.js';
import {damageMultiplierFor} from './equipment.js';
import * as T from "three";
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadRoadVillage} from './road-village.js';
import domainModelBytes from '../assets/spell-domain-models.glb';
import spellModelBytes from '../assets/spell-models.glb';
import orbitDragonBytes from '../assets/ember-orbit-dragon.glb';
import windWardBytes from '../assets/wind-ward.glb';
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { createWorld } from "./scene.js";
import { createHands } from "./hands.js";
import { FireEffects } from "./effects.js";
import { sealNames as names } from "./poses.js";
import { createOpponent, createPlayerAvatar } from "./opponent.js";
import { CameraImpacts } from './camera-impact.js';
import { DarkDomain } from './dark-domain.js';
import { WindArts } from './wind-arts.js';
import { LightArts } from './light-arts.js';
import { EarthArts } from './earth-arts.js';
import { NatureArts } from './nature-arts.js';
import {iceSpellStats} from './ice-spell-stats.js';
import {configureOpponent,createOpponentRules,opponentStage,opponentDamageMultiplier,opponentBaseDamageMultiplier,scaleEnemySpell} from './opponent-balance.js';
import { crossWalls } from './combat.js';
import { sweepTsunami } from './tsunami.js';
import {isEarthDepartureTrial} from './earth-departure-trial.js';
import {sweepSnowball} from './snowball-sweep.js';
import {resolveWaveClashes} from './spell-clashes.js';
import { WaterBubbles } from './water-bubbles.js';
import { createAdventure } from './adventure.js';
import {readJourney,findPath} from './adventure-data.js';
import {createFieldPath} from './field-pursuit.js';
import { physicalKey, textInputTarget } from './game-input.js';
import { projectileMotionStep, flightTimeAt, FLIGHT_PROFILE } from './projectile-motion.js';
import { aimMagneticShots } from './elemental-combat.js';
import { setupScrollOpening } from './scroll-ui.js';
import { readLearnedSpells } from './spell-learning.js';
import {createEnemyNameplates,createParasiteMeter} from './enemy-nameplates.js';
import {setupAndroidControls,androidInterface} from './android-controls.js';
import {transfer as guardianTransfer} from './guardian-elements-vfx.js';
import {raisePillar} from './guardian-terrain.js';
import {meteorFire} from './guardian-reactions.js';
import {counters,counterCast} from './guardian-challenge.js';
import {spellImage} from './spell-art.js';
import {carriedSpellMarkup,updateSpellAvailability,renderEnemySeals} from './battle-scroll.js';
import {insideDomain,duelAxis,createFieldSpellZones,insideSpellZone,projectIntoSpellZone,isDomainSpell,FIELD_ZONE_RADIUS} from './field-spell-zones.js';
import {createAdventureCombatHud} from './adventure-combat-hud.js';
import {battleOpportunities,introductoryCooldowns,BALANCE_VERSION} from './battle-coaching.js';
import {createBattleMetrics} from './battle-metrics.js';
import {createContactShadows} from './adventure-presentation.js';
async function main() {
  let potionButton=null;
  const $ = id => document.getElementById(id), { keys, spells, elements, defaultLoadout, validateLoadout, GameRules, Fighter, intersectFireWall, intersectsWave, meteorTarget, projectileTimeStep } = globalThis.SealGameCore;
  let rules = new GameRules(), player = new Fighter(), enemy = new Fighter(PRACTICE_BOT_HP), aiRules = new GameRules();
  const testMode = new URLSearchParams(location.search).get("test") === "1";
  let initialVillage='nameless';try{initialVillage=readJourney(localStorage)?.village||initialVillage;}catch{}
  const initialParams=new URLSearchParams(location.search),initialDuel=initialParams.get('mode')==='duel'||testMode&&initialParams.get('adventure')!=='1';
  // Start music I/O/decode alongside models and UI; retain errors until loading can report them.
  const startupMusicReady=initialDuel?Promise.resolve(null):gameAudio.preloadMusic(initialVillage).then(()=>null,error=>({error}));
  let testAIDisabled=false;
  let adventure=null, adventureVictory=false,touchControls=null;
  const adminExitButtons=[];
  const battleMetrics=createBattleMetrics();let opportunities=[],lastPlayerSpell=null;
  function saveBattleStatistics(outcome){if(adventure?.adminEnabled)return battleMetrics.finish(outcome);try{return battleMetrics.finish(outcome,localStorage);}catch{return battleMetrics.finish(outcome);}}
  window.addEventListener('pagehide',()=>saveBattleStatistics('left'));
  const updateParasiteMeter=createParasiteMeter($('enemyHP').parentElement);
  const enemyNameplates=createEnemyNameplates($('hud'),document.querySelector('.enemy-status'));
  const canvas = $("world");
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.autoClear = false;
  renderer.info.autoReset = false;
  const world=createWorld();
  const modelLoader=new GLTFLoader();
  const [hands,domainAsset,spellAsset,orbitDragonAsset,windWardAsset,roadVillage]=await Promise.all([
    createHands(),modelLoader.parseAsync(domainModelBytes.buffer,''),modelLoader.parseAsync(spellModelBytes.buffer,''),
    modelLoader.parseAsync(orbitDragonBytes.buffer,''),modelLoader.parseAsync(windWardBytes.buffer,''),loadRoadVillage(modelLoader),
  ]);
  const domainModels=new Map(domainAsset.scene.children.map(model=>[model.name,model]));
  const spellModels=new Map([...spellAsset.scene.children,...orbitDragonAsset.scene.children,...windWardAsset.scene.children]
    .map(model=>[model.name,model]));
  const practiceHandInset=createPracticeHandInset(renderer,hands);
  const scene = new T.Group();
  const drawGuardianArena=createGuardianArena(scene,world.environment);
  scene.name='combat-actors-and-effects';world.scene.add(scene);
  const opponent = await createOpponent(scene, world.opponentSpawn);
  const battleShadows=createContactShadows(scene,64,{round:true});battleShadows.mesh.visible=false;
  const practiceOverhead=createPracticeOverhead(scene,{actorScale:PRACTICE_CHARACTER_SCALE,environment:world.environment});
  const combatRing=createCombatRing();scene.add(combatRing);
  const combatOptions=readCombatControls();
  const combatView=$('combatView');
  combatView.value=combatOptions.view;
  combatView.onchange=()=>{
    setCombatView(combatOptions,combatView.value);
    if(started&&!fieldBattle()){
      camera3d.position.fromArray(playerPos());
      camera3d.rotation.set(camera.pitch,camera.yaw,0,'YXZ');
      syncCombatView();
    }
  };
  let practiceOpponentConfirmed=false,practiceEncounter=null;
  let mobileTargetId='primary';
  const practiceOpponentPicker=createPracticeOpponentPicker({spells,elements,defaultLoadout,getLearnedSpells:()=>learnedSpells,renderSpell:(s,i,ids)=>spellMarkup(s,i,true,ids,true),onConfirm:event=>{practiceOpponentConfirmed=true;start(event);},onBack:()=>{practiceOpponentConfirmed=false;$('startButton').focus();}});
  const fieldBattle=()=>!!adventure?.fieldBattle;
  const exploring=()=>adventure?.phase==='explore'&&!fieldBattle();
  let roamMap=null;
  const roamingCast=()=>exploring()&&roamMap!==null;
  const fieldActions=()=>fieldBattle()||roamingCast();
  const playerActions=()=>started||roamingCast();
  const roadBattle=()=>!!adventure?.encounter?.road;
  function fieldHaste(owner,p){
    return fields.some(f=>f.owner===owner&&f.life>0&&f.haste&&Math.hypot(p[0]-f.p[0],p[2]-f.p[2])<=f.radius)?1.2:1;
  }
  function enemyRunSpeed(fighter,base){
    const boost=fieldHaste('enemy',enemyPos());
    if(roadBattle())return revisedArts.speed(fighter,battleOpponent.moveSpeed*boost);
    return revisedArts.speed(fighter,(fieldBattle()?base:ENEMY_STRAFE_SPEED)*boost);
  }
  const strafeSpeed=()=>(roadBattle()?ROAD_PLAYER_STRAFE_SPEED:PRACTICE_MOVE_SPEED)*fieldHaste('player',playerPos());
  const battleSpawn=()=>roadBattle()?adventure.road.view.spawn:world.opponentSpawn;
  const ringCombat=()=>!fieldActions()&&!adventure?.activeView;
  const overheadPractice=()=>false;
  const freeCombatMovement=()=>!adventure?.activeView;
  let fieldKeyboardTarget=false;
  const mobileTactical=()=>androidInterface()&&(!adventure||['duel','combat'].includes(adventure.phase));
  const practiceDash=createDashBoost(),fieldDash=createDashBoost(),dashAura=createDashAura(scene);
  let dashBoost=practiceDash,fieldDashDirection=[0,0],fieldSpawn=null,fieldMana=null,fieldCooldowns={},fieldGlobalCooldown=0,fieldWeaponCooldown=0,fieldHud=null,fieldHudClock=0,fieldLoadoutSnapshot=null;
  const playerAvatar = await createPlayerAvatar(scene);
  const damageFeedback=createCharacterDamageFeedback();
  const damageNumbers=createDamageNumbers(scene,{enabled:()=>started&&!paused&&!won&&!adventure?.activeView});
  playerAvatar.group.visible = false;
  const windAim = new T.Group(); scene.add(windAim); windAim.visible = false;
  const aimMaterial = new T.MeshBasicMaterial({color:'#b8f6df',transparent:true,opacity:.75,depthWrite:false});
  const aimRing = new T.Mesh(new T.TorusGeometry(.72,.018,5,48),aimMaterial); aimRing.rotation.x=-Math.PI/2; windAim.add(aimRing);
  const aimArrow = new T.Mesh(new T.ConeGeometry(.16,.48,3),aimMaterial); aimArrow.rotation.x=Math.PI/2; aimArrow.position.z=1.12; windAim.add(aimArrow);
  // Render the player's cel-lit hand surfaces after world tonemapping. Their
  // local lights reveal volume; spell auras still use the bloom pass below.
  hands.root.traverse(o => { if (o.isMesh) o.layers.set(1); });
  const baseFov = 68;
  const camera3d = new T.PerspectiveCamera(baseFov, innerWidth / innerHeight, 0.05, 220), handCamera = new T.PerspectiveCamera(baseFov, innerWidth / innerHeight, 0.02, 10);
  camera3d.rotation.order = "YXZ";
  let enemyCastPoint=null;const ninjaWarnings=createNinjaTelegraphs(scene,{showGuides:false});
  const sealEffects=createSealEffects(scene);
  const effects = new FireEffects(scene,spellModels), shots = [], particles = [], salvos = [], walls = [], fields = [];
  const cameraImpacts = new CameraImpacts();
  let cameraReaction = cameraImpacts.sample();
  const reactionPosition = new T.Vector3(), reactionRotation = new T.Quaternion(), reactionEuler = new T.Euler();
  const renderTarget = new T.WebGLRenderTarget(innerWidth, innerHeight, { type: T.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, renderTarget);
  const worldRenderPass=new RenderPass(world.scene,camera3d);
  composer.addPass(worldRenderPass);
  const handsPass = new RenderPass(hands.scene, handCamera);
  handsPass.clear = false;
  handsPass.clearDepth = true;
  composer.addPass(handsPass);
  const bloom = new UnrealBloomPass(new T.Vector2(innerWidth, innerHeight), 0.27, 0.38, 1.45);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const rgb = (hex) => new T.Color(hex).toArray();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), vadd = (a, b) => a.map((x, i) => x + b[i]), vsub = (a, b) => a.map((x, i) => x - b[i]), vmul = (a, t) => a.map((x) => x * t), vlen = (a) => Math.hypot(...a), vnorm = (a) => vmul(a, 1 / (vlen(a) || 1)), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  let randomSeed = 8491;
  function rand() {
    randomSeed = Math.imul(randomSeed, 1664525) + 1013904223 >>> 0;
    return randomSeed / 4294967296;
  }
  const range = (a, b) => a + (b - a) * rand();
  let activePose = -1, poseAge = 99, animationTime = 0, started = false, paused = false, won = false, round = 1, selected = 0, score = 0;
  let camera = { p: [0, 1.72, PLAYER_Z], yaw: 0, pitch: 0 }, lastTime = 0, recoil = 0, hitTimer = 0, flashTimer = 0, messageTime = 0;
  let moveDirection = 0, moveTargetX = 0;
  // Casting keeps the chosen combat camera and the player's aiming direction.
  const spellCameraEnabled=false;
  const heldStepSources=new Map();
  let combatStick=[0,0];
  const dragonFormation = .1, dragonUncoil = .1;
  let dragonView = null;
  const meteorSkyTime = .35, meteorReturnTime = .2;
  const meteorZoomInTime = .24, meteorZoomAmount = 14;
  let meteorView = null;
  let waveView = null;
  const waveGrowthTime = 1;
  let loadout = [...defaultLoadout], filterElement = 'all', filterLearning = 'all', loadoutMessage = '';
  const learnedSpells=readLearnedSpells(spells);
  let journeyLearning=false,duelLoadout=null,bossEnraged=false,adminLoadoutSnapshot=null;
  let battleOpponent=null;
  let battlePlayerStats={maxHp:300,maxChakra:100,damageMultiplier:1},aiWeaponTimer=4;
  let enemyPose = -1, enemyHit = 0, aiTimer = 2.2, aiSpell = null, aiStep = 0, aiCycle = 0, aiCasts = 0, aiCastAge = 99, battleTime = 0;
  try { const saved = JSON.parse(localStorage.getItem('anhoa-loadout-v3'));const replacements={'dark-barrier':'dark-orb','fire-orb':'fire-volley','water-orb':'water-lance','lightning-orb':'lightning-lance'};const migrated=Array.isArray(saved)?[...new Set(saved.map(id=>replacements[id]||id))]:saved;if (validateLoadout(migrated).ok) loadout = migrated; } catch {}
  duelLoadout=[...loadout];
  const activeBoss=()=>adventure?.inBattle?(adventure.encounter?.kind==='boss'||adventure.encounter?.storyBoss||adventure.encounter?.storyBeast?storyBossProfile(adventure.encounter):null):practiceEncounter?.kind==='boss'?practiceEncounter:null;
  const bossDamageMultiplier=()=>opponentDamageMultiplier(battleOpponent,activeBoss()?guardianPhases.state().phase:1);
  const baseEnemyDamageMultiplier=()=>opponentBaseDamageMultiplier(battleOpponent,activeBoss()?guardianPhases.state().phase:1);
  const tournamentBattle=()=>!!adventure?.encounter?.tournamentStats;
  const currentEnemySettings=()=>opponentStage(battleOpponent,activeBoss()?guardianPhases.state().phase:1);
  const guardianPhases=createGuardianPhases(scene),battleIntro=createBattleIntro();
  const phaseTitle=document.createElement('div');phaseTitle.id='guardianPhaseTitle';phaseTitle.hidden=true;document.body.append(phaseTitle);
  const phaseSkip=$('ultimateHud').querySelector('button').cloneNode(true);
  phaseSkip.id='guardianPhaseSkip';phaseTitle.after(phaseSkip);
  let skipTransformation=false;
  phaseSkip.onclick=()=>{skipTransformation=true;};
  const ultimate=createUltimateScene(scene,playerAvatar,camera3d,spellModels);
  const playerTraces=createDisplacementMotion(scene,playerAvatar.group),enemyTraces=createDisplacementMotion(scene,opponent.group);
  function resetBattleMotion(){ultimate.reset();playerTraces.reset();enemyTraces.reset();}
  const cinematicActive=()=>ultimate.active||battleIntro.active||guardianPhases.transitioning;
  // Only cast() on the local player can request a shot. Enemy and guardian
  // actions go directly to gameplay with their usual telegraphs.
  const playUltimate=(spell,release)=>ringCombat()&&ultimate.begin(spell,release,{
    time:animationTime,low:quality===2,reducedMotion,effects,windArts,tone,
    target:practiceSpellTarget(spell),ground:(x,z)=>earthArts.heightAt(x,z)
  });
  let guardianAnchor=null;
  function guardianPhaseChanged(phase){ninjaWarnings.clear();enemyMelee.reset();
    const boss=activeBoss();if(!boss)return;bossEnraged=phase>1;aiRules=createOpponentRules(GameRules,boss,phase);aiRules.spells=aiRules.spells.map(s=>phase===3?{...empowerDarkGuardian(s),cost:opponentStage(boss,phase).infiniteMana?0:s.cost}:s);aiSpell=null;aiStep=0;enemyPose=-1;aiTimer=2;
    if(!fieldBattle())opponent.group.position.copy(battleSpawn());guardianAnchor=opponent.group.position.clone();opponent.setAppearance({...boss,guardianForm:guardianPhases.form},fieldBattle()?adventure.world.opponentGuardian(adventure.encounter):null);
    for(const a of [...windArts.airborne])if(a.victim==='enemy')windArts.release(a,false);
    if(phase===3){
      const pos=enemyPos(),summon=empowerDarkGuardian(spells.find(s=>s.id==='dark-orb'));
      if(fieldBattle()){
        const region=openFieldZone('domain','enemy',pos,spells.find(s=>s.style==='domain').duration);
        if(darkDomain.beginRegional(region))darkDomain.startSummoning('enemy',enemy,summon,pos,region);
      }else{
        darkDomain.sustain('enemy');
        darkDomain.startSummoning('enemy',enemy,summon,pos);
      }
    }
    $('enemyElement').textContent=(phase===2?boss.guardianName||boss.name:boss.name)+' · PHASE '+phase+'/'+boss.phases+' · '+(phase===2?'HỘ VỆ THỨC TỈNH':phase===3?'NHÂN THÚ HỢP NHẤT':'DẠNG NGƯỜI');
  }
  function checkGuardianDefeat(){
    reviveByPhoenix();
    if(!activeBoss()||enemy.hp>0||!guardianPhases.beginTransition(enemy,opponent.group.position.toArray()))return false;
    resetSwordCombat();
    ninjaWarnings.clear();shots.length=salvos.length=0;heldStepSources.clear();dashBoost.cancelDash();moveTargetX=camera.p[0];moveDirection=0;aiSpell=null;aiRules.clear();enemyPose=-1;stopSpellVoice();clearDragonView();clearMeteorView();clearWindView();clearWaveView();
    // The new phase starts with a clean arena; player HP, mana, seals and cooldowns survive.
    sealEffects.reset();earthArts.reset(walls);windArts.reset();lightArts.reset();natureArts.resetForPhase(walls);waterBubbles.reset();clearFieldZones(zone=>isDomainSpell(zone.style)&&zone.owner==='player');if(fieldZones.arena()?.style!=='domain')darkDomain.reset();effects.reset();walls.length=fields.length=particles.length=0;
    for(const fighter of [player,enemy]){fighter.snowBuried=false;for(const key of ['waterControlTime','darkControlTime','windControlTime','carryControlTime','earthControlTime','iceControlTime','woodControlTime','lightningControlTime','boatControlTime'])fighter[key]=0;}
    skipTransformation=reducedMotion||$('ultimateMode').value==='off';
    document.body.classList.add('guardian-transform');phaseTitle.hidden=skipTransformation;phaseTitle.textContent=guardianPhases.phase===1?'HỘ VỆ THỨC TỈNH':'NHÂN THÚ HỢP NHẤT';gameAudio.cast({element:activeBoss().element,rank:'SS',style:'transform'});return true;
  }
  function guardianCamera(){
    if(!guardianPhases.transitioning)return;const tr=guardianPhases.state().transition,q=clamp(tr.age/.8,0,1),back=tr.age>2.5?clamp((tr.age-2.5)/.7,0,1):0,weight=q*(1-back),target=opponent.group.position.clone().add(new T.Vector3(0,2,0)),close=target.clone().add(new T.Vector3(4.8,1.2,8));
    camera3d.position.fromArray(playerPos()).lerp(close,weight);const normal=new T.Quaternion().setFromEuler(new T.Euler(camera.pitch,camera.yaw,0,'YXZ')),look=new T.Object3D();look.position.copy(camera3d.position);look.lookAt(target);look.rotateY(Math.PI);camera3d.quaternion.copy(normal).slerp(look.quaternion,weight);setWorldFov(baseFov-12*weight);handsPass.enabled=false;
    opponent.group.scale.setScalar(characterScale()*(1+Math.sin(clamp(tr.age/3.2,0,1)*Math.PI)*.1));
  }
  function nightDive(){
    const c=guardianPhases.arena;
    return c?.id==='dark'&&(c.action?.type==='shadow-night'||!!c.memory.challenge?.active);
  }
  const guardianBridge={
    tailTip:i=>opponent.tailTip(i),
    get ready(){return rules.ready();},get player(){return player;},get walls(){return walls;},get shots(){return shots;},
    get windArts(){return windArts;},get revisedArts(){return revisedArts;},
    get darkDomain(){return darkDomain;},get natureArts(){return natureArts;},
    get earthArts(){return earthArts;},get lightArts(){return lightArts;},
    enemyPos,playerPos,spell:id=>spells.find(s=>s.id===id),
    travel:(p,v,dt)=>fields.length?projectileTimeStep(p,v,dt,'enemy',fields).travelTime:dt,
    hit(element,damage,extra={}){
      const shot={owner:'player',victimId:'primary',element,damage,style:'resonance',reaction:true,
        color:guardianPhases.arena?.designColor||'#ffffff',v:vnorm(vsub(enemyPos(),playerPos())),unreflectable:true,...extra};
      impact(shot,enemyPos());return shot.hitResult;
    },
    hurt(element,fraction){
      const shot={owner:'enemy',victimId:'player',element,damage:player.maxHp*fraction,damageScale:1,
        style:'guardian-signature',unreflectable:true,color:'#ff897b',v:vnorm(vsub(playerPos(),enemyPos()))};
      impact(shot,playerPos());return shot.hitResult;
    }
  };
  function guardianIntercept(shot){
    const scale=bossDamageMultiplier()/baseEnemyDamageMultiplier(),scaled={...shot,damage:shot.damage*scale};
    const blocked=snowBlocks(scaled)||crossWalls(scaled,walls,intersectFireWall,(w,p,r)=>wallImpact(w,p,r,scaled));
    shot.damage=scale>0?scaled.damage/scale:0;return blocked;
  }
  function launchGuardianWaterPrison(from,direction,parameters){
    const template=spells.find(s=>s.id==='water-lance'),start=shots.length;
    launch({...template,id:'guardian-water-prison',count:1,damage:parameters.damage,baseDamage:parameters.damage,speed:parameters.speed/PROJECTILE_SPEED_MULTIPLIER,size:template.size,controlDuration:parameters.controlDuration},'enemy',from,direction);
    for(const shot of shots.slice(start)){shot.guardianSkill='dragon-prison';shot.unreflectable=true;shot.life=flightTimeAt(parameters.range||32,parameters.speed);}
  }
  function guardianImpact(shot,pos){if(shot.blockable&&guardianIntercept(shot))return {damage:0};const scaled={...shot,damage:shot.damage*bossDamageMultiplier()/baseEnemyDamageMultiplier()};impact(scaled,pos);shot.hitResult=scaled.hitResult;return scaled.hitResult;}
  function guardianControl(kind,duration,id='player'){if(id==='ha-ly'){const f=campaignAlly.actor()?.fighter;if(f)f[kind==='ice'?'iceControlTime':kind==='wood'?'woodControlTime':kind==='air'?'windControlTime':'lightningControlTime']=duration;return;}
    if(kind==='carry'){
      if(duration>0&&!player.carryControlTime)interruptActor('player');
      player.carryControlTime=duration;return;
    }
    if(kind==='air'){windArts.lift('enemy',{owner:'player',pos:playerPos(),fighter:player},duration);interruptActor('player');return;}
    const key=kind==='water'?'waterControlTime':kind==='ice'?'iceControlTime':kind==='wood'?'woodControlTime':'lightningControlTime';
    player[key]=Math.max(player[key]||0,duration);interruptActor('player');
  }

  const squad=createEncounterSquad(scene,{GameRules,Fighter,keys,random:rand,getPlayer:playerPos,getShots:()=>shots,
    constrainMovement:(old,goal)=>practiceActorPoint('enemy',lightArts.constrainMovement('enemy',old,earthArts.move(old,goal)),old),movementSlow:p=>earthArts.slowAt(p[0],p[2])*lightArts.slowAt('enemy',p)*natureArts.slowAt('enemy',p),
    isCasting:id=>ninjaWarnings.pending(id)||flightOffsets.has(id)||!!squad.fighter(id)?.lightningBird,movementSpeed:enemyRunSpeed,
    lift:id=>windArts.heightFor(id)+(flightOffsets.get(id)?.height||0),
    pursue:(dt,id,position,visible)=>chaseFieldEnemy(dt,id,position,visible),
    seesPlayer:p=>!fieldBattle()||adventure.world.vision.sees(p,adventure.world.hero.root.position),
    bounds:p=>combatMovementBounds('enemy',p),
    groundAt:(x,z,y)=>fieldBattle()?adventure.world.combatFloor(x,z,y):y,
    preferMelee:()=>!!adventure.encounter?.pursuit,meleeClear:clearNinjaMelee,meleeHit:impactNinjaMelee,
    launch:(member,spell,pos,dir)=>launch(spell,'enemy',pos,dir,{...member.profile,actorId:member.id,fighter:member.fighter}),
    throwWeapon:(member,weapon,pos,dir)=>{const before=shots.length;launchShuriken('enemy',weapon,pos,dir,{...member.profile,fighter:member.fighter});for(const shot of shots.slice(before))shot.sourceId=member.id;}
  });
  const campaignAlly=createCampaignAlly(scene),campaignAllyHud=document.createElement('div');campaignAllyHud.id='campaignAllyHud';campaignAllyHud.hidden=true;document.body.append(campaignAllyHud);let campaignAllyHudValue='';
  const guardianAlly=createNamelessGuardianAlly(scene),guardianSupports=[],allyHud=document.createElement('div');allyHud.id='guardianAllyHud';allyHud.hidden=true;document.body.append(allyHud);
  function resetGuardianSupport(){
    guardianAlly.reset();
    for(const {controller} of guardianSupports)if(controller!==guardianAlly)controller.dispose();
    guardianSupports.length=0;
  }
  function startGuardianSupport(){
    const world=adventure.world;
    for(const [index,participant] of world.supportingGuardians(adventure.encounter).entries()){
      const controller=index===0?guardianAlly:createNamelessGuardianAlly(scene);
      controller.reset(true,{...participant,ground:world.combatFloor,move:(from,to)=>fieldZones.limit(participant.hostile?'enemy':'player',from,fieldEnemyPoint(from,to))});
      guardianSupports.push({controller,hostile:participant.hostile});
    }
  }
  function updateGuardianSupport(dt){
    for(const {controller,hostile} of guardianSupports){
      const targets=hostile?alliedTargets():combatEnemies();
      controller.update(dt,animationTime,targets,player,playerPos(),(actor,amount,kind,shot,p)=>{
        if(shot.old&&traceCombatTerrain(shot.old,p))return 0;
        if(hostile){
          const attack={...shot,p,damage:amount,victimId:actor.id};
          if(attack.blockable&&guardianIntercept(attack))return 0;
          impact(attack,p);return attack.hitResult?.damage||0;
        }
        const result=actor.fighter.receive(amount,true,false,shot.element);
        if(result.damage>0){enemyHit=.25;hitTimer=.1;if(overheadPractice())damageFeedback.trigger(actor.id,actor.pos);}
        return result.damage;
      },!testAIDisabled,reducedMotion);
    }
  }
  const squadHud=document.createElement('div');squadHud.id='encounterSquad';squadHud.hidden=true;document.body.append(squadHud);
  const guardianNightVeil=document.createElement('div');guardianNightVeil.id='guardianNightVeil';guardianNightVeil.hidden=true;guardianNightVeil.setAttribute('aria-hidden','true');canvas.after(guardianNightVeil);
  function combatEnemies(){if(roamingCast())return [];return [{id:'primary',owner:'enemy',pos:enemyPos(),fighter:enemy,turtle:guardianPhases.arena?.id==='earth',lowFlight:guardianPhases.phase===2&&activeBoss()?.village==='wind'&&opponent.group.position.y<=2.55,height:opponent.group.userData.height*characterScale(),hitboxScale:characterScale()},...squad.actors()];}
  function alliedTargets(){const ally=campaignAlly.actor();return [{id:'player',owner:'player',pos:playerPos(),fighter:player,hitboxScale:characterScale()},...(ally?[ally]:[])];}
  function retreatingEnemies(){
    if(!roamingCast())return [];
    return adventure.returningTargets().map(target=>{
      const fighter=target.pursuit.fighter??=new Fighter(adventure.roadEncounter(target.entry).hp);
      fighter.autoRestore=false;
      return {...target,owner:'enemy',fighter,hitboxScale:characterScale()};
    });
  }
  function damageActors(){const ally=campaignAlly.actor();return [...windActors(),...retreatingEnemies(),...(ally?[ally]:[])];}
  function allEnemiesDefeated(){return combatEnemies().every(a=>a.fighter.hp<=0);}
  function visibleEnemy(a){
    if(!fieldBattle())return true;
    const p=(a.id==='primary'?opponent.group:squad.root(a.id)).position;
    return adventure.world.vision.visible(p.x,p.z,p.y);
  }
  function selectableEnemies(){return combatEnemies().filter(a=>a.fighter.hp>0&&visibleEnemy(a));}
  function mobileEnemy(){
    if(roamingCast())return null;
    const actors=selectableEnemies(),target=actors.find(a=>a.id===mobileTargetId)||actors[0]||(!fieldBattle()?combatEnemies()[0]:null);
    mobileTargetId=target?.id??null;if(!target)fieldKeyboardTarget=false;return target;
  }
  function lockTarget(){
    if(!started||!ringCombat())return null;
    const enemies=selectableEnemies();
    const target=enemies.find(a=>a.id===mobileTargetId)||enemies[0];
    if(target)mobileTargetId=target.id;
    if(target?.id==='primary'&&guardianPhases.active&&guardianPhases.phase===2){
      if(activeBoss()?.village==='dark'&&!guardianPhases.lockable())return null;
      const c=guardianPhases.arena;
      if(c?.id==='water'&&c.memory.altitude<-2.8)return {...target,pos:[c.body[0],.35,c.body[2]]};
      const point=opponent.guardianFocus();
      if(point)return {...target,pos:point};
    }
    return target;
  }
  let tracking=createCombatTracking(),birdExit=0;
  const birdExitPos=new T.Vector3(),birdExitRotation=new T.Quaternion(),birdExitEuler=new T.Euler(0,0,0,'YXZ');
  function faceTarget(dt=0){
    const flying=player.birdCasting||player.lightningBird;
    birdExit=flying ? .24 : Math.max(0,birdExit-dt);
    const target=lockTarget();
    if(!target){
      if(guardianPhases.active&&guardianPhases.phase===2){
        tracking.eyePitch*=Math.exp(-dt*8);
        camera.pitch=tracking.eyePitch;
      }
      return;
    }
    const pos=playerPos(),beast=guardianPhases.active&&guardianPhases.phase===2;
    const actor=target.id==='primary'?opponent.group:squad.root(target.id);
    const human=actor&&!target.fighter.birdPosition&&!adventure?.encounter?.monsterType&&!beast;
    const chest=human?actor.position.y+(actor.userData.height||3)*characterScale()*.68:target.pos[1];
    const eye=pos[1]+revisedArts.deckHeight(player)+(playerAvatar.group.userData.eyeHeight??2.6)*characterScale()-1.72;
    tracking.update(camera,dt,vsub(target.pos,pos),chest-eye,beast,
      flying?revisedArts.flightDirection(player):null,reducedMotion);
  }
  function aimedEnemy(){if(started&&ringCombat())return lockTarget();const origin=playerPos(),direction=aim();return selectableEnemies().map(a=>({a,score:dot(vnorm(vsub(a.pos,origin)),direction)})).sort((a,b)=>b.score-a.score)[0]?.a||(!fieldBattle()?combatEnemies()[0]:null);}
  function combatMoveVector(){
    return combatDirection(heldStepSources.values(),combatStick,camera.yaw);
  }
  function fieldEnemyAt(x,y){
    if(!fieldBattle()||paused||won||cinematicActive())return null;
    const targets=selectableEnemies().filter(a=>!natureArts.hidden('enemy',a.pos)&&(a.id!=='primary'||guardianPhases.lockable()));
    return adventure.world.pointerActor(x,y,canvas,targets);
  }
  const swordCombo=createSwordCombo();
  const swordTrails=createSwordTrails(scene),swordCamera=new CameraImpacts(),swordReactions=new Map(),flightOffsets=new Map();
  const combatRenderCamera=new T.PerspectiveCamera(),swordKick=new T.Vector3(),swordRotation=new T.Quaternion(),swordEuler=new T.Euler();
  const directionalSword={id:'sword-direction'};
  let swordApproachDelay=0,swordStop=0,airSword=null;
  const swordMotion=()=>airSword||swordCombo.motion();
  let windCastTime=-Infinity,lastWindCut=-Infinity;
  function windPower(){
    if(won||player.hp<=0||player.birdCasting||player.lightningBird)return 0;
    if(revisedArts.charges(player))return reducedMotion?1:T.MathUtils.smoothstep(animationTime-windCastTime,0,.14);
    // The final charge is spent at contact. Finish the visible cut before fading.
    return swordMotion()?1-T.MathUtils.smoothstep(animationTime-lastWindCut,.03,.15):0;
  }
  function cancelSword(){
    const {active,pending}=swordCombo.state();
    if(fieldActions()){
      if(pending!==null)adventure.stopFieldPath();
      if(active)adventure.world.hero.resetCombat();
    }else if(active)playerAvatar.resetMotion();
    swordCombo.reset();
    swordApproachDelay=0;
  }
  function resetSwordCombat(){
    lastWindCut=-Infinity;
    cancelSword();swordStop=0;swordTrails.reset();swordCamera.reset();
    for(const id of swordReactions.keys()){
      const root=id==='primary'?opponent.group:squad.root(id);
      if(root){root.rotation.x=0;root.rotation.z=0;}
    }
    swordReactions.clear();
    airSword=null;flightOffsets.clear();
    adventure?.world.endCombatFlight();
  }
  function attackFieldEnemy(actor,shuriken=false){
    if(!actor)return;
    if(actor.pursuit?.returning&&!ensureRoamingCast())return;
    if(paused||won||cinematicActive())return;
    mobileTargetId=actor.id;
    if(shuriken&&!revisedArts.charges(player)){cancelSword();throwPlayerShuriken(actor);}
    else {swordCombo.request(actor.id);swordApproachDelay=0;adventure.stopFieldPath();}
    updateFieldHud();
  }
  function updateSword(dt){
    const state=swordCombo.state();
    if(!state.active&&state.pending===null){swordCombo.update(dt);return;}
    const field=fieldActions();
    if(player.birdCasting||player.lightningBird||airSword||cinematicActive()||player.controlTime>0||natureArts.buried('player')||earthArts.captured('player')||darkDomain.transition||
      (field?adventure.world.riding||fieldDash.state().dashing>0||!adventure.world.physicsState().grounded:dashBoost.state().dashing>0)){
      cancelSword();return;
    }
    swordApproachDelay=Math.max(0,swordApproachDelay-dt);
    const candidates=()=>(roamingCast()?retreatingEnemies():selectableEnemies()).filter(actor=>
      actor.fighter.hp>0&&!natureArts.hidden('enemy',actor.pos)&&(actor.id!=='primary'||guardianPhases.lockable()));
    const distance=actor=>{const from=playerPos();return Math.hypot(actor.pos[0]-from[0],actor.pos[2]-from[2]);};
    const reach=actor=>SWORD_REACH+actorHitRadius(actor);
    const meleeReachable=actor=>distance(actor)<=reach(actor)&&Math.abs(actor.pos[1]-playerPos()[1])<Math.max(1.65,(actor.height||3)*.55);
    // A buffered strike may outlive the last wind blade.
    const target=id=>id===directionalSword.id?(revisedArts.charges(player)?directionalSword:null):candidates().find(a=>a.id===id);
    const reachable=actor=>actor===directionalSword||meleeReachable(actor)||(revisedArts.charges(player)>0&&distance(actor)<=revisedArts.swordRange);
    const facingActor=actor=>vnorm([actor.pos[0]-playerPos()[0],0,actor.pos[2]-playerPos()[2]]);
    swordCombo.update(dt,{target,reachable,approach(actor){
      if(swordApproachDelay>0)return true;
      swordApproachDelay=.2;
      const [x,,z]=actor.pos,d=distance(actor);
      if(d<.3)return false;
      const gap=Math.min(reach(actor)-.80,d*.60);
      return adventure.moveOnGround([x+(camera.p[0]-x)*gap/d,z+(camera.p[2]-z)*gap/d])||adventure.moveOnGround([x,z]);
    },start(action,actor){
      const cursor=aim(),cameraForward=[-Math.sin(camera.yaw),0,-Math.cos(camera.yaw)];
      const direction=actor===directionalSword?vnorm([cursor[0],0,cursor[2]]):facingActor(actor);
      action.facing=Math.hypot(direction[0],direction[2])>.001?direction:cameraForward;
      action.travel=0;
      action.ranged=actor===directionalSword?revisedArts.charges(player)>0:distance(actor)>reach(actor);
      activePose=-1;poseAge=0;
      if(field)adventure.stopFieldPath();
      poseSwordAvatar(action);
    },sample(action,from,to){
      const {swing,facing}=action,targets=candidates();
      if(!action.ranged){
        const closest=targets.filter(a=>dot(facingActor(a),facing)>.5).reduce((d,a)=>Math.min(d,distance(a)),Infinity);
        const step=Math.min(swordStep(swing,to)-swordStep(swing,from),Math.max(0,closest-.87));
        if(step>1e-5)action.travel+=moveSwordStep(facing,step)/characterScale();
      }
      const blade=poseSwordAvatar(action);
      if(from<swing.contact&&to>=swing.contact){
        gameAudio.windSlash();
        const actor=action.id===directionalSword.id?null:target(action.id),origin=playerPos();
        revisedArts.useSword(player,{owner:'player',pos:origin},actor?vnorm(vsub(actor.pos,origin)):aim());
      }
      if(!blade)return;
      const oldBlade=action.blade||blade;
      action.blade=blade;
      if(to>=swing.active[0]-.03&&from<swing.active[1]+.08)swordTrails.sample(action.serial,blade,swing.trail);
      if(!action.groundHit&&swing.ground&&to>=swing.ground[0]&&from<=swing.ground[1]){
        const [x,y,z]=blade.tip,ground=earthArts.heightAt(x,z);
        if(y<ground+.08&&oldBlade.tip[1]>=ground-.12){
          action.groundHit=true;swordGroundImpact([x,ground,z],facing);
        }
      }
      if(to>=swing.active[0]&&from<=swing.active[1])for(const enemyActor of targets)sweepSwordTarget(action,oldBlade,blade,enemyActor);
      if(action.stopped){action.stopped=false;return false;}
    }});
    if(field&&state.pending!==null&&!swordCombo.state().active&&swordCombo.state().pending===null)adventure.stopFieldPath();
  }
  function poseSwordAvatar(motion){
    motion.pose=sampleSwordPose(motion.index,motion.age,motion.entry);
    const yaw=Math.atan2(motion.facing[0],motion.facing[2]);
    if(fieldActions()){
      const hero=adventure.world.hero;
      hero.root.rotation.y=yaw;
      hero.update(animationTime,false,null,0,false,{swordMotion:motion,reducedMotion,windPower:windPower()});
      return hero.swordBlade();
    }
    const origin=playerPos();
    playerAvatar.group.position.set(origin[0],origin[1]-1.72,origin[2]);
    playerAvatar.group.rotation.y=yaw;
    playerAvatar.poseSword(motion,animationTime,reducedMotion,windPower());
    return playerAvatar.swordBlade();
  }
  function moveSwordStep(dir,distance){
    const from=playerPos();
    const goal=practiceActorPoint('player',earthArts.move(from,vadd(from,vmul(dir,distance))),from);
    if(traceCombatTerrain(from,goal,.28))return 0;
    setEarthActorPosition('player',goal);
    const after=playerPos();
    return Math.max(0,dot(vsub(after,from),dir));
  }
  function sweepSwordTarget(action,previous,blade,actor){
    if(action.hitIds.has(actor.id))return;
    const [x,y,z]=actor.pos,scale=actor.hitboxScale||1;
    const bottom=[x,y-1.15*scale,z],top=[x,y+.68*scale,z];
    if(!bladeTouches(previous,blade,bottom,top,actorHitRadius(actor)+.14))return;
    const point=[x,clamp(blade.tip[1],bottom[1],top[1]),z];
    const origin=playerPos(),v=vnorm([x-origin[0],0,z-origin[2]]);
    if(traceCombatTerrain(blade.base,point,.065))return;
    action.hitIds.add(actor.id);
    const shot={owner:'player',element:'weapon',style:'sword',damage:action.swing.damage,victimId:actor.id,v,
      unreflectable:true,old:origin,p:point,size:.11,color:'#e4f2ff'};
    if(crossWalls(shot,walls,intersectFireWall,(w,p,result)=>wallImpact(w,p,result,shot)))return;
    impact(shot,actor.pos);
    if(shot.hitResult?.absorbed)gameAudio.swordImpact(action.index,!shot.hitResult.damage);
    if(!shot.hitResult?.damage)return;
    if(!shot.hitResult.absorbed)gameAudio.swordImpact(action.index);
    impactSparks(point,[7,10,15][action.index],1.65+action.index*.58,'#f7dfa9');
    if(!action.confirmed){
      action.confirmed=true;action.stopped=true;swordStop=action.swing.hitstop;
      swordCamera.trigger('sword',action.swing.shake,swordScreenDirection(v,.12+action.index*.1));
    }
    if(!actor.pursuit&&!(actor.id==='primary'&&activeBoss()&&guardianPhases.phase>1)){
      swordReactions.set(actor.id,{fighter:actor.fighter,dir:v,swing:action.swing,age:0,index:action.index});
    }
  }
  function swordGroundImpact(point,dir){
    swordTrails.shockwave(point);
    for(let i=0;i<(quality===2?7:13);i++){
      const angle=i*2.39996,speed=range(1.2,3.4);
      particle(point,[Math.cos(angle)*speed+dir[0],range(.35,1.15),Math.sin(angle)*speed+dir[2]],range(.055,.12),range(.19,.35),'#bba58d');
    }
    gameAudio.cue('stone-impact');
    swordCamera.trigger('sword',.42,[0,-.5,.22]);
  }
  function swordScreenDirection(dir,drop){
    const view=fieldActions()?adventure.world.camera:camera3d;
    return swordKick.fromArray(dir).applyQuaternion(view.quaternion.clone().invert()).setY(-drop).toArray();
  }
  function swordRenderView(source){
    if(!swordCamera.pulses.length||reducedMotion)return source;
    const sample=swordCamera.sample(false);
    combatRenderCamera.copy(source,false);
    combatRenderCamera.position.add(swordKick.fromArray(sample.position).applyQuaternion(source.quaternion));
    combatRenderCamera.quaternion.multiply(swordRotation.setFromEuler(swordEuler.set(...sample.rotation)));
    combatRenderCamera.updateMatrixWorld(true);
    return combatRenderCamera;
  }
  function updateSwordReactions(dt){
    for(const [id,reaction] of swordReactions){
      const root=id==='primary'?opponent.group:squad.root(id);
      if(!root||reaction.fighter.hp<=0){swordReactions.delete(id);continue;}
      const {swing,dir,index}=reaction,from=reaction.age;
      reaction.age=Math.min(swing.reactionTime,from+dt);
      const push=t=>1-(1-clamp(t/(swing.reactionTime*.72),0,1))**3;
      const distance=swing.knockback*(push(reaction.age)-push(from));
      const old=[root.position.x,root.position.y+1.12,root.position.z];
      const goal=practiceActorPoint('enemy',vadd(old,vmul(dir,distance)),old);
      if(distance>1e-6&&!traceCombatTerrain(old,goal,.28)){root.position.x=goal[0];root.position.z=goal[2];}
      const t=reaction.age/swing.reactionTime,weight=Math.min(1,reaction.age/.045)*(1-t)**1.6;
      const forward=dir[0]*Math.sin(root.rotation.y)+dir[2]*Math.cos(root.rotation.y);
      const side=dir[0]*Math.cos(root.rotation.y)-dir[2]*Math.sin(root.rotation.y);
      root.rotation.x=forward*weight*[.22,.36,.72][index];
      root.rotation.z=-side*weight*[.21,.33,.64][index];
      if(t>=1)swordReactions.delete(id);
    }
  }
  function advanceFlightRecovery(dt){
    for(const [id,flight] of flightOffsets){
      if(flight.landing===undefined)continue;
      flight.landing=Math.min(.36,flight.landing+dt);
      flight.height=flight.startHeight*(1-(flight.landing/.36)**2);
      if(flight.landing>=.36)flightOffsets.delete(id);
    }
  }
  function canUseBasicAttack(){
    return revisedArts.charges(player)>0||(!rules.shurikenCooldown&&(!(adventure?.inBattle||roamingCast())||adventure.ammoAvailable));
  }
  function spaceHint(){
    if(revisedArts.boatTime(player)>0)return 'G · '+roadText('throwBoat');
    if(mobileTactical())return roadText('touchMove');
    if(rules.ready())return 'SPACE thi triển';
    return revisedArts.charges(player)?'SPACE chém bằng tay · kết ấn theo quyển trục':'SPACE ném phi tiêu · kết ấn theo quyển trục';
  }
  function useSpace(){
    if(player.birdCasting||player.lightningBird||airSword||cinematicActive()||!playerActions()||paused||won||darkDomain.transition||player.controlTime>0)return;
    if(rules.ready()){cancelSword();cast();return;}
    if(!revisedArts.charges(player)){throwPlayerShuriken();return;}
    swordCombo.request(directionalSword.id);
    if(fieldActions())adventure.stopFieldPath();
    else practiceOverhead.stop();
  }
  function fieldHudAttack(){
    if(!androidInterface()){useSpace();return;}
    if(adventure.challengeNearby())return;
    if(rules.ready()||revisedArts.charges(player)){useSpace();return;}
    const target=retreatingEnemies().filter(a=>a.fighter.hp>0).sort((a,b)=>vlen(vsub(a.pos,playerPos()))-vlen(vsub(b.pos,playerPos())))[0];
    if(target)attackFieldEnemy(target,true);
    else throwPlayerShuriken();
  }
  function updateSquadHud(){const profiles=adventure?.inBattle?adventure.encounter.squad:null;squadHud.hidden=!profiles||!started||won;document.body.classList.toggle('squad-battle',!!profiles&&started);$('totalTargets').textContent=profiles?String(profiles.length).padStart(2,'0'):'01';
    if(!profiles)return;const fighters=[{hp:enemy.hp,maxHp:enemy.maxHp},...squad.state()];score=fighters.filter(f=>f.hp<=0).length;$('score').textContent=String(score).padStart(2,'0');
    if(squadHud.children.length!==profiles.length)squadHud.innerHTML=profiles.map((p,i)=>'<div data-member="'+i+'"><strong>'+p.name+'</strong><span></span><progress max="1" value="1"></progress><div class="enemy-seals"></div></div>').join('');
    fighters.forEach((f,i)=>{const el=squadHud.children[i];if(!el)return;el.classList.toggle('defeated',f.hp<=0);el.querySelector('span').textContent=f.hp<=0?'Đã hạ':Math.ceil(f.hp)+' / '+f.maxHp;el.querySelector('progress').value=f.hp/f.maxHp;const trace=el.querySelector('.enemy-seals');if(i===0){if(trace.innerHTML!==$('enemyAction').innerHTML)trace.innerHTML=$('enemyAction').innerHTML;}else renderEnemySeals(trace,f.hp>0?f.sealTrace:[],f.hp>0&&f.traceCast);});
  }
  function availableLoadout(ids){return journeyLearning?ids.filter(id=>learnedSpells.has(id)):ids;}
  function loadJourneySpells(ids,equipped=[]){
    if(!Array.isArray(ids))return;
    if(journeyLearning&&(!equipped.length||equipped.join()===loadout.join())&&(loadout.length||!ids.length)&&ids.length===learnedSpells.size&&ids.every(id=>learnedSpells.has(id)))return;
    if(!journeyLearning)duelLoadout=[...loadout];
    journeyLearning=true;learnedSpells.clear();
    for(const id of ids)if(spells.some(s=>s.id===id))learnedSpells.add(id);
    loadout=availableLoadout(equipped.length?equipped:loadout);
    if(!loadout.length)loadout=[...learnedSpells].slice(0,5);
    filterElement='all';filterLearning='learned';loadoutMessage='';renderLoadout();
  }
  function restoreDuelSpells(){
    journeyLearning=false;learnedSpells.clear();
    for(const id of readLearnedSpells(spells))learnedSpells.add(id);
    loadout=[...duelLoadout];filterLearning='all';
  }
  const playerShield = new T.Mesh(new T.SphereGeometry(1, 24, 16), new T.MeshBasicMaterial({ color: '#a6edff', transparent: true, opacity: .09, wireframe: true, depthWrite: false }));
  playerShield.scale.set(1.05, 1.5, 1.05); scene.add(playerShield);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const darkDomain = new DarkDomain({...world,scene,spellModels},reducedMotion);
  const fieldZones=createFieldSpellZones(scene,(x,z)=>ringCombat()?0:adventure.world.combatFloor(x,z,adventure.world.hero.root.position.y),new Map([...domainModels,...spellModels]));
  function syncFieldArena(syncOpponents=false){
    if(!adventure)return;
    const zone=fieldZones.arena(),map=adventure.world;
    document.body.classList.toggle('field-spell-arena',!!zone);
    if(zone===map.spellArena&&!syncOpponents)return;
    map.setSpellArena(zone);
    if(!zone)return;
    for(let i=shots.length-1;i>=0;i--)if(!insideSpellZone(zone,shots[i].p))shots.splice(i,1);
    if(fieldBattle()){
      for(const actor of combatEnemies()){
        const root=actor.id==='primary'?opponent.group:squad.root(actor.id);
        if(!root)continue;
        const [x,,z]=projectIntoSpellZone(zone,root.position.toArray(),1.1);
        root.position.set(x,zone.ground,z);
      }
      if(guardianAnchor)guardianAnchor.copy(opponent.group.position).sub(new T.Vector3(guardianPhases.offset.x,guardianPhases.offset.y,guardianPhases.offset.z));
    }
  }
  function clearFieldZones(keep){fieldZones.reset(keep);syncFieldArena();}
  function openFieldZone(style,owner,pos,duration){
    if(ringCombat()&&isDomainSpell(style)){
      const zone=fieldZones.open(style,owner,COMBAT_RING.center,duration,duelAxis(playerPos(),enemyPos()));
      natureArts.pruneDomains(walls);
      return zone;
    }
    const zone=fieldZones.open(style,owner,pos,duration);
    natureArts.pruneDomains(walls);syncFieldArena();
    return zone;
  }
  const windArts=new WindArts(scene,{onFlight:stepWindFlight,onLand:landWindFlight,spellModels});
  const waterBubbles = new WaterBubbles(scene);
  const earthArts = new EarthArts(scene,spellModels);
  const lightArts = new LightArts(scene,intersectFireWall,traceCombatTerrain,spellModels,windArts,rand);
  const natureArts=new NatureArts(scene,(x,z)=>earthArts.heightAt(x,z),{player:playerAvatar.group,enemy:opponent.group},intersectFireWall,world.plantReferenceHeight,{snowSurfaces:()=>world.environment,domainModels,spellModels,
    mistActors:windActors,
    mistPoint(owner,from,p){
      if(fieldActions()&&adventure.world.blocked(p[0],p[2]))return null;
      const safe=lightArts.constrainMovement(owner,from,p);
      return practiceActorPoint(owner,safe,from);
    },
    mistMove(owner,p){
      setEarthActorPosition(owner,p);
      if(owner==='enemy'&&guardianAnchor)guardianAnchor.copy(opponent.group.position).sub(new T.Vector3(guardianPhases.offset.x,guardianPhases.offset.y,guardianPhases.offset.z));
    },
    mistAvatar:owner=>owner==='player'&&fieldActions()?adventure.world.hero.root:null
  });
  const arenaRange=base=>fieldActions()?base:ARENA_RANGE;
  const revisedArts=createReworkedSpells(scene,{
    wind:windArts,
    arena:()=>guardianPhases.arena,
    arenaRange,
    flightPoint:(owner,p)=>ringCombat()?projectIntoSpellZone(COMBAT_RING,p,ringMargin(owner)):p,
    flightInput:dir=>combatDirection(heldStepSources.values(),combatStick,Math.atan2(-dir[0],-dir[2])),
    moveBird(actor,p){
      if(actor.owner==='player'){
        camera.p[0]=moveTargetX=p[0];camera.p[2]=p[2];
        if(fieldActions()){
          const root=adventure.world.hero.root;
          root.position.x=p[0];root.position.z=p[2];
        }
      }else{
        const root=actor.id==='primary'?opponent.group:squad.root(actor.id);
        if(root){root.position.x=p[0];root.position.z=p[2];}
      }
    },
    transform(actor){
      const p=actor.pos;
      const ground=[p[0],p[1]-1.62,p[2]];
      sealEffects.emit('lightning-barrier',ground,2.2,.42);
      effects.lightningArts.blast(ground,2,quality);
      burst(ground,36,4,'#acdeff');
      gameAudio.cue('static-charge');
    },
    launchBoat(spell,actor,dir){
      const forward=vnorm([dir[0],0,dir[2]]),origin=[actor.pos[0],actor.pos[1]-.62,actor.pos[2]];
      const range=arenaRange(31),target=vadd(origin,vmul(forward,range));
      const shot={p:[...origin],old:[...origin],origin,target,v:vmul(forward,spell.speed),travelTime:range/spell.speed,
        phase:'flying',flightAge:0,size:spell.size,damage:spell.damage,controlDuration:spell.controlDuration,
        blastRadius:spell.blastRadius,style:spell.style,element:spell.element,color:spell.color,owner:actor.owner,
        sourceId:actor.id,fieldEnd:target,sweepBoat:true,hitActors:new Set(),unreflectable:true,reflected:false,
        life:flightTimeAt(range,spell.speed)+.1,trail:0,age:0};
      shots.push(shot);gameAudio.startBoatRush(shot);
      if(actor.owner==='player')cameraImpacts.trigger('orb',1.3);
    },
    splash:p=>burst(p,26,3,'#92eaff'),
    models:{boat:()=>effects.waterArts.boat(),dragon:()=>effects.arts.orbitDragon(),waterOrb:()=>effects.waterArts.orb(),bird:()=>effects.lightningArts.bird(),
      windWard:()=>createWindWardVisual(spellModels.get('WindWard'))},
    actors:damageActors,ground:(x,z)=>earthArts.heightAt(x,z),
    canReach:(from,to)=>!traceCombatTerrain(from,to,.08)&&!walls.some(w=>w.hp>0&&w.life>0&&intersectFireWall(from,to,w,.04)),
    hit(effect,victim,damage){
      const {spell,owner}=effect;
      impact({owner,victimId:victim.id,style:spell.style,element:spell.element,damage,color:spell.color,
        controlDuration:spell.controlDuration,v:vnorm(vsub(victim.pos,effect.origin)),unreflectable:true},victim.pos);
    },
    fireOrb(effect,origin,victim){
      const {spell,owner}=effect;
      shots.push({owner,element:'fire',style:'volley',orbitOrb:true,p:origin,old:[...origin],v:vmul(vnorm(vsub(victim.pos,origin)),spell.speed),
        speed:spell.speed,seekerId:victim.id,seekerOwner:owner,target:[...victim.pos],fieldRange:arenaRange(12)+6,damage:spell.damage,
        size:.34,color:spell.color,life:2,age:0,flightAge:0,phase:'flying',trail:0});
    },
    releaseDragon(effect,actor,direction){
      const {spell,owner}=effect;
      const p=vadd(actor.pos,vmul(direction,1));
      shots.push({owner,sourceId:actor.id,element:'fire',style:'dragon',p,old:[...p],origin:[...p],
        v:vmul(direction,spell.speed),phase:'flying',formation:dragonFormation,uncoil:dragonUncoil,flightAge:0,
        size:spell.size,damage:spell.damage,color:spell.color,blastRadius:3.5,fieldRange:arenaRange(31),
        unreflectable:true,life:4,age:dragonFormation,trail:0});
      if(owner==='player')cameraImpacts.trigger('dragon');
    },
    swordWave(spell,actor,direction,size){
      if(spell.style==='windslash'&&actor.owner==='player')lastWindCut=animationTime;
      const v=vnorm(direction),origin=vadd(actor.pos,vmul(v,.6));
      const p=traceCombatTerrain(actor.pos,origin,.1)?[...actor.pos]:origin;
      shots.push({owner:actor.owner,element:'wind',style:'windslash',p,old:[...p],v:vmul(v,spell.speed||30),
        fieldRange:revisedArts.swordRange,size,damage:spell.damage,color:spell.color,life:2,age:0,flightAge:0,phase:'flying',trail:0});
      gameAudio.windSlash(actor.owner==='enemy');
    },
    strike:point=>{sealEffects.emit('lightning-thunder',point,2.36,.28);effects.lightningArts.blast(point,.48,quality);gameAudio.cue('stone-impact');},
    heading:actor=>actor.owner==='player'?aim():vnorm(vsub(playerPos(),actor.pos))
  });
  // The Wind Spirit's cinematic view is independent of the practice view choice.
  let windCameraEnabled=false,windView=null;
  const explorationQuality = document.createElement("button");
  explorationQuality.id = "explorationQuality";
  explorationQuality.type = "button";
  let quality = 1;
  const qualities = [{ name: "Cao", ratio: 1.7, shadow: 2048, bloom: true }, { name: "C\xE2n b\u1EB1ng", ratio: 1.25, shadow: 1024, bloom: true }, { name: "Th\u1EA5p", ratio: 1, shadow: 512, bloom: false }];
  function resize() {
    const preset = qualities[quality], dpr = Math.min(devicePixelRatio || 1, preset.ratio);
    renderer.setPixelRatio(dpr);
    renderer.setSize(innerWidth, innerHeight, false);
    composer.setPixelRatio(dpr);
    composer.setSize(innerWidth, innerHeight);
    effects.setPixelRatio(dpr);
    world.setInkViewport(innerWidth,innerHeight);
    hands.setInkViewport(innerWidth,innerHeight);
    opponent.setInkViewport(innerWidth,innerHeight);
    playerAvatar.setInkViewport(innerWidth,innerHeight);
    windArts.setInkViewport(innerWidth,innerHeight);
    for (const c of [camera3d, handCamera]) {
      c.aspect = innerWidth / innerHeight;
      c.updateProjectionMatrix();
      // Keep the locked target at the viewport center.
      // Keep the existing lower framing of the first-person hands.
      c.projectionMatrix.elements[9] = c === handCamera ? -0.14 : 0;
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    }
  }
  function setQuality(index) {
    quality = index;
    const q = qualities[index];
    world.sun.shadow.mapSize.set(q.shadow, q.shadow);
    world.sun.shadow.map?.dispose();
    world.sun.shadow.map = null;
    renderer.shadowMap.enabled = index!==2;
    world.sun.castShadow = index!==2;
    effects.setQuality(index);
    if(index===2&&particles.length>180)particles.splice(0,particles.length-180);
    adventure?.world.setQuality(index);
    adventure?.road.setQuality(index);
    for (const s of [scene, hands.scene]) s.traverse((o) => {
      if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.needsUpdate = true;
    });
    bloom.enabled = q.bloom;
    $("qualityLabel").textContent = q.name;
    explorationQuality.textContent = "◈ " + roadText("graphics") + " · " + q.name;
    $("qualityButton").title = "Ch\u1EA5t l\u01B0\u1EE3ng: " + q.name;
    composer.renderTarget1.samples = composer.renderTarget2.samples = index === 0 ? 4 : index === 1 ? 2 : 0;
    composer.renderTarget1.dispose();
    composer.renderTarget2.dispose();
    resize();
  }
  window.addEventListener("resize", resize);
  explorationQuality.onclick = $("qualityButton").onclick = () => setQuality((quality + 1) % qualities.length);
  setQuality(quality);
  $("sealKeys").innerHTML = keys.map((key, i) => '<button class="seal" data-key="' + key + '" title="' + key.toUpperCase() + " \u2014 \u1EA4n " + String(i + 1).padStart(2, "0") + ": " + names[i] + '" aria-label="\u1EA4n ' + (i + 1) + ", ph\xEDm " + key + '"><span class="thumb" style="background-position:' + i % 3 * 50 + "% " + Math.floor(i / 3) * 25 + '%"></span><span class="seal-key">' + key.toUpperCase() + "</span><small>" + String(i + 1).padStart(2, "0") + "</small></button>").join("");
  function spellMarkup(spell, i, preparation = false, equipped = loadout, opponent = false) {
    const intro=introductoryCooldowns([...learnedSpells],journeyLearning&&!!adventure?.encounter);
    if(preparation&&!opponent&&intro[spell.id])spell={...spell,cooldown:intro[spell.id]};
    const activationStats={waterbubbles:'4 bong bóng · nổ lần lượt mỗi 0,25 giây · 7,5 sát thương gốc/quả · nhận hệ số tăng sát thương · hồi '+spell.cooldown+' giây',ignite:'Bỏng 1–5 tầng → 10 / 20 / 30 / 45 / 60 sát thương',discharge:'Tĩnh điện 1–3 → choáng 0,5 / 1 / 2s → từ tính 3 / 5 / 7s'};
    if (!preparation) return carriedSpellMarkup(spell,i,selected);
    const taken = equipped.includes(spell.id), kind = activationStats[spell.style] ? (spell.style==='waterbubbles'?'BẪY':'KÍCH HOẠT') : spell.oncePerMatch?'KHỞI TẠO':spell.kind === 'attack' ? 'CÔNG' : 'THỦ';
    const stats = iceSpellStats(spell) || spell.balanceSummary || activationStats[spell.style] || (spell.oncePerMatch?'Không gây sát thương · 1 lần mỗi trận':spell.element==='wood'?({flowerpoison:'Khói tím 6 giây · vùng 2–5 m · 5–15 sát thương/giây trong vùng',vinebind:'18–54 sát thương · trói 2–6 giây',bamboostab:'Lá tre bay tới điểm ngắm · 1–3 đợt, tổng 75–225 sát thương',walnutwall:'Quả rơi và hóa lớn · chắn phía trước, 8–10 giây'})[spell.style]:spell.style==='snowball'?'Tiêu hao 35 tuyết · bám theo mục tiêu được chọn · bị tường cản · vỡ khi chạm':spell.style==='icewall'?'Tường băng trồi lên · 120 độ bền · 8 giây':spell.style==='icefog'?'Phân thân thế mạng · dịch chuyển trong sương · miễn sát thương 0,25 giây':spell.style==='icebind'?'Bắn ngay · đóng băng 3 giây':spell.element==='earth'?({earthspikes:'Chạy ngầm · bật gai khi tới địch · 26 sát thương',earthcraterspikes:'50 sát thương · chông trong hố Địa Bộc Thiên Tinh',earthquake:'5 × 20 sát thương · địa hình gồ ghề thêm 5 giây',earthwall:'130 độ bền · tường cong 10 giây · chặn đường',earthgravity:'60 khi giam + 75 khi rơi · giam 3 giây · hố 1,5 giây sau cú rơi'})[spell.style]:spell.element==='light'?({lightray:'Laser thẳng · 26 / 45,5 sát thương',lightsphere:'8 giây · laser thành 7 sắc · +75% sát thương',lightdome:'Vòm 10 giây · khóa G · tốc độ còn 25%, chạm mép lần đầu choáng 1 giây · laser cộng dồn',lightmirror:'2,5 giây · 120 độ bền · gương phản đòn phía trước',jacob:'Cột sáng từ trời · 150 sát thương · bán kính 3,5 m'})[spell.style]:spell.style==='aircombo'?'4 nhát trong 1 giây':spell.style==='tornado'?'70 sát thương · hất tung 2 giây':spell.style==='windspirit'?'Tinh linh 5 giây · phản chiêu từ phía trước':spell.style==='domain' ? 'Lãnh địa 30 giây · voi nhấn chìm và mở khóa lặn' : spell.style==='shadowclone'?'Tối đa 4 bóng · mỗi lần nâng tối đa 2 chó thành bò':spell.style==='shadowcommand'?'Chó 20 / bò 30 sát thương · bám theo mục tiêu được chọn · bị tường cản':spell.style==='shadowbind'?'90 sát thương · trong lãnh địa nhấn chìm 2 giây':spell.style==='shadowdive'?'Lặn 3 giây · nhìn qua bóng đen mờ, vẫn thi triển':spell.kind === 'attack' ? spell.damage + (spell.count > 1 ? ' × ' + spell.count : '') + ' sát thương' : ['firewall', 'waterwall','windwall'].includes(spell.style) ? spell.shield + ' độ bền · '+spell.duration+' giây · chặn đạn' : spell.shield + ' khiên' + (spell.heal ? ' · hồi ' + spell.heal + ' máu' : ''));
    return '<button class="spell ' + (preparation ? taken ? 'equipped' : '' : i === selected ? 'selected' : '') + '" style="--element:' + spell.color + '" data-' + (preparation ? 'equip="' + spell.id : 'spell="' + i) + '"' + (preparation ? ' aria-pressed="' + taken + '"' : '') + '><span class="spell-icon">' + spellImage(spell) + '</span><div><div class="spell-title">' + spell.name + '<small>' + kind + ' · ' + spell.cost + ' MANA · HỒI CHIÊU ' + spell.cooldown + 's' + (spell.snowCost ? ' · ' + spell.snowCost + ' TUYẾT' : '') + '</small></div><p>' + spellDescription(spell) + (preparation ? '<br>' + stats : '') + '</p><div class="spell-sequence">' + spell.sequence.map(k => '<kbd data-seq="' + k + '">' + k.toUpperCase() + '</kbd>').join('') + '</div></div>' + (preparation ? '<span class="equip-mark">' + (taken ? '✓' : '+') + '</span>' : '') + '</button>';
  }
  function renderLoadout() {
    loadout=availableLoadout(loadout);
    $('loadoutCount').textContent = loadout.length + ' / 5';
    $('loadoutSlots').innerHTML = Array.from({ length: 5 }, (_, i) => {
      const s = spells.find(s => s.id === loadout[i]);
      return s ? '<button class="loadout-slot filled" data-remove="' + s.id + '" style="--element:' + s.color + '" title="Bỏ ' + s.name + '"><b>' + spellImage(s) + '</b><span>' + s.name + '<small>' + (s.kind === 'attack' ? 'Tấn công' : 'Phòng ngự') + '</small></span><i>×</i></button>' : '<div class="loadout-slot empty"><b>' + (i + 1) + '</b><span>Ô chiêu trống</span></div>';
    }).join('');
    const rankOrder={D:-1,C:0,B:1,A:2,S:3,SS:4};
    const visible = spells.filter(s => (filterElement === 'all' || s.element === filterElement) && (filterLearning === 'all' || learnedSpells.has(s.id)===(filterLearning==='learned'))).sort((a,b)=>(rankOrder[a.rank]??-1)-(rankOrder[b.rank]??-1));
    $('spellCatalog').innerHTML = visible.length?visible.map((s, i) => spellMarkup(s, i, true)).join(''):'<p class="catalog-empty" role="status">'+(filterLearning==='unlearned'?'Không có chiêu chưa học.':'Chưa có chiêu đã học.')+'</p>';
    $('selectElementLoadout').hidden=filterElement==='all';
    $('clearLoadout').disabled=loadout.length===0;
    const valid = validateLoadout(loadout);
    $('startButton').disabled = !valid.ok;
    $('loadoutNotice').textContent = loadoutMessage || (valid.ok ? '' : valid.reason);
    document.querySelectorAll('[data-equip]').forEach(el => {
      const locked=journeyLearning&&!learnedSpells.has(el.dataset.equip);
      el.disabled=locked;el.classList.toggle('unlearned',locked);
      if(locked){el.title='Chưa học · Tìm cao nhân trong hành trình để được truyền dạy.';el.querySelector('.equip-mark').textContent='◇';}
      el.onclick=()=>toggleEquip(el.dataset.equip);
    });
    document.querySelectorAll('[data-remove]').forEach(el => el.onclick = () => toggleEquip(el.dataset.remove));
    document.querySelectorAll('[data-element]').forEach(el => el.classList.toggle('active', el.dataset.element === filterElement));
    document.querySelectorAll('[data-kind]').forEach(el => el.classList.toggle('active', el.dataset.kind === filterLearning));
  }
  function toggleEquip(id) {
    if (started) return;
    if(journeyLearning&&!learnedSpells.has(id)){loadoutMessage='Chưa học chiêu này. Hãy tìm cao nhân để được truyền dạy.';renderLoadout();return;}
    if (loadout.includes(id)) { loadout = loadout.filter(x => x !== id); loadoutMessage = ''; }
    else {
      const candidate = [...loadout, id], valid = validateLoadout(candidate);
      if (!valid.ok) loadoutMessage = valid.reason + ' Bỏ một chiêu đã chọn để thay thế.';
      else { loadout = candidate; loadoutMessage = ''; }
    }
    renderLoadout();
  }
  $('elementFilters').innerHTML = '<button data-element="all">Tất cả</button>' + elements.map(el => '<button data-element="' + el.id + '" style="--element:' + el.color + '"><b>' + el.glyph + '</b> ' + el.name + '</button>').join('');
  document.querySelectorAll('[data-element]').forEach(el => el.onclick = () => { filterElement = el.dataset.element; renderLoadout(); });
  document.querySelectorAll('[data-kind]').forEach(el => el.onclick = () => { filterLearning = el.dataset.kind; renderLoadout(); });
  $('presetAttack').onclick = () => { loadout = [...defaultLoadout]; loadoutMessage = ''; renderLoadout(); };
  $('presetDefense').onclick = () => { loadout = ['fire-volley', 'wind-lance', 'earth-barrier', 'water-reflect', 'ice-barrier']; loadoutMessage = ''; renderLoadout(); };
  $('presetFire').onclick = () => { loadout = ['fire-volley', 'fire-lance', 'fire-meteor', 'fire-barrier', 'fire-reflect']; filterElement = 'fire'; filterLearning = 'all'; loadoutMessage = ''; renderLoadout(); };
  $('clearLoadout').onclick = () => { loadout = []; loadoutMessage = ''; renderLoadout(); };
  $('selectElementLoadout').onclick=()=>{
    if(started||filterElement==='all')return;
    loadout=availableLoadout(spells.filter(s=>s.element===filterElement).map(s=>s.id)).slice(0,5);
    filterLearning='all';loadoutMessage='';renderLoadout();
  };
  function renderGuide() {
    $('spellList').innerHTML = rules.spells.map((s, i) => spellMarkup(s, i)).join('');
    $('spellList').style.setProperty('--carried-count',rules.spells.length);
    document.querySelectorAll('[data-spell]').forEach(el => el.onclick = androidInterface()?null:()=>selectSpell(Number(el.dataset.spell)));
  }
  function sealCarriedSpell(i){
    const spell=rules.spells[i];if(!spell||cinematicActive()||!playerActions()||paused||won||darkDomain.transition||player.controlTime>0)return;
    const sequence=rules.sequence,continuing=sequence.length<=spell.sequence.length&&sequence.every((key,index)=>key===spell.sequence[index]);
    if(continuing&&sequence.length===spell.sequence.length){selected=i;updateUI();return;}
    const step=continuing?sequence.length:0;
    if(!continuing){rules.clear();battleMetrics.clear();hands.clearEffects();activePose=-1;}
    selected=i;seal(spell.sequence[step]);
  }
  function selectSpell(i) { if (!rules.spells[i]) return; selected = i; updateUI(); }
  function announce(text, error = false) {
    if(error)touchControls?.notice(text);
    $('message').textContent = text; $('message').style.color = error ? '#ffc28b' : '#c7d5bb'; messageTime = 3.2;
  }
  function playerCastContext(){
    const target=aimedEnemy()?.fighter,pos=playerPos();
    return {burnStacks:target?.burns.length||0,staticStacks:target?.staticStacks||0,woodGarden:natureArts.wood.ready('player',pos),snowFull:natureArts.snowReady('player',pos),snowActive:natureArts.inSnow('player',pos),snowAmount:natureArts.snowAmount('player',pos),earthCrater:!!earthArts.crater('player'),windAirborne:windArts.canCombo('player'),darkDomain:darkDomain.usableAt(pos)||nightDive(),shadowClones:darkDomain.commandable('player').length,shadowCloneCount:darkDomain.cloneCount('player')};
  }
  const targetOnlySpell=spell=>['shadowcommand'].includes(spell.style);
  function canCastPlayerSpell(spell,context=playerCastContext()){
    return playerActions()&&(!roamingCast()||!targetOnlySpell(spell))&&!paused&&!won&&!darkDomain.transition&&player.controlTime<=0&&rules.cooldown<=0&&rules.remaining(spell.id)<=0&&rules.chakra>=spell.cost&&natureArts.canCast('player',spell,playerPos())&&
      (!spell.oncePerMatch||!rules.usedOnce.has(spell.id))&&(!spell.requiresBurn||context.burnStacks)&&(!spell.requiresStatic||context.staticStacks)&&(!spell.requiresGarden||context.woodGarden)&&(!spell.requiresSnowFull||context.snowFull)&&(!spell.requiresDomain||context.darkDomain)&&(!spell.requiresAirborne||context.windAirborne)&&(!spell.requiresCrater||context.earthCrater)&&(!spell.requiresClones||context.shadowClones)&&(spell.style!=='shadowclone'||darkDomain.canSummon('player',spell.maxClones));
  }
  function updateOpportunities(){
    const context=playerCastContext();opportunities=started&&!paused&&!won?battleOpportunities(rules.spells,{
      canCast:s=>canCastPlayerSpell(s,context),burnStacks:context.burnStacks,staticStacks:context.staticStacks,airborne:context.windAirborne,
      incoming:shots.some(s=>s.owner==='enemy'&&s.phase==='flying'&&vlen(vsub(s.p,playerPos()))<12),wall:walls.some(w=>w.owner==='player'&&w.hp>0&&w.life>0),
      sphere:lightArts.optics.some(o=>o.owner==='player'&&o.kind==='sphere'),dome:lightArts.optics.some(o=>o.owner==='player'&&o.kind==='dome'&&lightArts.domeReady(o)&&!o.rays.length),
      lastSpell:lastPlayerSpell,lastCooling:lastPlayerSpell&&rules.remaining(lastPlayerSpell.id)>0
    }):[];
    document.querySelectorAll('[data-spell]').forEach(el=>{const hint=opportunities.find(h=>h.id===rules.spells[Number(el.dataset.spell)]?.id);el.classList.toggle('combo-opportunity',!!hint);if(hint)el.setAttribute('aria-description',hint.text);else el.removeAttribute('aria-description');});
  }
  function selectMatchingSpell(){
    const seq = rules.sequence;
    const matches = s => seq.length && s.sequence.slice(0, seq.length).join('') === seq.join('');
    const matching = rules.spells[selected] && matches(rules.spells[selected]) ? selected : rules.spells.findIndex(matches);
    if (matching >= 0) selected = matching;
    return seq;
  }
  let comboMarkup='';
  function updateUI(dt=0) {
    if(roamingCast()){
      selectMatchingSpell();
      const ready=rules.ready();
      hands.setReady(ready&&canCastPlayerSpell(ready)?ready.element:null);
      updateFieldHud(dt);
      return;
    }
    document.body.classList.toggle('first-person-combat',started&&!fieldBattle()&&!overheadPractice());
    $('practiceHandInset').hidden=!overheadPractice()||!started||paused||won;
    for(const b of adminExitButtons||[])b.hidden=!adventure?.adminEnabled;
    const supply=$('carriedAmmo');supply.hidden=!adventure?.inBattle;$('cycleAmmo').hidden=supply.hidden;if(!supply.hidden){const e=adventure.equipment;supply.textContent=e.shuriken.name+' · '+e.available+' còn lại · '+e.shuriken.damage+' ST';}
    updateSquadHud();
    const seq=selectMatchingSpell();
    const spell = rules.spells[selected] || rules.spells[0];
    const nextComboMarkup=spell.sequence.map((k, i) => '<span class="combo-slot ' + (seq[i] === k ? 'done' : seq.length === i ? 'next' : '') + '">' + k.toUpperCase() + '</span>').join('');
    if(nextComboMarkup!==comboMarkup){$('comboSlots').innerHTML=nextComboMarkup;comboMarkup=nextComboMarkup;}
    $('comboSlots').classList.toggle('long-chain',spell.sequence.length>8);
    $('comboSlots').parentElement.classList.toggle('long-chain',spell.sequence.length>8);
    const ready = rules.ready();
    $('comboLabel').textContent = ready ? 'ẤN HOÀN CHỈNH · ' + ready.name.toUpperCase() : spell.name.toUpperCase() + ' / ' + seq.length + ' / ' + spell.sequence.length + ' ẤN';
    $('castButton').disabled = player.birdCasting||player.lightningBird||cinematicActive()||!started||paused||won||!!darkDomain.transition||player.controlTime>0||(ready?!canCastPlayerSpell(ready):!canUseBasicAttack());
    const attackStatus=ready?(rules.remaining(ready.id)>0?'HỒI '+rules.remaining(ready.id).toFixed(1)+'s':'THI TRIỂN'):revisedArts.charges(player)?'CHÉM BẰNG TAY':'NÉM PHI TIÊU';
    $('castButton').querySelector('span').textContent=attackStatus;
    if($('androidAttack')){$('androidAttack').disabled=$('castButton').disabled;$('androidCastStatus').textContent=attackStatus;}
    // Hand readiness effects follow exactly the same gate as the Space button.
    hands.setReady($('castButton').disabled ? null : ready?.element);
    updateOpportunities();
    if(fieldBattle()){updateFieldHud(dt);return;}
    const aimPoint=practiceAimPoint();
    practiceOverhead.aimAt(aimPoint);
    practiceOverhead.update({showFences:false,fencesEnabled:false,enabled:overheadPractice()&&started,active:started&&!paused&&!won&&!cinematicActive(),aimPoint,spell:ready,available:!$('castButton').disabled,position:playerPos(),target:practiceSpellTarget(ready,aimPoint),heightAt:(x,z)=>earthFloor('player',x,z)});
    document.querySelectorAll('.seal').forEach(el => { el.classList.toggle('active', el.dataset.key === keys[activePose]); el.classList.toggle('pending', seq.includes(el.dataset.key)); });
    const availabilityContext=playerCastContext();
    document.querySelectorAll('[data-spell]').forEach((el, i) => { el.classList.toggle('selected', i === selected);const remaining=rules.remaining(rules.spells[i].id);updateSpellAvailability(el,rules.spells[i],remaining,rules.chakra,!cinematicActive()&&canCastPlayerSpell(rules.spells[i],availabilityContext));el.setAttribute('aria-pressed',String(i===selected));el.classList.toggle('on-cooldown',remaining>0);el.classList.toggle('nature-locked',!natureArts.canCast('player',rules.spells[i]));el.title=!natureArts.canCast('player',rules.spells[i])?(rules.spells[i].untilBattleEnd?'Lãnh địa đang hoạt động':rules.spells[i].oncePerMatch?'Đã dùng một lần trong trận':rules.spells[i].requiresGarden?'Cần gieo vườn bằng chiêu 6 ấn và chờ cây trồi lên':rules.spells[i].requiresSnow?'Cần gọi tuyết trước khi dùng Bão Tuyết':rules.spells[i].snowCost?'Cần gọi mưa tuyết và tích đủ '+rules.spells[i].snowCost+' tuyết':'Cần tích đủ 35 tuyết'):''; el.classList.toggle('domain-locked',!!rules.spells[i].requiresDomain&&!darkDomain.usable&&!nightDive()); el.classList.toggle('combo-locked',!!rules.spells[i].requiresAirborne&&!windArts.canCombo('player')); el.classList.toggle('crater-locked',!!rules.spells[i].requiresCrater&&!earthArts.crater('player')); el.title=rules.spells[i].name+(el.title?' · '+el.title:'')+(rules.chakra<rules.spells[i].cost?' · Không đủ mana':'');el.querySelectorAll('kbd').forEach((k, j) => k.classList.toggle('done', i === selected && seq[j] === k.dataset.seq)); });
  }
  function tone(freq=260,duration=.08,type='sine',volume=.06){gameAudio.tone(freq,duration,type,volume);}
  function clearSeals(){
    if(!playerActions()||paused||won||cinematicActive())return;
    rules.clear();battleMetrics.clear();hands.clearEffects();activePose=-1;announce('Đã xóa chuỗi ấn.');updateUI();
  }
  function seal(key) {
    if(cinematicActive())return;
    if (!playerActions() || paused || won || darkDomain.transition || player.controlTime > 0) return;
    const result = rules.seal(key); activePose = keys.indexOf(key); hands.seal(activePose);if(!player.birdCasting)playerAvatar.seal(); poseAge = 0;
    if(fieldActions())adventure.world.hero.playCombatAction('seal');
    battleMetrics.seal(result.valid,rules.sequence.length);
    $('currentSeal').textContent = key.toUpperCase() + ' / Ấn ' + String(activePose + 1).padStart(2, '0') + ' · ' + names[activePose];
    gameAudio.seal(activePose,result.valid,!!result.ready);
    if (!result.valid) announce('Sai chuỗi. Chỉ dùng các chiêu đã mang vào trận.', true);
    else if (result.ready) {
      if((result.ready.requiresBurn&&!playerCastContext().burnStacks)||(result.ready.requiresStatic&&!playerCastContext().staticStacks)){
        announce(result.ready.requiresBurn?'Cần gây bỏng lên đối thủ trước khi dùng Liệt Diễm Bùng Phát.':'Cần tích tĩnh điện lên đối thủ trước khi dùng Lôi Mạch Tê Liệt.',true);updateUI();return;
      }
      const extendable = rules.spells.some(s => s.sequence.length > rules.sequence.length && s.sequence.slice(0, rules.sequence.length).join('') === rules.sequence.join(''));
      announce(result.ready.untilBattleEnd&&!natureArts.canCast('player',result.ready)?'Lãnh địa đang hoạt động':result.ready.snowCost&&!natureArts.canCast('player',result.ready)?'Cần gọi mưa tuyết và tích đủ '+result.ready.snowCost+' tuyết để thi triển.':result.ready.requiresGarden&&!natureArts.wood.ready('player')?'Cần gieo vườn bằng chiêu 6 ấn và chờ cây trồi lên.':result.ready.oncePerMatch&&!natureArts.canCast('player',result.ready)?'Chiêu này đã dùng một lần trong trận.':result.ready.requiresSnowFull&&!natureArts.snowReady('player')?'Cần tích đủ 35 tuyết để dùng Tuyết táng.':result.ready.requiresCrater&&!earthArts.crater('player') ? 'Cần tạo hố bằng Địa Bộc Thiên Tinh trước.' : result.ready.requiresDomain&&!darkDomain.usable&&!nightDive() ? 'Cần mở U Minh Lĩnh Vực trước khi dùng '+result.ready.name+'.' : result.ready.name + ' đủ ' + result.ready.sequence.length + (androidInterface()?(" ấn: chạm Thi triển"):' ấn: SPACE thi triển') + (extendable ? ', hoặc kết tiếp để dùng chiêu mạnh hơn.' : '.'));

    } else {
      const candidate = rules.spells.find(s => s.sequence.slice(0, rules.sequence.length).join('') === rules.sequence.join(''));
      announce('Ấn ' + rules.sequence.length + ' / ' + (candidate?.sequence.length || rules.spells[selected].sequence.length) + ' — tiếp tục kết ấn');
    }
    updateUI();
    return !!result.ready;
  }
  function practiceAimHeight(point){const target=enemyPos();return activeBoss()&&guardianPhases.phase===2&&Math.hypot(point[0]-target[0],point[2]-target[2])<2.5?target[1]:playerPos()[1];}
  function fieldPointerPoint(){return fieldActions()&&!fieldKeyboardTarget?adventure.pointerAim(fieldBattle()?selectableEnemies():[]):null;}
  function practiceAimPoint(){const locked=lockTarget();if(locked)return [...locked.pos];const cursor=fieldPointerPoint();if(cursor)return cursor;if(!overheadPractice())return volleyTarget('player',playerPos(),aim());const p=practiceOverhead.point();return [p[0],practiceAimHeight(p),p[2]];}
  function aim() { const locked=lockTarget();if(locked){
      const delta=vsub(locked.pos,playerPos());
      return vlen(delta)>.001?vnorm(delta):[-Math.sin(camera.yaw),0,-Math.cos(camera.yaw)];
    }const cursor=fieldPointerPoint();if(cursor)return vnorm(vsub(cursor,playerPos()));if(overheadPractice()){const p=practiceOverhead.point(),dx=p[0]-camera.p[0],dz=p[2]-camera.p[2],dy=practiceAimHeight(p)-playerPos()[1],length=Math.hypot(dx,dy,dz);return length>.001?[dx/length,dy/length,dz/length]:[0,0,-1];}if(fieldActions()){if(adventure.world.cameraView==='third-person'){const yaw=adventure.world.hero.root.rotation.y;return [Math.sin(yaw),0,Math.cos(yaw)];}return adventure.world.camera.getWorldDirection(fieldCameraDirection).toArray();}const cp = Math.cos(camera.pitch); return [-Math.sin(camera.yaw) * cp, Math.sin(camera.pitch), -Math.cos(camera.yaw) * cp]; }
  function earthFloor(owner,x,z){
    if(owner==='player'&&player.carryControlTime>0&&guardianPhases.phase===2){
      const height=guardianPhases.offset.carryHeight;
      if(height>0)return height;
    }
    return earthArts.floor(owner,x,z)+(earthArts.captured(owner)?0:windArts.heightFor(owner==='enemy'?'primary':owner));
  }
  function enemyPos() { if(enemy.birdPosition)return [...enemy.birdPosition];const p=opponent.group.position;return [p.x,activeBoss()&&guardianPhases.phase===2?Math.max(.5,p.y+(opponent.group.userData.height||4)*.55):(adventure?.encounter?.monsterType?opponent.group.userData.height*.58:1.72)+earthFloor('enemy',p.x,p.z)+(flightOffsets.get('primary')?.height||0),p.z]; }
  function playerPos(){
    if(player.birdPosition)return [...player.birdPosition];
    if(fieldActions()){
      const p=adventure.world.hero.root.position;
      const ground=adventure.world.combatFloor(p.x,p.z,p.y);
      return [p.x,1.72+earthFloor('player',p.x,p.z)+(earthArts.captured('player')?0:Math.max(0,p.y-ground)),p.z];
    }
    return [camera.p[0],camera.p[1]+earthFloor('player',camera.p[0],camera.p[2])+(flightOffsets.get('player')?.height||0),camera.p[2]];
  }
  function characterScale(){return PRACTICE_CHARACTER_SCALE;}
  function movementClearance(owner){return (owner==='enemy'&&activeBoss()?3:.65)*characterScale();}
  function combatMovementBounds(owner,from){
    if(fieldBattle()){
      const [x,,z]=adventure.encounter.storyFight||adventure.encounter.pursuit?playerPos():fieldSpawn,limit=22;
      return {key:'field',minX:x-limit,maxX:x+limit,minZ:z-limit,maxZ:z+limit};
    }
    const [,,z]=COMBAT_RING.center,r=COMBAT_RING.radius-ringMargin(owner);
    return {key:'ring',minX:-r,maxX:r,minZ:z-r,maxZ:z+r,limit:p=>projectIntoSpellZone(COMBAT_RING,p,ringMargin(owner))};
  }
  function ringMargin(owner){return Math.min(2.4,movementClearance(owner));}
  function practiceActorPoint(owner,p,from=owner==='player'?camera.p:opponent.group.position.toArray()){
    if(!freeCombatMovement())return p;
    if(owner==='player')p=guardianPhases.constrainMovement(from,p,movementClearance(owner));
    if(fieldBattle()){
      p=fieldZones.limit(owner,from,p);
      return owner==='player'?p:fieldZones.limit(owner,from,fieldEnemyPoint(from,p));
    }
    return projectIntoSpellZone(COMBAT_RING,p,ringMargin(owner));
  }
  function walkGoal(old,stick,distance){
    const point=vadd(old,vmul(stick,distance)),target=lockTarget();
    if(!target)return point;
    // Don't oscillate across the lock point when holding forward at melee range.
    const dx=point[0]-target.pos[0],dz=point[2]-target.pos[2],length=Math.hypot(dx,dz);
    const gap=Math.min(1.35*characterScale(),Math.hypot(old[0]-target.pos[0],old[2]-target.pos[2]));
    if(length>=gap)return point;
    if(length<.001)return old;
    return [target.pos[0]+dx*gap/length,point[1],target.pos[2]+dz*gap/length];
  }
  // Skill motion, knockback and boss offsets can bypass normal locomotion.
  function enforceRing(){
    if(!ringCombat())return;
    const fit=(p,owner)=>projectIntoSpellZone(COMBAT_RING,p,ringMargin(owner));
    camera.p=fit(camera.p,'player');
    for(const a of combatEnemies()){
      const root=a.id==='primary'?opponent.group:squad.root(a.id);
      if(root)root.position.fromArray(fit(root.position.toArray(),'enemy'));
      if(a.fighter.birdPosition)a.fighter.birdPosition=fit(a.fighter.birdPosition,'enemy');
    }
    if(player.birdPosition)player.birdPosition=fit(player.birdPosition,'player');
  }

  function fieldEnemyPoint(from,to){
    const world=adventure.world,ground=world.combatFloor(from[0],from[2],from[1]-1.5);
    const passable=(x,z)=>!world.blocked(x,z)&&Math.abs(world.combatFloor(x,z,ground)-ground)<1.25&&
      !world.traceSolid(from,[x,from[1],z],.22);
    if(passable(to[0],to[2]))return to;
    if(Math.abs(to[0]-from[0])>1e-6&&passable(to[0],from[2]))return [to[0],to[1],from[2]];
    if(Math.abs(to[2]-from[2])>1e-6&&passable(from[0],to[2]))return [from[0],to[1],to[2]];
    return from;
  }
  const fieldChaseRoutes=new Map();
  function needsFieldChase(position,visible,range=12){
    if(!fieldBattle()||!adventure.encounter.storyFight&&!adventure.encounter.pursuit)return false;
    const hero=adventure.world.hero.root.position;
    return !visible||Math.hypot(position[0]-hero.x,position[2]-hero.z)>range;
  }
  function chaseFieldEnemy(dt,id,position,visible,range=12){
    if(!needsFieldChase(position,visible,range)){fieldChaseRoutes.get(id)?.clear();return null;}
    if(!fieldChaseRoutes.has(id))fieldChaseRoutes.set(id,createFieldPath());
    const route=fieldChaseRoutes.get(id),world=adventure.world,hero=world.hero.root.position;
    const slow=earthArts.slowAt(position[0],position[2])*lightArts.slowAt('enemy',position)*natureArts.slowAt('enemy',position);
    const step=route.next(dt,[position[0],position[2]],[hero.x,hero.z],findPath,world.navigationBlocked(world.surface),revisedArts.speed(squad.fighter(id)||enemy,ENEMY_MOVE_SPEED)*slow);
    if(!step)return position;
    const goal=[step[0],position[1],step[1]],next=practiceActorPoint('enemy',lightArts.constrainMovement('enemy',position,earthArts.move(position,goal)),position);
    if(Math.hypot(next[0]-position[0],next[2]-position[2])<.001)route.retry();
    return next;
  }

  function windActors(){return [{id:'player',owner:'player',pos:playerPos(),height:playerAvatar.group.userData.height*characterScale(),hitboxScale:characterScale(),dir:aim(),fighter:player},...combatEnemies().map(a=>({...a,dir:vnorm(vsub(playerPos(),a.pos))}))];}
  function reflectWind(shot){
    if(!windArts.redirect(shot,windActors()))return false;
    if(dragonView?.shot===shot)clearDragonView();if(meteorView?.shot===shot)clearMeteorView();if(waveView?.shot===shot)clearWaveView();
    if(shot.owner==='player'){announce('Phong Linh Triệu Hoán đã thổi chiêu ngược lại!');cameraImpacts.trigger('reflect',.65);}
    return true;
  }
  function launch(spell,owner,pos,dir,sourceProfile=null,prelude=null){
    if(owner!=='enemy'||spell.element==='weapon'||spell.style==='shuriken')return launchImmediate(spell,owner,pos,dir,sourceProfile,prelude);
    const sourceId=sourceProfile?.actorId||'primary',fighter=sourceProfile?.fighter||enemy,target=[...playerPos()],origin=[...pos],direction=[...dir];
    const execute=point=>{const oldPoint=enemyCastPoint,before=shots.length,cloneSerial=darkDomain.serial;enemyCastPoint=point;
      let result;try{result=launchImmediate(spell,owner,origin,direction,sourceProfile);}finally{
        for(const shot of shots.slice(before)){shot.sourceId=sourceId;if(point&&shot.style==='volley'&&shot.element==='fire'){shot.aimedTargetId=null;shot.target=[...point];}}
        for(const clone of darkDomain.clones)if(clone.id>cloneSerial)clone.summonerFighter=fighter;enemyCastPoint=oldPoint;
      }
      const spawned=shots.slice(before);
      return {result,released:()=>!spawned.length||spawned.some(shot=>!shots.includes(shot)||!['staged','forming','emerging','gathering','blooming'].includes(shot.phase))};
    };
    if(spell.id?.startsWith('guardian-')||sourceId==='primary'&&activeBoss()&&guardianPhases.phase>1)return execute(null).result;
    return ninjaWarnings.queue({spell:natureArts.empower('enemy',spell),sourceId,origin,target,valid:()=>fighter.hp>0&&fighter.controlTime<=0&&!won,execute});
  }
  function launchImmediate(spell,owner,pos,dir,sourceProfile=null,prelude=null){
    const result=resolveTechnique(spell,owner,pos,dir,sourceProfile,prelude);
    if(result!==false){
      sealEffects.cast(spell,pos,dir);
      if(owner==='enemy'&&spell.element!=='weapon'){
        if(sourceProfile?.actorId&&sourceProfile.actorId!=='primary')squad.cast(sourceProfile.actorId,spell.style);
        else opponent.cast(spell);
      }
    }
    return result;
  }
  function resolveTechnique(spell, owner, pos, dir, sourceProfile=null, prelude=null) {
    const shape=owner==='player'&&fieldActions()?spellAimShape(spell,pos,practiceAimPoint(),undefined,true):null;
    const directional=shape?.kind==='direction'?shape:null;
    if(directional)dir=directional.direction;
    const fieldEnd=directional?.center;
    spell={...spell,speed:(spell.speed||0)*PROJECTILE_SPEED_MULTIPLIER};
    if(owner==='enemy')spell=scaleEnemySpell(spell,((sourceProfile?opponentDamageMultiplier(sourceProfile):bossDamageMultiplier())+(tournamentBattle()?battleOpponent.tournamentStats.elementBonuses?.[spell.element]||0:0))/baseEnemyDamageMultiplier());
    gameAudio.cast(spell,owner!=='player');
    if(!natureArts.canCast(owner,spell,pos))return false;
    spell=natureArts.empower(owner,spell);if(owner==='player')playerAvatar.cast(spell);
    const casterId=owner==='player'?'player':sourceProfile?.actorId||'primary';
    const caster={id:casterId,owner,pos,fighter:owner==='player'?player:sourceProfile?.fighter||enemy};
    if(owner==='player'&&spell.style==='windslash')windCastTime=animationTime;
    if(owner==='player'&&guardianPhases.arena?.id==='water'&&spell.element==='water')spell={...spell,lake:true};
    if(owner==='player'&&counterCast(guardianPhases.arena,spell))return true;
    const replacement=revisedArts.create(spell,caster,()=>owner==='player'?practiceAimPoint():(enemyCastPoint||playerPos()),dir);
    if(replacement!==null){
      if(replacement&&owner==='player'&&['lightning-volley','water-volley'].includes(spell.id)){
        cancelSword();practiceOverhead.stop();dashBoost.cancelDash();
      }
      return replacement;
    }
    if(spell.style==='waterbubbles'){
      waterBubbles.cast(owner,spell,roamingCast()?practiceAimPoint():owner==='enemy'&&enemyCastPoint?[...enemyCastPoint]:owner==='player'&&fieldBattle()?aimedEnemy()?.pos||practiceAimPoint():owner!=='player'?playerPos():natureArts.perceivedPosition(owner,windActors()));
      if(owner==='player')announce('Thủy Bộc Phá Không · 4 bong bóng nổ lần lượt ở giây 0,25; 0,5; 0,75; 1.');
      return true;
    }
    if(['ignite','discharge'].includes(spell.style)){
      if(owner==='enemy'&&enemyCastPoint&&Math.hypot(playerPos()[0]-enemyCastPoint[0],playerPos()[2]-enemyCastPoint[2])>1.7+.54*(characterScale()-1))return false;
      const actor=owner==='player'?aimedEnemy():null,victim=actor?.fighter||player,target=actor?.pos||playerPos();
      if(owner==='player'&&!actor)return false;
      if(spell.style==='ignite'){
        const ignition=victim.ignite();if(!ignition)return false;
        impact({owner,victimId:actor?.id,element:'fire',style:'ignite',damage:ignition.damage*(spell.enemyDamageScale??1),v:vnorm(vsub(target,pos)),color:spell.color,unreflectable:true},target);
      }else{
        const discharge=victim.discharge();if(!discharge)return false;
        if(!actor||actor.id==='primary')interruptActor(owner==='player'?'enemy':'player');
        sealEffects.emit('lightning-barrier',target,1.21,.47);
        effects.lightningArts.blast(target,.45+discharge.stacks*.22,quality);
        if(owner==='player')announce('Lôi Mạch Tê Liệt · choáng '+discharge.stun+'s, từ tính '+discharge.magnetic+'s');
      }
      return true;
    }
    if(['wood','ice'].includes(spell.element)){
      const castActors=windActors().map(a=>owner==='enemy'&&enemyCastPoint&&a.owner==='player'?{...a,pos:[...enemyCastPoint]}:a);
      const region=(isDomainSpell(spell.style)||fieldActions()&&spell.style==='icefog')?openFieldZone(spell.style,owner,pos,spell.duration):null;
      const firstShot=shots.length;
      const ice=owner==='player'&&spell.style==='icebind'&&guardianPhases.arena?.id==='ice'?guardianPhases.arena:null;
      const pair=ice?.memory.pair;
      const gate=pair&&pair.a===ice.action&&!pair.entry.dead&&!pair.exit.dead?vadd(pair.entry.p,[0,1,0]):null;
      const art=natureArts.cast(owner,spell,pos,dir,castActors,walls,shots,(roamingCast()&&['woodseed','snowball'].includes(spell.style)||['bamboostab','icebind','vinebind'].includes(spell.style))?(gate||fieldEnd||volleyTarget(owner,pos,dir)):undefined,spell.style==='snowball'?(owner==='player'?aimedEnemy()?.id:'player'):undefined,region);
      if(art===false&&region){fieldZones.remove(region);syncFieldArena();}
      if(art!==null){
        if(fieldEnd)for(const shot of shots.slice(firstShot)){
          if(!shot.target)continue;
          if(shot.style==='icebind'){
            shot.p=fieldLaunchOrigin(pos,shot.p,shot.size,fieldEnd);shot.old=[...shot.p];
            shot.v=vmul(vnorm(vsub(shot.target,shot.p)),spell.speed);
          }
          shot.fieldRange=vlen(vsub(shot.target,shot.p));
        }
        return art;
      }
    }
    if(spell.element==='earth'){
      // Ground attacks track the footprint, independent of the highlighted joint.
      if(owner==='player'&&spell.style==='earthspikes'&&guardianPhases.arena?.id==='earth')dir=vnorm(vsub(enemyPos(),pos));
      const art=earthArts.cast(owner,spell,pos,dir,windActors(),walls,owner!=='player'?(enemyCastPoint||playerPos()):practiceSpellTarget(spell));if(!art)return false;
      if(owner==='player'){
        clearWindView();clearDragonView();clearMeteorView();clearWaveView();cameraImpacts.trigger('defense',.6);
        if(spell.style==='earthgravity'){
          art.coreRaised=!!prelude;
        }
      }
      return true;
    }
    if(spell.element==='light'&&spell.style!=='jacob'){
      if(owner==='player'){clearWindView();clearDragonView();clearMeteorView();clearWaveView();cameraImpacts.reset();}
      if(['lightsphere','lightdome','lightmirror'].includes(spell.style))lightArts.place(owner,spell,pos,dir,windActors(),owner!=='player'?(enemyCastPoint||playerPos()):practiceSpellTarget(spell));
      else{
        const offset=vadd(vadd(pos,vmul(dir,.6)),vmul(vnorm([-dir[2],0,dir[0]]),.24));offset[1]-=.16;
        const origin=fieldLaunchOrigin(pos,offset,.07,fieldEnd);
        const target=fieldEnd||volleyTarget(owner,pos,dir),delta=vsub(target,origin);
        lightArts.fire(owner,fieldEnd?{...spell,range:vlen(delta)}:spell,origin,vnorm(delta));
      }
      return true;
    }
    if(spell.style==='domain'){
      if(!usesWindCamera())clearWindView();
      clearDragonView();clearMeteorView();setWorldFov(baseFov);hands.clearEffects();
      const region=openFieldZone('domain',owner,pos,spell.duration);
      const begun=darkDomain.beginRegional(region);
      if(begun){
        const summon=spells.find(s=>s.id==='dark-orb');
        darkDomain.startSummoning(owner,caster.fighter,summon,pos,region);
        const arena=guardianPhases.arena;
        if(owner==='player'&&arena?.id==='dark'){
          const start=[...arena.body],end=vadd(pos,vmul(dir,2));
          const wolf=darkDomain.summonClone(owner,end,enemyPos(),summon,null,player,darkDomain.summoning.at(-1),true);
          wolf.stolenFrom=start;guardianTransfer(arena,start,[end[0],0,end[2]],'stolen',.45);
        }
      }
      return begun;
    }
    if(spell.element==='dark'){
      // The falling elephant applies its hit inside DarkDomain, outside impact().
      if(spell.style==='shadowbind')spell={...spell,damage:spell.damage*(owner==='player'?damageMultiplierFor(battlePlayerStats,spell.element)*(activeBoss()?guardianPhases.damageMultiplier():1):baseEnemyDamageMultiplier())};
      const victim=owner==='player'?(aimedEnemy()||{owner:'enemy',pos:practiceAimPoint()}):{id:'player',owner:'player',pos:[...(enemyCastPoint||playerPos())],fighter:player};
      if(owner==='player'&&spell.style==='shadowdive'&&nightDive())spell={...spell,requiresDomain:false};
      const result=darkDomain.cast(spell,owner,pos,dir,owner!=='player'&&spell.style==='shadowbind'?(enemyCastPoint||playerPos()):owner==='player'&&spell.style==='shadowbind'?practiceAimPoint():volleyTarget(owner,pos,dir),owner==='player'?player:enemy,victim);
      if(result&&spell.style==='shadowdive'&&owner==='player'){
        if(!usesWindCamera())clearWindView();
        clearDragonView();clearMeteorView();clearWaveView();setWorldFov(baseFov);cameraImpacts.reset();
      }
      return result;
    }
    if(spell.style==='aircombo'){
      const lifted=windArts.comboTarget(owner,owner==='player'?aimedEnemy()?.id:undefined);
      const victim=lifted&&damageActors().find(a=>a.id===lifted.victimId);
      if(!victim)return false;
      const a=fieldZones.arena();
      if(a&&insideSpellZone(a,pos)!==insideSpellZone(a,victim.pos))return false;
      const root=victim.id==='player'?(fieldActions()?adventure.world.hero.root:playerAvatar.group):
        victim.id==='primary'?opponent.group:squad.root(victim.id);
      const front=root?[Math.sin(root.rotation.y),0,Math.cos(root.rotation.y)]:[0,0,1];
      if(owner==='player'){
        cancelSword();
        if(fieldActions()){adventure.stopFieldPath();fieldDash.cancelDash();}
        else{practiceOverhead.stop();dashBoost.cancelDash();}
      }
      return windArts.combo(owner,spell,lifted.victimId,caster,front);
    }
    if(spell.style==='windspirit'){
      const spirit=windArts.summon(owner,spell,pos,dir,casterId,prelude?.spirit);
      if(owner==='player'&&spellCameraEnabled&&windCameraEnabled&&!overheadPractice()){
        clearWindView();clearDragonView();clearMeteorView();clearWaveView();cameraImpacts.reset();setWorldFov(baseFov);
        windView={spirit,from:camera3d.quaternion.clone(),fromPosition:camera3d.position.clone(),phase:'summoning'};handsPass.enabled=false;document.body.classList.add('wind-camera');
      }
      return true;
    }
    if (spell.kind === 'defense') {
      if (owner === 'player') cameraImpacts.trigger('defense');
      if(spell.style==='stormfield') {
        for(let i=fields.length-1;i>=0;i--)if(fields[i].owner===owner)fields.splice(i,1);
        const center=damageActors().find(a=>a.fighter===caster.fighter)?.pos||pos;
        const target=owner==='player'?aimedEnemy()?.pos||vadd(center,dir):playerPos();
        const p=spellAimShape(spell,center,target).center;
        p[1]=earthArts.heightAt(p[0],p[2])+.08;
        fields.push({owner,p,haste:1.25,radius:spell.fieldRadius,height:spell.fieldHeight,slowFactor:spell.slowFactor,life:spell.duration,age:0});
        return;
      }
      if (['firewall', 'waterwall','windwall'].includes(spell.style)) {
        const normal = vnorm([dir[0], 0, dir[2]]);
        // Casting another wall replaces this owner's previous wall.
        for (let i = walls.length - 1; i >= 0; i--) if (walls[i].owner === owner) walls.splice(i, 1);
        const p = vadd(pos, vmul(normal, 3)); p[1] = spell.style === 'waterwall' ? pos[1] : 0;
        walls.push({ owner, element: spell.element, p, normal, radius: spell.wallRadius, width: spell.wallWidth, height: spell.wallHeight, hp: spell.shield, life: spell.duration });
        burst([p[0], .15, p[2]], 24, 1.5, spell.color); return;
      }
      (owner === 'player' ? player : enemy).defend(spell); burst(pos, 20, .9, spell.color); return;
    }
    if (spell.style === 'tsunami') {
      const normal = vnorm([dir[0], 0, dir[2]]), p = [pos[0], (fieldActions()?earthArts.heightAt(pos[0],pos[2]):0)+.03, pos[2]];
      const shot = { p, old: [...p], origin: [...p], v: vmul(normal, spell.speed), normal, width: spell.waveWidth, height: spell.waveHeight, depth: 7,
        phase: 'gathering', introStage: 'pool', growthTime: waveGrowthTime, growth: 0, flightAge: 0,
        size: spell.size, damage: spell.damage, style: spell.style, element: spell.element, color: spell.color,
        owner, unreflectable: true, reflected: false, life: 5, trail: 0, age: 0, carried: [],targetMode:'all-opponents',hitOwner:owner,hitActors:new Set(),fieldRange:fieldEnd?Math.hypot(fieldEnd[0]-p[0],fieldEnd[2]-p[2])-4.5:undefined };
      shots.push(shot);
      if(prelude?.wave)effects.waterArts.adoptWave(shot,prelude.wave);
      if (owner === 'player') beginWaveView(shot);
      return;
    }
    if(['thunder','jacob'].includes(spell.style)) {
      const target=owner!=='player'?[...(enemyCastPoint||playerPos())]:practiceAimPoint();target[1]=earthArts.heightAt(target[0],target[2])+.08;
      const cloudPoint=[target[0],44,target[2]],chargeTime=.45,returnTime=.2,impactTime=1;
      const strikeTime=spell.style==='jacob'?.65:impactTime;
      const shot={p:[...cloudPoint],old:[...cloudPoint],v:[0,0,0],target,cloudPoint,
        chargeTime,skyTime:chargeTime,returnTime,descentTime:impactTime-strikeTime,strikeTime,impactTime,totalTime:impactTime+(spell.style==='jacob'?1.1:.85),
        preludeAge:0,phase:'charging',age:0,life:3,damage:spell.damage,blastRadius:spell.blastRadius,size:spell.size,
        style:spell.style,element:spell.element,color:spell.color,owner,unreflectable:true,reflected:false,trail:0};
      shots.push(shot);if(owner==='player')beginMeteorView(shot);tone(65,.45,'sawtooth',.05);return;
    }
    if (spell.style === 'meteor') {
      const target = owner!=='player'?[...(enemyCastPoint||playerPos())]:practiceAimPoint();target[1]=earthArts.heightAt(target[0],target[2])+.08;
      const skyStart = meteorStart(target);
      const totalTime = 1;
      const velocity = vmul(vsub(target, skyStart), 1 / totalTime);
      const cloudParamTime = (65 - 42) / -velocity[1];
      const cloudBreakTime = cloudParamTime;
      const cloudPoint = vadd(skyStart, vmul(velocity, cloudParamTime));
      const flightDuration=totalTime;
      // Finish the camera return before faster meteors reach the ground.
      const cameraScale=Math.min(1,flightDuration*.8/(meteorSkyTime+meteorReturnTime));
      const skyTime=meteorSkyTime*cameraScale,returnTime=meteorReturnTime*cameraScale;
      const shot = { p: [...skyStart], old: [...skyStart], v: velocity, target,
        skyStart, totalTime, cloudPoint, cloudBreakTime, phase: 'sky', preludeAge: 0,
        skyTime, returnTime, fallAge: 0, blastRadius: spell.blastRadius, unreflectable: true,
        size: spell.size, damage: spell.damage, style: spell.style, element: spell.element, color: spell.color, owner, reflected: false, life: flightDuration + .5, fallTime: flightDuration-skyTime-returnTime, trail: 0, age: 0 };
      shots.push(shot);
      if(prelude?.meteor)effects.arts.adoptMeteor(shot,prelude.meteor);
      if (owner === 'player') beginMeteorView(shot);
      tone(72, .6, 'sawtooth', .055); return;
    }
    if (spell.style === 'dragon') {
      // Formation is part of the spell itself; speech and chakra consumption start immediately.
      const p=fieldLaunchOrigin(pos,vadd(pos,vmul(dir,5)),spell.size,fieldEnd);
      shots.push({ p, old: [...p], origin: [...p], v: vmul(dir, spell.speed),target:fieldEnd,fieldRange:fieldEnd?vlen(vsub(fieldEnd,p)):undefined,
        phase: 'forming', formation: dragonFormation, uncoil: dragonUncoil, flightAge: 0,
        size: spell.size, damage: spell.damage, style: spell.style, element: spell.element,
        color: spell.color, owner, reflected: false, life: 4, trail: 0, age: 0 });
      return;
    }
    if (spell.element === 'fire' && spell.style === 'volley') {
      const point=fieldEnd||volleyTarget(owner,pos,dir);
      const {target,aimedTargetId}=fieldEnd||owner==='player'?{target:point,aimedTargetId:null}:captureVolleyAim(pos,dir,point,volleyAimActors(owner));
      for (let i = 0; i < spell.count; i++) {
        const shot = { p: [...pos], old: [...pos], v: [0, 0, 0], target: [...target], aimedTargetId, fieldEnd, rowIndex: i,
          castDirection: [...dir], phase: 'staged', holdTime: spell.holdTime,
          releaseAt: spell.holdTime + i * spell.salvoInterval, flightAge: 0,
          size: spell.size, speed: spell.speed, damage: spell.damage, style: spell.style, element: spell.element, color: spell.color,
          owner, reflected: false, life: 4, trail: 0, age: 0 };
        positionVolley(shot); shot.old = [...shot.p]; shots.push(shot);
      }
      return;
    }
    const right = vnorm([-dir[2], 0, dir[0]]);
    if(spell.element==='lightning'&&['lance','bird'].includes(spell.style)) {
      const target=fieldEnd||volleyTarget(owner,pos,dir),offset=vadd(vadd(pos,vmul(dir,spell.style==='bird'?5:.85)),vmul(right,spell.style==='lance'?.85:0));
      offset[1]+=spell.style==='bird'?.3:-.1;
      const p=fieldLaunchOrigin(pos,offset,spell.size,fieldEnd);
      shots.push({p,old:[...p],v:vmul(vnorm(vsub(target,p)),spell.speed),target,fieldRange:fieldEnd?vlen(vsub(target,p)):undefined,size:spell.size,damage:spell.damage,style:spell.style,
        origin:[...p],phase:spell.style==='bird'?'forming':'flying',formation:dragonFormation,flightAge:0,
        element:spell.element,color:spell.color,owner,reflected:false,life:4,trail:0,age:0});
      if(owner==='player')cameraImpacts.trigger('orb');return;
    }
    if (owner === 'player') cameraImpacts.trigger('orb');
    for (let i = 0; i < spell.count; i++) {
      const spread = (i - (spell.count - 1) / 2) * .12;
      const d = vnorm(vadd(dir, vmul(right, spread)));
      const p=fieldLaunchOrigin(pos,vadd(pos,vmul(d,.85)),spell.size,fieldEnd);
      const distance=fieldEnd?dot(vsub(fieldEnd,p),dir)/dot(d,dir):undefined;
      shots.push({ p, old: [...p], v: vmul(d, spell.speed),fieldRange:distance,target:distance===undefined?undefined:vadd(p,vmul(d,distance)),size: spell.size, damage: spell.damage, controlDuration: spell.controlDuration, style: spell.style, element: spell.element, color: spell.color, owner, reflected: false, life: 4, trail: 0, age: 0 });
    }
  }
  function throwCompanionShuriken(target,origin){
    const point=natureArts.perceivedPosition('player',[target]);
    const weapon={...SealGameCore.shuriken,damage:3,color:'#ad99d5'};
    // Allied projectiles use the same weapon multiplier at impact, without consuming player ammo.
    launchShuriken('player',weapon,origin,vnorm(vsub(point,origin)),{actorId:'ha-ly'},{...target,pos:point});
  }
  function updateCampaignAlly(dt){
    const ring=ringCombat()?COMBAT_RING:null,focus=ring?lockTarget():null;
    const pos=playerPos();
    const forward=focus?vsub(focus.pos,pos):ring?[-Math.sin(camera.yaw),0,-Math.cos(camera.yaw)]:
      adventure.world.camera.getWorldDirection(new T.Vector3()).toArray();
    const targets=selectableEnemies().filter(a=>a.id!=='primary'||guardianPhases.lockable());
    // Hạ Ly follows on the arena floor even while the player is carried.
    if(player.carryControlTime>0)pos[1]=1.72+earthArts.heightAt(pos[0],pos[2]);
    campaignAlly.update(dt,animationTime,targets,player,pos,throwCompanionShuriken,!testAIDisabled,{forward,ring,focusId:focus?.id});
  }
  function launchShuriken(owner,weapon,pos,dir,sourceProfile=null,explicitTarget=null){
    if(owner==='enemy'&&revisedArts.useSword(sourceProfile?.fighter||enemy,{owner,pos},dir)){
      if(!sourceProfile)opponent.rig.cast();
      return weapon;
    }
    if(owner==='enemy')weapon={...weapon,damage:weapon.damage*(sourceProfile?opponentDamageMultiplier(sourceProfile):bossDamageMultiplier())/baseEnemyDamageMultiplier()};
    gameAudio.shuriken(owner!=='player');
    if(!sourceProfile){
      if(owner==='player')playerAvatar.throwWeapon();else opponent.throwWeapon();
    }
    const infused=weapon,point=explicitTarget?.pos||(owner==='player'?practiceAimPoint():volleyTarget(owner,pos,dir)),designatedId=null;
    const locked=explicitTarget||selectShurikenTarget(pos,dir,point,volleyAimActors(owner),{pointAim:owner==='player',designatedId}),target=locked?[...locked.pos]:point,side=vnorm([-dir[2],0,dir[0]]),p=vadd(vadd(pos,vmul(dir,.7)),vmul(side,.15));p[1]-=.12;
    shots.push({owner,sourceId:sourceProfile?.actorId,element:'weapon',shurikenType:weapon.shurikenType||'iron',energy:true,waterInfused:!!infused.waterInfused,style:'shuriken',phase:'flying',aimedTargetId:locked?.id??null,homingTargetId:locked?.id??null,homingOwner:owner,p,old:[...p],v:vmul(vnorm(vsub(target,p)),infused.speed),size:infused.size,damage:infused.damage,color:weapon.color||'#707983',life:4,age:0,flightAge:0,trail:0,reflected:false});
    return infused;
  }
  function volleyAimActors(owner){return [...windActors(),...retreatingEnemies()].filter(a=>a.owner!==owner&&a.fighter.hp>0&&(a.id!=='primary'||owner!=='player'||guardianPhases.lockable())).map(a=>({...a,pos:natureArts.perceivedPosition(owner,[a])}));}
  function volleyTarget(owner, pos, dir) {
    if(owner==='enemy'&&enemyCastPoint)return [...enemyCastPoint];
    if(owner==='player'){const point=fieldPointerPoint();if(point)return point;}
    if(owner==='player'&&fieldBattle()&&!selectableEnemies().length)return vadd(pos,vmul(dir,24));
    if(roamingCast()&&owner==='player'){
      const eye=adventure.world.camera.position.toArray(),end=vadd(eye,vmul(dir,31));
      return adventure.world.traceSolid(eye,end,.025)||end;
    }
    const opponentPosition = owner==='player'&&adventure?.encounter?.squad?aimedEnemy().pos:natureArts.perceivedPosition(owner,windActors());
    const delta = vsub(opponentPosition, pos), along = dot(delta, dir);
    if ((owner!=='player'||guardianPhases.lockable())&&along > 0 && vlen(vsub(delta, vmul(dir, along))) < .65*characterScale()) return vadd(pos, vmul(dir, along));
    const distance = dir[1] < -.025 ? clamp(-pos[1] / dir[1], 1, 55) : 31;
    return vadd(pos, vmul(dir, distance));
  }
  function practiceSpellTarget(spell,aimPoint=practiceAimPoint()){
    if(roamingCast())return spell?.style==='earthcraterspikes'?earthArts.crater('player')?.center||aimPoint:aimPoint;
    if(['snowball','shadowcommand'].includes(spell?.style))return aimedEnemy()?.pos||aimPoint;
    if(spell&&['waterbubbles','ignite','discharge','woodseed','aircombo'].includes(spell.style))return aimedEnemy()?.pos||aimPoint;
    if(spell?.style==='earthcraterspikes')return earthArts.crater('player')?.center||practiceOverhead.point();
    return aimPoint;
  }
  function positionVolley(shot) {
    const x = (shot.rowIndex - 1) * .28;
    if (shot.owner === 'player') {
            if(shot.fieldEnd){
        const axis=shot.castDirection,right=[-axis[2],0,axis[0]];
        const pos=playerPos(),offset=vadd(pos,vadd(vmul(axis,1.1),vmul(right,x)));offset[1]-=.06;
        shot.p=fieldLaunchOrigin(pos,offset,shot.size,shot.fieldEnd);
      }else{
        const local=new T.Vector3(x,-.06,-1.1).applyEuler(new T.Euler(camera.pitch,camera.yaw,0,'YXZ'));
        shot.p=vadd(playerPos(),local.toArray());
      }
    } else {
      const right = vnorm([-shot.castDirection[2], 0, shot.castDirection[0]]);
      shot.p = vadd(vadd((squad.position(shot.sourceId)||enemyPos()), vmul(shot.castDirection, 1.1)), vmul(right, x)); shot.p[1] += .15;
    }
  }
  const fieldCameraDirection=new T.Vector3();
  function traceCombatTerrain(start,end,padding=.04){return (fieldActions()?adventure.world.traceSolid(start,end,padding):null)||earthArts.intersectTerrain(start,end,padding);}
  function stepWindFlight(combo,target,time,striking){
    const {caster}=combo,playerCast=caster.owner==='player',motion=airSwordFrame(combo,target,time/combo.duration);
    const [x,y,z]=motion.destination,from=combo.position||caster.pos;
    const floor=earthArts.heightAt(x,z),feet=Math.max(floor,y-1.72);
    const arena=fieldZones.arena();
    if(arena&&insideSpellZone(arena,from)!==insideSpellZone(arena,motion.destination))return false;
    if(traceCombatTerrain(from,motion.destination,.13)||walls.some(w=>w.hp>0&&intersectFireWall(from,motion.destination,w,.12)))return false;
    if(playerCast&&fieldActions()){
      if(!adventure.world.moveCombatFlight(x,feet,z))return false;
      syncFieldPlayer();
    }else{
      flightOffsets.set(caster.id,{height:feet-floor});
      if(playerCast){camera.p[0]=x;camera.p[2]=z;moveTargetX=x;}
      else{
        const root=caster.id==='primary'?opponent.group:squad.root(caster.id);
        if(!root)return false;
        root.position.x=x;root.position.z=z;root.rotation.y=Math.atan2(motion.facing[0],motion.facing[2]);
      }
    }
    combo.position=[x,feet+1.72,z];
    if(playerCast){
      motion.serial=combo.serial;
      motion.origin=combo.from;
      motion.focus=[...target];
      motion.focus[1]+=(opponent.group.userData.height||2)*characterScale()*.6-1.72;
      airSword=motion;
      const blade=poseSwordAvatar(motion);
      const [live,recovery]=SWORD_SWINGS[motion.index].active;
      if(blade&&motion.age>=live-.012&&motion.age<=recovery+.045)
        swordTrails.sample('air-'+combo.serial+'-'+motion.side,blade,.88,true);
    }
    if(striking&&traceCombatTerrain(combo.position,target,.08))return false;
    if(striking){
      // Consume a charge only when a cut actually reaches its target.
      const edgeDirection=vnorm(vsub(target,combo.position));
      if(!revisedArts.useSword(caster.fighter,{owner:caster.owner,pos:combo.position},edgeDirection))
        gameAudio.windSlash(!playerCast);
      impactSparks(target,7,2.1,'#baffed');
      if(playerCast)swordCamera.trigger('sword',.43,swordScreenDirection(motion.facing,.12));
      else windArts.cut(target,motion.side+1);
    }
    return motion.facing;
  }
  function landWindFlight(combo){
    if(combo.from&&combo.caster&&!fieldActions()){
      const [x,,z]=combo.from,id=combo.caster.id;
      if(id==='player'){camera.p[0]=moveTargetX=x;camera.p[2]=z;moveDirection=0;}
      else{
        const root=id==='primary'?opponent.group:squad.root(id);
        if(root){root.position.x=x;root.position.z=z;}
      }
      flightOffsets.delete(id);
    }
    const flight=flightOffsets.get(combo.caster?.id);
    if(flight){flight.landing=0;flight.startHeight=flight.height;}
    if(combo.caster?.owner==='player'&&airSword?.serial===combo.serial){
      airSword=null;adventure?.world.endCombatFlight();
    }
  }
  function fieldLaunchOrigin(origin,offset,size,end){
    return end&&traceCombatTerrain(origin,offset,Math.min(size||.04,.15))?[...origin]:offset;
  }
  function fieldOpponentSpawn(source){
    const world=adventure.world,p=world.hero.root.position,axes=world.movementAxes();
    if(source&&Math.hypot(source[0]-p.x,source[2]-p.z)>.8)return source;
    const yaw=Math.atan2(axes.forward[0],axes.forward[1]);
    for(const offset of [0,.55,-.55,1.2,-1.2,Math.PI]){
      const x=p.x+Math.sin(yaw+offset)*5.5,z=p.z+Math.cos(yaw+offset)*5.5,y=world.combatFloor(x,z,p.y);
      if(!world.blocked(x,z)&&Math.abs(y-p.y)<1.5&&!world.traceSolid([p.x,p.y+1.5,p.z],[x,y+1.5,z],.1))return [x,y,z];
    }
    return source||[p.x+axes.forward[0]*2,p.y,p.z+axes.forward[1]*2];
  }
  function syncFieldPlayer(){
    const p=adventure.world.hero.root.position,view=adventure.world.cameraState();
    camera.p[0]=p.x;camera.p[2]=p.z;camera.yaw=view.yaw;camera.pitch=-view.pitch;
  }
  function resetFieldResources(){if(roamMap!==null)clearRoamingArts();roamMap=null;fieldMana=null;fieldCooldowns={};fieldGlobalCooldown=fieldWeaponCooldown=0;fieldDash.reset();}
  const fieldMapKey=()=>JSON.stringify([adventure.village,adventure.world.interior?.id]);
  function storeFieldResources(){
    fieldMana=rules.chakra;fieldCooldowns={...rules.cooldowns};
    fieldGlobalCooldown=rules.cooldown;fieldWeaponCooldown=rules.shurikenCooldown;
  }
  function restoreFieldResources(){
    rules.chakra=Math.min(rules.maxChakra,fieldMana??rules.maxChakra);
    rules.cooldowns={...fieldCooldowns};rules.cooldown=fieldGlobalCooldown;rules.shurikenCooldown=fieldWeaponCooldown;
  }
  function attachFieldEffects(){
    scene.userData.fieldCombat=true;
    adventure.world.scene.add(scene);
    earthArts.baseHeight=(x,z)=>adventure.world.combatFloor(x,z,adventure.world.hero.root.position.y);
    darkDomain.fieldFloor=earthArts.baseHeight;
  }
  function clearRoamingArts(){
    resetSwordCombat();
    revisedArts.reset();
    earthArts.reset(walls);clearWindView();windArts.reset();lightArts.reset();natureArts.reset(walls);waterBubbles.reset();darkDomain.reset();clearFieldZones();
    clearDragonView();clearMeteorView();clearWaveView();stopSpellVoice();effects.reset();sealEffects.reset();hands.clearEffects();
    shots.length=particles.length=salvos.length=walls.length=fields.length=0;
    activePose=-1;selected=0;recoil=0;playerShield.visible=false;
  }
  function ensureRoamingCast(){
    if(!exploring())return false;
    const equipped=availableLoadout(loadout);
    if(equipped.length&&!validateLoadout(equipped).ok)return false;
    const map=fieldMapKey(),stats=adventure.journeyStats;
    if(roamMap!==map){
      if(roamMap!==null){storeFieldResources();clearRoamingArts();}
      roamMap=map;
      battlePlayerStats=adventure.combatStats;
      rules=new GameRules(equipped,{allowEmptyLoadout:true,maxChakra:stats.maxChakra,chakraRegen:stats.chakraRegen,cooldownOverrides:introductoryCooldowns([...learnedSpells],true)});
      restoreFieldResources();
      player=new Fighter(stats.maxHp);player.hp=stats.maxHp*adventure.healthFraction;player.autoRestore=false;
      attachFieldEffects();scene.visible=true;opponent.group.visible=false;practiceOverhead.reset();
      syncFieldPlayer();
    }else{
      rules.maxChakra=stats.maxChakra;rules.chakraRegen=stats.chakraRegen;
      rules.chakra=Math.min(rules.chakra,rules.maxChakra);
      if(rules.loadout.join()!==equipped.join()){rules.setLoadout(equipped);hands.clearEffects();activePose=-1;selected=0;}
    }
    return true;
  }
  function advanceFieldResources(dt){
    const {maxChakra,chakraRegen}=adventure.journeyStats;
    fieldMana=Math.min(maxChakra,(fieldMana??maxChakra)+chakraRegen*dt);
    fieldGlobalCooldown=Math.max(0,fieldGlobalCooldown-dt);fieldWeaponCooldown=Math.max(0,fieldWeaponCooldown-dt);
    for(const id of Object.keys(fieldCooldowns)){
      fieldCooldowns[id]-=dt;
      if(fieldCooldowns[id]<=1e-7)delete fieldCooldowns[id];
    }
  }
  function advanceFieldDash(dt){
    const {dashing}=fieldDash.state();
    fieldDash.tick(dt);
    if(dashing<=0)return null;
    const distance=Math.min(dt,dashing)*DASH_DISTANCE/DASH_DURATION;
    return fieldDashDirection.map(axis=>axis*distance);
  }
  function tryFieldDash(){
    if(airSword||!swordCombo.canCancel()||adventure.phase!=='explore'||paused||won||cinematicActive()||adventure.world.riding)return;
    const usingRules=fieldBattle()||ensureRoamingCast(),mana=usingRules?rules.chakra:(fieldMana??adventure.journeyStats.maxChakra),pos=usingRules?playerPos():null;
    if(mana+1e-8<DASH_MANA_COST||usingRules&&(player.controlTime>0||natureArts.buried('player')||earthArts.captured('player')||lightArts.blocksDash('player',pos)))return;
    const {x,z}=adventure.fieldDirection(adventure.fieldTargetLocked(fieldTrackingTarget())),forward=adventure.world.movementAxes().forward;
    const direction=x||z?[x,z]:forward,p=adventure.world.hero.root.position;
    if(!adventure.world.canHeroMove(p.x+direction[0]*.2,p.z+direction[1]*.2)||!fieldDash.arm())return;
    cancelSword();
    fieldDashDirection=direction;fieldDash.consume();
    if(usingRules)rules.chakra-=DASH_MANA_COST;else fieldMana=mana-DASH_MANA_COST;
    adventure.world.hero.playCombatAction('dash');gameAudio.dash();updateFieldHud();
  }
  function fieldTrackingTarget(){return null;}
  function updateFieldMovement(dt){
    const target=fieldTrackingTarget();
    adventure.steerCamera(dt,target);
    const old=playerPos(),blocked=player.controlTime>0||natureArts.buried('player')||earthArts.captured('player')||guardianPhases.slowAt(old)===0;
    if(blocked||lightArts.blocksDash('player',old))fieldDash.cancelDash();
    const locked=adventure.fieldTargetLocked(target),dash=advanceFieldDash(dt),{x,z,speed}=adventure.fieldDirection(locked,dt);
    const slow=earthArts.slowAt(old[0],old[2])*natureArts.slowAt('player',playerPos())*lightArts.slowAt('player',old)*guardianPhases.slowAt(old,[x,0,z]);
    const motion=swordMotion(),[dx,dz]=blocked||motion?[0,0]:(dash||[x*speed*dt*slow,z*speed*dt*slow]);
    const goal=practiceActorPoint('player',lightArts.constrainMovement('player',old,earthArts.move(old,[old[0]+dx,old[1],old[2]+dz])),old);
    moveDirection=adventure.advanceField(dt,[goal[0]-old[0],goal[2]-old[2]],{pose:blocked?-1:activePose,ready:!blocked&&!!rules.ready(),reducedMotion,swordMotion:motion,windPower:windPower()},locked)?1:0;
    syncFieldPlayer();
  }
  function healInAdventure(){
    if(fieldBattle()){healWithFlask();return;}
    if(adventure.phase!=='explore')return;
    const {maxHp}=adventure.journeyStats,result=adventure.useHealingFlask(adventure.healthFraction*maxHp,maxHp);
    if(!result.ok)return;
    gameAudio.tone(660,.13,'sine',.04);
    announce('Bình thuốc · +'+Math.round(result.heal)+' máu');updateFieldHud();
  }
  function openFieldLoadout(){
    if(!adventure.openFieldLoadout())return;
    fieldLoadoutSnapshot=[...loadout];loadoutMessage='';
    $('startScreen').classList.remove('hidden');$('startButton').textContent='Trang bị bộ chiêu';
    renderLoadout();$('startScreen').focus({preventScroll:true});
  }
  function cycleFieldTarget(){
    const targets=selectableEnemies();
    if(!targets.length)return;
    const current=targets.findIndex(actor=>actor.id===mobileTargetId);
    mobileTargetId=targets[(current+1)%targets.length].id;
    fieldKeyboardTarget=true;adventure.followFieldTarget();updateFieldHud();
  }
  function fieldKeyboard(event,key){
    const battle=fieldBattle(),isSeal=keys.includes(key);
    if(!battle&&key==='4'){event.preventDefault();if(!event.repeat)openFieldLoadout();return true;}
    if(!battle&&!['g','t'].includes(key)){
      if(!(isSeal||[' ','backspace','tab'].includes(key)))return false;
      if(!ensureRoamingCast()||isSeal&&!rules.spells.length){
        if(!isSeal||adventure.world.riding||adventure.world.storyCamera.active)return false;
        event.preventDefault();
        if(!event.repeat){
          activePose=keys.indexOf(key);poseAge=0;
          hands.seal(activePose);adventure.world.hero.playCombatAction('seal');
        }
        return true;
      }
    }
    if(battle&&['1','2','3','4'].includes(key)){event.preventDefault();return true;}
    if(battle&&!isSeal&&!['g','t','escape','enter','tab','backspace','n','m','5',' '].includes(key))return false;
    if(key==='enter'&&!paused)return false;
    event.preventDefault();
    if(event.repeat)return true;
    if(key==='escape'&&battle){if(paused)resume();else pause();return true;}
    if(key==='enter'&&paused&&battle){resume();return true;}
    if(paused||won||cinematicActive())return true;
    if(key==='g')tryFieldDash();
    else if(key==='t')healInAdventure();
    else if(isSeal){cancelSword();seal(key);}
    else if(key===' ')useSpace();
    else if(key==='tab'){adventure.cycleShuriken();updateFieldHud();}
    else if(key==='backspace'){rules.clear();battleMetrics.clear();hands.clearEffects();activePose=-1;announce('Đã xóa chuỗi ấn.');updateUI();}
    else if(key==='5'&&battle)cycleFieldTarget();
    return true;
  }
  function updateFieldHud(dt=0){
    if(!fieldHud||adventure.phase!=='explore'){fieldHud?.hide();return;}
    const battle=fieldBattle();
    fieldHudClock-=dt;
    if(dt>0&&fieldHudClock>0)return;
    fieldHudClock=.09;
    const stats=adventure.journeyStats,flask=adventure.flask,ammo=adventure.equipment,actor=battle?mobileEnemy():null;
    if(!battle&&hands.armguardState().id!==ammo.armguard.id)hands.setArmguard(ammo.armguard);
    const dash=fieldDash.state(),canUse=fieldActions(),mana=canUse?rules.chakra:(fieldMana??stats.maxChakra),ready=canUse?rules.ready():null;
    const target=actor?.fighter.hp>0?{name:actor.id==='primary'?adventure.encounter.squad?.[0]?.name||adventure.encounter.name:squad.state().find(m=>m.id===actor.id)?.name,
      hp:actor.fighter.hp,maxHp:actor.fighter.maxHp,action:actor.id==='primary'?([...$('enemyAction').querySelectorAll('kbd')].map(key=>key.textContent).join(' ')||$('enemyAction').textContent):''}:null;
    fieldHud.update({battle,strafe:adventure.world.cameraView==='third-person'||adventure.fieldTargetLocked(fieldTrackingTarget()),target,flask,ammo:ammo.count||ammo.bag.capacity?ammo:null,
      hp:battle?player.hp:adventure.healthFraction*stats.maxHp,maxHp:battle?player.maxHp:stats.maxHp,mana,maxMana:battle?rules.maxChakra:stats.maxChakra,
      spells:canUse?rules.spells:loadout.map(id=>spells.find(spell=>spell.id===id)).filter(Boolean),selected,sequence:canUse?rules.sequence.map(key=>key.toUpperCase()):[],
      enabled:canUse&&!paused&&!won,touch:androidInterface(),ready:!!ready,swordCharges:revisedArts.charges(player),canAttack:canUse&&!paused&&!won&&!cinematicActive()&&!darkDomain.transition&&player.controlTime<=0&&(ready?canCastPlayerSpell(ready):canUseBasicAttack()),
      canDash:!paused&&!won&&!cinematicActive()&&!dash.cooldown&&!dash.dashing&&mana>=DASH_MANA_COST&&!adventure.world.riding&&(!battle||player.controlTime<=0),
      dashCooldown:dash.cooldown,canHeal:flask.charges>0&&!paused&&!won&&(battle?player.hp<player.maxHp:adventure.healthFraction<1),
      message:messageTime>0?$('message').textContent:'',remaining:id=>canUse?rules.remaining(id):fieldCooldowns[id]||0,available:spell=>!canUse||canCastPlayerSpell(spell)});
  }
  function playFieldAction(kind,style,direction=null){
    if(!fieldActions())return;
    adventure.world.faceView();
    if(direction||adventure.pointerAiming){const facing=direction||aim();adventure.world.hero.root.rotation.y=Math.atan2(facing[0],facing[2]);}
    adventure.world.hero.playCombatAction(kind,style);
  }
  function throwPlayerShuriken(target=null){
    if(!playerActions()||paused||won||cinematicActive()||darkDomain.transition||player.controlTime>0)return;
    if((adventure?.inBattle||roamingCast())&&!adventure.ammoAvailable){announce('Hết phi tiêu · Rút lui về cửa hàng để tiếp tế.',true);return;}
    const result=rules.throwShuriken({allowReady:!!target});if(!result.ok)return;
    if(adventure?.inBattle||roamingCast()){const item=adventure.takeShuriken();result.weapon={...result.weapon,damage:item.damage,color:item.color,shurikenType:item.id,energy:!!item.energy};}
    const pos=playerPos(),direction=target?vnorm(vsub(target.pos,pos)):aim();
    const weapon=launchShuriken('player',result.weapon,pos,direction,null,target);
    activePose=-1;poseAge=0;recoil=.08;hands.throwWeapon(weapon);playerAvatar.rig.clearEffects();playFieldAction('throw',undefined,direction);announce('Phi tiêu · '+weapon.damage+' sát thương · không tốn mana');updateUI();return;
  }
  function cast() {
    if(player.birdCasting||player.lightningBird||airSword||cinematicActive()||!playerActions()||paused||won)return;
    if(darkDomain.transition){announce('Đang chuyển vào hoặc ra khỏi lãnh địa.',true);return;}
    if (player.controlTime > 0) { announce('Đang bị khóa bởi '+player.controlSource+'!', true); return; }
    const ready=rules.ready();
    if(!ready)return;
    if(ready.untilBattleEnd&&!natureArts.canCast('player',ready)){
      announce('Lãnh địa đang hoạt động',true);
      return;
    }
    if(roamingCast()&&targetOnlySpell(ready)){announce('Chiêu này cần có đối thủ.',true);return;}
    if(roamingCast())battlePlayerStats=adventure.combatStats;
    const result = rules.cast(playerCastContext());
    if (!result.ok) { announce({ burn:'Cần gây bỏng lên đối thủ trước.',static:'Cần tích tĩnh điện lên đối thủ trước.', spellCooldown:'Chiêu này đang hồi · còn '+(result.remaining||0).toFixed(1)+' giây.',snowActive:'Cần gọi tuyết bằng Thiên Địa Tuyết Táng trước khi dùng Bão Tuyết.',snowCost:'Cần gọi mưa tuyết bằng chiêu 6 ấn và tích đủ ' + (rules.ready()?.snowCost||0) + ' tuyết để thi triển.',garden:'Cần gieo hạt bằng chiêu 6 ấn và chờ cây trồi lên trước.',once:'Chiêu 6 ấn này chỉ dùng một lần mỗi trận.',snow:'Cần gọi tuyết và tích đủ 35 tuyết trước khi dùng Tuyết táng.', crater: 'Cần hố Địa Bộc Thiên Tinh của bạn đã hình thành trước khi tạo chông.', sequence: 'Kết đủ chuỗi ấn của một chiêu đã mang theo.',airborne:'Cần địch đang bị lốc của bạn hất tung và chưa nối liên trảm.', domain:'Cần mở U Minh Lĩnh Vực trước khi dùng chiêu này.',clones:'Cần tạo phân thân trước khi ra lệnh tấn công.',cloneLimit:'Bên bạn đã có đủ 4 phân ảnh triệu hồi bằng chiêu này.', cooldown: 'Chờ một nhịp để thi triển tiếp.', chakra: 'Mana chưa đủ — chờ hồi phục.' }[result.reason], true); tone(130, .1); return; }
    const spell = result.spell;
    battleMetrics.cast(spell);lastPlayerSpell=spell;
    const origin=playerPos(),direction=aim();
    const release=(castProgress=0,prelude=null)=>{
      const action=castProgress?{...spell,castProgress}:spell;
      activePose=-1;poseAge=0;recoil=.22;flashTimer=.12;
      hands.cast(action);playerAvatar.rig.cast(action);playFieldAction('cast',spell.style);
      launch(action,'player',origin,direction,null,prelude);
      announce(spell.name+'!');
      speakSpell(spell);
      battleMetrics.observeWalls(walls);
      updateUI();
    };
    if(playUltimate(spell,release))updateUI();
    else release();
  }
  function speakSpell(spell){gameAudio.speakSpell(spell);}
  function stopSpellVoice(){gameAudio.stopVoice();}
  let particleSerial=0;
  function particle(p, v, size = .06, life = .7, color = '#ff9756', source = null) {
    if (quality===2&&++particleSerial%3!==0) return;
    if (particles.length >= (quality===2?180:650)) return;
    particles.push({ p: [...p], v: [...v], size, life, max: life, color: rgb(color), source });
  }
  function burst(pos, count, speed, color = '#ff9756') {
    if (count >= 12) effects.explosion(pos, count > 20 ? 1.8 : .8, color);
    for (let i = 0; i < count; i++) particle(pos, [range(-speed, speed), range(.2, speed * 1.2), range(-speed, speed)], range(.025, .1), range(.4, .95), color);
  }
  function impactSparks(pos,count,speed,color){
    for(let i=0;i<count;i++)particle(pos,[range(-speed,speed),range(.3,speed),range(-speed,speed)],range(.025,.065),range(.16,.38),color);
  }
  function elementalContactVfx(shot,pos,style=shot.style){
    if(shot.element==='fire')effects.arts.blast(pos,style,1,quality);
    else effects.lightningArts.blast(pos,style==='bird'?1.5:.72,quality);
    impactSparks(pos,quality===2?4:7,shot.element==='fire'?1.4:1.8,shot.color);
  }
  function reviveByPhoenix(){
    if(player.hp>0||!adventure?.inBattle||won||!adventure.sacrificeCompanion())return false;
    player.hp=player.maxHp*.5;player.controlTime=0;player.invulnerableTime=3;player.burns=[];player.poisons=[];
    campaignAlly.sacrifice();allyHud.hidden=true;announce('Hạ Ly đã đổi mạng để hồi sinh bạn · Tiếp tục chiến đấu');messageTime=6;return true;
  }
  function finish(victory) {ninjaWarnings.clear();
    hands.clearEffects();
    if (won) return;
    enforceRing();
    const drop=roadBattle()&&victory?{
      x:opponent.group.position.x,z:opponent.group.position.z,startX:camera.p[0],startZ:camera.p[2]
    }:null;
    resetSwordCombat();
    battleMetrics.observeWalls(walls);saveBattleStatistics(victory?'victory':'defeat');
    squadHud.hidden=true;guardianPhases.reset();
    enemyMoving=false;enemyMovement.reset(opponent.group.position.x);
    revisedArts.reset();darkDomain.reset();clearFieldZones();clearDarkArts();
    earthArts.reset(walls);clearWindView();windArts.reset();lightArts.reset();natureArts.reset(walls);waterBubbles.reset();
    stopSpellVoice();
    clearDragonView();
    clearMeteorView();
    cameraImpacts.reset();
    setWorldFov(baseFov);
    if(adventure?.inBattle&&!tournamentBattle()){adventure.recordHealth(player.hp,player.maxHp);campaignAlly.record();if(campaignAlly.state().active)adventure.recordCompanionHealth(campaignAlly.state().hp);}
    adventure?.recordBattleOutcome(victory);
    gameAudio.result(victory);
    won = true; playerTraces.reset();enemyTraces.reset();dashBoost.cancelDash();dashAura.clear();moveTargetX = camera.p[0]; moveDirection = 0; enemyPose = -1; releaseAimLock();
    salvos.length = 0;
    score = victory ? 1 : 0; $('score').textContent = String(score).padStart(2, '0');
    $('resultLabel').textContent = victory ? 'CHIẾN THẮNG' : 'THẤT BẠI';
    $('resultTitle').textContent = isEarthDepartureTrial(adventure?.encounter)?victory?'Bạn đã vượt qua thử thách trước biển.':'Trưởng làng dừng cuộc so tài. Hãy chuẩn bị và thử lại.':victory ? 'Bạn đã làm chủ trận đấu.' : 'Một trận đấu. Một bài học.';
    $('winStats').textContent = (isEarthDepartureTrial(adventure?.encounter)?'Cuộc so tài kết thúc':victory ? 'Đã hạ đối thủ' : 'Bạn đã hết máu') + ' sau ' + Math.floor(battleTime) + ' giây · ' + rules.casts + ' lần thi triển · còn ' + Math.ceil(player.hp) + ' máu.';
    adventureVictory=victory;
    if(adventure?.encounter?.road)adventure.recordRoadResources(rules.chakra/rules.maxChakra,loadout);
    $('nextButton').innerHTML=adventure?.inBattle?(isEarthDepartureTrial(adventure.encounter)?'TRỞ LẠI PHÒNG HỌP':tournamentBattle()?'TRỞ LẠI TRƯỜNG HỌC':victory?'TIẾP TỤC KHÁM PHÁ':'HỒI SINH TẠI ĐIỂM LƯU')+' <span>→</span>':'CHỌN CHIÊU · TRẬN TIẾP <span>→</span>';
    if(adventure?.encounter?.road)$('nextButton').textContent=roadText(victory?'won':adventure.encounter.roadTournament?'drawReturn':'lost');
    if(drop){adventure.finishBattle(true,drop);return;}
    if(fieldBattle()){messageTime=0;adventure.finishBattle(victory);updateFieldHud();return;}
    $('winScreen').classList.remove('hidden'); updateUI();
  }
  function interruptActor(owner){
    if(owner==='player'){activePose=-1;hands.clearEffects();moveTargetX=camera.p[0];moveDirection=0;}
    else{aiRules.clear();aiSpell=null;aiStep=0;enemyPose=-1;$('enemyAction').textContent=enemy.controlSource;}
  }
  function elementalStatus(f,includeStacks=true){
    return [includeStacks&&f.burns.length?'Bỏng '+f.burns.length+'/5':'',includeStacks&&f.staticStacks?'Tĩnh điện '+f.staticStacks+'/3':'',f.magneticTime>0?'Từ tính '+(f.magneticDelay>0?'sau choáng · ':'')+f.magneticTime.toFixed(1)+'s':''].filter(Boolean).join(' · ');
  }
  const returningHits=new Map();
  function remapFieldShotTarget(shot,fromId,toId){
    for(const key of ['aimedTargetId','homingTargetId','victimId'])if(shot[key]===fromId)shot[key]=toId;
    if(shot.hitActors?.delete(fromId))shot.hitActors.add(toId);
  }
  function keepReleasedFieldShots(targetId){
    const released=shots.filter(shot=>shot.owner==='player'&&
      (!shot.phase||shot.phase==='flying')&&!(shot.carried?.length));
    for(const shot of released)remapFieldShotTarget(shot,'primary',targetId);
    return released;
  }
  function impact(shot, pos) {
    if(cinematicActive())return true;
    sealEffects.impact(shot,pos);
    if(roamingCast()&&shot.owner==='player'){
      const target=retreatingEnemies().find(actor=>actor.id===shot.victimId);
      if(!target||target.fighter.hp<=0)return true;
      const element=shot.armorPiercing?null:shot.waterInfused?'water':shot.element;
      const result=target.fighter.receive(shot.damage*damageMultiplierFor(battlePlayerStats,shot.element),true,!!shot.ignoreShield,element,shot.armorReduction||0);
      shot.hitResult=result;
      if(result.damage>0){
        target.fighter.applyElementHit(shot.element,result,shot.style);
        damageFeedback.trigger(target.id,target.pos);
        gameAudio.impact(shot.element,result.damage,false,shot.style);
        adventure.awardExperience(target.entry.element,result.damage*.5);
        returningHits.set(target.id,target);
      }
      return true;
    }
    if(activeBoss()&&shot.owner==='player'&&enemy.hp<=0)return true;
    const companion=campaignAlly.actor();
    if(shot.owner==='enemy'&&companion&&(shot.victimId==='ha-ly'||!shot.victimId&&vlen(vsub(pos,companion.pos))<.01)){
      const f=companion.fighter,result=f.receive(shot.damage*(shot.damageScale??baseEnemyDamageMultiplier()),shot.reflected||shot.unreflectable,!!shot.ignoreShield,shot.armorPiercing?null:shot.waterInfused?'water':shot.element,shot.armorReduction||0);shot.hitResult=result;
      f.applyElementHit(shot.element,result,shot.style);if(result.damage>0){if(shot.controlDuration)f[shot.style==='icebind'?'iceControlTime':shot.style==='vinehit'?'woodControlTime':'waterControlTime']=shot.controlDuration;damageFeedback.trigger('ha-ly',companion.pos);if(shot.style!=='poisontick')burst(companion.pos,4,.4,shot.color||'#d5aaa0');}campaignAlly.record();return true;
    }
    if(shot.victimId==='ha-ly')return true;
    const defense=activeBoss()&&shot.owner==='player'?guardianPhases.defense(shot,pos):{multiplier:1,reflect:0};
    const multiplier=shot.owner==='player'?damageMultiplierFor(battlePlayerStats,shot.element)*defense.multiplier:(shot.damageScale??baseEnemyDamageMultiplier());
    const victim=shot.owner==='player'?(combatEnemies().find(a=>a.id===shot.victimId)||combatEnemies().filter(a=>a.fighter.hp>0).sort((a,b)=>vlen(vsub(a.pos,pos))-vlen(vsub(b.pos,pos)))[0]):null;
    const fighter = shot.owner === 'enemy' ? player : victim?.fighter||enemy, incoming=shot.owner==='player'&&activeBoss()?guardianPhases.absorbDamage(shot.damage*multiplier,shot,pos):shot.damage*multiplier, result = fighter.receive(incoming, shot.reflected || shot.unreflectable,!!shot.ignoreShield,shot.armorPiercing?null:shot.waterInfused?'water':shot.element,shot.armorReduction||0);
    if(adventure?.inBattle&&shot.owner==='player'&&result.damage>0)adventure.awardCombatExperience(result.damage*.5,victim?.id||shot.victimId);
    shot.hitResult=result;if(activeBoss()&&shot.owner==='player'){
      guardianPhases.onDamage(result.damage,shot,pos);
      if(defense.reflect>0&&!result.immune&&!shot.unreflectable&&!shot.reflected){const r=player.receive(shot.damage*damageMultiplierFor(battlePlayerStats,shot.element)*defense.reflect,true,false,activeBoss().element);if(r.damage>0){cameraImpacts.trigger('reflect',.65);if(overheadPractice())damageFeedback.trigger('player',playerPos());}}
    }
    if(result.immune)return true;
    if(result.damage>0)damageFeedback.trigger(shot.owner==='enemy'?'player':victim?.id||'primary',shot.owner==='enemy'?playerPos():victim?.pos||enemyPos());
    if(!['poisontick','aircut','sword'].includes(shot.style))gameAudio.impact(shot.element,result.damage,!result.damage,shot.style);
    if(!shot.reaction)fighter.applyElementHit(shot.element,result,shot.style);
    if(shot.style==='boat'&&result.damage>0){fighter.boatControlTime=Math.max(fighter.boatControlTime,shot.controlDuration||1);interruptActor(shot.owner==='player'?'enemy':'player');}
    if(shot.style==='poisontick'){
      if(result.restored)announce(shot.owner==='player'?'Đối thủ đã hồi đầy sinh lực!':'Bạn đã hồi đầy sinh lực!');
      return true;
    }
    if (dragonView?.shot === shot && dragonView.phase === 'overhead') { dragonView.phase = 'impact'; dragonView.hold = 0; }
    const cleanVolleyHit = shot.element === 'fire' && shot.style === 'volley';
    if(shot.element==='weapon'&&shot.style!=='sword'){
      burst(pos,4,.45,'#bdc9d7');
    }else if(shot.element==='light'){
      lightArts.flash(pos);
    }else if(shot.element==='earth'){
      earthArts.burst(vadd(pos,[0,-1.2,0]),.6);
    }else if(shot.element==='wind'){
      if(shot.style!=='aircut')windArts.cut(pos);
    }else if(shot.element==='dark') {
      darkDomain.splash(pos);
    }else if(shot.element==='fire'){
      if(!cleanVolleyHit&&shot.style!=='meteor')elementalContactVfx(shot,pos);
    }else if(shot.element==='lightning'){
      if(shot.style!=='thunder')elementalContactVfx(shot,pos);
    }else if(shot.style!=='sword')burst(pos,14,.9,shot.color);
    if (result.reflected) {
      if (shot.owner === 'enemy') cameraImpacts.trigger('reflect');
      shot.owner = shot.owner === 'enemy' ? 'player' : 'enemy'; shot.reflected = true;
      const destination = shot.owner === 'enemy' ? playerPos() : aimedEnemy()?.pos||vsub(pos,shot.v), d = vnorm(vsub(destination, pos));
      if (cleanVolleyHit) shot.target = [...destination];
      delete shot.fieldRange;
      shot.v = vmul(d, vlen(shot.v)); shot.p = vadd(pos, vmul(d, .9)); shot.old = [...shot.p]; shot.life = 4;
      announce('Phản đòn!'); return false;
    }
    if (shot.style === 'prison' && result.damage > 0) {
      fighter.controlTime = shot.controlDuration;
      if (shot.owner === 'player') {
        aiRules.clear(); aiSpell = null; aiStep = 0; enemyPose = -1;
        $('enemyAction').textContent = 'Huyền Thủy Lao Lung · bị giam 2 giây';
      } else {
         activePose = -1; hands.clearEffects(); moveTargetX = camera.p[0]; moveDirection = 0;
      }
    }
    if(shot.style==='icebind'){
      const victimOwner=shot.owner==='enemy'?'player':'enemy';natureArts.freeze(shot.owner,{owner:victimOwner,fighter},shot.controlDuration||3);
      if(victimOwner==='player'){hands.clearEffects();activePose=-1;moveTargetX=camera.p[0];moveDirection=0;announce('Hàn Băng Phong Tỏa · bị đóng băng 3 giây!',true);}
      else{aiRules.clear();aiSpell=null;aiStep=0;enemyPose=-1;}
    }
    if(shot.style==='vinehit'){
      const victimOwner=shot.owner==='enemy'?'player':'enemy';natureArts.wood.bind({owner:victimOwner,fighter},shot.controlDuration,shot.owner);
      if(victimOwner==='player'){hands.clearEffects();activePose=-1;moveTargetX=camera.p[0];moveDirection=0;announce('Dây leo · bị trói '+shot.controlDuration.toFixed(1)+' giây!',true);}
      else{aiRules.clear();aiSpell=null;aiStep=0;enemyPose=-1;}
    }
    if(shot.style==='tornado'&&result.damage>0){
      const victim={id:shot.owner==='player'?(shot.victimId||aimedEnemy()?.id||'primary'):'player',owner:shot.owner==='player'?'enemy':'player',fighter};windArts.lift(shot.owner,victim,shot.controlDuration||2);
      if(victim.owner==='player'){
        activePose=-1;hands.clearEffects();moveTargetX=camera.p[0];moveDirection=0;if(!usesWindCamera())clearWindView();clearDragonView();clearMeteorView();
        if(aiRules.spells.some(s=>s.style==='aircombo')){aiRules.clear();aiSpell=null;aiStep=0;aiTimer=.12;}
      }
      else{
        aiRules.clear();aiSpell=null;aiStep=0;enemyPose=-1;$('enemyAction').textContent='Cuồng Phong Toàn Vũ · hất tung 2 giây';
        if(rules.spells.some(s=>s.style==='aircombo'))announce('Địch bị hất tung · R A E rồi SPACE để nối Phong Nhận Loạn Vũ!');
      }
    }
    if (cleanVolleyHit) {
      for (let i = particles.length - 1; i >= 0; i--) if (particles[i].source === shot) particles.splice(i, 1);
    }
    if (shot.owner === 'player' && shot.style === 'dragon') cameraImpacts.trigger('dragonHit');
    if (shot.owner === 'enemy') {
      const right = [Math.cos(camera.yaw), 0, -Math.sin(camera.yaw)];
      const incoming = vnorm(shot.v);
      const side = dot(incoming, right);
      cameraImpacts.trigger(result.damage ? 'hit' : 'block', result.damage ? Math.min(1.5, .6 + result.damage / 100) : .7, [side, -.15, .5]);
    }
    if (shot.owner === 'player') { enemyHit = .3; hitTimer = .14; tone(110, .07, 'triangle', .04); }
    else { flashTimer = .8; recoil = .3;if(!result.damage)announce('Khiên đã chặn đòn!');else if(fieldBattle())announce('Trúng đòn · Dùng lướt hoặc kết ấn phòng ngự.',true);else if(androidInterface())announce('Trúng đòn · Dùng lướt hoặc kết ấn phòng ngự.',true); }
    if (result.restored) announce(shot.owner === 'player' ? 'Đối thủ đã hồi đầy sinh lực!' : 'Bạn đã hồi đầy sinh lực!');
    return true;
  }
  function shadowCrushImpact(binding,victim,result) {
    if(victim.id==='ha-ly'){campaignAlly.record();if(result.damage>0)damageFeedback.trigger('ha-ly',victim.pos);return;}
    if(result.damage>0)damageFeedback.trigger(victim.owner==='player'?'player':victim.id||'primary',victim.pos||(victim.owner==='player'?playerPos():enemyPos()));
    if(activeBoss()&&victim.owner==='enemy')guardianPhases.onDamage(result.damage);
    if(adventure?.inBattle&&binding.owner==='player'&&result.damage>0)adventure.awardCombatExperience(result.damage*.5,victim.id||'primary');
    if(victim.owner==='enemy'){
      if(binding.victim){aiRules.clear();aiSpell=null;aiStep=0;enemyPose=-1;}enemyHit=.3;hitTimer=.14;
      $('enemyAction').textContent=binding.victim?'U Ảnh Huyễn Tượng · bị nhấn chìm 2 giây':'Trúng voi bóng';tone(80,.15,'triangle',.06);
    }else{
      if(binding.victim){activePose=-1;hands.clearEffects();moveTargetX=camera.p[0];moveDirection=0;clearWindView();clearDragonView();clearMeteorView();clearWaveView();}
      flashTimer=.8;recoil=.3;
      cameraImpacts.trigger('hit',1.5,[0,-.4,.7]);announce(binding.victim?'Voi bóng nhấn chìm bạn · khóa thao tác 2 giây!':'Trúng voi bóng!',true);
    }
    if(result.restored)announce(victim.owner==='enemy'?'Đối thủ đã hồi đầy sinh lực!':'Bạn đã hồi đầy sinh lực!');
  }
  function meteorImpact(shot) {
    const pos = [shot.p[0], .1, shot.p[2]];
    guardianPhases.areaDamage(shot,pos,shot.blastRadius,damageMultiplierFor(battlePlayerStats,shot.element));
    meteorFire(guardianPhases.arena,shot,pos);
    gameAudio.meteorImpact(shot);
    effects.arts.blast(pos,'meteor',shot.blastRadius,quality);
    impactSparks(pos,quality===2?6:quality===1?12:18,4,'#ffc56e');
    recoil = Math.max(recoil, .65); tone(48, .55, 'sawtooth', .09);
    cameraImpacts.trigger('meteorHit', clamp(1 - vlen(vsub(pos, camera.p)) / 65, .15, 1));
    for (const wall of walls) if (Math.hypot(pos[0] - wall.p[0], pos[2] - wall.p[2]) <= shot.blastRadius) wall.hp = Math.max(0, wall.hp - shot.damage);
    impactArea(shot,pos,shot.blastRadius,damageActors(),impact);
  }
  function thunderImpact(shot) {
    const pos=shot.target;
    const gust=windArts.contact(shot.owner,shot.cloudPoint,pos,.1,shot);
    if(gust){windArts.deflect(gust,shot);return;}
    guardianPhases.areaDamage(shot,pos,shot.blastRadius,damageMultiplierFor(battlePlayerStats,shot.element));
    if(snowBlocks({...shot,old:shot.cloudPoint,p:[...pos]}))return;
    if(shot.style==='jacob')lightArts.flash([pos[0],1.72,pos[2]],2);
    else {
      effects.lightningArts.blast(pos,shot.blastRadius,quality);
      impactSparks(pos,quality===2?4:8,2.8,shot.color);
    }
    cameraImpacts.trigger('thunderHit',clamp(1-vlen(vsub(pos,camera.p))/65,.2,1));tone(45,.45,'sawtooth',.085);
    for(const wall of walls)if(Math.hypot(pos[0]-wall.p[0],pos[2]-wall.p[2])<=shot.blastRadius)wall.hp=Math.max(0,wall.hp-shot.damage);
    impactArea(shot,pos,shot.blastRadius,damageActors(),impact);
  }
  function commitMotion(shot,step,dt,motionStart=shot.p,motionVelocity=shot.v){
    const before=shot.motionDistance||0;
    shot.motionTime=step.motionTime;shot.motionDistance=(shot.motionDistance||0)+step.distance;
    shot.slowFactor=step.slowFactor;shot.flightSpeedRatio=step.speedRatio;shot.motionSpeed=dt>0?step.distance/dt:0;
    if(shot.element!=='weapon'&&!shot.flightBurstStarted&&before<=FLIGHT_PROFILE.launchDistance&&shot.motionDistance>FLIGHT_PROFILE.launchDistance){
      shot.flightBurstStarted=true;
      const direction=vnorm(motionVelocity),origin=vadd(motionStart,vmul(direction,Math.max(0,FLIGHT_PROFILE.launchDistance-before)));
      effects.flightBursts.trigger(shot,origin);
      // Coalesce nearby bursts into one camera pulse; every shot keeps its wind tear.
      if(shot.owner==='player'&&!cameraImpacts.pulses.some(p=>p.type==='flightBurst'))cameraImpacts.trigger('flightBurst');
    }
  }
  const reachedFieldEnd=shot=>Number.isFinite(shot.fieldRange)&&(shot.motionDistance||0)>=shot.fieldRange-1e-6;
  function travelStep(shot,dt,commit=false) {
    const step=projectileMotionStep(shot,dt,fields,projectileTimeStep);
    if(commit)commitMotion(shot,step,dt);
    return step.travelTime;
  }
  function wallImpact(wall,point,result,shot){
    gameAudio.impact(wall.element,0,true);
    if(wall.owner==='player')battleMetrics.block(result.absorbed);
    if(shot.element==='fire'||shot.element==='lightning')elementalContactVfx(shot,point,'orb');
    else {
      burst(point,shot.style==='shuriken'?4:15,shot.style==='shuriken'?.45:1.6,shot.style==='shuriken'?'#bdc9d7':wall.element==='ice'?'#b8efff':wall.element==='water'?'#50baff':'#ffc45e');
      if(shot.style!=='shuriken'){if(wall.element==='earth')earthArts.burst(point,1);else if(wall.element==='wind')windArts.cut(point);else if(!['water','ice'].includes(wall.element))effects.arts.blast(point,'orb',1,quality);}
    }
    if(wall.owner==='player'){announce(result.broken?'Lớp chắn đã vỡ!'+(result.remaining>0?' Đòn đánh còn '+Math.round(result.remaining*10)/10+' sát thương.':''):'Lớp chắn đã chặn đòn!');cameraImpacts.trigger('block',.8);}
  }
  function clashDamageScale(shot){return shot.owner==='player'?damageMultiplierFor(battlePlayerStats,shot.element):(shot.damageScale??baseEnemyDamageMultiplier());}
  function snowBlocks(shot){return natureArts.intercept(shot,clashDamageScale,windArts.spirits);}
  function guardianObjectBlocks(shot){return activeBoss()&&guardianPhases.intercept(shot,damageMultiplierFor(battlePlayerStats,shot.element));}
  function waveTerrainHit(shot,from,to){
    return Number.isFinite(shot.fieldRange)&&fieldActions()?adventure.world.traceSolid(vadd(from,[0,1.15,0]),vadd(to,[0,1.15,0]),.12):null;
  }
  function updateShots(dt) {
    const shurikenActors={};
    aimMagneticShots(shots,windActors().filter(a=>a.id!=='primary'||guardianPhases.lockable()));
    for(let i=fields.length-1;i>=0;i--){fields[i].life-=dt;fields[i].age+=dt;if(fields[i].life<=1e-6)fields.splice(i,1);}
    for (let i = walls.length - 1; i >= 0; i--) { if(!walls[i].earthEffect)walls[i].life -= dt; if (walls[i].life <= 0 || walls[i].hp <= 0) walls.splice(i, 1); }
    // Sweep projectile paths through active defenses before resolving impacts.
    const reflectedByGuard=new Set();
    if(dt>0)for(const shot of shots){
      if(shot.phase==='blooming'||shot.phase==='sinking'||shot.consumedByDefense)continue;
      const start=[...shot.p],velocity=[...shot.v],step=projectileMotionStep(shot,dt,fields,projectileTimeStep);
      shot.old=[...start];
      // Meteors use a fixed descent clock instead of the projectile launch curve.
      const previewTime=shot.style==='meteor'?Math.min(dt,shot.totalTime-shot.age):step.travelTime;
      shot.p=vadd(start,vmul(shot.v,previewTime));
      if((!shot.phase||shot.phase==='flying')&&!['meteor','thunder','jacob'].includes(shot.style)&&snowBlocks(shot)){
        if(shot.phase!=='sinking')shot.p=start;
        continue;
      }
      if(lightArts.redirect(shot,windActors(),walls)){
        commitMotion(shot,step,dt,start,velocity);reflectedByGuard.add(shot);
        if(dragonView?.shot===shot)clearDragonView();if(meteorView?.shot===shot)clearMeteorView();if(waveView?.shot===shot)clearWaveView();
      }else if(reflectWind(shot)){commitMotion(shot,step,dt,start,velocity);reflectedByGuard.add(shot);}
      else shot.p=start;
    }
    resolveWaveClashes(shots,wave=>vadd(wave.p,vmul(wave.v,travelStep(wave,dt))),clashDamageScale);
    const swept = new Set();
    for (const wave of shots.filter(s => s.style === 'tsunami' && s.phase === 'flying'&&!s.consumedByDefense&&!reflectedByGuard.has(s))) {
      if (swept.has(wave)) continue;
      const aimEnd=vadd(wave.p,vmul(wave.v,travelStep(wave,dt))),hit=waveTerrainHit(wave,wave.p,aimEnd);
      const end=hit?[hit[0],aimEnd[1],hit[2]]:aimEnd;
      sweepTsunami(wave,wave.p,end,{actors:windActors(),walls,fields,dark:darkDomain,wind:windArts,light:lightArts,earth:earthArts,nature:natureArts,intersectsWave});
      for (const other of shots) {
        if (other === wave || other.style==='tsunami' || other.consumedByDefense || swept.has(other)) continue;
        const otherEnd = ['forming', 'staged', 'emerging', 'gathering','blooming'].includes(other.phase) ? other.p : vadd(other.p, vmul(other.v, travelStep(other,dt)));
        if (intersectsWave(other.p, otherEnd, wave.p, end, wave.normal, wave.width, wave.height, other.size, wave.depth)) {
          swept.add(other); wave.carried.push({ color: other.color, style: other.style, owner: other.owner, element: other.element });
          if (wave.carried.length > 24) wave.carried.shift();
        }
      }
    }
    waterBubbles.advance(dt,damageActors(),impact,guardianPhases.arena);
    for (let i = shots.length - 1; i >= 0; i--) {
      const shot = shots[i];
      if(shot.consumedByDefense){shots.splice(i,1);continue;}
      if(shot.windTimeLeft!==undefined){shot.windTimeLeft-=dt;if(shot.windTimeLeft<=0){shots.splice(i,1);continue;}}
      if (swept.has(shot)) { shots.splice(i, 1); continue; }
      if(reflectedByGuard.has(shot))continue;
      shot.old = [...shot.p];
      let flightDt = dt;
      if(shot.phase==='blooming'){
        shot.releaseAge+=dt;if(shot.releaseAge+1e-6<shot.releaseAt)continue;
        flightDt=Math.max(0,shot.releaseAge-shot.releaseAt);shot.phase='flying';
      }

      if(['thunder','jacob'].includes(shot.style)) {
        shot.age+=dt;shot.preludeAge=Math.min(shot.skyTime+shot.returnTime,shot.age);
        shot.phase=shot.age<shot.skyTime?'charging':shot.age+1e-6<shot.skyTime+shot.returnTime?(shot.style==='jacob'?'descending':'returning'):shot.age+1e-6<shot.strikeTime?'ready':shot.age<shot.impactTime+.3?'striking':'fading';
        if(!shot.hitTarget&&shot.age+1e-6>=shot.impactTime){shot.hitTarget=true;thunderImpact(shot);}
        if(shot.age>=shot.totalTime)shots.splice(i,1);if(won)break;continue;
      }
      if (shot.style === 'tsunami') {
        if(shot.phase==='sinking'){
          if(waveView?.shot===shot)clearWaveView();
          shot.sinkAge+=dt;
          shot.growth=1-T.MathUtils.smoothstep(shot.sinkAge,0,.55);
          if(shot.sinkAge>=.55)shots.splice(i,1);
          continue;
        }
        if (shot.phase === 'gathering') {
          shot.age += dt;
          shot.introStage = shot.age < .35 ? 'pool' : shot.age < .7 ? 'foam' : 'rising';
          const t = clamp((shot.age - .7) / (shot.growthTime - .7), 0, 1);
          shot.growth = t * t * (3 - 2 * t);
          shot.p = vadd(shot.origin, vmul(shot.normal, shot.growth * 4.5));
          if(waveTerrainHit(shot,shot.origin,shot.p)){shots.splice(i,1);continue;}
          if (shot.age + 1e-6 < shot.growthTime) continue;
          flightDt = Math.max(0, shot.age - shot.growthTime);
          shot.age = shot.growthTime; shot.phase = 'flying'; shot.introStage = 'flying'; shot.growth = 1;
        }
        const travelDt=travelStep(shot,flightDt,true);
        shot.p = vadd(shot.p, vmul(shot.v, travelDt)); shot.age += flightDt; shot.life -= flightDt; shot.flightAge += travelDt;
        const blocked=waveTerrainHit(shot,shot.old,shot.p);
        if(blocked)shot.p=[blocked[0],shot.p[1],blocked[2]];
        if(snowBlocks(shot)){
          if(shot.phase!=='sinking')shots.splice(i,1);
          continue;
        }
        sweepTsunami(shot,shot.old,shot.p,{actors:windActors(),walls,fields,dark:darkDomain,wind:windArts,light:lightArts,earth:earthArts,nature:natureArts,intersectsWave});
        if(shot.clearVortex){
          const c=guardianPhases.arena,v=c?.all('vortex').find(e=>intersectsWave(e.p,e.p,shot.old,shot.p,shot.normal,shot.width,shot.height,e.r,shot.depth));
          if(v){shot.clearVortex=false;c.destroy(v);c.flash(v.p,2);}
        }
        impactWave(shot,shot.old,shot.p,damageActors(),intersectsWave,impact);
        if (reachedFieldEnd(shot)||blocked||!Number.isFinite(shot.fieldRange)&&shot.life<=0 || !fieldActions()&&(Math.abs(shot.p[0]) > 65 || Math.abs(shot.p[2]) > 65)) shots.splice(i, 1);
        if (won) break;
        continue;
      }
      if (shot.style === 'boat') {
        if (shot.phase === 'emerging') {
          shot.age += dt;
          const t = clamp(shot.age / shot.riseTime, 0, 1), ease = t * t * (3 - 2 * t);
          shot.p[1] = T.MathUtils.lerp(earthArts.heightAt(shot.origin[0],shot.origin[2])-5.5, shot.origin[1], ease);
          if (shot.age + 1e-6 < shot.riseTime) continue;
          flightDt = Math.max(0, shot.age - shot.riseTime);
          shot.age = shot.riseTime; shot.p = [...shot.origin]; shot.old = [...shot.p]; shot.phase = 'flying';
          gameAudio.startBoatRush(shot);
          if (shot.owner === 'player') cameraImpacts.trigger('orb', 1.3);
        }
        shot.flightAge = Math.min(shot.travelTime, shot.flightAge + travelStep(shot,flightDt,true)); shot.age += flightDt;
        shot.p = vadd(shot.origin, vmul(shot.v, shot.flightAge));
        if(snowBlocks(shot)){shots.splice(i,1);continue;}
        if(crossWalls(shot,walls,intersectFireWall,(w,p,r)=>wallImpact(w,p,r,shot))){gameAudio.boatImpact(shot,false);shots.splice(i,1);continue;}
        const blocked=shot.fieldEnd?traceCombatTerrain(shot.old,shot.p,.12):null;
        const actors=damageActors();
        if(shot.sweepBoat){
          shot.surge=Math.min(1,shot.flightAge*5,shot.flightAge/shot.travelTime*2);
          const end=blocked||shot.p,segment=vsub(end,shot.old);
          for(const actor of actors){
            if(actor.owner===shot.owner||actor.fighter.hp<=0||shot.hitActors.has(actor.id))continue;
            const offset=vsub(actor.pos,shot.old),t=clamp(dot(offset,segment)/(dot(segment,segment)||1),0,1);
            const closest=vadd(shot.old,vmul(segment,t));
            const distance=vlen(vsub(actor.pos,closest))-actorHitRadius(actor);
            const hull=distance<=shot.size;
            if(!hull){
              // Waves fan out sideways, never ahead of the bow.
              const forward=vnorm(shot.v);
              if(distance>shot.size+3.5*shot.surge||Math.abs(dot(vsub(actor.pos,closest),forward))>.6)continue;
            }
            shot.hitActors.add(actor.id);
            const hit=hull?shot:{...shot,style:'boatsurge',damage:shot.damage*.5,controlDuration:0};
            impact({...hit,victimId:actor.id},actor.pos);
          }
        }
        if (blocked||shot.flightAge + 1e-6 >= shot.travelTime) {
          const point=blocked||shot.target;
          burst(point,36,3,shot.color);
          const hits=shot.sweepBoat?0:impactArea(shot,point,shot.blastRadius,actors.filter(actor=>!shot.hitActors?.has(actor.id)),impact,false);
          gameAudio.boatImpact(shot,hits>0||!!shot.hitActors?.size);
          shots.splice(i, 1);
        }
        if (won) break;
        continue;
      }
      if (shot.style === 'meteor') {
        // Sky strikes reach the ground one second after casting, at every aim distance.
        shot.age += dt;shot.travelAge=Math.min(shot.totalTime,shot.age);
        const prelude = shot.skyTime + shot.returnTime;
        shot.preludeAge = Math.min(prelude, shot.age); shot.fallAge = Math.max(0, shot.age - prelude);
        shot.phase = shot.age < shot.skyTime ? 'sky' : shot.age + 1e-6 < prelude ? 'returning' : 'falling';
        if(shot.phase==='falling'&&!shot.fallSound){shot.fallSound=true;gameAudio.startMeteorFall(shot);}
        shot.p = vadd(shot.skyStart, vmul(shot.v, shot.travelAge));
        if(snowBlocks(shot)){shots.splice(i,1);continue;}
        emitShotTrail(shot, dt);
        if (shot.travelAge + 1e-6 >= shot.totalTime) { shot.p = [...shot.target]; meteorImpact(shot); shots.splice(i, 1); }
        if (won) break;
        continue;
      }
      if (shot.phase === 'staged') {
        shot.age += dt; positionVolley(shot); shot.old = [...shot.p];
        if (shot.age + 1e-6 < shot.releaseAt) continue;
        flightDt = Math.max(0, shot.age - shot.releaseAt); shot.age = shot.releaseAt;
        if(shot.fieldEnd)shot.fieldRange=vlen(vsub(shot.target,shot.p));
        else refreshVolleyLaunchTarget(shot,volleyAimActors(shot.owner));
        shot.phase = 'flying'; shot.v = vmul(vnorm(vsub(shot.target, shot.p)), shot.speed);
        if (shot.owner === 'player') cameraImpacts.trigger('volley');
        tone(190 + shot.rowIndex * 55, .09, 'triangle', .035);
      }
      if (shot.phase === 'forming') {
        shot.age += dt;
        if (shot.age + 1e-6 < shot.formation) continue;
        flightDt = Math.max(0, shot.age - shot.formation);
        shot.age = shot.formation; shot.phase = 'flying';
        if (shot.owner === 'player') { beginDragonView(shot); cameraImpacts.trigger('dragon'); }
        burst(shot.p, 18, 1.8, shot.color); tone(85, .25, 'sawtooth', .045);
      }
      if(dt>0&&shot.style==='shuriken'&&(shot.homingTargetId!=null||shot.homingOwner!==shot.owner))steerShuriken(shot,shurikenActors[shot.owner]??=volleyAimActors(shot.owner));
      if(shot.seekerId&&shot.owner===shot.seekerOwner){
        const victim=damageActors().find(a=>a.id===shot.seekerId&&a.owner!==shot.owner&&a.fighter.hp>0);
        if(victim){
          const desired=vnorm(vsub(victim.pos,shot.p)),turn=1-Math.exp(-dt*11),direction=vnorm(vadd(vmul(vnorm(shot.v),1-turn),vmul(desired,turn)));
          shot.v=vmul(direction,shot.speed);
        }
      }
      const travelDt=travelStep(shot,flightDt,true);
      shot.p = vadd(shot.p, vmul(shot.v, travelDt));
      if (shot.gravity) { shot.p = vadd(shot.p, vmul(shot.gravity, .5 * travelDt * travelDt)); shot.v = vadd(shot.v, vmul(shot.gravity, travelDt)); }
      shot.life -= flightDt*Math.max(1,shot.slowFactor||1); shot.age += flightDt;
      if (shot.phase === 'flying') shot.flightAge += flightDt;
      emitShotTrail(shot, flightDt);
      if(snowBlocks(shot)){shots.splice(i,1);continue;}
      const groundHit=traceCombatTerrain(shot.old,shot.p,Math.min(.15,shot.size||.04));
      if(groundHit){
        if(shot.style==='dragon'&&shot.blastRadius){
          if(!impactArea(shot,groundHit,shot.blastRadius,damageActors(),impact,false))elementalContactVfx(shot,groundHit);
        }
        else if(shot.style==='shuriken')burst(groundHit,4,.4,'#bdc9d7');
        else if(shot.element==='fire'||shot.element==='lightning')elementalContactVfx(shot,groundHit,'orb');
        else earthArts.burst(groundHit,.8);
        shots.splice(i,1);continue;
      }
      if(crossWalls(shot,walls,intersectFireWall,(w,p,r)=>wallImpact(w,p,r,shot))){shots.splice(i,1);continue;}
      if(guardianPhases.intercept(shot,damageMultiplierFor(battlePlayerStats,shot.element))){burst(shot.p,5,.5,'#d7f7df');shots.splice(i,1);continue;}
      const candidates=(shot.owner==='enemy'?alliedTargets():[...combatEnemies(),...retreatingEnemies()]).filter(a=>a.fighter.hp>0);
      const delta=vsub(shot.p,shot.old),hits=candidates.map(a=>{
        if(a.id==='primary'&&activeBoss()&&guardianPhases.phase===2&&activeBoss().village!=='nameless'){
          const hit=opponent.guardianContact(shot);
          if(hit||activeBoss().village==='earth')return {a,t:hit?.t||0,closest:hit?.point||shot.p,part:hit?.part,hit:!!hit&&a.fighter.invulnerableTime<=0};
        }
        const t=clamp(dot(vsub(a.pos,shot.old),delta)/(dot(delta,delta)||1),0,1),closest=vadd(shot.old,vmul(delta,t));return {a,t,closest,hit:a.fighter.invulnerableTime<=0&&vlen(vsub(closest,a.pos))<actorHitRadius(a)+shot.size};
      }).filter(h=>h.hit).sort((a,b)=>a.t-b.t);
      const contact=hits[0],collided=!!contact,closest=contact?.closest||shot.p;
      if(contact){shot.victimId=contact.a.id;shot.guardianPart=contact.part;}
      if (!Number.isFinite(shot.fieldRange) && shot.element === 'fire' && shot.style === 'volley' && !collided && dot(vsub(shot.target, shot.old), vsub(shot.target, shot.p)) <= 0) { shots.splice(i, 1); continue; }
      if(shot.style==='dragon'&&shot.blastRadius&&(collided||reachedFieldEnd(shot))){
        const count=impactArea(shot,closest,shot.blastRadius,damageActors(),impact,false);
        if(!count)elementalContactVfx(shot,closest);
        burst(closest,32,4,shot.color);shots.splice(i,1);
      }
      else if (collided && impact(shot, closest)) shots.splice(i, 1);
      else if (reachedFieldEnd(shot)||!Number.isFinite(shot.fieldRange)&&shot.life<=0 || !fieldActions()&&(Math.abs(shot.p[0]) > 30 || Math.abs(shot.p[2]) > 45) || shot.p[1] < earthArts.heightAt(shot.p[0],shot.p[2])+.08) shots.splice(i, 1);
      if (won) break;
    }
  }
  function emitShotTrail(shot, dt) {
    if(shot.style==='shuriken'||shot.orbitOrb)return;
    shot.trail += dt;
    while (shot.trail > .025) {
      shot.trail -= .025; particle(shot.p, vmul(shot.v, -.06*(shot.flightSpeedRatio??1)), shot.size * .4, shot.style === 'meteor' ? .8 : .4, shot.color, shot);
      if (shot.element === 'fire') {
        const jitter = [range(-shot.size, shot.size), range(-shot.size, shot.size), range(-shot.size, shot.size)];
        particle(vadd(shot.p, jitter), [range(-.8, .8), range(.2, 1.2), range(-.8, .8)], .04, .6, '#ffc56f', shot);
      }
    }
  }
  function enemyCastDirection(spell){return vnorm(vsub(natureArts.perceivedPosition('enemy',windActors()),enemyPos()));}
  const enemyMovement=createEnemyMovement(rand);
  const enemyMelee=createNinjaMelee();
  let enemyMoving=false,enemyVelocity=[0,0];
  const monsterCombat=createRoadMonsterCombat();
  function clearNinjaMelee(origin,target){return !traceCombatTerrain(origin,target,.09);}
  function impactNinjaMelee(sourceId,origin,target,damage,index,profile=null){
    const shot={owner:'enemy',sourceId,victimId:'player',element:'weapon',style:'sword',damage,
      old:origin,p:target,size:.10,v:vnorm(vsub(target,origin)),unreflectable:true,color:'#e4f2ff',
      damageScale:profile?opponentDamageMultiplier(profile):bossDamageMultiplier()};
    if(crossWalls(shot,walls,intersectFireWall,(wall,point,result)=>wallImpact(wall,point,result,shot)))return;
    impact(shot,target);
    if(shot.hitResult?.damage||shot.hitResult?.absorbed){
      gameAudio.swordImpact(index,!shot.hitResult.damage);
      impactSparks(target,5,1.4,shot.color);
    }
  }
  function updateAI(dt) {
    enemyMoving=false;
    if(testAIDisabled||enemy.birdCasting||enemy.lightningBird){enemyMelee.reset();return;}
    const monster=ROAD_MONSTERS[adventure?.encounter?.monsterType];
    const visible=!fieldBattle()||adventure.world.vision.sees(opponent.group.position,adventure.world.hero.root.position);
    const guardian=fieldBattle()&&activeBoss()&&guardianPhases.phase===2&&guardianAnchor;
    const guardianState=guardian&&guardianPhases.state();
    const blocked=enemy.hp<=0||enemy.controlTime>0||ninjaWarnings.pending('primary')||natureArts.buried('enemy')||earthArts.captured('enemy')||windArts.airborne.some(a=>a.victim==='enemy')||darkDomain.depth('enemy')<-.1||flightOffsets.has('primary');
    if(!monster&&!guardian){aiRules.tick(dt);aiCastAge+=dt;aiWeaponTimer=Math.max(0,aiWeaponTimer-dt);}
    const hero=playerPos(),human=fieldBattle()&&!!opponent.ninja;
    if(human){
      const old=enemyPos(),melee=enemyMelee.update(dt,{position:old,target:hero,yaw:opponent.group.rotation.y,blocked,
        ready:visible&&!aiSpell&&aiCastAge>=.35&&player.hp>0,clear:()=>clearNinjaMelee(old,hero),hit:(damage,index)=>impactNinjaMelee('primary',old,hero,damage,index)});
      if(melee){
        enemyMovement.update(0,{position:old,blocked:true});
        if(!enemyMelee.pose())opponent.group.rotation.y=turnToward(opponent.group.rotation.y,old,hero,dt);
        return;
      }
    }
    if(flightOffsets.has('primary'))return;
    if(guardianState?.aiOwnedMovement){enemyMoving=guardianState.moving;return;}
    const huntOrigin=guardian?[guardianAnchor.x,enemyPos()[1],guardianAnchor.z]:enemyPos();
    const range=monster?6:Math.min(12,(adventure?.encounter?.pursuit?.range??14)-1.5);
    if(!monsterCombat.charging&&!guardianState?.action&&needsFieldChase(huntOrigin,visible,range)){
      if(blocked)return;
      const next=chaseFieldEnemy(dt,'primary',huntOrigin,visible,range);
      if(human)enemyMovement.followRoute(huntOrigin,next,dt,combatMovementBounds('enemy',huntOrigin));
      opponent.group.position.x=next[0];opponent.group.position.z=next[2];
      if(guardian){
        guardianAnchor.x=next[0];guardianAnchor.z=next[2];
        guardianAnchor.y=adventure.world.combatFloor(next[0],next[2],guardianAnchor.y);
      }
      enemyMoving=Math.hypot(next[0]-huntOrigin[0],next[2]-huntOrigin[2])>.001;
      const movingToward=human&&enemyMoving;
      opponent.group.rotation.y=turnToward(opponent.group.rotation.y,movingToward?huntOrigin:next,movingToward?next:hero,dt);
      return;
    }
    fieldChaseRoutes.get('primary')?.clear();
    if(!visible&&!monsterCombat.charging)return;
    if(monster){
      const old=enemyPos(),hero=playerPos(),type=adventure.encounter.monsterType;
      if(!monsterCombat.charging)opponent.group.rotation.y=turnToward(opponent.group.rotation.y,old,hero,dt);
      enemyMoving=monsterCombat.update(dt,monster,{type,position:old,player:hero,
        controlled:enemy.hp<=0||enemy.controlTime>0||natureArts.buried('enemy')||earthArts.captured('enemy')||windArts.airborne.some(a=>a.victim==='enemy'),
        slow:earthArts.slowAt(old[0],old[2])*lightArts.slowAt('enemy',old)*natureArts.slowAt('enemy',old),
        clear:()=>adventure.world.vision.sees(opponent.group.position,adventure.world.hero.root.position)&&!adventure.world.traceSolid(old,hero,.06),pose:opponent.setMonsterStrike,
        move(dx,dz){
          const next=practiceActorPoint('enemy',lightArts.constrainMovement('enemy',old,earthArts.move(old,[old[0]+dx,old[1],old[2]+dz])),old);
          opponent.group.position.x=next[0];opponent.group.position.z=next[2];return Math.hypot(next[0]-old[0],next[2]-old[2])>.001;
        },
        impact:damage=>impact({owner:'enemy',element:'weapon',style:'claw',damage,v:vsub(hero,old),unreflectable:true,color:'#e9bb91'},hero)
      });
      return;
    }
    const freeMovement=freeCombatMovement(),beast=!!activeBoss()&&guardianPhases.phase===2;
    if(freeMovement&&beast&&guardianPhases.state().aiOwnedMovement){enemyMoving=guardianPhases.state().moving;return;}
    if(freeMovement&&beast&&guardianPhases.state().action){enemyMovement.update(0,{position:enemyPos(),blocked:true});return;}
    const rendered=enemyPos(),old=freeMovement&&beast&&guardianAnchor?[guardianAnchor.x,rendered[1],guardianAnchor.z]:rendered;
    const approach=human&&adventure.encounter.pursuit&&!aiSpell?NINJA_MELEE_SPACING:null;
    const bounds=freeMovement?combatMovementBounds('enemy',old):null;
    const next=enemyMovement.update(dt,{position:old,bounds,smooth:freeMovement,moveSpeed:enemyRunSpeed(enemy,ENEMY_MOVE_SPEED),shots,walls,optics:lightArts.optics,attacker:hero,approach,frontGuard:windArts.spirits.some(s=>s.owner==='enemy'&&s.life>0),heavy:!!activeBoss()&&['earth','wood','nameless','dark'].includes(activeBoss().village),blocked,slow:earthArts.slowAt(old[0],old[2])*lightArts.slowAt('enemy',old)*natureArts.slowAt('enemy',old),constrain:goal=>practiceActorPoint('enemy',lightArts.constrainMovement('enemy',old,earthArts.move(old,goal)),old)});
    opponent.group.position.x=next[0];opponent.group.position.z=next[2];enemyMoving=Math.hypot(next[0]-old[0],next[2]-old[2])>.0001;
    if(freeMovement)opponent.group.rotation.y=turnToward(opponent.group.rotation.y,next,playerPos(),dt);
    if(beast){if(guardianAnchor){guardianAnchor.x=next[0]-guardianPhases.offset.x;if(freeMovement){guardianAnchor.z=next[2];if(fieldBattle())guardianAnchor.y=adventure.world.combatFloor(next[0],next[2],guardianAnchor.y);}}return;}
    const boss=activeBoss();
    if(enemy.hp<=0||ninjaWarnings.pending('primary'))return;
    if(boss&&currentEnemySettings().infiniteMana)aiRules.chakra=Math.min(aiRules.maxChakra,aiRules.chakra+dt*(bossEnraged?4:2));
    if (enemy.controlTime > 0) { $('enemyAction').textContent = enemy.controlSource+' · ' + enemy.controlTime.toFixed(1) + 's'; return; }
    if(adventure?.inBattle&&!aiSpell&&aiWeaponTimer<=0){const thrown=aiRules.throwShuriken();if(thrown.ok){launchShuriken('enemy',thrown.weapon,enemyPos(),enemyCastDirection());opponent.rig.cast();aiWeaponTimer=adventure?.inBattle?adventure.encounter.weaponInterval:SealGameCore.shuriken.interval;}}
    aiTimer -= dt;
    if (aiTimer > 0) return;
    if (!aiSpell) {
      const incoming = shots.some(s => s.owner === 'player' && vlen(vsub(s.p, enemyPos())) < 11);
      const available=s=>!(activeBoss()&&guardianPhases.phase===3&&s.style==='domain')&&aiRules.remaining(s.id)<=1e-7&&s.cost<=aiRules.chakra&&(!s.oncePerMatch||!aiRules.usedOnce.has(s.id))&&natureArts.canCast('enemy',s,enemyPos())&&(!s.requiresBurn||player.burns.length)&&(!s.requiresStatic||player.staticStacks)&&(!s.requiresCrater||!!earthArts.crater('enemy'))&&(!s.requiresAirborne||windArts.canCombo('enemy'))&&(!s.requiresDomain||darkDomain.usableAt(enemyPos()))&&(!s.requiresClones||darkDomain.commandable('enemy').length)&&(s.style!=='shadowclone'||darkDomain.canSummon('enemy',s.maxClones));
      const defenses = aiRules.spells.filter(s => s.kind === 'defense' && available(s)), attacks = aiRules.spells.filter(s => s.kind === 'attack' && available(s));
      const choices = incoming && enemy.shieldTime <= 0 && defenses.length && aiCycle % 3 === 2 ? defenses : attacks.length?attacks:defenses;
      const activation=aiRules.spells.find(s=>available(s)&&((s.style==='ignite'&&player.burns.length>=3)||(s.style==='discharge'&&player.staticStacks>=2)));
      if(activation){aiSpell=activation;
      }else if(aiRules.spells.some(s=>s.element==='ice'&&s.style==='snowstorm')){
        const desired=!natureArts.weather('enemy')?'snowstorm':natureArts.snowReady('enemy')?'snowball':['blizzard','icefog','icebind'][aiCycle%3];
        aiSpell=aiRules.spells.find(s=>s.element==='ice'&&s.style===desired&&available(s))||[...defenses,...attacks].find(available);
      }else if(aiRules.spells.some(s=>s.style==='woodseed')){
        const desired=!natureArts.tree('enemy')?'woodseed':incoming?'walnutarmor':['flowerpoison','vinebind','bamboostab'][aiCycle%3];aiSpell=aiRules.spells.find(s=>s.element==='wood'&&s.style===desired&&available(s))||choices[aiCycle%choices.length];
      }else if(aiRules.spells.some(s=>s.style==='shadowclone')){
        const hasClones=darkDomain.commandable('enemy').length>0,avatar=activeBoss()&&guardianPhases.phase===3,needsClones=avatar&&darkDomain.cloneCount('enemy')<4;
        const pattern=avatar?['shadowclone','shadowcommand','shadowbind','shadowdive']:['shadowcommand','shadowbind','shadowcommand','shadowdive'];
        const desired=!darkDomain.usableAt(enemyPos())?'domain':!hasClones||needsClones?'shadowclone':pattern[Math.max(0,aiCycle-2)%4];
        aiSpell=aiRules.spells.find(s=>s.style===desired&&available(s))||choices.find(s=>hasClones?['shadowcommand','shadowbind','shadowdive'].includes(s.style):s.style==='shadowclone');
      }else if(aiRules.spells.some(s=>s.style==='tornado')){
        aiSpell=windArts.canCombo('enemy')?aiRules.spells.find(s=>s.style==='aircombo'&&available(s)):incoming&&defenses.length?defenses[aiCycle%defenses.length]:aiRules.spells.find(s=>s.style===['tornado','windslash','windspirit','tornado'][aiCycle%4]&&available(s))||choices[aiCycle%choices.length];
      }else if(aiRules.spells.some(s=>s.element==='light')){
        const own=lightArts.optics.filter(o=>o.owner==='enemy');
        const desired=incoming&&!own.some(o=>o.kind==='mirror')?'lightmirror':own.some(o=>o.kind==='dome'&&!o.rays.length)?'lightray':['rainbowray','lightray','lightdome','lightray','jacob'][aiCycle%5];
        aiSpell=aiRules.spells.find(s=>s.style===desired&&available(s))||choices[aiCycle%choices.length];
      }else if(aiRules.spells.some(s=>s.element==='earth')){
        const crater=earthArts.crater('enemy'),hasSpikes=earthArts.effects.some(e=>e.owner==='enemy'&&e.kind==='craterspikes');
        const desired=incoming?'earthwall':crater&&!hasSpikes?'earthcraterspikes':['earthspikes','earthquake','earthgravity'][aiCycle%3];
        aiSpell=aiRules.spells.find(s=>s.style===desired&&available(s))||choices[aiCycle%choices.length];
      }else aiSpell=choices[aiCycle%choices.length];
      if (!aiSpell) { aiTimer = .6; return; }
      aiRules.clear(); aiStep = 0; aiCycle++;
    }
    if (aiStep < aiSpell.sequence.length) {
      const key = aiSpell.sequence[aiStep++]; aiRules.seal(key); gameAudio.seal(keys.indexOf(key),true,false,true); enemyPose = keys.indexOf(key); opponent.rig.seal();
      aiTimer = currentEnemySettings().sealDelay; renderEnemySeals($('enemyAction'),aiRules.sequence);
    } else {
      const result = darkDomain.transition ? {ok:false} : aiRules.cast({burnStacks:player.burns.length,staticStacks:player.staticStacks,woodGarden:natureArts.wood.ready('enemy'),snowFull:natureArts.snowReady('enemy'),snowActive:!!natureArts.weather('enemy'),snowAmount:natureArts.snowAmount('enemy'),earthCrater:!!earthArts.crater('enemy'),windAirborne:windArts.canCombo('enemy'),darkDomain:darkDomain.usableAt(enemyPos()),shadowClones:darkDomain.commandable('enemy').length,shadowCloneCount:darkDomain.cloneCount('enemy')});
      if (result.ok) { launch(aiSpell, 'enemy', enemyPos(), enemyCastDirection(aiSpell)); opponent.rig.cast(); aiCasts++; aiCastAge = 0; renderEnemySeals($('enemyAction'),aiSpell.sequence,true); }
      enemyPose = -1; aiSpell = null; aiTimer = adventure?.inBattle?adventure.encounter.restTime*(bossEnraged ? .85 : 1):1.65;
    }
  }
  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) { const p = particles[i]; p.life -= dt; if (p.life <= 0) { particles.splice(i, 1); continue; } p.p = vadd(p.p, vmul(p.v, dt)); p.v[1] += dt * .35; p.v = vmul(p.v, 1 - dt * .8); }
  }
  function clearDarkArts(){
    for(let i=shots.length-1;i>=0;i--)if(shots[i].element==='dark')shots.splice(i,1);
    for(const f of [player,enemy])if(f.defenseElement==='dark'){f.shield=0;f.shieldTime=0;f.reflect=0;}
  }
  function advancePlayerArts(dt){
    advanceFlightRecovery(dt);
    windArts.advance(dt,damageActors(),impact);
    earthArts.advance(dt,damageActors(),walls,impact,setEarthActorPosition,earthEvent,undefined,shot=>snowBlocks(shot)||fieldActions()&&shot.owner==='player'&&traceCombatTerrain(shot.old,shot.p,.15));
    const wasSnowReady=natureArts.snowReady('player');
    natureArts.advance(dt,damageActors(),setEarthActorPosition,walls,impact,wallImpact,guardianObjectBlocks,attack=>sweepSnowball(attack,{actors:damageActors(),walls,fields,dark:darkDomain,wind:windArts,light:lightArts,earth:earthArts,nature:natureArts,shots,damageScale:clashDamageScale}),windArts.spirits);
    if(!wasSnowReady&&natureArts.snowReady('player'))announce('Đã tích đủ 35 tuyết · Z X rồi SPACE để dùng Tuyết táng!');
  }
  function advanceShadowClones(dt){
    if(!won)darkDomain.updateClones(dt,animationTime,damageActors(),
      (clone,pos,attack)=>impact({...attack,v:vnorm(vsub(pos,clone.p))},pos),shadowCrushImpact,snowBlocks,shot=>crossWalls(shot,walls,intersectFireWall,(w,p,r)=>wallImpact(w,p,r,shot)),shot=>lightArts.redirect(shot,windActors(),walls)||windArts.redirect(shot,windActors()));
  }
  function showSpellEffects(dt,running){
    effects.update(paused ? 0 : dt, animationTime, shots, particles, camera3d, quality, walls,
      [{owner:'player',fighter:player,pos:playerPos()},...(roamingCast()?[]:[{owner:'enemy',fighter:enemy,pos:enemyPos()}])],fields,reducedMotion,overheadPractice(),handsPass.enabled&&hands.holdingShuriken());
    darkDomain.visuals(running?dt:0,animationTime,shots);
    windArts.visuals(running?dt:0,animationTime,shots,walls);
    if(running)gameAudio.updateSpells({shots,walls,reworked:revisedArts.active,clones:darkDomain.clones,spirits:windArts.spirits,bindings:darkDomain.bindings,snow:natureArts.snow.filter(s=>insideDomain(s.region,playerPos())),snowballs:natureArts.balls,earth:earthArts.effects,lightPulses:lightArts.pulses,optics:lightArts.optics});
    lightArts.visuals(animationTime,shots,windActors(),walls);
    sealEffects.update(running?dt:0,animationTime,quality===2,reducedMotion,{
      shots,walls,fields,revisedArts,waterBubbles,earthArts,lightArts,natureArts,windArts,darkDomain
    });
  }
  function showPlayerShield(){
    playerShield.visible = !['fire', 'water', 'lightning', 'dark','wood','ice'].includes(player.defenseElement) && player.shieldTime > 0 && (player.shield > 0 || player.reflect > 0); playerShield.scale.set(1.05*characterScale(),1.5*characterScale(),1.05*characterScale()); playerShield.position.set(camera.p[0], 1.45*characterScale()+earthFloor('player',camera.p[0],camera.p[2]), camera.p[2]); playerShield.material.color.set(player.color); playerShield.rotation.y = animationTime * .4;
  }
  function tickRoamingCast(dt,moving){
    syncFieldPlayer();
    camera3d.copy(adventure.world.camera,false);
    const wasDark=darkDomain.active;
    fieldZones.advance(dt);syncFieldArena();darkDomain.advance(dt,animationTime);
    if(wasDark&&!darkDomain.active)clearDarkArts();
    rules.tick(dt);rules.usedOnce.clear();
    player.hp=adventure.healthFraction*adventure.journeyStats.maxHp;
    player.maxHp=adventure.journeyStats.maxHp;
    player.tick(dt);
    advancePlayerArts(dt);
    revisedArts.advance(dt);
    lightArts.advance(dt,damageActors(),walls,(shot,p)=>{impact(shot,p);return shot.hitResult;},snowBlocks);
    updateShots(dt);
    advanceShadowClones(dt);
    for(const target of returningHits.values())adventure.resolveReturningHit(target);
    returningHits.clear();
    if(fieldBattle())return;
    updateParticles(dt);
    poseAge+=dt;if(poseAge>(rules.spells.length?2.8:.45)&&!rules.sequence.length)activePose=-1;
    recoil=Math.max(0,recoil-dt*.7);
    const ready=rules.ready(),available=!!ready&&canCastPlayerSpell(ready)&&!cinematicActive();
    hands.update(dt,animationTime,activePose,available,!!moving,Math.min(1,shots.length*.2+recoil*3),reducedMotion,swordMotion(),windPower());
    hands.lightFinger.visible=available&&['lightray','rainbowray'].includes(ready.style);
    showPlayerShield();
    showSpellEffects(dt,true);
    updateUI(dt);
  }
  function tick(dt) {
    if(ultimate.active){ultimate.update(document.hidden||paused?0:dt);return;}
    if(!paused){playerTraces.restore();enemyTraces.restore();}
    if(!paused){
      swordCamera.update(dt);
      const frozen=Math.min(swordStop,dt);
      swordStop-=frozen;dt-=frozen;
      swordTrails.update(dt);
      if(frozen>0&&dt<1e-8)return;
    }
    if(!paused)damageNumbers.advance(dt);
    if(started&&!adventure?.activeView)damageNumbers.observe(damageActors());
    gameAudio.setScene(adventure?.phase==='duel'?'duel':adventure?.phase==='road'&&adventure.road.done?'nameless':adventure?.village||'nameless',paused?'pause':won?'result':adventure?.phase||'home',{combat:fieldBattle()||['combat','duel'].includes(adventure?.phase)});
    if(!playerActions()||paused||won||battleIntro.active||guardianPhases.transitioning||adventure?.activeView&&!roamingCast())gameAudio.updateSpells(null);
    if(adventure?.phase==='home'){adventure.title.update(dt,reducedMotion);return;}
    if(adventure?.phase==='road'){
      adventure.road.tick(dt,reducedMotion);
      return;
    }
    if(battleIntro.active){battleIntro.update(paused?0:dt);return;}
    if(guardianPhases.transitioning){
      if(!paused){
        animationTime+=dt;
        const elapsed=skipTransformation?3.2:$('ultimateMode').value==='short'?dt*4.8:dt;
        guardianPhases.advanceTransition(elapsed,enemy,guardianPhaseChanged);
        opponent.update(dt,animationTime,-1,false,enemy,0,false,false,reducedMotion);
      }
      if(!guardianPhases.transitioning){document.body.classList.remove('guardian-transform');phaseTitle.hidden=true;opponent.group.scale.setScalar(characterScale());handsPass.enabled=true;camera3d.position.fromArray(playerPos());camera3d.rotation.set(camera.pitch,camera.yaw,0,'YXZ');setWorldFov(baseFov);}else guardianCamera();updateUI();return;
    }
    if(adventure?.activeView){
      if(exploring()){
        ensureRoamingCast();
        if(!roamingCast()&&!adventure.world.riding)advanceFieldResources(dt);
        messageTime=Math.max(0,messageTime-dt);
        if(roamingCast()){syncFieldPlayer();updateSword(dt);}
      }
      const heroPose=exploring()&&!adventure.world.riding&&(activePose>=0||swordMotion()||windPower())?{pose:activePose,reducedMotion,swordMotion:swordMotion(),windPower:windPower()}:null;
      const moving=adventure.update(dt,heroPose);
      if(exploring()){
        animationTime+=dt;
        if(ensureRoamingCast())tickRoamingCast(dt,moving);
        else{
          hands.setReady(null);
          poseAge+=dt;if(poseAge>.45)activePose=-1;
          hands.update(dt,animationTime,activePose,false,!!moving,0,reducedMotion,swordMotion(),windPower());
          updateFieldHud(dt);
        }
      }
      return;
    }
    const running = started && !paused && !won;
    if (!paused) animationTime += dt;
    if (running) {
      if(roadBattle())adventure.road.view.weather(dt,reducedMotion);
      battleTime += dt;
      const wasDark=darkDomain.active;fieldZones.advance(dt);if(fieldBattle())syncFieldArena();darkDomain.advance(dt,animationTime);
      if(wasDark&&!darkDomain.active)clearDarkArts();
      rules.tick(dt);
      const playerHPBeforeTick=player.hp,enemyHPBeforeTick=enemy.hp;
      player.tick(dt); enemy.tick(dt);
      if(overheadPractice()||fieldBattle()){if(player.hp<playerHPBeforeTick)damageFeedback.trigger('player',playerPos());if(enemy.hp<enemyHPBeforeTick)damageFeedback.trigger('primary',enemyPos());}
      const prepared=rules.ready();battleMetrics.advance(dt,{controlled:player.controlTime>0,cooldown:!!prepared&&(rules.remaining(prepared.id)>0||rules.cooldown>0),chakra:!!prepared&&rules.chakra<prepared.cost});
      advancePlayerArts(dt);

      updateSword(dt);
      if(player.birdCasting||player.lightningBird){moveDirection=0;dashBoost.tick(dt);}
      else if(fieldBattle())updateFieldMovement(dt);
      else if(swordMotion())moveDirection=0;
      else if(freeCombatMovement()){
        if(lightArts.blocksDash('player',playerPos()))dashBoost.cancelDash();
        const dash=dashBoost.state(),isDashing=dash.dashing>0,stick=combatMoveVector(),target=practiceOverhead.target(),blocked=player.controlTime>0||natureArts.buried('player')||earthArts.captured('player')||guardianPhases.slowAt(playerPos())===0;
        moveDirection=0;
        if(blocked){practiceOverhead.stop();dashBoost.cancelDash();}
        else if(stick&&!isDashing){
          practiceOverhead.stop();
          const old=playerPos(),distance=revisedArts.speed(player,strafeSpeed())*dt*earthArts.slowAt(old[0],old[2])*lightArts.slowAt('player',old)*natureArts.slowAt('player',playerPos())*guardianPhases.slowAt(old,stick),goal=walkGoal(old,stick,distance),next=practiceActorPoint('player',lightArts.constrainMovement('player',old,earthArts.move(old,goal)),old);
          camera.p[0]=next[0];camera.p[2]=next[2];moveTargetX=next[0];moveDirection=Math.hypot(next[0]-old[0],next[2]-old[2])>1e-6?1:0;
        }else if(target&&(!stick||isDashing)){
          const distance=(isDashing?(DASH_DISTANCE/DASH_DURATION)*Math.min(dt,dash.dashing):revisedArts.speed(player,strafeSpeed())*dt*earthArts.slowAt(camera.p[0],camera.p[2])*lightArts.slowAt('player',playerPos()))*natureArts.slowAt('player',playerPos())*guardianPhases.slowAt(playerPos(),vnorm(vsub(target,playerPos())));
          const old=playerPos(),delta=vsub(target,old),goal=vadd(old,vmul(delta,Math.min(1,distance/(Math.hypot(delta[0],delta[2])||1)))),next=practiceActorPoint('player',lightArts.constrainMovement('player',old,earthArts.move(old,goal)));
          camera.p[0]=next[0];camera.p[2]=next[2];moveTargetX=next[0];moveDirection=Math.hypot(next[0]-old[0],next[2]-old[2])>1e-6?1:0;
          if(Math.hypot(target[0]-next[0],target[2]-next[2])<.02||dt>1e-8&&Math.hypot(next[0]-old[0],next[2]-old[2])<1e-6)practiceOverhead.stop();
        }
        dashBoost.tick(dt);if(isDashing&&dashBoost.state().dashing===0)practiceOverhead.stop();
      }
      dashAura.update(dt,[camera.p[0],earthFloor('player',camera.p[0],camera.p[2])+darkDomain.depth('player'),camera.p[2]],dashBoost.state().ready>0,reducedMotion);
      poseAge += dt; if (poseAge > 2.8 && !rules.sequence.length) activePose = -1;
      lightArts.advance(dt,damageActors(),walls,(shot,p)=>{impact(shot,p);return shot.hitResult;},shot=>snowBlocks(shot)||guardianObjectBlocks(shot));
      if(!swordStop&&checkGuardianDefeat()){updateUI();return;}
      const beast=guardianAnchor&&guardianPhases.phase===2;
      const capture=beast?earthArts.captured('enemy'):null;
      const capturedAt=capture?opponent.group.position.toArray():null;
      if(capturedAt&&activeBoss()?.village==='nameless'){
        guardianAnchor.x=capturedAt[0];guardianAnchor.z=capturedAt[2];
      }
      const displacement=beast?guardianDisplacement(capture,windArts.heightFor('primary'),
        guardianAnchor.y+(opponent.group.userData.height||4)*.55,capturedAt):null;
      const guardianBase=guardianAnchor?[guardianAnchor.x,guardianAnchor.y+(opponent.group.userData.height||4)*characterScale()*.55,guardianAnchor.z]:enemyPos();
      const fieldBeast=guardianAnchor&&guardianPhases.phase===2&&fieldBattle();
      const guardianSeesHero=!fieldBeast||adventure.world.vision.sees(opponent.group.position,adventure.world.hero.root.position);
      const guardianPursuing=fieldBeast&&needsFieldChase(enemyPos(),guardianSeesHero);
      const pursueBoss=guardianPursuing?p=>chaseFieldEnemy(dt,'primary',[p[0],guardianBase[1],p[2]],guardianSeesHero):null;
      guardianPhases.update(dt,enemy,playerPos(),guardianBase,guardianImpact,{interaction:guardianBridge,displacement,parasitized:roadBattle()&&activeBoss()?.beastOnly&&activeBoss()?.village==='wood',enabled:!testAIDisabled,pursuing:guardianPursuing,pursueBoss,controlled:enemy.controlTime>0,mouthPosition:p=>opponent.guardianMouth(p),launchWaterPrison:launchGuardianWaterPrison,control:guardianControl,targets:alliedTargets(),playerHitboxScale:characterScale(),interceptProjectile:guardianIntercept,bounds:combatMovementBounds('enemy',guardianBase),attackBounds:combatMovementBounds('player',playerPos(),true),quality,reducedMotion,incomingShots:shots,movementMultiplier:1.25,constrainBossMovement:(from,to,mode)=>fieldBattle()&&mode==='air'?fieldZones.limit('enemy',from,to):practiceActorPoint('enemy',to,from),setTargetPosition:(id,p)=>{if(id==='player')setEarthActorPosition('player',practiceActorPoint('player',p));
        else if(id==='ha-ly'&&ringCombat()&&['wind','water'].includes(activeBoss()?.village)){
          const [x,,z]=projectIntoSpellZone(COMBAT_RING,p,.65);
          campaignAlly.root.position.x=x;campaignAlly.root.position.z=z;
        }},walls,intersectWall:intersectFireWall,random:rand});
      const {x:enemyX,z:enemyZ}=opponent.group.position;
      ninjaWarnings.advance(dt);updateAI(dt);
      enemyVelocity=dt>0?[(opponent.group.position.x-enemyX)/dt,(opponent.group.position.z-enemyZ)/dt]:[0,0];
      squad.update(dt,animationTime,!testAIDisabled,reducedMotion);updateGuardianSupport(dt);battleMetrics.observeWalls(walls);revisedArts.advance(dt);updateShots(dt);ninjaWarnings.sync();battleMetrics.observeWalls(walls);
      if(campaignAlly.needsUpdate)updateCampaignAlly(dt);
      advanceShadowClones(dt);
      if(!swordStop&&checkGuardianDefeat()){updateUI();return;}
      reviveByPhoenix();
      if(adventure?.inBattle&&!won){for(const actor of combatEnemies())if(actor.fighter.hp<=0)adventure.recordDefeat(actor.id,actor.pos);}
      if(adventure?.inBattle&&!won&&!swordStop&&(player.hp<=0||allEnemiesDefeated())){finish(player.hp>0);return;}
      let releasedShots;
      if(fieldBattle()&&adventure.advanceFieldPursuit(dt,opponent.group.position,enemy,id=>{releasedShots=keepReleasedFieldShots(id);})){
        if(releasedShots.length&&ensureRoamingCast())shots.push(...releasedShots);
        updateFieldHud();return;
      }
      messageTime -= dt;
      if(messageTime<=0){$('message').textContent=spaceHint();$('message').style.color='#c7c5b6';}
      if(player.controlTime<=0&&activePose<0&&rules.sequence.length){activePose=keys.indexOf(rules.sequence.at(-1));hands.seal(activePose);poseAge=0;}
      updateUI(dt);
      if(messageTime<=0&&guardianPhases.state().counter){$('message').textContent=guardianPhases.state().counter;$('message').style.color='#e4cf8d';}
      if(messageTime<=0&&opportunities.length&&!guardianPhases.state().counter){$('message').textContent=opportunities[0].text;$('message').style.color='#e4cf8d';}
    }
    if (!paused) {
      damageFeedback.advance(dt);
      recoil = Math.max(0, recoil - dt * .7); flashTimer = Math.max(0, flashTimer - dt); hitTimer = Math.max(0, hitTimer - dt); enemyHit = Math.max(0, enemyHit - dt);
      updateParticles(dt);if(!fieldBattle())world.update(animationTime, dt);
      hands.update(dt, animationTime, activePose, !!rules.ready()&&!$('castButton').disabled, !!moveDirection, Math.min(1, shots.filter(s => s.phase !== 'staged').length * .2 + recoil * 3), reducedMotion,swordMotion(),windPower());
      if(activeBoss())opponent.setGuardianCombatState(guardianPhases.state());
      opponent.update(dt, animationTime, enemyPose, !!aiRules.ready(), enemy, enemyHit, aiCastAge < .35, enemyMoving&&!revisedArts.boatTime(enemy), reducedMotion, enemyVelocity, enemyMelee.pose());
      opponent.group.position.y=revisedArts.deckHeight(enemy)+darkDomain.depth('enemy')+earthFloor('enemy',opponent.group.position.x,opponent.group.position.z)+(flightOffsets.get('primary')?.height||0);
      if(activeBoss()&&guardianPhases.phase>1){const offset=guardianPhases.offset;if(guardianPhases.phase===2&&guardianAnchor){opponent.group.position.set(guardianAnchor.x+offset.x,guardianAnchor.y+offset.y,guardianAnchor.z+offset.z);opponent.group.rotation.x=offset.lean;if(offset.yaw!==undefined)opponent.group.rotation.y=offset.yaw;}else if(opponent.guardianAura){opponent.guardianAura.position.set(offset.x,.35+offset.y-darkDomain.depth('enemy'),-.8+offset.z);}}
      opponent.setGuardianArtPose(guardianPhases.offset);
      enforceRing();
      playerAvatar.group.position.set(camera.p[0],revisedArts.deckHeight(player)+darkDomain.depth('player')+earthFloor('player',camera.p[0],camera.p[2])+(flightOffsets.get('player')?.height||0),camera.p[2]);
      faceTarget(dt);
      const motion=swordMotion();
      playerAvatar.group.rotation.set(0,motion?Math.atan2(motion.facing[0],motion.facing[2]):Math.PI+camera.yaw,0);
      playerAvatar.update(dt,animationTime,activePose,!!rules.ready()&&!$('castButton').disabled,player,flashTimer,recoil>.05,!!moveDirection&&!revisedArts.boatTime(player),reducedMotion,motion,windPower());
      const beastPose=activeBoss()&&guardianPhases.phase===2?guardianPhases.offset:null;
      const air=!beastPose&&windArts.airborne.find(a=>a.victim==='enemy');
      opponent.group.rotation.z=air?Math.sin(air.age*8)*.10:beastPose?.roll||0;
      opponent.group.rotation.x=air?-.12:beastPose?.lean||0;
      updateSwordReactions(dt);
      if(ringCombat()&&!reducedMotion&&!won&&!cinematicActive()){
        playerTraces.update(dt,dashBoost.state().dashing>0,quality===2,combatOptions.view==='first-person',airSword?'wind':natureArts.hidden('player')?'ice':'dark');
        if(!activeBoss())enemyTraces.update(dt,false,quality===2,false,natureArts.hidden('enemy')?'ice':'dark');
      }
    }
    const shadowDepth=Math.max(0,-darkDomain.depth('player')/3);
    $('shadowSubmerge').style.setProperty('--sink',shadowDepth);
    $('chakraNumber').textContent = Math.floor(rules.chakra) + ' / '+Math.round(rules.maxChakra); $('chakraFill').style.width = rules.chakra/rules.maxChakra*100 + '%'; $('castCount').textContent = rules.casts + ' thuật';
    refreshFlaskUI();
    const haly=campaignAlly.state();campaignAllyHud.hidden=!haly.active||!started||won;const allyLabel=Math.ceil(haly.hp)+'/'+haly.maxHp+'/'+haly.unconscious;if(campaignAllyHudValue!==allyLabel){campaignAllyHudValue=allyLabel;campaignAllyHud.innerHTML='<strong>H&#7841; Ly</strong><span>'+Math.ceil(haly.hp)+' / '+haly.maxHp+'</span><progress max="'+haly.maxHp+'" value="'+haly.hp+'"></progress>';campaignAllyHud.dataset.unconscious=String(haly.unconscious);}
    const ally=guardianAlly.state();allyHud.hidden=!ally.active||!started||won;allyHud.textContent=ally.name.toUpperCase()+' · '+(ally.hostile?'HỘ VỆ':'ĐỒNG MINH')+' · '+ally.action;
    $('healthNumber').textContent = Math.ceil(player.hp) + ' / ' + player.maxHp; $('healthFill').style.width = player.hp / player.maxHp * 100 + '%';
    const playerWall = walls.find(w => w.owner === 'player' && w.hp > 0 && !['earth','wood'].includes(w.element)), shieldLabel = player.shieldTime > 0 && (player.shield || player.reflect) ? 'Khiên ' + player.shield + (player.reflect ? ' · phản đòn' : '') : '';
    const playerSpirit=windArts.spirits.find(s=>s.owner==='player'),enemySpirit=windArts.spirits.find(s=>s.owner==='enemy');
    const playerField=fields.find(f=>f.owner==='player'),enemyField=fields.find(f=>f.owner==='enemy');
    $('shieldStatus').textContent = [elementalStatus(player),natureArts.status('player'),earthArts.status('player'),lightArts.status('player'),player.controlTime > 0 ? player.controlSource+' ' + player.controlTime.toFixed(1) + 's' : '',player.invulnerableTime>0?(darkDomain.dives.some(d=>d.owner==='player')?'U Ảnh Thuấn Di':'Miễn nhiễm')+' · miễn nhiễm '+player.invulnerableTime.toFixed(1)+'s':'', shieldLabel,playerSpirit?'Tiên linh '+Math.max(0,playerSpirit.life-(playerSpirit.age<playerSpirit.formation?playerSpirit.formation-playerSpirit.age:0)).toFixed(1)+'s':'',playerField?'Lôi Đình Kết Giới '+playerField.life.toFixed(1)+'s':'', playerWall ? (playerWall.element === 'ice' ? 'Huyền Băng Thiên Bích ' : playerWall.element === 'water' ? 'Huyền Thủy Hộ Thuẫn ' : 'Tường ') + playerWall.hp + ' · ' + playerWall.life.toFixed(1) + 's' : ''].filter(Boolean).join(' · ') || 'Chưa có khiên';
    updateParasiteMeter(guardianPhases.arena?.memory.parasite);
    $('enemyHP').style.width = enemy.hp / enemy.maxHp * 100 + '%'; $('enemyHealth').textContent = Math.ceil(enemy.hp) + ' / ' + enemy.maxHp;
    const enemyWall = walls.find(w => w.owner === 'enemy' && w.hp > 0 && !['earth','wood'].includes(w.element));
    $('enemyChakra').textContent = activeBoss()&&guardianPhases.phase===2?'THI TRIỂN TRỰC TIẾP':currentEnemySettings().infiniteMana?'MANA VÔ HẠN':Math.floor(aiRules.chakra)+' / '+aiRules.maxChakra+' MANA'; $('enemyShield').textContent = [elementalStatus(enemy,false),enemy.controlTime>0?enemy.controlSource+' '+enemy.controlTime.toFixed(1)+'s':'',natureArts.status('enemy'),earthArts.status('enemy'),lightArts.status('enemy'),enemy.invulnerableTime>0?(darkDomain.dives.some(d=>d.owner==='enemy')?'U Ảnh Thuấn Di':'Miễn nhiễm')+' '+enemy.invulnerableTime.toFixed(1)+'s':'',enemy.shieldTime > 0 && (enemy.shield || enemy.reflect) ? 'Khiên ' + enemy.shield + (enemy.reflect ? ' · phản đòn' : '') : '',enemySpirit?'Tiên linh '+Math.max(0,enemySpirit.life-(enemySpirit.age<enemySpirit.formation?enemySpirit.formation-enemySpirit.age:0)).toFixed(1)+'s':'',enemyField?'Lôi Đình Kết Giới '+enemyField.life.toFixed(1)+'s':'', enemyWall ? (enemyWall.element === 'ice'?'Huyền Băng Thiên Bích ':enemyWall.element === 'wind'?'Tường gió ':enemyWall.element === 'water' ? 'Huyền Thủy Hộ Thuẫn ' : 'Hỏa Bích Thiên Thành ') + enemyWall.hp : ''].filter(Boolean).join(' · ');
    const guardianInfo=guardianPhases.state();
    if(activeBoss()&&guardianInfo.phase===2)$('enemyAction').textContent=enemy.controlTime>0
      ?enemy.controlSource+' · '+enemy.controlTime.toFixed(1)+'s'
      :guardianInfo.signature||'Quan sát · chuẩn bị thi triển';
    if(guardianInfo.passive){$('enemyShield').textContent+=' · '+guardianInfo.passive+(guardianInfo.tailCount?' '+guardianInfo.tailCount+'/'+guardianInfo.passiveParameters.tailCap:'')+(guardianInfo.exposed>0?' · Lộ điểm yếu '+guardianInfo.exposed.toFixed(1)+'s':'');}
    if(guardianInfo.prison)$('shieldStatus').textContent+=' · Thủy Lao · '+guardianInfo.prison.remaining.toFixed(1)+'s';
    if(guardianInfo.stacks)$('shieldStatus').textContent+=' · '+(activeBoss()?.village==='ice'?'Hàn Khí ':'Lôi Tích ')+guardianInfo.stacks+'/'+guardianInfo.passiveParameters.stackCount;
    if(activeBoss()&&guardianInfo.armor>0)$('enemyShield').textContent+=guardianInfo.thirdPerson?' · Giáp đá '+Math.ceil(guardianInfo.armor)+' HP':' · Giáp hộ vệ −35% sát thương · '+guardianInfo.armor.toFixed(1)+'s';
    if(guardianInfo.thirdPerson){const s=guardianInfo.statuses?.find(s=>s.id==='player'),labels={lightning:'Lôi Ấn',fire:'Hỏa Ấn',water:'Ướt',light:'Kim Ấn',ice:'Hàn Khí'};if(s?.stacks)$('shieldStatus').textContent+=' · '+labels[activeBoss()?.village]+' '+s.stacks;if(s?.markTime>0)$('shieldStatus').textContent+=' · '+(activeBoss()?.village==='dark'?'U Minh Ấn':'Lôi Ấn');if(s?.slowTime>0)$('shieldStatus').textContent+=' · Chậm '+Math.round(s.slow*100)+'%';if(s?.rootTime>0)$('shieldStatus').textContent+=' · Trói chân '+s.rootTime.toFixed(1)+'s';if(s?.freezeImmune>0)$('shieldStatus').textContent+=' · Kháng đóng băng '+s.freezeImmune.toFixed(1)+'s';if(guardianInfo.enraged)$('enemyAction').textContent+=' · Cuồng nộ';}
    const boost=dashBoost.state(),boatTime=revisedArts.boatTime(player);
    $('moveHint').textContent=boatTime>0?'G · '+roadText('throwBoat'):roadText(mobileTactical()?'touchMove':'sideMove');
    $('dashBoostButton').disabled=boatTime>0?cinematicActive()||!started||paused||won:player.birdCasting||player.lightningBird||cinematicActive()||!started||paused||won||player.controlTime>0||natureArts.buried('player')||lightArts.blocksDash('player',playerPos())||boost.ready>0||boost.dashing>0||boost.cooldown>0||rules.chakra+1e-8<DASH_MANA_COST;
    $('dashBoostStatus').textContent=boatTime>0?roadText('throwBoat')+' · '+boatTime.toFixed(1)+'s':boost.cooldown>0?'Lướt · '+boost.cooldown.toFixed(1)+'s':boost.ready>0?roadText('chargingSide'):rules.chakra+1e-8<DASH_MANA_COST?'Thiếu mana · cần 5':'Lướt · 5 mana';
    $('dashBoostButton').title=boatTime>0?roadText('throwBoat'):roadText(mobileTactical()?'touchMove':'sideMove');
    $('flash').style.opacity = 0; $('hitMarker').style.opacity = !overheadPractice()&&hitTimer > 0 ? 1 : 0;
    const targetEntity=aimedEnemy(),delta = vsub(adventure?.encounter?.squad?(targetEntity?.pos||playerPos()):natureArts.perceivedPosition('player',windActors()), playerPos()), d = aim(), onTarget = guardianPhases.lockable()&&vlen(vsub(delta, vmul(d, dot(delta, d)))) < .7*characterScale();
    $('targetInfo').style.opacity = onTarget && running && !waveView ? 1 : 0; $('targetName').textContent = adventure?.inBattle?(adventure.encounter.squad?[adventure.encounter.squad[0],...squad.state()].find((a,i)=>combatEnemies()[i]?.id===targetEntity?.id)?.name||adventure.encounter.name:adventure.encounter.name):'ĐỐI THỦ'; $('targetHP').style.width = (targetEntity?targetEntity.fighter.hp/targetEntity.fighter.maxHp:0) * 100 + '%';
    showPlayerShield();
    document.body.classList.toggle('dragon-active', started && !won && (!!dragonView || shots.some(s => s.owner === 'player' && s.phase === 'forming')));
    camera3d.position.fromArray(player.lightningBird?camera.p:airSword&&reducedMotion?airSword.origin:playerPos()); camera3d.rotation.set(camera.pitch, camera.yaw, 0, 'YXZ');
    // Frame the view from the eyes, above the fixed 1.72 m combat origin.
    if(started&&ringCombat()&&combatOptions.view==='first-person'&&!airSword&&!player.lightningBird){
      const scale=characterScale();
      camera3d.position.y+=revisedArts.deckHeight(player)+(playerAvatar.group.userData.eyeHeight??2.60)*scale-1.72;
      if(lockTarget())camera3d.rotation.set(tracking.eyePitch,camera.yaw,0,'YXZ');
    }
    if(airSword&&!reducedMotion){
      const {focus,facing}=airSword;
      const offset=Math.max(0,3.5-Math.hypot(focus[0]-camera.p[0],focus[2]-camera.p[2]));
      camera3d.position.x-=facing[0]*offset;
      camera3d.position.z-=facing[2]*offset;
      camera3d.position.y+=offset*.42;
      camera3d.lookAt(...focus);
    }
    const diveDepth=darkDomain.viewDepth('player');
    if(diveDepth<0){
      camera3d.position.y+=diveDepth;
      // Preserve the aimed point outside the ink while the eyes descend beneath its surface.
      const direction=aim();camera3d.lookAt(new T.Vector3(...vadd(camera.p,vmul(direction,31))));
    }
    updateDragonView(running ? dt : 0);
    updateMeteorView(running ? dt : 0);
    updateWaveView(running ? dt : 0);
    updateWindView(running?dt:0);
    const buriedPlayer=natureArts.buried('player');if(buriedPlayer){camera3d.position.set(buriedPlayer.p[0]+9,buriedPlayer.p[1]+4,buriedPlayer.p[2]+7);camera3d.lookAt(new T.Vector3(...buriedPlayer.p));handsPass.enabled=false;}
    if (dragonView) { dragonView.renderedPosition = camera3d.position.clone(); dragonView.renderedRotation = camera3d.quaternion.clone(); }
    cameraImpacts.update(running ? dt : 0);
    cameraReaction = cameraImpacts.sample(reducedMotion);
    let chargeZoom = 0;
    if (running && !reducedMotion) {
      const charge = shots.find(s => s.owner === 'player' && (s.phase === 'forming' || s.phase === 'staged'));
      if (charge?.phase === 'forming') {
        const t = clamp(charge.age / charge.formation, 0, 1); chargeZoom = -6 * t * t * (3 - 2 * t);
      } else if (charge) chargeZoom = -3 * Math.sin(Math.PI * clamp(charge.age / charge.holdTime, 0, 1));
    }
    if (windView||player.lightningBird) setWorldFov(baseFov);
    else if (meteorView) setWorldFov(camera3d.fov + cameraReaction.zoom);
    else setWorldFov(reducedMotion ? baseFov : T.MathUtils.damp(camera3d.fov, baseFov + chargeZoom + cameraReaction.zoom, 20, paused ? 0 : dt));
    reactionPosition.fromArray(cameraReaction.position).applyQuaternion(camera3d.quaternion);
    if(!windView)camera3d.position.add(reactionPosition);
    darkDomain.updateSubmergeView(diveDepth,camera3d.position.y);
    reactionEuler.set(...cameraReaction.rotation); reactionRotation.setFromEuler(reactionEuler);
    if(!windView)camera3d.quaternion.multiply(reactionRotation);
    syncCombatView(true);
    showSpellEffects(dt,running);
    hands.lightFinger.visible=started&&!won&&!paused&&['lightray','rainbowray'].includes(rules.ready()?.style);
    const readyLightStyle=running?rules.ready()?.style:null;
    if(readyLightStyle==='lightray'&&lightArts.optics.some(o=>o.owner==='player'&&o.kind==='dome'&&!o.rays.length))$('message').textContent='Tia sáng nảy trong Kính Giới và gây sát thương khi trúng địch';
    const opticalHint={lightsphere:'SPACE tạo cầu thủy tinh trước mặt · 8 giây · laser xuyên qua thành 7 sắc',lightdome:'SPACE dựng 24 gương quanh sân trong 1 giây · phản đòn hệ Quang trong 6 giây',lightmirror:'SPACE dựng gương trước mặt trong 3 giây · đòn phản lại chuyển thành hệ Quang'}[readyLightStyle];
    if(opticalHint)$('message').textContent=opticalHint;
  }
  function blendBirdExit(){
    if(!birdExit||!started||won||guardianPhases.transitioning||airSword||windView||dragonView||meteorView||waveView)return;
    const t=T.MathUtils.smoothstep(birdExit,0,.24),back=3.8/Math.min(1,camera3d.aspect);
    const p=playerPos();
    birdExitPos.set(p[0]+Math.sin(camera.yaw)*back,p[1]+back,p[2]+Math.cos(camera.yaw)*back);
    birdExitRotation.setFromEuler(birdExitEuler.set(-Math.atan2(back,back+2.3),camera.yaw,0));
    camera3d.position.lerp(birdExitPos,t);
    camera3d.quaternion.slerp(birdExitRotation,t);
  }
  function syncCombatView(fromTick=false){
    camera3d.layers.disable(COMBAT_PREDICTION_LAYER);
    world.setCombatBrightness(started);
    document.body.classList.toggle('practice-overhead',overheadPractice()&&started);
    // Before the first transformation both flags can be undefined. An undefined
    // force makes classList.toggle flip the HUD on every rendered frame.
    const birdView=started&&!won&&!!(player.birdCasting||player.lightningBird)&&!guardianPhases.transitioning;
    document.body.classList.toggle('bird-camera',birdView);
    if(birdView){
      handsPass.enabled=false;playerAvatar.group.visible=!!player.birdCasting;
      revisedArts.followBird(camera3d,player);
      return;
    }
    if(fieldBattle()){
      handsPass.enabled=adventureHandsVisible();playerAvatar.group.visible=false;
      camera3d.copy(adventure.world.camera,false);camera3d.layers.disable(COMBAT_PREDICTION_LAYER);
      return;
    }
    const riding=revisedArts.boatTime(player)>0;
    if(started&&(riding||combatOptions.view==='third-person')&&!guardianPhases.transitioning&&!natureArts.buried('player')&&!dragonView&&!windView&&!meteorView&&!waveView){
      const position=playerPos(),target=lockTarget();
      // Orbit and look along the same filtered heading, including during a pass.
      const reach=target?Math.max(1.5,tracking.distance):12;
      const focus=[position[0]-Math.sin(camera.yaw)*reach,position[1]+(target?tracking.height:0),position[2]-Math.cos(camera.yaw)*reach];
      const scale=characterScale(),distance=Math.hypot(position[0]-focus[0],position[2]-focus[2]);
      // Keep both the player's feet and the airborne target inside the vertical
      // field of view. Only the chase camera changes, never the aim vector.
      const soaring=!riding&&guardianPhases.phase===2&&['wind','water','ice','light'].includes(activeBoss()?.village)
        ?T.MathUtils.smoothstep(focus[1]-position[1],1,6):0;
      const back=(riding?9:7.9+3*soaring)*scale,shoulder=scale*((riding?3.2:1.65)+1.1*(1-T.MathUtils.smoothstep(distance,2,10)));
      camera3d.position.set(position[0]+Math.sin(camera.yaw)*back+Math.cos(camera.yaw)*shoulder,position[1]+(riding?4.8:3.1+1.4*soaring)*scale,position[2]+Math.cos(camera.yaw)*back-Math.sin(camera.yaw)*shoulder);
      if(riding)camera3d.lookAt(position[0]-Math.sin(camera.yaw)*6,position[1]+.55,position[2]-Math.cos(camera.yaw)*6);
      else if(soaring){
        const bottom=Math.atan2(position[1]-1.72-camera3d.position.y,Math.hypot(back,shoulder));
        const top=Math.atan2(focus[1]+1.7-camera3d.position.y,distance+back);
        const center=camera3d.position.y+Math.tan((bottom+top)*.5)*(distance+back);
        camera3d.lookAt(focus[0],T.MathUtils.lerp(focus[1],center,soaring),focus[2]);
      }else camera3d.lookAt(...focus);
      blendBirdExit();
      handsPass.enabled=false;playerAvatar.group.visible=!natureArts.hidden('player')&&!revisedArts.bird(player);
      return;
    }
    if(!overheadPractice()){
      // The eye camera is rebuilt once per tick, even when rendered multiple times.
      if(fromTick)blendBirdExit();
      handsPass.enabled=!player.lightningBird&&!natureArts.buried('player')&&!guardianPhases.transitioning;playerAvatar.group.visible=false;return;}
    practiceOverhead.camera(camera3d,canvas);handsPass.enabled=false;playerAvatar.group.visible=started&&!natureArts.hidden('player')&&!revisedArts.bird(player);
  }
  function adventureHandsVisible(){
    return adventure?.phase==='explore'&&adventure.world.cameraView==='first-person'&&!adventure.world.storyCamera.active&&
      (!fieldBattle()||!guardianPhases.transitioning&&!natureArts.buried('player')&&!won);
  }
  function drawHands(withEffects=false){
    renderer.clearDepth();
    if(withEffects){renderer.render(hands.scene,handCamera);renderer.clearDepth();}
    handCamera.layers.set(1);
    renderer.render(hands.scene,handCamera);
    handCamera.layers.set(0);
  }
  function renderField(){
    const {scene:map,camera:mapCamera,hero,cameraView}=adventure.world;
    const firstPerson=cameraView==='first-person';
    fieldZones.render(reducedMotion);
    if(!firstPerson&&(natureArts.hidden('player',playerPos())||revisedArts.bird(player)))hero.root.visible=false;
    mapCamera.layers.disable(COMBAT_PREDICTION_LAYER);
    squad.syncVisibility();
    for(const a of squad.actors())if(!visibleEnemy(a)||revisedArts.bird(a.fighter))squad.root(a.id).visible=false;
    opponent.group.visible=fieldBattle()&&visibleEnemy({id:'primary'})&&(enemy.hp>0||guardianPhases.transitioning)&&!natureArts.hidden('enemy',enemyPos())&&!guardianPhases.hidden()&&!revisedArts.bird(enemy);
    if(fieldBattle())adventure.world.vision.revealActors([opponent.group,...squad.actors().map(a=>squad.root(a.id))].filter(root=>root.visible).map(root=>root.position));
    playerAvatar.group.visible=false;battleShadows.mesh.visible=false;
    earthArts.visuals(animationTime,reducedMotion);natureArts.visuals(shots,windActors(),mapCamera,quality,reducedMotion);
    damageFeedback.render([{id:'ha-ly',root:campaignAlly.root},{id:'primary',root:opponent.group},...(firstPerson?[]:[{id:'player',root:hero.root}]),...squad.actors().map(a=>({id:a.id,root:squad.root(a.id)}))],started&&!won);
    damageNumbers.render(mapCamera,{enabled:started&&!won,firstPerson,viewportHeight:innerHeight,reducedMotion});
    const ready=rules.ready(),domainRadius=isDomainSpell(ready?.style)?FIELD_ZONE_RADIUS:0;
    const showGuide=!!ready&&!paused&&!won&&!cinematicActive()&&!adventure.world.storyCamera.active;
    const aimPoint=showGuide?practiceAimPoint():null;
    practiceOverhead.update({enabled:false,active:showGuide,spell:ready,position:playerPos(),aimPoint,domainRadius,field:true,
      target:showGuide?practiceSpellTarget(ready,aimPoint):null,heightAt:(x,z)=>earthFloor('player',x,z),
      available:showGuide&&player.controlTime<=0&&!darkDomain.transition&&canCastPlayerSpell(ready)});
    const renderCamera=swordRenderView(mapCamera);
    renderer.info.reset();adventure.world.renderSpellArena(scene,!fieldBattle(),()=>{renderer.clear();renderer.render(map,renderCamera);});
    if(adventureHandsVisible())drawHands(true);
    damageNumbers.drawOverlay(renderer,mapCamera);
    adventure.syncFieldPatience({pos:enemyPos(),height:opponent.group.userData.height||3,visible:opponent.group.visible});
    if(roamingCast()){enemyNameplates.update(mapCamera,[],false);return;}
    enemyNameplates.update(mapCamera,[{id:'primary',position:opponent.group.position.toArray(),height:opponent.group.userData.height||3,visible:opponent.group.visible,fighter:enemy},
      ...squad.state().map(m=>({...m,position:squad.root(m.id).position.toArray(),fighter:squad.fighter(m.id)}))],started&&!won&&!guardianPhases.transitioning,
      {compact:true,selectedId:mobileTargetId,onSelect:id=>{mobileTargetId=id;updateFieldHud();},
        onAttack:androidInterface()?null:(id,event)=>attackFieldEnemy(selectableEnemies().find(a=>a.id===id),event.ctrlKey)});
  }
  let dialogueFrameKey=null;
  const counterHud=document.createElement('div');
  counterHud.style.cssText='position:fixed;left:50%;top:22%;transform:translateX(-50%);border:1px solid #deb977;border-radius:8px;background:#10212bea;color:#ffeab7;font:bold clamp(10px,2vh,17px) system-ui;padding:5px 10px;pointer-events:none;z-index:18;text-align:center';
  document.body.append(counterHud);
  function showCounter(){
    const c=guardianPhases.arena,q=c?.memory.challenge;
    counterHud.hidden=!started||paused||won||!q||q.done||(!q.active&&c.clock>q.ready);
    if(counterHud.hidden)return;
    const value=q.tip+' · '+q.spell.sequence.join(' ').toUpperCase()+' · '+(q.active?q.time.toFixed(1)+'s':q.spell.cost+' MP');
    if(counterHud.dataset.value===value)return;
    counterHud.dataset.value=value;
    counterHud.innerHTML='<span class="spell-icon" style="display:inline-block;vertical-align:middle;width:3.7vh;height:3.7vh">'+spellImage(q.spell)+'</span> '+value;
  }
  function render() {
    showCounter();
    if(ultimate.active){renderer.info.reset();renderer.clear();renderer.render(ultimate.scene,ultimate.camera);return;}
    touchControls?.update();
    combatRing.visible=started&&ringCombat();
    if(adventure?.phase==='home'||adventure?.phase==='road'||adventure?.phase==='loadout'&&roadBattle()){
      const view=adventure.phase==='home'?adventure.title:adventure.road.view;renderer.info.reset();renderer.clear();
      renderer.render(view.scene,view.camera);return;
    }
    adventure.syncFieldCursor();
    if(!fieldActions())adventure.syncFieldPatience();
    if(scene.parent===adventure.world.scene)scene.visible=fieldActions()||!!adventure.world.spellArena;
    if(fieldActions()){renderField();return;}
    if(adventure?.phase!=='explore')fieldHud?.hide();
    if(adventure?.activeView){const key=adventure.phase==='dialog'?[adventure.village,quality,canvas.width,canvas.height,adventure.world.scene.userData.tournamentRevision||0,adventure.world.scene.userData.dialogueRevision||0].join(':'):null;if(key&&key===dialogueFrameKey)return;dialogueFrameKey=key;enemyNameplates.update(camera3d,[],false);renderer.info.reset();adventure.world.renderSpellArena(scene,true,()=>{renderer.clear();renderer.render(adventure.world.scene,adventure.world.camera);});if(adventureHandsVisible())drawHands();return;}dialogueFrameKey=null;
    squad.syncVisibility();for(const a of squad.actors())if(revisedArts.bird(a.fighter))squad.root(a.id).visible=false;opponent.group.visible=(enemy.hp>0||guardianPhases.transitioning)&&!natureArts.hidden('enemy',enemyPos())&&!guardianPhases.hidden()&&!revisedArts.bird(enemy);if(natureArts.hidden('player'))playerAvatar.group.visible=false;
    if(['wood','ice'].includes(enemy.defenseElement))opponent.shield.visible=false;
    earthArts.visuals(animationTime,reducedMotion);
    fieldZones.render(reducedMotion);
    world.terrain.deform((x,z)=>earthArts.heightAt(x,z),earthArts.revision);
    natureArts.visuals(shots,windActors(),camera3d,quality,reducedMotion);
    // Intro/loading ticks can return early. Apply the selected view on the
    // first exposed frame as well as during combat.
    syncCombatView();
    guardianCamera();
    darkDomain.intro.updateCamera(camera3d);
    damageFeedback.render([{id:'ha-ly',root:campaignAlly.root},{id:'player',root:playerAvatar.group},{id:'primary',root:opponent.group},...squad.actors().map(a=>({id:a.id,root:squad.root(a.id)}))],overheadPractice()&&started);
    damageNumbers.render(camera3d,{enabled:started&&!adventure?.activeView,firstPerson:combatOptions.view==='first-person',viewportHeight:innerHeight,reducedMotion});
    guardianNightVeil.hidden=!(started&&!won&&activeBoss()&&guardianPhases.obscures(playerPos()));if(!guardianNightVeil.hidden){const p=new T.Vector3(...playerPos()).project(camera3d);guardianNightVeil.style.setProperty('--guardian-vision-x',((p.x+1)*50)+'%');guardianNightVeil.style.setProperty('--guardian-vision-y',((1-p.y)*50)+'%');}
    battleShadows.mesh.visible=quality===2&&started;
    if(battleShadows.mesh.visible){
      const roots=[...(player.hp>0?[playerAvatar.group]:[]),...(enemy.hp>0?[opponent.group]:[]),...squad.actors().filter(a=>a.fighter.hp>0).map(a=>squad.root(a.id)),...(campaignAlly.actor()?[campaignAlly.root]:[])];
      const characters=roots.filter(Boolean).map(root=>({root,shadowScale:root.scale.x*(root.userData.height||3)/3}));
      for(const clone of darkDomain.clones)if(!['rising','respawning','carried'].includes(clone.mode))characters.push({root:clone.root,shadowScale:clone.form==='bull'?1.4:.85});
      battleShadows.update(characters,(x,z)=>earthArts.heightAt(x,z));
    }else battleShadows.mesh.count=0;
    renderer.info.reset(); renderer.clear();
    worldRenderPass.camera=swordRenderView(camera3d);
    const view=roadBattle()?adventure.road.view.scene:scene;
    if(view!==scene&&scene.parent!==view)view.add(scene);
    const habitat=started&&guardianPhases.phase===2?activeBoss()?.village:null;
    drawGuardianArena(habitat,view,habitat?guardianPhases.state():null,playerAvatar.group.position,opponent.group.position,
      animationTime,quality===2,reducedMotion,()=>view===scene?composer.render():renderer.render(view,worldRenderPass.camera));
    worldRenderPass.camera=camera3d;

    enemyNameplates.update(camera3d,[{id:'primary',position:opponent.group.position.toArray(),height:(opponent.group.userData.height||3)*characterScale(),visible:opponent.group.visible,fighter:enemy},...squad.state().map(s=>({...s,position:[s.position[0],s.position[1]-1.72,s.position[2]],fighter:squad.fighter(s.id),sequence:s.sealTrace,cast:s.traceCast}))],started&&!won,{player:{position:playerAvatar.group.position.toArray(),height:(playerAvatar.group.userData.height||3)*characterScale(),visible:playerAvatar.group.visible,fighter:player},compact:mobileTactical(),selectedId:mobileTargetId,onSelect:id=>{if(!paused){mobileTargetId=id;updateUI();}}});
    if(handsPass.enabled)drawHands();
    damageNumbers.drawOverlay(renderer,camera3d);

  }
  function setEarthActorPosition(owner,p){
    const from=owner==='player'?playerPos():enemyPos();
    p=lightArts.constrainMovement(owner,from,p);
    if(ringCombat())p=practiceActorPoint(owner,p,from);
    if(fieldActions())p=fieldZones.limit(owner,from,p);
    if(fieldActions()&&owner==='player'){
      const root=adventure.world.hero.root;fieldDash.cancelDash();adventure.world.moveHero(p[0]-root.position.x,p[2]-root.position.z);return;
    }
    if(owner==='player'){practiceOverhead.stop();dashBoost.cancelDash();camera.p[0]=p[0];camera.p[2]=p[2];moveTargetX=p[0];}
    else{opponent.group.position.x=p[0];opponent.group.position.z=p[2];}
  }
  function earthEvent(type,art,victim){if(victim?.untargetable)return;
    if(type==='pillar'&&guardianPhases.arena?.id==='earth')raisePillar(guardianPhases.arena,art.center);
    if(type==='capture'&&victim){
      for(const air of [...windArts.airborne])if(air.victim===victim.owner)windArts.release(air,false);
      if(victim.owner==='player'){
        activePose=-1;hands.clearEffects();moveTargetX=camera.p[0];moveDirection=0;
        clearWindView();clearDragonView();clearMeteorView();clearWaveView();
        announce('Địa Bộc Thiên Tinh đang hút bạn lên!',true);
      }else{aiRules.clear();aiSpell=null;aiStep=0;enemyPose=-1;$('enemyAction').textContent='Bị Địa Bộc Thiên Tinh hút lên';}
    }
    if(type==='quake')cameraImpacts.trigger('meteorHit',.18*clamp(1-vlen(vsub(art.center,playerPos()))/45,.2,1));
    if(type==='fall')cameraImpacts.trigger('meteorHit',.6);
    if(type==='wallbreak')cameraImpacts.trigger('block',.35);
  }
  function usesWindCamera(){return spellCameraEnabled&&windCameraEnabled&&windArts.spirits.some(s=>s.owner==='player');}
  function clearWindView(){
    windView=null;handsPass.enabled=!dragonView&&!meteorView;
    playerAvatar.group.visible=false;windAim.visible=false;
    document.body.classList.remove('wind-camera');
  }
  function updateWindView(dt){
    if(!windView)return;const view=windView,s=view.spirit;
    if(!windArts.spirits.includes(s)){clearWindView();return;}
    handsPass.enabled=false;
    if(!dt&&view.renderedRotation){camera3d.position.copy(view.renderedPosition);camera3d.quaternion.copy(view.renderedRotation);return;}
    const down=new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,0,'YXZ'));
    const p=playerPos(),e=enemyPos(),tan=Math.tan(baseFov*Math.PI/360);
    // Leave extra space below the taller opponent HUD on portrait screens.
    const margin=camera3d.aspect<1?18:11;
    const height=Math.max(26,Math.max(p[1],e[1])+(Math.abs(p[2]-e[2])*.5+margin)/tan,(Math.abs(p[0]-e[0])*.5+7)/(tan*camera3d.aspect));
    const above=new T.Vector3((p[0]+e[0])*.5,height,(p[2]+e[2])*.5);
    if(s.age<1.35){
      const goal=new T.Object3D();goal.position.copy(camera3d.position);goal.lookAt(s.root.position);goal.rotateY(Math.PI);
      camera3d.quaternion.slerpQuaternions(view.from,goal.quaternion,reducedMotion?1:easeWind(s.age/.32));
      view.lastUp=camera3d.quaternion.clone();view.lastEye=camera3d.position.clone();view.phase='summoning';
    }else{
      const t=reducedMotion?1:easeWind((s.age-1.35)/.45);
      camera3d.position.copy(view.lastEye||view.fromPosition).lerp(above,t);
      camera3d.quaternion.copy(view.lastUp||view.from).slerp(down,t);
      view.phase=s.age+1e-6<s.formation?'rising':'overhead';
      playerAvatar.group.visible=started;
      windAim.visible=started&&s.age+1e-6>=s.formation;
      windAim.position.set(p[0],.06+windArts.height('player'),p[2]);windAim.rotation.y=Math.PI+camera.yaw;
    }
    view.renderedPosition=camera3d.position.clone();view.renderedRotation=camera3d.quaternion.clone();
  }
  function easeWind(t){t=clamp(t,0,1);return t*t*(3-2*t);}
  function clearDragonView() {
    clearWaveView();
    dragonView = null; handsPass.enabled = !meteorView&&!windView;
    document.body.classList.remove('dragon-camera', 'dragon-active');
  }
  function beginDragonView(shot) {
    if(!spellCameraEnabled||overheadPractice())return;
    if(usesWindCamera()||player.invulnerableTime>0||darkDomain.viewDepth('player')<0)return;
    clearWindView();
    clearWaveView();
    clearMeteorView();
    dragonView = { shot, phase: 'overhead', age: 0, hold: 0,
      from: camera3d.position.clone(), rotation: camera3d.quaternion.clone(),
      lastPosition: camera3d.position.clone(), lastRotation: camera3d.quaternion.clone() };
    handsPass.enabled = false; document.body.classList.add('dragon-camera');
  }
  function clearMeteorView() {
    if (meteorView) setWorldFov(baseFov);
    meteorView = null; handsPass.enabled = !dragonView&&!windView;
    document.body.classList.remove('meteor-camera');
  }
  function beginMeteorView(shot) {
    if(!spellCameraEnabled||overheadPractice())return;
    if(usesWindCamera()||player.invulnerableTime>0||darkDomain.viewDepth('player')<0)return;
    clearWindView();
    clearDragonView();
    cameraImpacts.reset(); setWorldFov(baseFov);
    meteorView = { shot, phase: 'sky', from: camera3d.quaternion.clone(), fromFov: baseFov };
    handsPass.enabled = false; document.body.classList.add('meteor-camera');
  }
  function setWorldFov(fov) {
    if (Math.abs(camera3d.fov - fov) < 1e-8) return;
    camera3d.fov = fov;
    camera3d.updateProjectionMatrix();
  }
  function clearWaveView() { waveView = null; }
  function beginWaveView(shot) {
    if(!spellCameraEnabled||overheadPractice())return;
    if(usesWindCamera()||player.invulnerableTime>0||darkDomain.viewDepth('player')<0)return;
    clearWindView();
    clearDragonView(); clearMeteorView(); cameraImpacts.reset();
    waveView = { shot, phase: 'feet', from: new T.Quaternion().setFromEuler(new T.Euler(camera.pitch, camera.yaw, 0, 'YXZ')) };
  }
  function updateWaveView(dt) {
    if (!waveView) return;
    const view = waveView, shot = view.shot;
    if (!dt && view.renderedRotation) { camera3d.position.copy(view.renderedPosition); camera3d.quaternion.copy(view.renderedRotation); return; }
    if (!shots.includes(shot) || shot.phase === 'flying') { clearWaveView(); return; }
    // Rotate from the player's eyes, without altering the saved aiming direction.
    const down = new T.Quaternion().setFromEuler(new T.Euler(-1.24, camera.yaw, 0, 'YXZ'));
    const t = shot.age < .8 ? clamp(shot.age / .25, 0, 1) : 1 - clamp((shot.age - .8) / (shot.growthTime - .8), 0, 1);
    const ease = t * t * (3 - 2 * t);
    camera3d.quaternion.slerpQuaternions(view.from, down, ease);
    view.phase = shot.age < .8 ? 'feet' : 'rising';
    view.renderedPosition = camera3d.position.clone(); view.renderedRotation = camera3d.quaternion.clone();
  }
  function updateMeteorView(dt) {
    if (!meteorView) return;
    const view = meteorView, shot = view.shot, base = camera3d.quaternion.clone();
    if (!dt && view.renderedRotation) { camera3d.position.copy(view.renderedPosition); camera3d.quaternion.copy(view.renderedRotation); setWorldFov(view.renderedFov); return; }
    if (!shots.includes(shot) || ['falling','ready','striking','fading'].includes(shot.phase)) { clearMeteorView(); return; }
    if (shot.phase === 'sky' || shot.phase==='charging') {
      const zoomedFov = view.fromFov - meteorZoomAmount;
      const zoomingIn = shot.preludeAge <= meteorZoomInTime;
      const zoomT = zoomingIn ? clamp(shot.preludeAge / meteorZoomInTime, 0, 1)
        : clamp((shot.preludeAge - meteorZoomInTime) / (shot.skyTime - meteorZoomInTime), 0, 1);
      const zoomEase = zoomT * zoomT * (3 - 2 * zoomT);
      setWorldFov(reducedMotion ? view.fromFov : T.MathUtils.lerp(zoomingIn ? view.fromFov : zoomedFov, zoomingIn ? zoomedFov : view.fromFov, zoomEase));
      camera3d.lookAt(new T.Vector3(...(reducedMotion || ['thunder','jacob'].includes(shot.style) ? shot.cloudPoint : shot.p)));
      const t = reducedMotion ? 1 : clamp(shot.preludeAge / .28, 0, 1);
      camera3d.quaternion.slerpQuaternions(view.from, camera3d.quaternion.clone(), t * t * (3 - 2 * t));
      view.lastSkyRotation = camera3d.quaternion.clone();
    } else {
      setWorldFov(view.fromFov);
      view.phase = 'returning';
      const t = reducedMotion ? 1 : clamp((shot.preludeAge - shot.skyTime) / shot.returnTime, 0, 1);
      camera3d.quaternion.copy(view.lastSkyRotation || view.from).slerp(base, t * t * (3 - 2 * t));
    }
    view.renderedRotation = camera3d.quaternion.clone(); view.renderedPosition = camera3d.position.clone();
    view.renderedFov = camera3d.fov;
  }
  function updateDragonView(dt) {
    if (!dragonView) return;
    const view = dragonView, shot = view.shot;
    if (!dt && view.renderedPosition) {
      camera3d.position.copy(view.renderedPosition); camera3d.quaternion.copy(view.renderedRotation); return;
    }
    const basePosition = camera3d.position.clone(), baseRotation = camera3d.quaternion.clone();
    view.age += dt;
    if (view.phase === 'overhead' && !shots.includes(shot)) {
      view.phase = 'impact'; view.hold = 0;
    }
    if (view.phase === 'impact') {
      view.hold += dt;
      if (view.hold >= .3) { view.phase = 'returning'; view.hold = 0; }
    }
    if (view.phase === 'returning') {
      view.hold += dt;
      const t = reducedMotion ? 1 : clamp(view.hold / .35, 0, 1), smooth = t * t * (3 - 2 * t);
      camera3d.position.copy(view.lastPosition).lerp(basePosition, smooth);
      camera3d.quaternion.copy(view.lastRotation).slerp(baseRotation, smooth);
      if (t >= 1) { clearDragonView(); camera3d.position.copy(basePosition); camera3d.quaternion.copy(baseRotation); }
      return;
    }
    if (view.phase === 'impact') {
      camera3d.position.copy(view.lastPosition); camera3d.quaternion.copy(view.lastRotation);
      return;
    }
    const direction = vnorm(shot.v), right = vnorm([-direction[2], 0, direction[0]]);
    const travel = vsub(shot.p, shot.origin);
    const position = vadd(vadd(vadd(shot.origin, vmul(right, -9)), vmul(direction, -9)), vmul(travel, .45));
    position[1] = Math.max(10, shot.origin[1] + 12);
    camera3d.position.fromArray(position);
    camera3d.lookAt(new T.Vector3(...vadd(shot.p, vmul(direction, 4))));
    const t = reducedMotion ? 1 : clamp(view.age / .24, 0, 1), smooth = t * t * (3 - 2 * t);
    camera3d.position.lerpVectors(view.from, camera3d.position.clone(), smooth);
    camera3d.quaternion.slerpQuaternions(view.rotation, camera3d.quaternion.clone(), smooth);
    view.lastPosition = camera3d.position.clone(); view.lastRotation = camera3d.quaternion.clone();
  }
  function frame(now) { const dt = Math.min((now - lastTime) / 1000 || .016, .1); lastTime = now; if (!testMode) tick(dt); render(); requestAnimationFrame(frame); }
  function releaseAimLock() {
    heldStepSources.clear();
    combatStick=[0,0];
    document.body.classList.remove('aim-locked');
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
  }
  function dashBlocked(pos){
    return player.birdCasting||player.lightningBird||player.controlTime>0||natureArts.buried('player')||earthArts.captured('player')||
      lightArts.blocksDash('player',pos)||guardianPhases.slowAt(pos)===0||airSword||!swordCombo.canCancel();
  }
  function holdStep(direction,source){
    if(!started||paused||won||cinematicActive())return false;
    heldStepSources.set(source,direction<0?'arrowleft':'arrowright');
    return true;
  }
  function releaseStep(source){heldStepSources.delete(source);}
  function armDash(){
    if(!started||paused||won||cinematicActive())return;
    // The mount replaces the dash action, including when out of mana.
    if(revisedArts.releaseBoat(player)){updateUI();return;}
    if(player.birdCasting||player.lightningBird||airSword||!swordCombo.canCancel())return;
    if(fieldBattle())return tryFieldDash();
    if(!ringCombat()||rules.chakra+1e-8<DASH_MANA_COST)return;
    const pos=playerPos(),stick=combatMoveVector();
    if(!stick||dashBlocked(pos))return;
    const target=practiceActorPoint('player',vadd(pos,vmul(vnorm(stick),DASH_DISTANCE)),pos);
    const delta=vsub(target,pos);
    if(Math.hypot(delta[0],delta[2])<.01||!dashBoost.arm())return;
    cancelSword();dashBoost.consume();playerAvatar.dash(delta);
    rules.chakra=Math.max(0,rules.chakra-DASH_MANA_COST);
    practiceOverhead.moveTo(target,pos,true);gameAudio.dash();updateUI();
  }
  function look(dx, dy) {
    if(ringCombat()||fieldBattle()||overheadPractice()||player.lightningBird)return;
    if(cinematicActive())return;
    if (dragonView || meteorView || waveView || darkDomain.transition || player.controlTime>0) return;
    camera.yaw -= dx * .0025;
    camera.pitch = clamp(camera.pitch - dy * .0025, -.65, .65);
  }
  const practiceStep=document.createElement('button');
  practiceStep.id='practiceStep';practiceStep.hidden=true;
  practiceStep.onclick=()=>adventure.changePracticeStage();
  $('clearLoadout').after(practiceStep);
  const practiceJump=document.createElement('button');
  practiceJump.className='outline';practiceJump.id='practiceJump';practiceJump.hidden=true;
  practiceJump.textContent=roadText('trainingChange');
  practiceJump.onclick=()=>adventure.changePracticeStage();
  $('changeLoadout').after(practiceJump);
  function start(event){
    if(adventure?.practiceStage){
      const valid=validateLoadout(loadout);
      if(!valid.ok){loadoutMessage=valid.reason;renderLoadout();return;}
      practiceStep.hidden=true;
      adventure.startPractice(loadout);return;
    }
    if(adventure?.phase==='field-loadout'){
      const valid=validateLoadout(availableLoadout(loadout));
      if(!valid.ok){loadoutMessage=valid.reason;renderLoadout();return;}
      adventure.setFieldLoadout(loadout);fieldLoadoutSnapshot=null;adventure.closeFieldLoadout(true);ensureRoamingCast();updateFieldHud();return;
    }
    if(battleIntro.active)return;
    if(!started&&!adventure?.inBattle&&!journeyLearning&&!practiceOpponentConfirmed){
      const valid=validateLoadout(loadout);if(!valid.ok){loadoutMessage=valid.reason;renderLoadout();return;}
      practiceOpponentPicker.show();return;
    }
    if(adventure?.encounter){const e=adventure.encounter;const valid=validateLoadout(availableLoadout(loadout));if(!valid.ok){loadoutMessage=valid.reason;renderLoadout();return;}
      if(e.road){startBattle(event);return;}
      battleIntro.begin(adventure.equipment,e.squad?e.squad.map(n=>({...n,kind:'intro-trio'})):[e],e.kind==='intro-trio'?[{kind:'guardian-ally',village:'nameless',name:'Vô Danh Thú'}]:[]);
      const initialize=async()=>{if(!battleIntro.active)return;await battleIntro.preparePortraits();if(!battleIntro.active)return;startBattle(event);battleIntro.ready();};if(testMode)initialize();else requestAnimationFrame(()=>setTimeout(initialize,0));
    }else startBattle(event);
  }
  function startBattle(event) {
    if(started)return;
    fieldChaseRoutes.clear();
    const field=!!adventure?.encounter?.field,keepFieldArts=field&&roamMap===fieldMapKey();
    const recoveringEnemy=adventure?.encounter?.pursuit?.fighter;
    if(!recoveringEnemy)cancelSword();
    if(roamMap!==null){storeFieldResources();roamMap=null;}
    ninjaWarnings.clear();
    damageNumbers.reset();
    damageFeedback.reset();playerAvatar.resetMotion();mobileTargetId='primary';
    practiceEncounter=!adventure?.inBattle&&!journeyLearning?practiceOpponentEncounter(practiceOpponentPicker.value(),spells):null;
    practiceOverhead.reset();
    gameAudio.clearSpellSounds();
    heldStepSources.clear();
    phaseTitle.hidden=true;document.body.classList.remove('guardian-transform');
    saveBattleStatistics('restarted');battleMetrics.reset(androidInterface()?'mobile':'desktop');lastPlayerSpell=null;
    dashBoost=field?fieldDash:practiceDash;
    resetBattleMotion();if(!field)dashBoost.reset();dashAura.clear();squad.reset();resetGuardianSupport();campaignAlly.reset();allyHud.hidden=true;guardianPhases.reset();squadHud.hidden=true;
    loadout=availableLoadout(loadout);
    if(field&&!loadout.length)loadout=[...learnedSpells].slice(0,5);
    if(adventure?.practicing&&adventure.encounter?.road)adventure.setFieldLoadout(loadout);
    const valid = validateLoadout(loadout); if (!valid.ok) { loadoutMessage = valid.reason; renderLoadout(); return; }
    stopSpellVoice();
    if(!keepFieldArts)clearRoamingArts();
    battlePlayerStats=adventure?.encounter?{...adventure.combatStats}:{maxHp:300,maxChakra:100,damageMultiplier:1};
    if(tournamentBattle())battlePlayerStats.elementBonuses={...adventure.encounter.tournamentStats.elementBonuses};
    const cooldownOverrides=introductoryCooldowns(adventure?.state().save.learnedSpells,!!adventure?.encounter);
    if(!keepFieldArts){rules=new GameRules(loadout,{maxChakra:battlePlayerStats.maxChakra,chakraRegen:battlePlayerStats.chakraRegen,cooldownOverrides});player=new Fighter(battlePlayerStats.maxHp);}
    else{rules.casts=0;rules.shurikenThrows=0;}
    enemy = recoveringEnemy||new Fighter(adventure?.encounter?.hp||practiceEncounter?.hp||PRACTICE_BOT_HP);player.resistances={...(battlePlayerStats.resistances||{})};playerAvatar.setEquipment(adventure?.encounter?adventure.equipment:null);hands.setArmguard(adventure?.encounter?adventure.equipment.armguard:null);bossEnraged=false;aiWeaponTimer=4;monsterCombat.reset();enemyMelee.reset();enemyVelocity=[0,0];
    if(adventure?.encounter){player.hp=adventure.healthFraction*player.maxHp;adventure.beginCombat();player.autoRestore=false;
      if(adventure.encounter.road){rules.chakra=rules.maxChakra*adventure.state().save.road.mana;}enemy.autoRestore=false;}
    if(field){
      fieldKeyboardTarget=false;
      if(!keepFieldArts)restoreFieldResources();
      fieldSpawn=fieldOpponentSpawn(adventure.encounter.spawn?.[0]);
      document.body.classList.add('field-combat');
      attachFieldEffects();
      $('journeyHud').append(enemyNameplates.layer);
    }
    scene.visible=true;world.setArena(false,{overhead:overheadPractice()});
    cameraImpacts.reset(); cameraReaction = cameraImpacts.sample(); setWorldFov(baseFov);
    const el = adventure?.inBattle?elements.find(e=>e.id===adventure.encounter.element):elements[(round - 1) % elements.length], support = elements[(round + 1) % elements.length];
    aiRules = new GameRules(['wood','ice'].includes(el.id)?spells.filter(s=>s.element===el.id).map(s=>s.id):el.id==='earth'?['earth-orb','earth-lance','earth-volley','earth-barrier','earth-reflect']:el.id==='dark'?['dark-domain','dark-orb','dark-lance','dark-volley','dark-reflect']:el.id==='light'?['light-orb','light-barrier','light-reflect','light-lance','light-volley']:el.id==='wind'?['wind-orb','wind-lance','wind-volley','wind-barrier','wind-reflect']:[el.id+(el.id==='fire'?'-volley':el.id==='water'?'-tsunami':'-thunder'),el.id+'-lance',el.id+(el.id==='fire'?'-meteor':'-volley'),['fire','water','lightning'].includes(el.id)?el.id+'-barrier':support.id==='dark'?'dark-reflect':support.id+'-barrier',support.id+'-reflect'].filter((id,i,list)=>list.indexOf(id)===i));
    if(adventure?.inBattle)aiRules=new GameRules(adventure.encounter.spellIds);
    if(practiceEncounter)aiRules=new GameRules(practiceEncounter.spellIds);
    if(tournamentBattle())adventure.encounter.tournamentStats.moveSpeed=PRACTICE_MOVE_SPEED;
    battleOpponent=configureOpponent(adventure?.encounter?storyBossProfile(adventure.encounter):practiceEncounter||{kind:'practice-ninja',hp:enemy.maxHp,spellIds:[...aiRules.loadout],element:el.id,balancePractice:true});
    const firstPhase=activeBoss()?.beastOnly?2:1;
    aiRules=createOpponentRules(GameRules,battleOpponent,firstPhase);enemy.maxHp=battleOpponent.hp;
    enemy.hp=recoveringEnemy?Math.min(enemy.hp,enemy.maxHp):enemy.maxHp;
    if(recoveringEnemy){
      adventure.encounter.pursuit.fighter=null;
      const id=adventure.encounter.infiltrationId||adventure.encounter.guardId;
      swordCombo.retarget(id,'primary');
      for(const shot of shots)remapFieldShotTarget(shot,id,'primary');
    }
    $('enemyElement').textContent = el.glyph + ' ' + el.name + ' / ' + support.name; $('enemyAction').textContent = 'Đang quan sát…';
    if(adventure?.inBattle)$('enemyElement').textContent=adventure.encounter.name+' · '+el.name;
    if(activeBoss())$('enemyElement').textContent='THỦ LĨNH · '+activeBoss().name+' · '+el.name;
    if(practiceEncounter)$('enemyElement').textContent=practiceEncounter.name;
    if(!journeyLearning&&!adventure?.adminEnabled){duelLoadout=[...loadout];try { localStorage.setItem('anhoa-loadout-v3', JSON.stringify(loadout)); } catch {}}
    started = true; paused = false; won = false; selected = 0; score = 0; battleTime = 0; aiTimer = 2.2; aiSpell = null; aiStep = 0; aiCycle = 0; aiCasts = 0; aiCastAge = 99; enemyPose = -1; enemyHit = 0;
    if(!keepFieldArts){activePose=-1;poseAge=99;}
    recoil=flashTimer=hitTimer=0;moveTargetX=0;moveDirection=0;combatStick=[0,0];
    camera = { p: [0, 1.72, PLAYER_Z], yaw: 0, pitch: 0 }; opponent.group.position.copy(field?new T.Vector3(...fieldSpawn):battleSpawn());if(field)syncFieldPlayer(); opponent.group.rotation.set(0, 0, 0);
    camera3d.position.fromArray(playerPos());
    camera3d.rotation.set(camera.pitch,camera.yaw,0,'YXZ');
    playerAvatar.group.position.set(camera.p[0],earthFloor('player',camera.p[0],camera.p[2]),camera.p[2]);playerAvatar.group.rotation.set(0,Math.PI,0);
    opponent.setNaturalCombat(true);opponent.group.scale.setScalar(characterScale());playerAvatar.group.scale.setScalar(characterScale());opponent.setAppearance(firstPhase===2?{...activeBoss(),guardianForm:'beast'}:adventure?.encounter?.squad?{kind:'intro-trio',...adventure.encounter.squad[0]}:adventure?.encounter||((practiceEncounter?.kind==='boss')?practiceEncounter:null),field?(adventure.world.opponentMonster(adventure.encounter.infiltrationId)||adventure.world.opponentGuardian(adventure.encounter)):null);enemyMovement.reset();enemyMoving=false;
    tracking=createCombatTracking();birdExit=0;
    if(!field)faceTarget();
    if(adventure?.inBattle&&adventure.encounter.squad){squad.start(adventure.encounter.squad,opponent.group.position,field?adventure.encounter.spawn:undefined);for(const actor of squad.actors())squad.root(actor.id).scale.setScalar(characterScale());aiTimer=adventure.encounter.squad[0].initialDelay;}
    if(activeBoss()){guardianPhases.reset({...activeBoss(),thirdPerson:true},enemy);guardianAnchor=opponent.group.position.clone();$('enemyElement').textContent=activeBoss().beastOnly?activeBoss().name:activeBoss().name+' · PHASE 1/'+activeBoss().phases+' · DẠNG NGƯỜI';}
    if(field){startGuardianSupport();syncFieldArena(true);}
    campaignAlly.reset(adventure?.inBattle&&!tournamentBattle()&&companionPresent(adventure.state().save),adventure?.companionHealth,hp=>adventure?.recordCompanionHealth(hp),playerPos());
    if(adventure?.encounter?.coalition){player.shield=Math.max(player.shield,40);player.shieldTime=Math.max(player.shieldTime,8);}
    if(adventure?.inBattle){
      aiTimer=field||roadBattle()?1.6:4;
      if(roadBattle())aiWeaponTimer=battleOpponent.weaponInterval;
    }
    $('score').textContent = '00'; $('roundText').textContent = 'Trận đấu ' + String(round).padStart(2, '0'); $('currentSeal').textContent = 'Sẵn sàng kết ấn';
    document.body.classList.add('playing'); document.body.classList.remove('paused');
    ['startScreen', 'pauseScreen', 'winScreen'].forEach(id => $(id).classList.add('hidden'));
    gameAudio.unlock(); renderGuide(); announce(field?adventure.encounter.name+' · Giao chiến':spaceHint()); updateUI(); if(!field)tick(0);syncCombatView();
  }
  function pause() { if (!started || won) return;practiceJump.hidden=!adventure?.practicing;ultimate.skip();if(fieldBattle()){fieldDash.cancelDash();adventure.clearFieldInput();}$('changeLoadout').hidden=!!adventure?.retreatLocked;$('changeLoadout').disabled=!!adventure?.retreatLocked;$('changeLoadout').style.display=adventure?.retreatLocked?'none':''; $('resetButton').hidden=fieldBattle();paused = true;practiceOverhead.stop();dashBoost.cancelDash();dashAura.clear(); gameAudio.pauseVoice(true); moveTargetX = camera.p[0]; moveDirection = 0; releaseAimLock(); document.body.classList.add('paused'); $('pauseScreen').classList.remove('hidden'); updateUI(); }
  function resume(event) { paused = false; gameAudio.pauseVoice(false); moveTargetX = camera.p[0]; moveDirection = 0; document.body.classList.remove('paused'); $('pauseScreen').classList.add('hidden'); updateUI();  }
  function prepare(next = false) {practiceStep.hidden=true;resetBattleMotion();ninjaWarnings.clear();resetSwordCombat();
    if(roadBattle())adventure.road.view.setBattle(false);
    campaignAllyHud.hidden=true;
    revisedArts.reset();
    if(roamMap!==null){storeFieldResources();roamMap=null;}
    scene.visible=true;
    damageNumbers.reset();
    scene.userData.fieldCombat=false;world.scene.add(scene);$('hud').append(enemyNameplates.layer);
    earthArts.baseHeight=null;fieldSpawn=null;document.body.classList.remove('field-combat');
    practiceOpponentPicker.close();practiceOpponentConfirmed=false;practiceEncounter=null;
    practiceOverhead.reset();$('practiceHandInset').hidden=true;document.body.classList.remove('practice-overhead');playerAvatar.group.visible=false;
    gameAudio.clearSpellSounds();
    saveBattleStatistics('left');
    battleIntro.reset();phaseTitle.hidden=true;document.body.classList.remove('guardian-transform');squad.reset();resetGuardianSupport();campaignAlly.reset();allyHud.hidden=true;guardianPhases.reset();squadHud.hidden=true;
    practiceDash.reset();fieldDash.cancelDash();dashBoost=practiceDash;dashAura.clear();
    earthArts.reset(walls);clearWindView();windArts.reset();lightArts.reset();natureArts.reset(walls);waterBubbles.reset();
    darkDomain.reset();clearFieldZones();stopSpellVoice();
    clearDragonView();
    clearMeteorView();
    if (next) round++;
    cameraImpacts.reset(); cameraReaction = cameraImpacts.sample(); setWorldFov(baseFov);
    $('changeLoadout').hidden=false;$('changeLoadout').disabled=false;$('changeLoadout').style.display='';started = false; paused = false; won = false; moveTargetX = 0; moveDirection = 0; aiSpell = null; enemyPose = -1; releaseAimLock();
    shots.length = 0; particles.length = 0; salvos.length = 0; walls.length = 0; fields.length = 0; effects.reset();sealEffects.reset(); hands.clearEffects(); player = new Fighter(); enemy = new Fighter(PRACTICE_BOT_HP); activePose = -1;
    bossEnraged=false;playerAvatar.group.scale.setScalar(1);opponent.group.scale.setScalar(1);opponent.setAppearance(null);enemyMovement.reset();enemyMoving=false;
    opponent.group.rotation.set(0, 0, 0); camera = { p: [0, 1.72, PLAYER_Z], yaw: 0, pitch: 0 };
    document.body.classList.remove('playing', 'paused'); ['pauseScreen', 'winScreen'].forEach(id => $(id).classList.add('hidden')); $('startScreen').classList.remove('hidden'); loadoutMessage = ''; renderLoadout();
  }
  function toggleSound(){gameAudio.configure({muted:!gameAudio.settings().muted});}
  function nextBattle(){if(adventure?.inBattle){const victory=adventureVictory;adventure.finishBattle(victory);}else prepare(true);}
  potionButton=document.createElement('button');potionButton.id='potionButton';potionButton.type='button';potionButton.className='potion-button';document.querySelector('#hud>.status').append(potionButton);
  function refreshFlaskUI(){if(potionButton){const f=adventure?.flask;potionButton.hidden=!adventure?.inBattle||tournamentBattle()||!f?.owned;potionButton.textContent='T · Bình thuốc '+(f?.charges??0)+'/'+(f?.maxCharges??1)+' · '+((f?.fraction??.25)*100*(player.flowerHealScale??1))+'%';potionButton.disabled=!f?.charges||player.hp>=player.maxHp||paused||won;}}
  function healWithFlask(){if(tournamentBattle())return;if(!started||paused||won||cinematicActive()||!adventure?.inBattle)return;const r=adventure.useHealingFlask(player.hp,player.maxHp,player.flowerHealScale);if(!r.ok){announce(adventure.flask.charges?'Máu đang đầy.':'Bình thuốc đã hết · Nạp lại tại trạm y tế.');return;}player.hp=r.hp;refreshFlaskUI();gameAudio.tone(660,.13,'sine',.04);announce('Bình thuốc · +'+Math.round(r.heal)+' máu');updateUI();}
  potionButton.onclick=healWithFlask;
  function mobileControlState(){
    const common={started,paused,won,phase:adventure.phase,equipment:adventure.inBattle?adventure.equipment:null,tactical:mobileTactical()};if(!common.tactical)return common;
    const target=mobileEnemy(),member=!target||target.id==='primary'?null:squad.state().find(a=>a.id===target.id),sequence=member?.sealTrace||[...$('enemyAction').querySelectorAll('kbd')].map(k=>k.textContent.toLowerCase()).filter(k=>/^[a-z]$/.test(k));
    const ready=rules.ready(),prefix=rules.sequence.join(''),charges=revisedArts.charges(player);
    const next=rules.spells.filter(s=>s.sequence.join('').startsWith(prefix)).map(s=>s.sequence[prefix.length]).filter(Boolean);
    const status=$('shieldStatus').textContent;
    return {...common,health:player.hp,maxHealth:player.maxHp,chakra:rules.chakra,maxChakra:rules.maxChakra,
      loadout:rules.spells,sequence:rules.sequence,ready,candidate:ready||rules.spells[selected]||rules.spells[0],next,charges,
      status:[charges?'Phong đao ×'+charges:'',status==='Chưa có khiên'?'':status].filter(Boolean).join(' · '),
      cooldown:ready?rules.remaining(ready.id):0,flask:adventure.inBattle?adventure.flask:null,
      canHeal:!!adventure.inBattle&&!tournamentBattle()&&!cinematicActive()&&adventure.flask.charges>0&&player.hp<player.maxHp,
      canAttack:!$('castButton').disabled,boatTime:revisedArts.boatTime(player),canDash:!$('dashBoostButton').disabled&&(revisedArts.boatTime(player)>0||!dashBlocked(playerPos())),dashCooldown:dashBoost.state().cooldown,
      target:target?{id:target.id,parasite:target.id==='primary'?guardianPhases.arena?.memory.parasite:null,hp:target.fighter.hp,maxHp:target.fighter.maxHp,name:member?.name||(adventure.inBattle?adventure.encounter.squad?.[0]?.name||adventure.encounter.name:practiceEncounter?.name||'Ninja tập luyện'),sequence,casting:member?.traceCast||(target.id==='primary'&&aiCastAge<.35)}:null};
  }
  $('cycleAmmo').onclick=()=>{if(started&&!paused&&!won&&adventure?.inBattle){adventure.cycleShuriken();updateUI();}};
  for(const parent of ['pauseScreen','winScreen','startScreen']){const b=document.createElement('button');b.id=parent+'AdminExit';b.className='outline';b.textContent='Thoát admin · Khôi phục tiến trình';b.hidden=true;b.onclick=()=>adventure?.setAdminEnabled(false);$(parent).querySelector(parent==='startScreen'?'.scroll-heading>div':'.pause-card').append(b);adminExitButtons.push(b);}
  $('startButton').onclick = start; $('resumeButton').onclick = resume; $('resetButton').onclick = () => { if(fieldBattle())return;prepare();if(adventure?.encounter)adventure.showLoadout(); }; $('changeLoadout').onclick = () => {if(adventure?.retreatLocked){announce('Không thể rút lui khi chưa có dấu ấn hòa bình.',true);return;}if(adventure?.inBattle){adventure.finishBattle(false);}else prepare();}; $('nextButton').onclick = nextBattle; $('castButton').onclick = useSpace; $('soundButton').onclick = toggleSound;
  function toggleGuide(){const expanded=$('guide').classList.toggle('is-expanded');$('guide').classList.remove('hidden');for(const id of ['helpButton','guideToggle'])$(id).setAttribute('aria-expanded',String(expanded));}
  $('helpButton').onclick=toggleGuide;$('guideToggle').onclick=toggleGuide;
  $('dashBoostButton').onclick=armDash;
  document.querySelectorAll('.seal').forEach(el => el.onclick = () => seal(el.dataset.key));
  window.addEventListener('keydown', e => {
    if($('practiceRoad')?.open)return;
    if(guardianPhases.transitioning&&!paused&&!e.repeat&&['Escape','Space','Enter'].includes(e.code)){e.preventDefault();skipTransformation=true;return;}
    if(practiceOpponentPicker.open){if(physicalKey(e)==='escape'){e.preventDefault();practiceOpponentPicker.close();practiceOpponentConfirmed=false;$('startButton').focus();}return;}
    if(fieldBattle()||adventure?.activeView&&!['loadout','field-loadout'].includes(adventure.phase))return;
    if(textInputTarget(e.target)||e.ctrlKey||e.metaKey||e.altKey)return;
    const key = physicalKey(e);
    if(keys.includes(key)||['h','m','1','2','3','4','5'].includes(key))e.preventDefault();
    if(adventure?.phase==='field-loadout'){if(key==='escape'){e.preventDefault();adventure.closeFieldLoadout();}return;}
    if (e.target instanceof HTMLButtonElement && (!started || paused || won) && key === ' ') return;
    if ([' ', 'backspace', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) e.preventDefault();
    if (e.repeat) return;
    if (key === 'escape'&&adventure?.phase==='loadout'){e.stopImmediatePropagation();if(adventure.retreatLocked){announce('Cảnh vệ đã áp sát · Phải giao chiến.',true);return;}adventure.cancelBattle();return;}
    if (key === 'enter') { e.preventDefault(); if (won) nextBattle(); else if (!started) start(e); else if (paused) resume(e); return; }
    if (key === 'escape') { if (started && !won && !paused) pause(); return; }
    if (key === 'h') { toggleGuide(); return; }
    if (key === 'm') { toggleSound(); return; }
    if(cinematicActive())return;
    if (!started || paused || won) return;
    if(Object.hasOwn(arrowAxes,key)){heldStepSources.set(key,key);return;}
    if(key==='g'){e.preventDefault();armDash();return;}
    if(key==='t'&&adventure?.inBattle){e.preventDefault();healWithFlask();return;}
    if(key==='tab'&&adventure?.inBattle){e.preventDefault();adventure.cycleShuriken();updateUI();return;}
    if (keys.includes(key)) seal(key); else if (key === ' ') useSpace(); else if (key === 'backspace') clearSeals(); else if (['1', '2', '3', '4', '5'].includes(key)) selectSpell(Number(key) - 1);
  });
  window.addEventListener('blur', () => { if (started && !paused && !won) pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && started && !paused && !won) pause(); });
  window.addEventListener('contextmenu', e => { if (started && !paused && !won) e.preventDefault(); });
  window.addEventListener('keyup',e=>releaseStep(physicalKey(e)));
  const state = () => ({movementTraces:playerTraces.state(),ultimate:ultimate.state(),damageNumbers:damageNumbers.state(),ninjaWarnings:ninjaWarnings.state(),combatControls:{...combatOptions,speed:strafeSpeed(),effectiveMovement:combatOptions.movement,targetId:lockTarget()?.id||null,ring:COMBAT_RING,held:[...heldStepSources.keys()]},graphics:{renderPath:adventure?.activeView||fieldBattle()?'direct':'postprocessing',pixelRatio:renderer.getPixelRatio(),bufferWidth:canvas.width,bufferHeight:canvas.height,postprocessWidth:composer.renderTarget1.width,postprocessHeight:composer.renderTarget1.height,antialias:renderer.getContext().getContextAttributes().antialias,shadowMap:renderer.shadowMap.enabled,circularShadows:battleShadows.mesh.visible?battleShadows.mesh.count:0,groundCoverMeshes:world.terrain.instances.length,particleLimit:quality===2?180:650,particles:particles.length,renderedParticles:effects.sparks.geometry.drawRange.count,smoke:effects.smoke.length,drawCalls:renderer.info.render.calls},mobileTactical:touchControls?.tacticalState?.()||null,damageFeedback:damageFeedback.state(),combatSize:{scale:characterScale(),hitRadius:.54*characterScale(),playerScale:playerAvatar.group.scale.toArray(),enemyScale:opponent.group.scale.toArray()},practiceView:overheadPractice()?'overhead':'first-person',practiceOverhead:practiceOverhead.state(),enemyAI:{timer:aiTimer,sealDelay:currentEnemySettings().sealDelay,mana:aiRules.maxChakra,infiniteMana:currentEnemySettings().infiniteMana,baseDamagePercent:bossDamageMultiplier()*100,profileId:currentEnemySettings().id},campaignAlly:campaignAlly.state(),guardianAlly:guardianAlly.state(),guardianParticipants:guardianSupports.map(({controller})=>controller.state()),flask:adventure?.flask||null,arenaEnvironment:world.arenaActive, guardianModel:{hands:opponent.rig.root.visible,aura:!!opponent.guardianAura,auraOpacity:opponent.guardianAura?.userData.opacity??null},enemySpells:aiRules.spells.map(s=>({id:s.id,cost:s.cost,damage:s.damage,cooldown:s.cooldown,maxClones:s.maxClones,cloneCount:s.cloneCount})),battleIntro:battleIntro.state(),balanceVersion:BALANCE_VERSION,combatMetrics:battleMetrics.snapshot(),opportunities:opportunities.map(o=>({...o})),spellCooldowns:Object.fromEntries(rules.spells.map(s=>[s.id,s.cooldown])),enemyLabels:enemyNameplates.state(),squad:roamingCast()?[]:[{id:'primary',hp:enemy.hp,maxHp:enemy.maxHp,element:adventure?.encounter?.element,spellIds:[...aiRules.loadout],position:enemyPos()},...squad.state()],guardianPhases:guardianPhases.state(),guardianAnimation:opponent.guardianAnimation,waterBubbles:waterBubbles.state(),dashBoost:{...dashBoost.state(),aura:dashAura.state()},enemyAppearance:{...opponent.group.userData.appearance},enemyMovement:{...enemyMovement.state(),moving:enemyMoving},playerResistance:{...player.resistances},playerElementBonuses:{...battlePlayerStats.elementBonuses},handArmguard:hands.armguardState(),avatarArmguard:playerAvatar.rig.armguardState(),playerEquipment:adventure?.equipment||null,playerMaxHealth:player.maxHp,maxChakra:rules.maxChakra,playerDamageMultiplier:battlePlayerStats.damageMultiplier,journeyLearning,boss:activeBoss()?{name:activeBoss().name,phase:bossEnraged?'enraged':'guarding',phaseNumber:guardianPhases.state().phase,maxPhase:activeBoss().phases,damageMultiplier:bossDamageMultiplier()}:null,enemyMaxHealth:enemy.maxHp,enemyLoadout:[...aiRules.loadout], learnedSpells:[...learnedSpells], elemental:{player:player.elementalState(),enemy:enemy.elementalState(),visuals:effects.elemental.state()}, flightBurst:effects.flightBursts.state(), natureArt:natureArts.state(),usedOnce:[...rules.usedOnce],enemyVisible:opponent.group.visible,enemyPerceivedPosition:natureArts.perceivedPosition('player',windActors()),aiPerceivedTarget:natureArts.perceivedPosition('enemy',windActors()),earthArt:{...earthArts.state(),terrainVertices:world.terrain.changedVertices,playerHeight:earthFloor('player',camera.p[0],camera.p[2]),enemyHeight:earthFloor('enemy',opponent.group.position.x,opponent.group.position.z)},playerPosition:playerPos(),lightArt:lightArts.state(),playerAvatar:{...playerAvatar.animationState(),visible:playerAvatar.group.visible,position:playerAvatar.group.position.toArray(),yaw:playerAvatar.group.rotation.y,pose:activePose,handPose:playerAvatar.rig.hands[0].wrapper.quaternion.toArray(),legs:playerAvatar.legs.map(l=>l.pivot.rotation.x),aimVisible:windAim.visible},windArt:windArts.state(), cooldown:rules.cooldown,cooldowns:{...rules.cooldowns},enemyCooldowns:{...aiRules.cooldowns},chakraRegen:rules.chakraRegen,shurikenCooldown:rules.shurikenCooldown,shurikenThrows:rules.shurikenThrows,invulnerableTime:player.invulnerableTime,enemyInvulnerableTime:enemy.invulnerableTime,enemyRenderPosition:opponent.group.position.toArray(),darkDomain: darkDomain.state(), lightningArt: { projectiles: effects.lightningArts.shots.size, fields: fields.map(f=>({owner:f.owner,position:[...f.p],radius:f.radius,height:f.height,life:f.life,slowFactor:f.slowFactor})), shields: [...effects.lightningArts.shields.values()].filter(g=>g.visible).length, bolts: [...effects.lightningArts.shots.values()].filter(g=>g.userData.bolt?.visible).length, clouds: [...effects.lightningArts.shots.values()].filter(g=>g.userData.cloud).length, bursts: effects.lightningArts.bursts.length }, cameraView: adventure?.phase==='explore'?adventure.world.cameraView:overheadPractice()?'practice-overhead':guardianPhases.transitioning?'guardian-transform':natureArts.buried('player')?'snow-burial':windView?'wind-'+windView.phase:waveView ? 'wave-' + waveView.phase : meteorView ? (meteorView.shot.style==='thunder'?'thunder-':meteorView.shot.style==='jacob'?'jacob-':'meteor-') + meteorView.phase : dragonView ? (dragonView.shot.style === 'boat' ? 'boat-' : dragonView.shot.style === 'bird' ? 'bird-' : '') + dragonView.phase : combatOptions.view, viewFov: camera3d.fov, cameraReaction: { ...cameraReaction, pulses: cameraImpacts.pulses.length }, viewPosition: camera3d.position.toArray(), viewRotation: camera3d.quaternion.toArray(), handsVisible: fieldBattle()||adventure?.activeView?adventureHandsVisible():handsPass.enabled, sealShadow: hands.shadow.state(), handWind:hands.handWind.mesh.visible,handDark:hands.handDark.mesh.visible,handLight:hands.handLight.mesh.visible,handElementRings:Object.fromEntries(['Wind','Dark','Light','Earth','Wood','Ice'].map(name=>{const r=hands['hand'+name];return [name.toLowerCase(),{visible:r.mesh.visible,motes:r.motes.visible,stones:r.stones.visible,stoneCount:r.stones.children.length,position:r.mesh.position.toArray(),time:r.mesh.material.uniforms.uTime.value,reducedMotion:r.mesh.material.uniforms.uReducedMotion.value}];})), handLightning: hands.handLightning.mesh.visible, handLightningPosition: hands.handLightning.mesh.position.toArray(), handLightningTime: hands.handLightning.mesh.material.uniforms.uTime.value, handWater: hands.handWater.mesh.visible, handWaterPosition: hands.handWater.mesh.position.toArray(), handFlames: hands.handFire.mesh.visible, handFlamePosition: hands.handFire.mesh.position.toArray(), ready: true, time: animationTime, handPose: hands.hands[0].wrapper.quaternion.toArray(), fingerPose: hands.hands[0].joints.index_0.quaternion.toArray(), score, round, casting: null, castElapsed: 0, casts: rules.casts, chakra: rules.chakra, sequence: [...rules.sequence], paused, won, victory: won && player.hp > 0, started, activePose, position: [...camera.p], yaw: camera.yaw, pitch: camera.pitch, quality: qualities[quality].name, bones: Object.keys(hands.hands[0].joints).length, triangles: renderer.info.render.triangles, shots: shots.length, smoke: effects.smoke.length, light: effects.lights.reduce((n, l) => n + l.intensity, 0), loadout: [...loadout], equipped: [...rules.loadout], controlTime: player.controlTime, enemyControlTime: enemy.controlTime, waterArt: { projectiles: effects.waterArts.shots.size, walls: effects.waterArts.walls.size, shields: [...effects.waterArts.shields.values()].filter(g => g.visible).length, prisons: [...effects.waterArts.prisons.values()].filter(g => g.visible).length }, health: player.hp, shield: player.shield, shieldTime: player.shieldTime, reflect: player.reflect, enemyHealth: enemy.hp, enemyPosition: enemyPos(), gatePosition: world.opponentSpawn.toArray(), enemyShield: enemy.shield, enemyChakra: aiRules.chakra, enemyPose, aiCasts, battleTime, moveDirection, moveTargetX,heldStepDirection:combatMoveVector()?.[0]||0, aimLocked: !!lockTarget(), enemySequence: [...aiRules.sequence], salvos: salvos.length, walls: walls.map(w => ({ owner: w.owner, element: w.element, radius: w.radius || 0, hp: w.hp, life: w.life, position: [...w.p] })), fireArt: { projectiles: effects.arts.shots.size, walls: effects.arts.walls.size, shields: [...effects.arts.shields.values()].filter(g => g.visible).length, bursts: effects.arts.bursts.length, meteorImpacts: effects.arts.bursts.filter(b => b.meteor).map(b => ({ age: b.age, rocks: b.debris.filter(d => d.mesh.visible).map(d => d.mesh.position.toArray()), dust: b.dust.filter(d => d.mesh.visible).length })), clouds: [...effects.arts.shots.values()].filter(a => a.cloud?.g.visible).length }, projectiles: shots.map(s => ({ owner: s.owner, element: s.element, waterInfused:!!s.waterInfused,shurikenType:s.shurikenType||null,energy:!!s.energy, style: s.style, introStage: s.introStage || null, visual: s.element==='weapon'?effects.shurikens.visualState(s):s.element==='wind'?{style:s.style,volume:s.style==='tornado'?'3d-spiral':'3d-crescent'}:s.element==='lightning'?effects.lightningArts.visualState(s):effects.waterArts.visualState(s), growth: s.growth ?? null, depth: s.depth || 0, riseTime: s.riseTime || 0, growthTime: s.growthTime || 0, carried: s.carried ? s.carried.map(c => ({ ...c })) : [], hitTarget: !!s.hitTarget,targetMode:s.targetMode||null,hitTargetIds:s.hitActors?[...s.hitActors].filter(id=>typeof id==='string'):[], phase: s.phase || 'flying', age: s.age, flightAge: s.flightAge || 0, fallAge: s.fallAge || 0, preludeAge: s.preludeAge || 0, slowFactor: s.slowFactor ?? 1, color: s.color, reflected: s.reflected, position: [...s.p], velocity: [...s.v], motionTime:s.motionTime||0, motionDistance:s.motionDistance||0, speedRatio:s.flightSpeedRatio??(s.element==='weapon'?1:FLIGHT_PROFILE.launchSpeedRatio), actualSpeed:s.motionSpeed||0, size: s.size, damage:s.damage, lightBends:s.lightBends||0,rowIndex: s.rowIndex ?? null, aimedTargetId:s.aimedTargetId??null,homingTargetId:s.homingTargetId??null, holdTime: s.holdTime || 0, target: s.target ? [...s.target] : null })) });
  window.__AN_HOA__ = { state, flightProfile:{...FLIGHT_PROFILE} };
  adventure=createAdventure({canvas,renderer,roadVillage,explorationQuality,onRoadSign:key=>{
    adventure.road.view.seal(keys.indexOf(key.toLowerCase()));
  },onRoadMove:(from,to)=>fieldZones.limit('enemy',from,to),onRoadSpeed:p=>natureArts.slowAt('enemy',p),onMoveSpeed:base=>revisedArts.speed(player,base),cameraView:combatOptions.adventureView,onFieldKey:fieldKeyboard,onFieldTarget:fieldEnemyAt,onFieldAttack:(actor=selectableEnemies().find(a=>a.id==='primary'),shuriken=false)=>attackFieldEnemy(actor,shuriken),onFieldMove:()=>{if(swordCombo.canCancel())cancelSword();},onPointerAim:()=>{fieldKeyboardTarget=false;},onExploreDash:advanceFieldDash,onFieldPause:pause,onFieldLoadoutCancel:()=>{if(fieldLoadoutSnapshot)loadout=fieldLoadoutSnapshot;fieldLoadoutSnapshot=null;},onFieldReset:resetFieldResources,onAdminChange:enabled=>{if(enabled)adminLoadoutSnapshot={loadout:[...loadout],duelLoadout:[...duelLoadout],filterElement,filterLearning};else if(adminLoadoutSnapshot){({loadout,duelLoadout,filterElement,filterLearning}=adminLoadoutSnapshot);adminLoadoutSnapshot=null;}},onLoadJourney:loadJourneySpells,onLearn:id=>{if(spells.some(s=>s.id===id)){learnedSpells.add(id);renderLoadout();}},onBattle:(encounter,direct)=>{if(encounter.road){
    const loan=counters[encounter.bossId];
    if(loan)learnedSpells.add(loan.id);
    prepare();adventure.showLoadout();$('startButton').textContent=roadText('battle');
    $('changeLoadout').textContent=roadText(adventure.practicing&&!encounter.roadTournament?'trainingRetry':'retreat');
    if(direct)startBattle(direct);return;
  }if(encounter.field){startBattle();return;}prepare();adventure.showLoadout();$('startButton').innerHTML='GIAO CHIẾN <span>→</span>';$('changeLoadout').textContent=isEarthDepartureTrial(encounter)?'Dừng thử thách · trở lại phòng họp':'Rút lui · hồi sinh tại điểm lưu';},onDuel:n=>{
    restoreDuelSpells();
    if(n){learnedSpells.clear();for(const spell of spells)learnedSpells.add(spell.id);filterElement='all';}
    prepare();
    if(n){
      practiceStep.hidden=false;practiceStep.textContent=roadText('step')+' '+n;
      $('startButton').textContent=roadText('trainingStart')+'  →';
    }else $('startButton').innerHTML='VÀO TRẬN <span>→</span>';$('changeLoadout').textContent='Về quyển trục chọn chiêu';},onReturn:()=>{if(fieldBattle())storeFieldResources();if(adventure?.inBattle){adventure.recordHealth(player.hp,player.maxHp);campaignAlly.record();adventure.recordCompanionHealth(campaignAlly.state().hp);}prepare();}});
  fieldHud=createAdventureCombatHud({onLoadout:openFieldLoadout,onDash:tryFieldDash,onHeal:healInAdventure,onAttack:fieldHudAttack,onSeal:index=>{if(fieldBattle()||ensureRoamingCast()){if(androidInterface())sealCarriedSpell(index);else selectSpell(index);}},onAmmo:()=>{adventure.cycleShuriken();updateFieldHud();}});
  touchControls=setupAndroidControls({canvas,exploreMove:adventure.setTouchMovement,handsImage:()=>practiceHandInset.snapshot(),getState:mobileControlState,seal,sealSpell:sealCarriedSpell,cast:useSpace,move:(x,z)=>{combatStick=[x,z];},clear:clearSeals,heal:healWithFlask,resume,holdStep,releaseStep,boost:armDash,look,pause,toggleGuide,sprint:(running,locked)=>adventure.setMobileSprint(running,locked),selectAmmo:id=>{if(adventure.inBattle&&adventure.selectShuriken(id))updateUI();}});
  if(androidInterface())setQuality(2);
  else setupDesktopBattleLayout();
  adventure.world.setQuality(quality);
  window.__AN_HOA__.adventure=()=>adventure.state();
  if(testMode)window.__AN_HOA__.roadView=()=>{
    const v=adventure.road.view;
    if(!v)return null;
    const {root}=v.runner;
    return {visible:root.visible,position:root.position.toArray(),camera:v.camera.position.toArray(),motion:v.runner.locomotionState(),hands:adventure.inBattle&&handsPass.enabled};
  };
  if(testMode){window.__AN_HOA__.explore=adventure.test;window.__AN_HOA__.setHealth=(owner,hp)=>{const f=owner==='player'?player:owner==='ha-ly'?campaignAlly.actor()?.fighter:squad.fighter(owner)||enemy;if(!f)return;f.hp=hp;};window.__AN_HOA__.screenPoint=p=>{const v=new T.Vector3(...p).project(camera3d),r=canvas.getBoundingClientRect();return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2};};window.__AN_HOA__.aimAt=p=>{const d=vsub(p,playerPos());camera.yaw=Math.atan2(-d[0],-d[2]);camera.pitch=Math.atan2(d[1],Math.hypot(d[0],d[2]));};}
  const viewParams=new URLSearchParams(location.search);
  // The isolated duel harness remains available to combat regression tests.
  if(testMode&&viewParams.get('adventure')!=='1')adventure.test.duel();
  else if(viewParams.get('mode')==='duel')$('duelMode').click();
  if(testMode)window.__AN_HOA__.setWindCameraEnabled=enabled=>{windCameraEnabled=!!enabled;if(!enabled)clearWindView();};
  if(testMode)window.__AN_HOA__.setAIEnabled=enabled=>{testAIDisabled=!enabled;};
  if(testMode)window.__AN_HOA__.combatTest={
    previewUltimate:id=>playUltimate(spells.find(s=>s.id===id)),
    fieldNinjas:()=>[['primary',opponent.group,opponent.ninja?.motionState(),enemyMelee.pose()],...squad.state().map(m=>[m.id,squad.root(m.id),null,m.melee])].map(([id,root,gait,melee])=>({id,position:root.position.toArray(),gait,melee,
      blade:!!root.getObjectByName('ninja-drawn-sword')?.visible,shins:['L','R'].map(s=>root.getObjectByName('J_Bip_'+s+'_LowerLeg')?.quaternion.toArray()||null)})),
    revisedSpells:()=>({active:revisedArts.state(),swordCharges:revisedArts.charges(player),movement:revisedArts.speed(player,7)}),
    fieldSword:()=>({...swordCombo.state(),hitstop:swordStop,flight:airSword&&{side:airSword.side,facing:airSword.facing},visuals:swordTrails.state(),visible:!!adventure.world.hero.root.getObjectByName('hero-drawn-sword')?.visible}),
    fieldAim:()=>({direction:aim(),point:practiceAimPoint()}),fieldZones:fieldZones.state,
    fieldHeroPose(){
      const hero=adventure.world.hero,root=hero.root;
      const joints=['J_Bip_L_Hand','J_Bip_R_Hand','J_Bip_L_Index1'].map(name=>root.getObjectByName(name));
      return {action:hero.combatState()?.kind??null,joints:joints.map(j=>j?.quaternion.toArray()??null),
        wrists:joints.slice(0,2).map(j=>j?root.worldToLocal(j.getWorldPosition(new T.Vector3())).toArray():null)};
    },
    guardians(){const guardians=[];adventure.world.scene.traverse(root=>{if(!root.name.startsWith('field-guardian-'))return;
      const body=root.children[0];guardians.push({id:root.uuid,village:root.name.slice('field-guardian-'.length),scale:body.scale.x,models:adventure.world.scene.getObjectsByProperty('name',body.name).length});});return guardians;},
    techniques(){
      const ids=[];
      scene.traverseVisible(m=>{
        if(!m.name.startsWith('technique-'))return;
        if(![...m.position,...m.scale,...m.quaternion,m.material.uniforms.opacity.value].every(Number.isFinite))throw Error(m.name+' invalid transform');
        ids.push(m.name.slice(10));
      });
      return ids;
    },
    launch(id,owner='player'){const spell=spells.find(s=>s.id===id);if(!spell)throw Error('Unknown spell');const pos=owner==='player'?playerPos():enemyPos();return launch(spell,owner,pos,owner==='player'?aim():vnorm(vsub(playerPos(),pos)));},
    position(id,p){if(id==='player'){camera.p=[p[0],1.72,p[2]];practiceOverhead.stop();}else{const root=id==='primary'?opponent.group:squad.root(id);if(root)root.position.set(p[0],0,p[2]);}},
    opponents(count=2){const profile={kind:'intro-trio',name:'Ninja',element:'fire',village:'fire',hp:10000,spellIds:['fire-volley'],sealDelay:1,initialDelay:100,restTime:100,weaponInterval:100};squad.start(Array.from({length:count},()=>profile),world.opponentSpawn);for(const actor of squad.actors())squad.root(actor.id).scale.setScalar(characterScale());enemy.autoRestore=false;},
    resetArts(){sealEffects.reset();resetSwordCombat();revisedArts.reset();ninjaWarnings.clear();clearDragonView();clearMeteorView();clearWaveView();clearWindView();shots.length=salvos.length=fields.length=particles.length=0;darkDomain.reset();clearFieldZones();earthArts.reset(walls);natureArts.reset(walls);lightArts.reset();windArts.reset();waterBubbles.reset();effects.reset();walls.length=0;},
    prepare(id,owner='enemy'){const spell=spells.find(s=>s.id===id),pos=owner==='player'?playerPos():enemyPos(),dir=owner==='player'?aim():vnorm(vsub(playerPos(),pos));if(['ignite','discharge'].includes(spell.style))(owner==='player'?enemy:player).applyElementHit(spell.element,{damage:1});if(spell.requiresGarden&&!natureArts.wood.ready(owner)){natureArts.cast(owner,spells.find(s=>s.style==='woodseed'),pos,dir,windActors(),walls,shots);natureArts.advance(60,damageActors(),undefined,walls,impact);}if(spell.requiresSnow||spell.snowCost){if(!natureArts.weather(owner))natureArts.cast(owner,spells.find(s=>s.style==='snowstorm'),pos,dir,windActors(),walls,shots);natureArts.weather(owner).amount=90;}if(spell.requiresCrater){const crater=earthArts.cast(owner,spells.find(s=>s.style==='earthgravity'),pos,dir,windActors(),walls,owner==='enemy'?playerPos():aimedEnemy().pos);crater.age=crater.spell.chargeTime+crater.spell.pullTime+1;}if(spell.requiresDomain){darkDomain.active=true;darkDomain.life=100;}if(spell.requiresClones&&!darkDomain.cloneCount(owner))darkDomain.cast(spells.find(s=>s.style==='shadowclone'),owner,pos,dir,owner==='enemy'?playerPos():aimedEnemy().pos,owner==='enemy'?enemy:player,owner==='enemy'?{id:'player',owner:'player',pos:playerPos(),fighter:player}:aimedEnemy());if(spell.requiresAirborne)windArts.lift(owner,owner==='enemy'?{id:'player',owner:'player',pos:playerPos(),fighter:player}:aimedEnemy(),10);}
  };
  if (testMode) window.__AN_HOA__.launchEnemy = (id, pos = enemyPos(), dir = vnorm(vsub(playerPos(), pos))) => {
    if (!started || paused || won) return;
    const spell = spells.find(s => s.id === id); if (!spell) throw new Error('Unknown spell');
    launch(spell, 'enemy', pos, dir);
  };
  if (testMode) window.__AN_HOA__.advance = (seconds,renderFrame=true) => {
    for(let t=0;t<seconds;t+=1/60)tick(Math.min(1/60,seconds-t));
    if(renderFrame)render();
  };
  setupAudioSettings(gameAudio,{onOpen:()=>{const running=started&&!paused&&!won&&!adventure.activeView;if(running)pause();return running;},onClose:wasRunning=>{if(wasRunning)resume();}});
  if(testMode){window.__AN_HOA__.audio=gameAudio;window.__AN_HOA__.guardianArt=index=>guardianPhases.trigger(index,playerPos(),enemyPos(),enemy);}
  setupCheckpointSettings({info:()=>adventure.checkpointInfo(),restore:()=>adventure.restoreLastCheckpoint(),onOpen:()=>{const running=started&&!paused&&!won&&!adventure.activeView;if(running)pause();return running;},onClose:wasRunning=>{if(wasRunning)resume();}});
  setupLanguageSelector();decorateTitleSettings();setupScrollOpening();
  const [charactersReady,musicReady,titleReady]=await Promise.all([adventure.world.charactersReady(),startupMusicReady,adventure.title.ready]);
  if(!charactersReady||!titleReady)throw Object.assign(new Error('Character model loading failed'),{code:'CHARACTER_LOAD'});
  if(musicReady?.error)throw Object.assign(new Error('Background music loading failed'),{code:'MUSIC_LOAD',cause:musicReady.error});
  renderLoadout(); renderGuide(); updateUI(); $('loading').classList.add('hidden'); document.body.dataset.ready = 'true'; tick(.016); render(); if (!testMode) requestAnimationFrame(frame);
}
main().catch(error => { console.error(error); document.getElementById('loading')?.classList.add('hidden'); const el = document.getElementById('errorScreen'); el.classList.remove('hidden'); el.textContent = error.code==='MUSIC_LOAD'?'Không tải được nhạc nền. Hãy tải lại trò chơi và kiểm tra kết nối.':error.code==='CHARACTER_LOAD'?'Không tải được mô hình nhân vật. Hãy tải lại trò chơi và kiểm tra kết nối.':'Không khởi tạo được đồ họa 3D. Hãy mở bằng Chrome/Edge hỗ trợ WebGL 2 và bật tăng tốc đồ họa.'; });
