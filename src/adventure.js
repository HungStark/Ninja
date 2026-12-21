import {createTitleScene,titleMarkup,updateTitle} from './journey-title.js';
import {createRoad} from './road.js';
import {createPracticeRoadPicker} from './practice-road-picker.js';
import {readRoad,newRoad,practiceRoad,ROAD_KEY} from './road-progress.js';
import {tr} from './road-stages.js';
import {rewardDefeat} from './field-rewards.js';
import {AUTO_SAVE_SECONDS,captureCheckpoint,restoreCheckpoint,checkpointSummary} from './checkpoint-state.js';
import {planSavePoints} from './save-points.js';
import {OPENING_SAVE_POINT,CHIEF_BLESSING_LINE,CHIEF_TREATMENT_LINE,CHIEF_CHECKUP_LINE,openingTutorialStep} from './opening-tutorial.js';
import {infiltratorEncounter} from './crescent-infiltration.js';
import {militaryIntrusion} from './military-jailer.js';
import {sacrificeForHero,companionSacrificed,storyEnding} from './phoenix-blessing.js';
import {islandCenterLocked,storyBossProfile} from './island-occupation.js';
import {ADVENTURE_RUN_SPEED} from './game-pace.js';
import {companionUnconscious,carryingCompanion,companionMoveMultiplier,recordCompanionHealth as saveCompanionHealth,treatCompanion,healCompanion,COMPANION_TREATMENT_SECONDS} from './companion-health.js';
import {PLOT,WAR_VILLAGES,ALLIANCE_VILLAGES,canProgressPlot,acceptAlliance,plotHostile,campaignChapter,plotVillageComplete,companionPresent} from './campaign-plot.js';
import {createOpeningCinematic} from './opening-cinematic.js';
import {createVillageMapControls} from './village-map-controls.js';
import {inventoryItemDetails} from './inventory-details.js';
import {guardianGuardIds,guardianOrdered,nextGuardianGuard,orderGuardianGuards,guardianStoryPending,inCouncilCourtyard} from './village-confrontation.js';
import {crossedRoadGate,gateArrival,planVillageExits} from './village-exits.js';
import {atlasMarkup,atlasCampaignRoute} from './world-atlas.js';
import {travelKind} from './village-travel.js';
import {createPeaceCeremony} from './peace-ceremony.js';
import {BOT_HEALTH_SCALE} from './enemy-balance.js';
import {recordCampaignVisit} from './campaign-difficulty.js';
import {enemySealTiming} from './enemy-seal-timing.js';
import {isEarthDepartureTrial,earthDepartureTrialPending,EARTH_DEPARTURE_TRIAL} from './earth-departure-trial.js';
import {registerTournament,pendingTournamentMatch} from './wood-tournament.js';
import {createTournamentBoardUI,tournamentName} from './tournament-board.js';
import {flaskState,useFlask,refillFlask,upgradeFlask} from './healing-flask.js';
import {strikeOre,ORE_SWING_COOLDOWN} from './spirit-mines.js';
import {INTERIORS,enterInterior,leaveInterior,interiorForZone} from './adventure-interiors.js';
import {VILLAGE_EVENTS,HA_LY,HA_LY_MOTHER,currentVillageEvent,villageEventStep,villageEventComplete,advanceVillageEvent,villageEventEncounter,lotusKeeperEncounter,brewHongLienMedicine} from './village-events.js';
import {createAdminSession,adminOpponents} from './adventure-access.js';
import {gameAudio} from './game-audio.js';
import {combatExperienceElement,requiresGuardBattle} from './combat-experience.js';
import {questAction} from './quest-items.js';
import {MOTHER_ID,STARTER_CHOICES,INTRO_SQUAD,promiseMother,chooseStarter,reportGuardian,villageSidequests,completeSidequestTarget,sidequestDone} from './journey-story.js';
import {configureOpponent} from './opponent-balance.js';
import {SHURIKEN_TYPES,equipmentState,ammoCount,buyEquipment,equipItem,takeShuriken,cycleShuriken,emergencySupply,maxShurikenPurchase,shurikenPrice,shurikenById} from './equipment.js';
import {equipmentPanel,inventoryPanel,shopContent} from './equipment-ui.js';
import {fillGearIcons} from './gear-icons.js';
import {createHeroPreview} from './hero-preview.js';
import * as T from 'three';
import {VILLAGES,INTERACTION_RANGE,village,newJourney,readJourney,resolveBattle,findPath,SAVE_KEY,discoverZone,mentorReady,canTravel,campaignStage,campaignObjective} from './adventure-data.js';
import {REGIONS} from './adventure-world.js';
import {planExpedition,markerTraversal} from './adventure-biomes.js';
import {createAdventureScene} from './adventure-scene.js';
import {physicalKey,textInputTarget,releaseMovementKeys,setupGameFocus} from './game-input.js';
import {heroSpeaker,dialogueCast,campaignLines} from './adventure-dialogue.js';
import {createCutsceneControls,createCutsceneDialogue} from './cutscene-dialogue.js';
import {SYSTEMS,SKILL_LEVELS,LEVEL_XP,ATTRIBUTE_GAINS,systemLevel,requiredLevel,spellElement,regionElement,combatStats,remainingPoints,spendPoint,gainExperience,canLearn,learnFromBook,addBooks,encounterProfile} from './progression.js';
import {FIELD_ROUTE,FIELD_ROUTE_REVISION,fieldMission,fireRescueMission,completeFieldTask,enableFieldRoute} from './field-route.js';
import {CINEMATIC_ROUTE,STORY_REVEALS,isStoryScene,isMajorBattle} from './cinematic-route.js';
import {battleConversation} from './battle-conversation.js';
import {engagePursuit,updatePursuit} from './field-pursuit.js';
import {createFieldPatienceHud} from './field-patience-hud.js';

const FACILITY_ACTIONS={clinic:'Hồi phục',shop:'Mua đồ'};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
export function createAdventure({canvas,renderer,roadVillage,explorationQuality,cameraView,onRoadSign,onRoadMove,onRoadSpeed,onMoveSpeed=base=>base,onBattle,onDuel,onReturn,onLearn=()=>{},onLoadJourney=()=>{},onAdminChange=()=>{},onFieldKey=()=>false,onFieldTarget=()=>null,onFieldAttack=()=>{},onFieldMove=()=>{},onPointerAim=()=>{},onExploreDash=()=>null,onFieldPause=()=>{},onFieldLoadoutCancel=()=>{},onFieldReset=()=>{}}){
  let stored;try{stored=readRoad(localStorage);}catch{}
  let intrusionCooldown=0;
  const greeted=new Set();
  let sceneHandoff=null,approachingStory=false,fieldBattle=false;
  let save=stored||newJourney(),phase='home',path=[],action=null,encounter=null,time=0,saveTimer=0,distance=0,spawnAt=90+Math.random()*70,cooldown=45,toastTimer=0,atlasSelection='nameless',storageFailed=false,randomEnabled=true,waypoint=null,waypointSource='campaign';
  const admin=createAdminSession();let adminReturnHome=false,adminBattleVillage=save.village,adminObjectiveVillage=null;
  let loading=false,loadingPhase='explore',treatmentRemaining=0,companionTreatment=false;
  const world=createAdventureScene({view:cameraView,onRoadMove,onRoadSpeed});world.load(save.village,save);const tournamentBoard=createTournamentBoardUI();
  const root=document.createElement('div');root.id='adventure';document.body.append(root);
  root.innerHTML=`
    ${titleMarkup()}
    <dialog id="newJourneyDialog" class="new-journey-dialog" aria-labelledby="newJourneyTitle" aria-describedby="newJourneyWarning"><h2 id="newJourneyTitle">Bắt đầu hành trình mới?</h2><p id="newJourneyWarning">Bắt đầu hành trình mới sẽ xóa toàn bộ tiến trình đã lưu trước đó. Bạn có chắc chắn muốn tiếp tục không?</p><div class="new-journey-actions"><button id="cancelNewJourney" type="button" class="journey-secondary" autofocus>Hủy</button><button id="confirmNewJourney" type="button" class="journey-primary">Bắt đầu hành trình mới</button></div></dialog>
    <section id="journeyHud" class="journey-hud" hidden>
      <div class="journey-top"><a class="journey-brand" href="#" id="journeyHomeLink"><b>印</b><span>CỬU ẤN<small>KẺ LỮ HÀNH</small></span></a><div class="journey-location"><span id="villageGlyph"></span><div><small>VÙNG ĐẤT HIỆN TẠI</small><h2 id="villageName"></h2></div></div><nav><button id="openJournal" title="Nhật ký khám phá (I)" aria-keyshortcuts="I">▤ <span>Nhật ký khám phá</span><span id="discoveryCount" class="journey-discovery-count">0 / 4</span><kbd>I</kbd></button><button id="openAtlas" title="Bản đồ thế giới (M)">◎ <span>Bản đồ</span><kbd>M</kbd></button><button id="journeyMenu" title="Tạm dừng">Ⅱ <span>Tạm dừng</span></button></nav></div>
      <div class="journey-checkpoint"><i></i><span id="checkpointText"></span><small id="journeySaved">Đã lưu</small></div>
      <div class="journey-minimap"><div><span>BẢN ĐỒ KHU VỰC</span><b>N ↑</b></div><svg id="localMap" viewBox="-74 -74 148 148" role="img" aria-label="Bản đồ khu vực và vị trí nhân vật"></svg><p><i></i> Bạn <span><i class="map-ninja"></i> Ninja địch <i class="map-beast"></i> Quái đường</span></p></div>
      <aside class="journey-quest"><button id="campaignToggle" class="campaign-toggle" aria-expanded="true" aria-controls="campaignContent"><span><small>TUYẾN TRUYỆN CHÍNH <b id="campaignChapter"></b></small><strong id="campaignSummary"></strong></span><span id="campaignChevron" aria-hidden="true">⌃</span></button><div id="campaignContent" class="campaign-content"><h3 id="campaignTitle"></h3><p id="campaignDescription"></p><button id="campaignTrack">Đánh dấu mục tiêu <span>↗</span></button></div></aside>
      <div class="journey-character"><div class="journey-avatar">忍</div><div><strong id="journeyHeroName"></strong><small id="journeyHeroLevel"></small><small id="journeyCompanionHealth" hidden></small></div><span id="journeyGold"></span></div>
      <div class="journey-controls"><span><b>↖</b> Click mặt đất để di chuyển</span><span><kbd>B</kbd> Tương tác</span></div>
      <output id="fieldRewards" class="field-rewards" role="status" hidden></output><button id="nearbyAction" class="nearby-action" hidden></button><div id="fieldProgress" class="field-progress" hidden><span></span><progress max="1" value="0"></progress></div><div id="waypointHint" class="journey-waypoint" role="status" hidden></div><div id="worldLabels"></div>
    </section>
    <section id="atlasScreen" class="journey-modal" hidden><div class="atlas-card"><div class="atlas-heading"><div><div class="journey-kicker">ĐỊA ĐỒ · MƯỜI MIỀN ĐẤT</div><h2>Thế giới Cửu Hệ</h2></div><button id="closeAtlas" class="journey-close" aria-label="Đóng bản đồ">×</button></div><div class="atlas-body"><div class="atlas-map"><svg id="worldAtlas" viewBox="0 0 100 100" aria-label="Bản đồ thế giới gồm mười làng">${atlasMarkup(VILLAGES)}</svg></div><aside id="atlasDetail"></aside></div><div class="atlas-foot"><span>◇ Ấn hồi sinh <b>·</b> ● Vị trí hiện tại</span><span>Cổng làng · Đường bộ | Nét đứt · Tuyến thuyền</span></div></div></section>
    <section id="journalScreen" class="journey-modal" hidden><div class="journal-card"><div class="atlas-heading"><div><h2 id="journalTitle">Nhật ký</h2></div><button id="closeJournal" class="journey-close" aria-label="Đóng nhật ký">×</button></div><div id="journalBody"></div></div></section>
    <section id="journeyDialog" class="journey-modal" role="dialog" aria-modal="true" aria-labelledby="dialogTitle" hidden><div class="journey-dialog-card"><div id="dialogKicker" class="journey-kicker"></div><h2 id="dialogTitle"></h2><div class="dialog-layout"><p id="dialogBody"></p></div><div id="dialogActions"></div></div></section>
    <div id="journeyToast" role="status" aria-live="polite" hidden></div><section id="companionTreatmentPanel" role="status" aria-live="polite" hidden><strong>Đang chữa trị Hạ Ly</strong><span id="companionTreatmentTime"></span><button id="cancelCompanionTreatment" class="journey-secondary">Tạm dừng chữa trị</button></section>`;
  const opening=createOpeningCinematic(root,world,()=>{setPhase('explore');persist();toast('Mẹ đang đợi ở nghĩa trang, gần ngôi nhà của bạn. Hãy tới gặp mẹ.');});
  let openingPending=false;
  const peaceCeremony=createPeaceCeremony();let dialogueItem=null;
  const storySubtitle=document.createElement('p');
  storySubtitle.id='storySubtitle';
  storySubtitle.className='cinematic-subtitle';
  storySubtitle.hidden=true;
  storySubtitle.setAttribute('role','status');
  storySubtitle.innerHTML='<strong></strong><span></span>';
  root.append(storySubtitle);
  const sceneDialogue=createCutsceneDialogue(storySubtitle);
  const sceneControls=createCutsceneControls(root,{onNext:sceneDialogue.advance,onSkip:sceneDialogue.skip});
  const renderPatience=createFieldPatienceHud(root,world);
  const heroPreview=createHeroPreview();let shopTab='book';
  const focusGame=setupGameFocus(canvas),held=new Set(),touchHeld=new Set();let cameraDrag=null,pointerLocation=null,pointerOnCanvas=false,manualFieldCamera=false,campaignCollapsed=true,journeyLegs=[],automaticJourney=false,waypointVia=null,minimapAt=-1;
  const momentum={x:0,z:0};let sprinting=false,mobileAutoRun=false;
  const travelAccess=(target,from=save)=>admin.active?{allowed:!!village(target),reason:''}:canTravel(from,target);
  function adminVisit(id,after=()=>{}){if(!admin.active||!village(id)||loading)return false;return runLoading('Đang tới '+village(id).name+'…',()=>{save.interior=null;save.village=id;save.position=[0,7];save.surface=null;save.elevation=null;encounter=null;enter();cooldown=45;distance=0;after();return true;});}
  root.insertAdjacentHTML('beforeend',`<section id="adminScreen" class="journey-modal" role="dialog" aria-modal="true" aria-labelledby="adminTitle" hidden><div class="access-card"><div class="atlas-heading"><div><div class="journey-kicker">PHIÊN THỬ NGHIỆM RIÊNG</div><h2 id="adminTitle">Chế độ admin</h2></div><button id="closeAdmin" class="journey-close" aria-label="Đóng admin">×</button></div><div class="access-body"><p>Vô hạn xu, dịch chuyển tới mọi làng và chọn đối thủ tự do. Khi thoát admin hoặc tải lại game, bạn trở về tiến trình trước khi bật.</p><button id="toggleAdmin" class="journey-primary"></button><div id="adminTools" hidden><button id="adminMap" class="journey-secondary">Dịch chuyển trên toàn bản đồ ↗</button><label class="access-select">Chọn làng của đối thủ<select id="adminBattleVillage">${VILLAGES.map(v=>`<option value="${v.id}">${v.name}</option>`).join('')}</select></label><div id="adminOpponents" class="access-list"></div></div></div></div></section>`);
  const homeAdmin=document.createElement('button');homeAdmin.id='homeAdmin';homeAdmin.className='journey-secondary';homeAdmin.textContent='Bật chế độ admin';$('duelMode').after(homeAdmin);homeAdmin.onclick=()=>admin.active?openAdmin():setAdminEnabled(true);
  const adminBadge=document.createElement('button');adminBadge.id='adminIndicator';adminBadge.type='button';adminBadge.textContent='ADMIN · Tiến trình tạm';adminBadge.hidden=true;$('journeyHud').append(adminBadge);adminBadge.onclick=openAdmin;
  $('closeAdmin').onclick=closeDialog;
  $('toggleAdmin').onclick=()=>setAdminEnabled(!admin.active);$('adminMap').onclick=()=>{setPhase('explore');openAtlas();};
  $('adminBattleVillage').onchange=e=>{adminBattleVillage=e.target.value;renderAdminOpponents();};
  function setAdminEnabled(enabled){
    if(enabled===admin.active||loading)return;
    const previous=phase;
    return runLoading(enabled?'Đang bật chế độ admin…':'Đang khôi phục tiến trình…',()=>{
    if(peaceCeremony.state().active)peaceCeremony.reset();
    if(enabled){adminReturnHome=['home','duel'].includes(previous);if(!adminReturnHome)persist();save=admin.enter(save);onAdminChange(true);encounter=null;world.clearEnemy();enter();openAdmin();}
    else{if(fieldBattle||['combat','loadout','duel'].includes(previous))onReturn();fieldBattle=false;world.setFieldCombat();save=admin.leave();encounter=null;world.clearEnemy();onAdminChange(false);enter(false);if(adminReturnHome){setPhase('home');$('continueJourney').hidden=!stored;}toast('Đã thoát admin · Tiến trình chơi được khôi phục');}
    adminBadge.hidden=!admin.active;homeAdmin.textContent=admin.active?'Công cụ admin':'Bật chế độ admin';$('heroForm').querySelector('button[type=submit]').disabled=admin.active;document.body.classList.toggle('admin-mode',admin.active);
    });
  }
  function openAdmin(){if(['combat','loadout'].includes(phase))return;dialogueItem=null;setPhase('admin');$('toggleAdmin').textContent=admin.active?'Thoát admin · Khôi phục tiến trình':'Bật admin';$('adminTools').hidden=!admin.active;adminBattleVillage=save.village;$('adminBattleVillage').value=adminBattleVillage;renderAdminOpponents();}
  function renderAdminOpponents(){
    const list=$('adminOpponents');list.replaceChildren();if(!admin.active)return;
    for(const foe of adminOpponents(adminBattleVillage)){const button=document.createElement('button');button.className='journey-secondary';button.dataset.adminOpponent=foe.id;button.textContent=foe.name;button.onclick=()=>{if(!admin.active)return;adminVisit(adminBattleVillage,()=>{dialogueItem=null;offerBattle(foe.kind,{...foe.details,name:foe.name});});};list.append(button);}
  }
  root.insertAdjacentHTML('beforeend','<div id="journeyTravel" class="journey-travel-hint" hidden></div>');
  const leftRail=document.createElement('div');leftRail.className='journey-left-rail';
  for(const selector of ['.journey-quest','.journey-character'])leftRail.append(root.querySelector(selector));$('journeyHud').append(leftRail);
  try{campaignCollapsed=localStorage.getItem('anhoa-campaign-collapsed-v1')!=='false';}catch{}
  function renderCampaignToggle(){const expanded=!campaignCollapsed;$('campaignToggle').setAttribute('aria-expanded',String(expanded));$('campaignToggle').setAttribute('aria-label',expanded?'Thu gọn tuyến truyện chính':'Mở rộng tuyến truyện chính');$('campaignContent').hidden=!expanded;$('campaignChevron').textContent=expanded?'⌃':'⌄';}
  $('campaignToggle').onclick=()=>{campaignCollapsed=!campaignCollapsed;renderCampaignToggle();try{localStorage.setItem('anhoa-campaign-collapsed-v1',String(campaignCollapsed));}catch{}};renderCampaignToggle();
  root.insertAdjacentHTML('beforeend',`<section id="progressionScreen" class="journey-modal" hidden><div class="progression-card"><div class="atlas-heading"><div><div class="journey-kicker">CHÍN HỆ · THUỘC TÍNH NHÂN VẬT DÙNG CHUNG</div><h2>Tu luyện & thuộc tính</h2></div><button id="closeProgression" class="journey-close" aria-label="Đóng tu luyện">×</button></div><div id="progressionBody"></div></div></section>`);
  root.insertAdjacentHTML('beforeend','<section id="shopScreen" class="journey-modal" role="dialog" aria-modal="true" aria-label="Thương hội" hidden><div class="shop-card"><div class="atlas-heading shop-heading"><div class="journey-kicker">TRANG BỊ · TIẾP TẾ</div><div class="shop-heading-actions"><button id="shopEquipment" class="journey-secondary" type="button">Trang bị · V</button><div class="shop-balance" aria-label="Số xu hiện có"><span aria-hidden="true">◈</span><strong id="shopGold"></strong></div><button id="closeShop" class="journey-close" aria-label="Đóng cửa hàng">×</button></div></div><div id="shopBody"></div></div></section>');
  root.insertAdjacentHTML('beforeend','<section id="equipmentScreen" class="journey-modal" role="dialog" aria-modal="true" aria-label="Trang bị" hidden><div class="equipment-card"><div class="atlas-heading"><div><div class="journey-kicker">NHÂN VẬT · HÀNH TRANG</div><h2>Trang bị</h2></div><button id="closeEquipment" class="journey-close" aria-label="Đóng trang bị">×</button></div><div id="equipmentBody" class="equipment-layout"></div></div></section><dialog id="shurikenPurchase" class="purchase-dialog" aria-labelledby="purchaseTitle"><h2 id="purchaseTitle"></h2><label for="purchaseQuantity">Số lượng <output id="purchaseCount"></output></label><input id="purchaseQuantity" type="range" min="1" max="50" step="1"><p id="purchaseLimit"></p><strong id="purchaseCost"></strong><div><button id="cancelPurchase" class="journey-secondary">Hủy</button><button id="confirmPurchase" class="journey-primary">Mua</button></div><p id="purchaseFeedback" role="status"></p></dialog>');
  root.insertAdjacentHTML('beforeend','<dialog id="inventoryItemDialog" class="inventory-item-dialog" aria-labelledby="inventoryItemTitle"><header><h2 id="inventoryItemTitle"></h2><button id="closeInventoryItem" class="journey-close" type="button" aria-label="Đóng thông tin vật phẩm" autofocus>×</button></header><div id="inventoryItemBody"></div><footer><button id="inventoryItemUse" class="journey-primary" type="button" hidden>Sử dụng</button><button id="inventoryItemBack" class="journey-secondary" type="button">Đóng</button></footer></dialog>');
  const inventoryPopup=$('inventoryItemDialog');let inventoryReturnFocus=null;
  $('closeInventoryItem').onclick=$('inventoryItemBack').onclick=()=>inventoryPopup.close();
  inventoryPopup.addEventListener('close',()=>{if(!$('equipmentScreen').hidden&&inventoryReturnFocus?.isConnected)inventoryReturnFocus.focus();});
  root.insertAdjacentHTML('beforeend','<dialog id="villageMapDialog" class="village-map-dialog" aria-label="Bản đồ làng"><div id="villageMapViewport" class="village-map-viewport"><div id="villageMapCanvas"><svg id="villageMapPhoto" role="img" aria-label="Ảnh từ trên xuống của làng"></svg></div></div><p id="villageMapHint" class="village-map-hint" role="status"></p><button id="closeVillageMap" class="journey-close" type="button" aria-label="Đóng bản đồ làng" autofocus>×</button></dialog>');
  const villageMapDialog=$('villageMapDialog'),mapControls=createVillageMapControls($('villageMapViewport'),$('villageMapCanvas'));
  $('closeVillageMap').onclick=()=>villageMapDialog.close();
  villageMapDialog.addEventListener('close',()=>{mapControls.reset();if(phase==='village-map')setPhase('explore');});
  const mapLaunch=document.createElement('button');mapLaunch.id='openVillageMap';mapLaunch.type='button';mapLaunch.textContent='BẢN ĐỒ KHU VỰC · N';mapLaunch.title='Mở bản đồ làng (N)';mapLaunch.onclick=openVillageMap;$('localMap').addEventListener('click',openVillageMap);$('localMap').addEventListener('contextmenu',event=>mapTravel(event,$('localMap')));$('villageMapViewport').addEventListener('contextmenu',event=>mapTravel(event,$('villageMapPhoto'),true));root.querySelector('.journey-minimap>div>span').replaceWith(mapLaunch);
  $('closeEquipment').onclick=closeItemScreen;
  const equipmentButton=document.createElement('button');equipmentButton.id='openEquipment';equipmentButton.className='journey-equipment-launch';equipmentButton.innerHTML='Trang bị <kbd>3</kbd>';$('journeyHud').append(equipmentButton);equipmentButton.onclick=openEquipment;
  $('closeShop').onclick=closeItemScreen;$('shopEquipment').onclick=openEquipment;
  const ammoHud=document.createElement('div');ammoHud.id='journeyAmmo';ammoHud.className='journey-ammo';root.querySelector('.journey-character>div:nth-child(2)').append(ammoHud);
  const progressButton=document.createElement('button');progressButton.id='openProgression';progressButton.className='journey-progression-launch';$('journeyHud').append(progressButton);progressButton.onclick=()=>openProgression();$('closeProgression').onclick=closeItemScreen;
  function syncControlHint(){
    canvas.setAttribute('aria-label',world.cameraView==='third-person'?'Chuột phải để chém hoặc di chuyển, giữ chuột trái và kéo để xoay camera.':'Mũi tên lên xuống để tiến lùi, mũi tên trái phải để quay hoặc bước ngang khi bám mục tiêu.');
    const hint=root.querySelector('.journey-controls');
    const action='<span><kbd>Space</kbd> Chém / Thi triển</span>';
    hint.innerHTML=world.cameraView==='third-person'?'<span><kbd>Chuột phải</kbd> Chém / Di chuyển</span><span><kbd>Chuột</kbd> Ngắm</span>'+action+'<span><kbd>Giữ chuột trái</kbd> Xoay góc nhìn</span><span><kbd>B</kbd> Tương tác</span>':'<span><kbd>Chuột phải</kbd> Chém / Di chuyển</span><span><kbd>↑↓</kbd> Tiến / lùi</span><span><kbd>←→</kbd> Quay hướng</span>'+action+'<span><kbd>B</kbd> Tương tác</span>';
  }
  syncControlHint();
  function releaseLook(){const drag=cameraDrag;cameraDrag=null;canvas.classList.remove('camera-dragging');if(drag&&canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id);if(document.pointerLockElement===canvas)document.exitPointerLock?.();}
  function setPhase(next){if(loading&&next!=='transition'){loadingPhase=next;return;}if(next!=='dialog'){sceneHandoff=null;$('journeyDialog').classList.remove('story-shot','story-choice');sceneDialogue.reset();sceneControls.hide();}if(next==='home'){practiceStage=0;if(save.road?.practice)save=stored||newJourney(save.hero.name);updateTitle(save);title.dress(save);}if(next!=='dialog'){world.endDialogue();dialogueItem=null;}releaseLook();phase=next;if(next!=='explore'){$('fieldProgress').hidden=true;$('nearbyAction').hidden=true;}resetMovement();if(['duel','combat'].includes(next))canvas.setAttribute('aria-label','Đấu trường ninja');else syncControlHint();document.body.dataset.journey=next;document.body.classList.toggle('adventure-view',!['duel','combat'].includes(next));$('journeyHome').hidden=next!=='home';$('journeyHud').hidden=!['explore','atlas','dialog','journal','progression','equipment','shop','admin','treatment'].includes(next);$('atlasScreen').hidden=next!=='atlas';$('adminScreen').hidden=next!=='admin';$('journeyDialog').hidden=next!=='dialog';$('journalScreen').hidden=next!=='journal';$('progressionScreen').hidden=next!=='progression';$('shopScreen').hidden=next!=='shop';$('equipmentScreen').hidden=next!=='equipment';if(next!=='village-map'&&villageMapDialog.open)villageMapDialog.close();if(next!=='equipment'&&inventoryPopup.open)inventoryPopup.close();if(next!=='shop'&&$('shurikenPurchase').open)$('shurikenPurchase').close();root.hidden=['duel','combat','loadout'].includes(next);const back=document.querySelector('.adventure-back');if(back){back.hidden=retreatLocked();back.style.display=retreatLocked()?'none':'';}if(next==='explore')focusGame();}
  function toast(message){$('journeyToast').textContent=message;$('journeyToast').hidden=false;toastTimer=4.5;}
  function updateCompanionTreatmentUI(){const label=Math.max(0,Math.ceil(treatmentRemaining-1e-7))+' giây';if($('companionTreatmentTime').textContent!==label)$('companionTreatmentTime').textContent=label;}
  function stopClinicTreatment(){world.stopTreatment();$('companionTreatmentPanel').hidden=true;setPhase('explore');persist();refresh();}
  $('cancelCompanionTreatment').onclick=stopClinicTreatment;
  let mapTransfer=null,mineCooldown=0;
  const transition=document.createElement('div');transition.id='journeyLoading';transition.className='journey-map-transition';transition.hidden=true;transition.tabIndex=-1;
  transition.innerHTML='<div class="journey-loading-card"><span class="journey-loading-spinner" aria-hidden="true"></span><div role="status" aria-live="polite"><strong id="journeyLoadingTitle"></strong><p>Đang chuẩn bị cảnh và nhân vật…</p></div><button class="journey-primary" hidden>Tải lại trò chơi</button></div>';
  document.body.append(transition);
  transition.querySelector('button').onclick=()=>location.reload();
  // Let the browser paint the overlay before synchronous scene construction starts.
  const paintLoading=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  async function runLoading(title,task){
    if(loading)return false;
    loading=true;loadingPhase='explore';setPhase('transition');
    root.inert=true;canvas.inert=true;root.setAttribute('aria-busy','true');
    $('journeyLoadingTitle').textContent=title;transition.hidden=false;transition.focus();
    const started=performance.now();
    try{
      await paintLoading();
      const result=await task();
      const [charactersReady]=await Promise.all([world.charactersReady(),gameAudio.preloadMusic(save.village)]);
      if(!charactersReady)throw new Error('Character model loading failed');
      // Render the destination behind the overlay, including its first GPU upload.
      await paintLoading();
      const remaining=180-(performance.now()-started);if(remaining>0)await new Promise(resolve=>setTimeout(resolve,remaining));
      loading=false;root.inert=false;canvas.inert=false;root.removeAttribute('aria-busy');
      setPhase(loadingPhase);transition.hidden=true;
      if(openingPending){openingPending=false;opening.start(heroSpeaker(save));}
      if(phase!=='explore'&&phase!=='boarding'&&phase!=='opening')root.querySelector('section:not([hidden]) button:not([hidden]):not(:disabled)')?.focus();
      return result;
    }catch(error){
      console.error('Journey loading failed',error);
      $('journeyLoadingTitle').textContent='Không thể tải khu vực. Hãy tải lại trò chơi.';
      transition.querySelector('p').hidden=true;transition.querySelector('.journey-loading-spinner').hidden=true;
      const retry=transition.querySelector('button');retry.hidden=false;retry.focus();
      root.removeAttribute('aria-busy');return false;
    }
  }
  // Block shortcuts as well as pointer input while the destination is incomplete.
  for(const type of ['keydown','keyup','pointerdown','pointerup','click','wheel'])window.addEventListener(type,event=>{
    if(phase==='boarding'){event.preventDefault();event.stopImmediatePropagation();return;}
    if(loading&&(!transition.contains(event.target)||type==='keydown'||type==='keyup')){if(event.target===transition.querySelector('button')&&!event.target.hidden&&['Enter',' '].includes(event.key)){event.preventDefault();event.stopImmediatePropagation();if(type==='keydown'&&!event.repeat)event.target.click();return;}event.preventDefault();event.stopImmediatePropagation();}
  },{capture:true,passive:false});
  function transferMap(item){
    if(phase!=='explore'||loading)return;
    const entering=item.kind==='interior-enter',title=entering?INTERIORS[item.id]?.title:village(save.village).name;if(!title)return;
    const standing=world.safeSave();mapTransfer={entering,id:item.id};
    return runLoading('Đang tới '+title+'…',()=>{
      const ok=entering?enterInterior(save,item.id,standing):leaveInterior(save);
      if(ok){enter();toast(world.interior?'Đã vào '+world.interior.title+' · Nhấn B tại lối ra để trở về':'Đã trở lại '+village(save.village).name);}
      else setPhase('explore');
      mapTransfer=null;return ok;
    });
  }
  function findJourneyItem(kind,id){if(kind==='boss'&&guardianOrdered(save))kind='npc';const direct=world.interactives.find(i=>i.kind===kind&&(!id||i.id===id));if(direct)return direct;if(world.interior)return world.interactives.find(i=>i.kind==='interior-exit');if(save.village==='wood'){const room=kind==='arena-host'||kind==='tournament-board'?'wood-tournament':kind==='npc'||id==='wood-chief'||kind==='village-event'&&currentVillageEvent(save)?.interior==='wood-arena'?'wood-arena':null;if(room)return world.interactives.find(i=>i.kind==='interior-enter'&&i.id===room);}if(kind==='village-event'&&currentVillageEvent(save)?.interior)return world.interactives.find(i=>i.kind==='interior-enter'&&i.id===currentVillageEvent(save).interior);if(kind==='npc'||id===save.village+'-chief')return world.interactives.find(i=>i.kind==='interior-enter'&&i.id===save.village+'-council-hall');const zone=REGIONS[save.village].zones.find(z=>z.id===id),person=REGIONS[save.village].npcs.find(p=>p.id===id),room=interiorForZone(save.village,zone?.id||person?.landmark);return room?world.interactives.find(i=>i.kind==='interior-enter'&&i.id===room):null;}
  function arenaDialog(){
    dialogueItem=null;const match=pendingTournamentMatch(save.arena);
    if(match){const opponent=match.a==='nameless'?match.b:match.a;offerBattle('arena',{...encounterProfile(save,'arena',opponent),village:opponent,element:opponent,name:'Đại diện '+tournamentName(opponent,save),tournamentRun:save.arena.run,tournamentMatch:match.id});return;}
    const ended=save.arena.status!=='idle';dialog('TRỌNG TÀI · GIẢI ĐẤU TRƯỜNG HỌC',ended?'Đăng ký lượt thi đấu mới':'Đăng ký thi đấu','Tám đại diện từ Vô Danh, Hỏa, Thủy, Lôi, Phong, Thổ, Mộc và Băng bốc thăm chia cặp. Hai người 2–0 vào bán kết; bốn người 1–1 tranh hai vé còn lại. Thắng bán kết sẽ vào chung kết. Mỗi trận bắt đầu đầy máu, cấm dùng bình thuốc.',[[ended?'Đăng ký lại · Bốc thăm từ đầu':'Đăng ký và bốc thăm',()=>{if(registerTournament(save)){refreshStory();arenaDialog();}}],['Xem bảng thi đấu',()=>tournamentBoard.open(save),true],['Để lúc khác',closeDialog,true]]);
  }
  function persist({checkpointPoint=null}={}){
    if(save.road){if(phase==='road')road.persist();return true;}
    const safe=world.safeSave();save.position=safe.position;save.surface=safe.surface;save.elevation=safe.elevation;save.worldRevision=3;
    if(admin.active){$('journeySaved').textContent='Admin · Không lưu tiến trình';saveTimer=0;return false;}
    const output=checkpointPoint?{...save}:save;if(checkpointPoint)captureCheckpoint(output,checkpointPoint);
    try{localStorage.setItem(SAVE_KEY,JSON.stringify(output));if(checkpointPoint){save.checkpoint=output.checkpoint;save.checkpointSave=output.checkpointSave;}stored=save;$('journeySaved').textContent='Đã lưu';storageFailed=false;}
    catch{storageFailed=true;$('journeySaved').textContent='Chưa lưu được';}
    saveTimer=0;return !storageFailed;
  }
  function enter(persistSave=true,{reuseWorld=false,preserveHero=true,keepControls=false}={}){if(admin.active&&adminObjectiveVillage!==save.village)save.story.trackedQuest=null;adminObjectiveVillage=admin.active?save.village:null;recordCampaignVisit(save);path=[];journeyLegs=[];automaticJourney=false;action=null;waypoint=null;waypointSource='campaign';waypointVia=null;momentum.x=momentum.z=0;if(!keepControls||phase!=='explore')setPhase('explore');onLoadJourney(save.learnedSpells,save.fieldLoadout);if(!reuseWorld||!world.resume(save.village,save,{preserveHero}))world.load(save.village,save,{preserveHero:keepControls&&preserveHero});refresh();if(persistSave)persist();}
  function refreshStory({rebuildWorld=false}={}){path=[];journeyLegs=[];automaticJourney=false;action=null;setPhase('explore');onLoadJourney(save.learnedSpells,save.fieldLoadout);if(rebuildWorld)world.load(save.village,save,{preserveHero:true});else world.syncSidequests(save);world.syncVillageEvents(save);refresh();persist();}
  function refresh(){syncControlHint();const v=village(save.village);document.body.style.setProperty('--biome',v.color);$('villageName').textContent=world.interior?.title||v.name;$('villageGlyph').textContent=v.glyph;$('checkpointText').textContent='Hồi sinh · '+village(save.checkpoint).name;$('journeyHeroName').textContent=save.hero.name;$('journeyHeroLevel').textContent=`Bậc ${1+Math.floor(save.xp/150)} · ${save.xp} kinh nghiệm`;$('journeyGold').textContent=(admin.active?'∞':save.gold)+' xu';
    world.hero.setEquipment(equipmentState(save));refreshAmmunition();
    const objective=campaignObjective(save,{localOnly:admin.active});$('campaignTitle').textContent=objective.title;$('campaignSummary').textContent=objective.title;$('campaignDescription').textContent=objective.description;
    $('campaignChapter').textContent=campaignChapter(save)+(objective.storyStep?' · '+objective.storyStep+'/'+objective.storyTotal:'');$('campaignTrack').textContent=objective.targetKind==='complete'?'Xem hành trình đã đi qua ↗':'Đánh dấu mục tiêu ↗';
    const roles={'bridge-quest':FIELD_ROUTE.ui.sideQuest,'spirit-ore':'KHAI THÁC','interior-enter':'CỬA VÀO','interior-exit':'LỐI RA',military:'KHU QUÂN SỰ',school:'TRƯỜNG HỌC',clinic:'TRẠM Y TẾ','arena-host':'VÕ ĐƯỜNG','village-event':'SỰ KIỆN CHÍNH',companion:'BẠN ĐỒNG HÀNH','story-witness':'NGƯỜI CẦN GIÚP','intro-guardian':'HỘ VỆ BỊ PHÁ HỎNG','village-guard':'CẢNH VỆ','sidequest-target':'VIỆC CƯ DÂN',roamer:'TRĂNG KHUYẾT',home:'QUÊ NHÀ',shop:'THƯƠNG HỘI',dock:'BẾN THUYỀN',gate:'CỔNG LÀNG',save:'ĐIỂM HỒI SINH',quest:'NHIỆM VỤ',npc:'TRƯỞNG LÀNG',mentor:'CAO NHÂN · TRUYỀN THỤ',lore:'CƯ DÂN',healer:'Y SƯ',boss:'THỦ LĨNH KHU VỰC',landmark:'ĐỊA DANH',treaty:'HỘI NGHỊ BA LÀNG',envoy:'SỨ GIẢ HÒA BÌNH',traversal:'BẾN BÈ / ĐƯỜNG LEO','expedition-giver':'NHIỆM VỤ LEO NÚI','expedition-goal':'VẬT PHẨM NHIỆM VỤ'};
    $('worldLabels').innerHTML=world.interactives.filter(i=>!i.depleted&&i.id!=='fire-dan'&&(i.kind!=='boss'||admin.active||!save.bosses[v.id])).map(i=>`<button class="world-label ${i.kind}" data-world="${world.interactives.indexOf(i)}"><small>${i.monsterType?'QUÁI ĐƯỜNG':i.guardRole==='guardian'?'HỘ VỆ LINH THÚ':roles[i.bridgeQuest?'bridge-quest':i.kind]||'KHÁM PHÁ'}</small><span>${i.kind==='dock'?'⚓':i.kind==='gate'?'↗':i.kind==='save'?'◇':i.kind==='quest'||i.kind==='boss'?'⚔':i.kind==='mentor'?'✧':i.kind==='landmark'?'⌖':i.kind==='clinic'?'+':'!'} ${esc(FACILITY_ACTIONS[i.kind]||i.label)}</span></button>`).join('');
    const stats=combatStats(save.progression);$('journeyHeroLevel').textContent=`${Math.ceil(stats.maxHp*(save.healthFraction??1))} / ${stats.maxHp} máu · ${stats.maxChakra.toFixed(0)} mana`;
    $('journeyCompanionHealth').hidden=!companionPresent(save);$('journeyCompanionHealth').textContent=companionUnconscious(save)?'Hạ Ly · Bất tỉnh · Đang bế · Tốc độ −30%':'Hạ Ly · '+Math.ceil(save.story.companion.hp)+' / '+save.story.companion.maxHp+' máu';
    progressButton.innerHTML=`Tu luyện <kbd>2</kbd><span>${remainingPoints(save.progression)} điểm chung</span>`;
    root.querySelectorAll('[data-world]').forEach(b=>b.onclick=()=>{const item=world.interactives[Number(b.dataset.world)];if(item.kind==='tournament-board')tournamentBoard.open(save);else moveToItem(item);});updateDiscoveries();updateMinimap(true);if(waypointSource==='campaign'||waypointSource==='sidequest')refreshObjectiveMarker();
  }
  function retreatLocked(){return !admin.active&&!!(encounter?.pursuit||encounter?.storyFight||requiresGuardBattle(save,encounter));}
  let rewardTimer=0;
  function recordDefeat(victim,position,battle=encounter){
    if(battle?.road)return;
    if(!battle)return;
    const result=rewardDefeat(save,battle,victim);if(!result)return;
    if(result.item&&battle.field)world.showLoot(result.item,[position[0],world.combatFloor(position[0],position[2],position[1]),position[2]]);
    const label=$('fieldRewards');
    if(!rewardTimer)label.replaceChildren();
    const line=document.createElement('div');line.textContent='+'+result.gold+' xu · +'+result.xp+' XP'+(result.item?' · '+result.item.name:'');label.append(line);
    if(label.children.length>4)label.firstElementChild.remove();
    label.hidden=false;rewardTimer=5;persist();
  }
  function tickRewards(dt){if(rewardTimer>0&&(rewardTimer=Math.max(0,rewardTimer-dt))===0)$('fieldRewards').hidden=true;}
  function awardCombatExperience(amount,victimId='primary'){if(encounter?.road)return;const element=combatExperienceElement(encounter,victimId);return element?awardExperience(element,amount):null;}
  function awardExperience(element,amount){const reward=gainExperience(save.progression,element,amount);if(reward&&reward.level>reward.before){refresh();toast(`Hệ ${elementName(element)} đạt cấp ${reward.level} · +${reward.points} điểm thuộc tính chung`);}return reward;}
  const elementName=id=>globalThis.SealGameCore.elements.find(e=>e.id===id)?.name||id;
  function refreshAmmunition(){const s=equipmentState(save);$('journeyAmmo').textContent=s.shuriken.name+' · '+s.available+' chọn · '+s.count+' · Túi '+s.bag.capacity;}
  // Keep the road scene and its paused stage intact while sharing the village panels.
  const bagTabs=document.createElement('nav');
  bagTabs.className='bag-tabs';
  bagTabs.setAttribute('aria-label','Hành trang');
  for(const [name,label,open] of [['equipment','Trang bị',openEquipment],['progression','Tu luyện',openProgression],['shop','Thương hội',openShop]]){
    const button=document.createElement('button');
    button.type='button';button.dataset.bagTab=name;button.textContent=label;
    button.onclick=()=>{if(root.dataset.roadPanel!==name)open();};
    bagTabs.append(button);
  }
  function switchRoadScreen(name){
    for(const id of ['shop','equipment','progression'])$(id+'Screen').hidden=name!==id;
    if(!name){delete root.dataset.roadPanel;bagTabs.remove();return;}
    root.dataset.roadPanel=name;
    const heading=$(name+'Screen').querySelector('.atlas-heading');
    if(name!=='shop'){
      heading.prepend(bagTabs);
      for(const button of bagTabs.children)button.setAttribute('aria-pressed',String(button.dataset.bagTab===name));
    }
    heading.querySelector('.journey-close').focus({preventScroll:true});
  }
  function handleRoadPanel(tab){
    if(!tab){switchRoadScreen('');return;}
    bagTabs.querySelector('[data-bag-tab="shop"]').hidden=tab!=='shop';
    if(tab==='shop')openShop();else openEquipment();
  }
  function closeItemScreen(){
    if(phase==='road')road.closePanel();else closeDialog();
  }
  function saveItems(purchase=false){
    if(phase==='road')return road.updateInventory(purchase);
    persist();refresh();return [];
  }
  function openShop(){
    if(phase==='road')switchRoadScreen('shop');
    else {
      if(!['explore','shop'].includes(phase))return;
      path=[];action=null;world.destination.visible=false;setPhase('shop');
    }
    $('shopEquipment').textContent=phase==='road'?'Trang bị':'Trang bị · V';
    renderShop();
  }
  function renderShop(){
    $('shopGold').textContent=(save.gold===Infinity?'∞':save.gold)+' xu';$('shopBody').innerHTML=shopContent(save,shopTab);$('shopBody').scrollTop=0;fillGearIcons($('shopBody'));
    root.querySelectorAll('[data-shop-tab]').forEach(b=>b.onclick=()=>{shopTab=b.dataset.shopTab;renderShop();});
    root.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{if(shurikenById(b.dataset.buy)){openShurikenPurchase(b.dataset.buy);return;}const result=buyEquipment(save,b.dataset.buy);if(result.ok){const learned=saveItems(true);renderShop();$('shopFeedback').textContent=learned.length?tr('known')+' · '+learned.join(' · '):'Đã mua · '+result.item.name;}else $('shopFeedback').textContent=result.reason;});
    const charge=$('shopBody').querySelector('[data-charge-flask]');
    if(charge)charge.onclick=()=>{
      const f=flaskState(save);
      if(!f.owned||save.gold<25||f.charges>=f.maxCharges)return;
      save.gold-=25;save.flask.charges++;saveItems();renderShop();
      $('shopFeedback').textContent=tr('charge');
    };
    const upgrade=$('shopBody').querySelector('[data-upgrade-flask]');if(upgrade)upgrade.onclick=()=>{const r=upgradeFlask(save);if(r.ok){saveItems();renderShop();$('shopFeedback').textContent='Đã nâng cấp bình thuốc';}else $('shopFeedback').textContent=r.reason;};
    const supply=$('emergencySupply');if(supply)supply.onclick=()=>{if(emergencySupply(save)){saveItems();renderShop();$('shopFeedback').textContent='Đã nhận 10 phi tiêu sắt. Nhớ dùng Thủy Bộc Phá Không để tiết kiệm đạn.';}};
  }
  function openShurikenPurchase(id){
    const item=shurikenById(id),max=maxShurikenPurchase(save,id);if(!item||max<1)return;
    const popup=$('shurikenPurchase'),slider=$('purchaseQuantity');$('purchaseTitle').textContent=item.name;slider.max=max;slider.value=Math.min(10,max);$('purchaseFeedback').textContent='';
    const update=()=>{$('purchaseCount').textContent=slider.value+' / '+max;$('purchaseCost').textContent=shurikenPrice(item,Number(slider.value))+' xu';};
    $('purchaseLimit').textContent='Tối đa '+max+' chiếc theo số xu và chỗ trống trong túi (mỗi lần tối đa 50).';slider.oninput=update;update();
    $('cancelPurchase').onclick=()=>popup.close();$('confirmPurchase').onclick=()=>{const result=buyEquipment(save,id,Number(slider.value));if(!result.ok){$('purchaseFeedback').textContent=result.reason;return;}popup.close();saveItems();renderShop();$('shopFeedback').textContent='Đã mua '+result.quantity+' · '+item.name+' · '+result.price+' xu';};popup.showModal();
  }
  function openInventoryItem(kind,id,origin){
    const detail=inventoryItemDetails(save,kind,id);if(!detail)return;
    inventoryReturnFocus=origin;$('inventoryItemTitle').textContent=detail.title;$('inventoryItemBody').innerHTML=detail.html;fillGearIcons($('inventoryItemBody'));
    const use=$('inventoryItemUse');use.hidden=!detail.action;use.disabled=detail.equipped;use.textContent=detail.equipped?'Đang sử dụng':detail.action==='progression'?'Mở tu luyện':'Sử dụng';
    use.onclick=()=>{if(detail.action==='progression'){inventoryPopup.close();openProgression();return;}if(equipItem(save,kind,id)){inventoryPopup.close();saveItems();openEquipment();$('equipmentBody').querySelector('[data-slot="'+kind+'"]')?.focus();}};
    inventoryPopup.showModal();
  }
  function openEquipment(){
    if(phase==='road')switchRoadScreen('equipment');
    else {
      if(!['explore','equipment','progression','shop'].includes(phase))return;
      path=[];action=null;world.destination.visible=false;setPhase('equipment');
    }
    $('equipmentBody').innerHTML=equipmentPanel(save)+inventoryPanel(save);heroPreview.show($('heroPreview'),equipmentState(save));fillGearIcons($('equipmentBody'));
    $('equipmentBody').querySelectorAll('[data-wear]').forEach(tile=>tile.onclick=()=>openInventoryItem(tile.dataset.kind,tile.dataset.wear,tile));
    $('equipmentBody').querySelectorAll('[data-loot]').forEach(tile=>tile.onclick=()=>openInventoryItem('quest',tile.dataset.loot,tile));
    $('equipmentBody').querySelectorAll('[data-inventory-book]').forEach(tile=>tile.onclick=()=>openInventoryItem('book',tile.dataset.inventoryBook,tile));
    $('equipmentBody').querySelectorAll('[data-treaty]').forEach(tile=>tile.onclick=()=>{const treaty=save.story.treaties.find(t=>t.id===tile.dataset.treaty);if(treaty){resetMovement();setPhase('peace-ceremony');peaceCeremony.view(treaty,village(treaty.village),()=>{setPhase('equipment');openEquipment();$('equipmentBody').querySelector('[data-treaty="'+treaty.id+'"]').focus();});}});
    if(phase==='road'){
      $('findVillageShop').hidden=true;
      $('equipmentBody').querySelector('.equipment-wallet span').textContent=save.xp+' XP';
    }
    else $('findVillageShop').onclick=()=>{closeDialog();moveToItem(world.interactives.find(i=>i.kind==='shop'));};
  }
  function trainingSystem(element,p,open){
    const level=systemLevel(p,element),xp=p.xp[element]||0,prev=LEVEL_XP[Math.max(0,level-1)],next=LEVEL_XP[level],arts=Object.keys(SKILL_LEVELS[element]).sort((a,b)=>requiredLevel(a)-requiredLevel(b));
    const available=arts.filter(id=>p.books.includes(id)&&canLearn(p,id)&&!save.learnedSpells.includes(id)).length;
    return `<details class="system-card" data-system="${element}" ${open?'open':''}><summary><span><b>${elementName(element)}</b> - Cấp ${level}/10 - Có thể học <strong>${available}</strong> chiêu.</span></summary><div class="system-content"><small>${level===0?'Hạ đối thủ cùng hệ để khai mở':level===10?'Đã đạt cấp tối đa':`${Math.floor(xp-prev)} / ${next-prev} kinh nghiệm tới cấp ${level+1}`}</small><div class="system-xp"><i style="width:${level===10?100:level?Math.min(100,(xp-prev)/(next-prev)*100):0}%"></i></div>${arts.map(id=>{const known=save.learnedSpells.includes(id),book=p.books.includes(id),eligible=canLearn(p,id);return `<div class="system-art"><span><b>${esc(spellName(id))}</b><small>Cần cấp ${requiredLevel(id)} · ${known?'Đã học':book?'Có sách':eligible?'Tìm sách ở thương hội hoặc trên đường':'Chưa đủ cấp'}</small></span>${known?'<em>✓</em>':book?`<button data-book="${id}" ${eligible?'':'disabled'}>Học từ sách</button>`:'<em>○</em>'}</div>`;}).join('')}</div></details>`;
  }
  function openProgression(){
    if(phase==='road')switchRoadScreen('progression');
    else {
      if(!['explore','progression','equipment'].includes(phase))return;
      path=[];action=null;world.destination.visible=false;setPhase('progression');
    }
    const p=save.progression,stats=combatStats(p),openSystems=new Set([...$('progressionBody').querySelectorAll('[data-system][open]')].map(el=>el.dataset.system));
    $('progressionBody').innerHTML=`<div class="attribute-heading">ĐIỂM THUỘC TÍNH CHUNG <strong id="attributePoints">${remainingPoints(p)}</strong></div><div class="attribute-grid">${[['health','Sinh lực',`${stats.maxHp} máu`,`+${ATTRIBUTE_GAINS.health} máu / điểm`],['strength','Sức mạnh',`+${p.attributes.strength*ATTRIBUTE_GAINS.strength}% sát thương`,`+${ATTRIBUTE_GAINS.strength}% sát thương gốc / điểm`],['mana','Mana',`${stats.maxChakra.toFixed(0)} mana · ${stats.chakraRegen.toFixed(1)} mana/giây`,`+${ATTRIBUTE_GAINS.mana} mana và +${ATTRIBUTE_GAINS.manaRegen} mana/giây / điểm`]].map(([id,name,value,desc])=>`<div class="attribute-card"><small>${name} · ${p.attributes[id]} lần nâng</small><strong>${value}</strong><p>${desc}</p><button data-upgrade="${id}" ${remainingPoints(p)?'':'disabled'}>Nâng cấp +</button></div>`).join('')}</div><p class="progression-formula">Máu = 300 + ${ATTRIBUTE_GAINS.health} × số lần nâng · Sát thương = gốc × (1 + ${ATTRIBUTE_GAINS.strength} × số lần nâng sức mạnh/100) · Mana = 100 + ${ATTRIBUTE_GAINS.mana} × số lần nâng mana; hồi mana = 5 + ${ATTRIBUTE_GAINS.manaRegen} × số lần nâng mana mỗi giây. Mỗi hệ tối đa cấp 10; mọi chiêu chỉ yêu cầu cấp 1–5.</p><div class="system-grid">${SYSTEMS.map(element=>trainingSystem(element,p,openSystems.has(element))).join('')}</div>`;
    $('progressionBody').innerHTML='<div class="training-stats">'+$('progressionBody').innerHTML+'</div>';
    root.querySelectorAll('[data-upgrade]').forEach(b=>b.onclick=()=>{if(spendPoint(p,b.dataset.upgrade)){saveItems();openProgression();}});
    root.querySelectorAll('[data-book]').forEach(b=>b.onclick=()=>{if(learnFromBook(save,b.dataset.book)){onLearn(b.dataset.book);saveItems();openProgression();toast('Đã học từ sách · '+spellName(b.dataset.book));}});
  }
  const discovered=z=>save.discoveries.includes(`${save.village}:${z.id}`);
  const spellName=id=>globalThis.SealGameCore.spells.find(s=>s.id===id)?.name||id;
  function updateDiscoveries(){const r=REGIONS[save.village];
    $('discoveryCount').textContent=`${r.zones.filter(discovered).length} / ${r.zones.length}`;
  }
  function mapOverlay(photo){
    const p=world.hero.root.position,r=photo.size*.012;
    const threats=visibleMapEnemies().map(e=>`<circle data-map-enemy="${esc(e.id)}" cx="${e.x}" cy="${e.z}" r="${r*.48}" fill="${e.monsterType?'#efa36c':'#e9707e'}" stroke="#252f32" stroke-width="${r*.22}"/>`).join('');
    const route=path.length?`<polyline points="${[[p.x,p.z],...path].map(point=>point.join(',')).join(' ')}" fill="none" stroke="#ffe3a6" stroke-width="${r*.25}" stroke-dasharray="${r} ${r*.64}"/>`:'';
    return `${world.interior?'':`<path d="${world.vision.mapPath}" fill="#e8ffce" opacity=".18"/>`}${route}${threats}<circle class="village-map-hero" cx="${p.x}" cy="${p.z}" r="${r}" fill="#f9e5b8" stroke="#263c40" stroke-width="${r*.34}"/>`;
  }
  function placeMapPhoto(svg,photo){
    svg.setAttribute('viewBox',`${photo.x} ${photo.z} ${photo.size} ${photo.size}`);
    svg.innerHTML=`<image class="village-map-photo" x="${photo.x}" y="${photo.z}" width="${photo.size}" height="${photo.size}" href="${photo.url}"/><g class="village-map-overlay"></g>`;
  }
  function openVillageMap(){
    if(phase!=='explore'||fieldBattle||loading||world.riding||world.spellArena)return;
    resetMovement();path=[];journeyLegs=[];automaticJourney=false;action=null;world.destination.visible=false;
    const photo=world.villageMapPhoto(renderer),svg=$('villageMapPhoto');
    placeMapPhoto(svg,photo);svg.lastElementChild.innerHTML=mapOverlay(photo);
    $('villageMapHint').textContent='Chuột phải để di chuyển';
    villageMapDialog.setAttribute('aria-label',world.interior?.title||village(save.village).name);
    setPhase('village-map');villageMapDialog.showModal();mapControls.reset();
  }
  function visibleMapEnemies(){
    return world.interactives.filter(i=>['roamer','village-guard'].includes(i.kind)&&i.revealed&&world.vision.visible(i.x,i.z,i.y));
  }
  let minimapPhoto=null;
  function updateMinimap(){
    const photo=world.villageMapPhoto(renderer);
    if(time<minimapAt&&minimapPhoto===photo)return;
    minimapAt=time+.12;
    const svg=$('localMap');
    if(minimapPhoto!==photo){placeMapPhoto(svg,photo);minimapPhoto=photo;}
    svg.lastElementChild.innerHTML=mapOverlay(photo);
  }
  function mapTravel(event,svg,modal=false){
    event.preventDefault();
    if(event.button!==2||phase!==(modal?'village-map':'explore')||world.riding||loading||document.body.classList.contains('paused'))return;
    const matrix=svg.getScreenCTM();
    if(!matrix)return;
    const local=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse()),box=svg.viewBox.baseVal;
    if(local.x<box.x||local.x>box.x+box.width||local.y<box.y||local.y>box.y+box.height)return;
    const point=[local.x,local.y];
    if(fieldBattle){moveOnGround(point);return;}
    const legs=routeTo(point);
    if(!legs){if(modal)$('villageMapHint').textContent='Điểm này bị địa hình chắn.';else toast('Điểm này bị địa hình chắn.');return;}
    if(modal){villageMapDialog.close();setPhase('explore');}
    startJourneyPath(point,null,legs);
  }
  function openJournal(){if(phase!=='explore'||fieldBattle)return;path=[];action=null;world.destination.visible=false;setPhase('journal');const v=village(save.village),r=REGIONS[v.id];
    const journalOpen=new Map([...$('journalBody').querySelectorAll('[data-journal-group]')].map(el=>[el.dataset.journalGroup,el.open]));
    $('journalTitle').textContent='Nhật ký';
    $('journalBody').innerHTML=`<div class="journal-zones">${r.zones.map(z=>`<button data-zone="${z.id}" class="journal-zone ${discovered(z)?'found':''}"><small>${discovered(z)?'◇ ĐÃ KHÁM PHÁ':'⌖ ĐỊA DANH CHƯA ĐẾN'}</small><strong>${esc(z.name)}</strong><p>${esc(z.description)}</p><span>Theo đường tới đây ↗</span></button>`).join('')}</div>`;
    const chapter=campaignObjective(save,{localOnly:admin.active}),progress=document.createElement('div');progress.className='journal-campaign';progress.innerHTML=`<small>BIÊN NIÊN SỬ · ${esc(chapter.title)}</small><p>${esc(chapter.description)}</p><div class="campaign-milestones">${PLOT.chapters.map((name,i)=>{const done=i===0?WAR_VILLAGES.every(id=>plotVillageComplete(save,id)):i===1?['wind','earth','wood'].every(id=>plotVillageComplete(save,id)):i===2?['ice','light'].every(id=>plotVillageComplete(save,id)):i===3?plotVillageComplete(save,'dark'):villageEventComplete(save,'nameless');return `<span class="${done?'done':''}">${done?'\u2713':'\u25cb'} ${esc(name)}</span>`;}).join('')}</div><button id="journalCampaign" class="journey-secondary">Theo tuyến truyện chính ↗</button></div>`;$('journalBody').prepend(progress);
    const follow=i=>{closeDialog();moveToItem(i);};$('journalCampaign').onclick=()=>{closeDialog();followCampaign();};root.querySelectorAll('[data-zone]').forEach(b=>b.onclick=()=>follow(findJourneyItem('landmark',b.dataset.zone)));
    const journal=$('journalBody'),zones=journal.querySelector('[data-zone]').parentElement;
    const group=(key,label,count,nodes,defaultOpen=false)=>{
      const details=document.createElement('details');details.className='journal-group';details.dataset.journalGroup=key;details.open=journalOpen.get(key)??defaultOpen;
      const summary=document.createElement('summary');summary.innerHTML='<span>'+esc(label)+'</span><strong>'+esc(count)+'</strong>';details.append(summary);
      const content=document.createElement('div');content.className='journal-group-content';content.append(...nodes);details.append(content);return details;
    };
    const eventCards=Object.entries(VILLAGE_EVENTS).map(([id,event])=>{const card=document.createElement('article');card.className='journal-story';const step=villageEventStep(save,id);card.innerHTML='<small>'+esc(village(id).name)+' · '+(step===event.stages.length?'ĐÃ HOÀN THÀNH':step+'/'+event.stages.length)+'</small><h3>'+esc(event.title)+'</h3><ol>'+event.stages.map((s,i)=>'<li class="'+(i<step?'done':i===step?'current':'')+'">'+(i<step?'✓ ':'')+esc(s.title)+'</li>').join('')+'</ol>';if(id===save.village&&step<event.stages.length){const button=document.createElement('button');button.className='journey-secondary';button.textContent='Theo dấu câu chuyện trong làng ↗';button.onclick=()=>{closeDialog();moveToItem(findJourneyItem('village-event'));};card.append(button);}return group('event-'+id,village(id).name+' · '+event.title,step+'/'+event.stages.length,[card],id===save.village);});
    const villageChapters=group('village-events','Chuyện của các làng',Object.keys(VILLAGE_EVENTS).filter(id=>villageEventComplete(save,id)).length+'/'+Object.keys(VILLAGE_EVENTS).length,eventCards);
    journal.replaceChildren(group('campaign','Tuyến truyện chính',chapter.title,[progress,villageChapters],true),group('zones','Địa danh',r.zones.filter(discovered).length+'/'+r.zones.length+' đã khám phá',[zones]));

  }
  let boardingTarget=null;
  function departVillage(item){
    if(phase!=='explore'||loading||boardingTarget||!world.gates.includes(item))return false;
    if(item.kind==='dock'){
      persist();if(!world.beginBoarding(item))return false;
      boardingTarget=item.id;path=[];journeyLegs=[];action=null;automaticJourney=false;world.clearEnemy();
      setPhase('boarding');$('journeyTravel').hidden=false;$('journeyTravel').textContent='Đang lên thuyền · '+village(item.id).name;return true;
    }
    return arriveVillage(item.id);
  }
  function arriveVillage(target){
    $('journeyTravel').hidden=true;
    return runLoading('Đang tới '+village(target).name+'…',()=>{
      const old=save.village,from=village(old),next=village(target),byBoat=travelKind(old,target)==='dock';
      const gate=planVillageExits(next,village).find(g=>g.id===old);
      if(!gate)throw new Error('Missing village return exit: '+old+' → '+target);
      save.village=target;save.interior=null;save.surface=null;save.elevation=null;save.position=byBoat?[gate.x,gate.z]:gateArrival(gate);
      if(!save.visited.includes(target))save.visited.push(target);
      world.clearEnemy();enter();cooldown=35;distance=0;
      if(byBoat){if(!world.beginHarborArrival(old))throw new Error('Destination harbor is missing');setPhase('boarding');$('journeyTravel').hidden=false;$('journeyTravel').textContent='Thuyền đang vào bến · '+next.name;}
      else toast(`Đã rời ${from.name} · ${next.title}`);return true;
    });
  }
  function gateToward(targetVillage){if(targetVillage===save.village)return null;const queue=[[save.village]],seen=new Set([save.village]);while(queue.length){const route=queue.shift(),last=route.at(-1);if(last===targetVillage)return world.gates.find(g=>g.id===route[1])||null;for(const id of village(last).links)if(!seen.has(id)&&travelAccess(id,{...save,village:last}).allowed){seen.add(id);queue.push([...route,id]);}}return null;}
  function campaignMarker(){
    const objective=campaignObjective(save,{localOnly:admin.active});
    if(world.interior)return (objective.targetVillage===save.village&&world.interactives.find(i=>i.kind===objective.targetKind&&(!objective.targetId||i.id===objective.targetId)))||world.interactives.find(i=>i.kind==='interior-exit')||null;if(objective.targetKind==='complete')return null;
    if(objective.targetVillage!==save.village)return gateToward(objective.targetVillage);
    if(objective.targetKind==='mentor'&&save.lessons[save.village]&&!mentorReady(save,save.village)&&!save.mentors[save.village]){const zone=REGIONS[save.village].mentor.zoneIds.find(id=>!save.discoveries.includes(`${save.village}:${id}`));return world.interactives.find(i=>i.kind==='landmark'&&i.id===zone)||null;}
    return findJourneyItem(objective.targetKind,objective.targetId)||null;
  }
  function setObjectiveMarker(item,source='campaign'){
    waypoint=item||null;waypointSource=source;waypointVia=null;if(!item){world.destination.visible=false;return;}
    // A marker is visual guidance, so it must never launch grid pathfinding.
    const ride=markerTraversal(world.hero.root.position,item,{id:save.village,surface:world.surface,routes:world.routes});if(ride)waypointVia=world.interactives.find(i=>i.kind==='traversal'&&i.routeId===ride.id&&i.side===ride.side)||null;
    const target=waypointVia||item;world.destination.position.set(target.x,(target.y??world.heightAt(target.x,target.z))+.12,target.z);
    const targetIsHaLy=item.id==='ha-ly-wounded'||(item.kind==='village-event'&&item.eventVillage==='fire'&&item.step!==0);world.destination.visible=!targetIsHaLy;
  }
  function refreshObjectiveMarker(){
    save.story.trackedQuest=null;
    setObjectiveMarker(campaignMarker(),'campaign');
  }
  function followCampaign(){if(phase!=='explore')return;const objective=campaignObjective(save,{localOnly:admin.active});save.story.trackedQuest=null;persist();if(waypointSource==='bridge-quest')refreshObjectiveMarker();if(world.interior&&!world.interactives.some(i=>i.kind===objective.targetKind)){moveToItem(findJourneyItem('interior-exit'),false,'campaign');toast('Ra ngoài để tiếp tục tuyến truyện chính');return;}if(objective.targetKind==='complete'){openJournal();return;}
    if(objective.targetVillage!==save.village){const gate=gateToward(objective.targetVillage);if(gate){moveToItem(gate,false,'campaign');return;}toast('Hãy hoàn thành chương hiện tại để mở con đường này.');return;}
    let kind=objective.targetKind;if(kind==='mentor'&&save.lessons[save.village]&&!mentorReady(save,save.village)&&!save.mentors[save.village]){const r=REGIONS[save.village],z=r.mentor.zoneIds.find(id=>!save.discoveries.includes(`${save.village}:${id}`));moveToItem(world.interactives.find(i=>i.kind==='landmark'&&i.id===z),false,'campaign');return;}moveToItem(findJourneyItem(kind,objective.targetId),false,'campaign');
  }
  function routeTo(point,item=null){const p=world.hero.root.position;if(world.interior||world.spellArena){const path=findPath([p.x,p.z],point,world.navigationBlocked(),{smooth:true});return path.length?[{kind:'walk',path}]:Math.hypot(p.x-point[0],p.z-point[1])<.1?[]:null;}return planExpedition([p.x,p.z],point,{id:save.village,surface:world.surface,targetSurface:world.interior?null:item?.platform,routes:world.routes,walk:(a,b,key)=>findPath(a,b,world.navigationBlocked(key),{smooth:true})});}
  function nextJourneyLeg(){if(path.length||world.riding||!world.physicsState().grounded)return;if(journeyLegs.length){const leg=journeyLegs.shift();if(leg.kind==='walk'){path=leg.path;retriedWalkingLeg=false;}else if(!world.startTraversal(leg.id,leg.side)){journeyLegs=[];automaticJourney=false;action=null;}return;}if(automaticJourney){automaticJourney=false;world.destination.visible=false;const pending=action;action=null;if(pending&&itemDistance(pending)<2.3)interact(pending);else persist();}}
  function moveTo(point,item=null){if(phase!=='explore'||world.riding)return false;const legs=routeTo(point,item);if(!legs){toast('Địa hình chắn lối. Hãy tìm bến bè hoặc đường leo.');return false;}startJourneyPath(point,item,legs);return true;}
  function startJourneyPath(point,item,legs){
    journeyLegs=legs;path=[];automaticJourney=true;action=item;nextJourneyLeg();
    world.destination.position.set(point[0],item?.y??world.heroHeightAt(...point)+.12,point[1]);world.destination.visible=!!(path.length||journeyLegs.length||world.riding);
  }
  let retriedWalkingLeg=false;
  function replanWalkingLeg(p){
    if(!automaticJourney||retriedWalkingLeg)return false;
    retriedWalkingLeg=true;
    const navigate=world.navigationBlocked(world.surface);
    const blocked=(x,z)=>navigate(x,z)||(Math.hypot(x-p.x,z-p.z)<1.4&&!world.canHeroMove(x,z));
    blocked.limit=navigate.limit;
    const detour=findPath([p.x,p.z],path.at(-1),blocked,{smooth:true});
    if(!detour.length)return false;
    path=detour;return true;
  }
  function markWaypoint(item,source='manual'){
    if(save.village==='fire'){setObjectiveMarker(item,source);return;}
    waypoint=item;waypointSource=source;waypointVia=null;
    const plan=routeTo([item.x,item.z],item),ride=plan?.find(l=>l.kind==='traverse');
    if(ride)waypointVia=world.interactives.find(i=>i.kind==='traversal'&&i.routeId===ride.id&&i.side===ride.side);
  }
  function itemDistance(item){if(item.platform&&item.platform!==world.surface||!item.platform&&world.surface)return Infinity;const p=world.hero.root.position;if(item.kind==='shop'&&item.area){const a=item.area,x=Math.max(a.x1,Math.min(a.x2,p.x)),z=Math.max(a.z1,Math.min(a.z2,p.z));return Math.hypot(p.x-x,p.z-z,p.y-a.y);}return Math.hypot(p.x-item.x,p.z-item.z,p.y-(item.y??world.heightAt(item.x,item.z)));}
  function moveToItem(item,walk=false,source='manual'){if(phase!=='explore'||!item||world.riding)return;if(!['landmark','gate'].includes(item.kind)&&itemDistance(item)<2){interact(item);return;}if(walk){moveTo([item.x,item.z],item);return;}path=[];journeyLegs=[];automaticJourney=false;action=null;markWaypoint(item,source);const target=waypointVia||item;world.destination.position.set(target.x,(target.y??world.heightAt(target.x,target.z))+.12,target.z);world.destination.visible=true;toast('Đã đánh dấu · '+item.label+(waypointVia?' · Tới '+waypointVia.label:item.kind==='landmark'?'':' · Dùng phím mũi tên để tới gần rồi nhấn B'));}
  function dialog(kicker,title,body,buttons,options={}){
    sceneHandoff=null;path=[];journeyLegs=[];automaticJourney=false;action=null;world.destination.visible=false;
    sceneDialogue.reset();sceneControls.hide();world.endDialogue();setPhase('dialog');
    const panel=$('journeyDialog'),actions=$('dialogActions');
    panel.classList.remove('story-shot','story-choice');
    $('dialogKicker').textContent=kicker;$('dialogTitle').textContent=title;$('dialogBody').textContent=body;
    actions.replaceChildren();
    const script=options.cinematic?options.script:null;
    const candidates=(script||[]).filter(line=>line.text?.trim()).map((line,index)=>({...line,cue:options.direction?.[index]||line.cue,
      speaker:line.speaker.appearance&&!line.speaker.thought&&line.speaker.sceneCharacter!==false?{...line.speaker,sceneCharacter:true}:line.speaker}));
    if(options.cinematic&&!candidates.length&&body.trim()){
      const name=document.documentElement.lang==='en'?'Narrator':'Người dẫn chuyện';
      candidates.push({speaker:{id:'narrator',name,thought:true},text:body});
    }
    const framed=options.cinematic===true&&candidates.length>0;
    if(!framed&&buttons.every(([,fn])=>fn===closeDialog)&&!dialogueItem){
      closeDialog();if(body)toast(body);return;
    }
    const gated=[];
    for(const [label,fn,secondary] of buttons){
      const locked=options.requireComplete&&!secondary&&candidates.length>0,b=document.createElement('button');
      b.className=secondary?'journey-secondary':'journey-primary';b.textContent=label;b.disabled=!!locked;
      if(locked){gated.push(b);b.title='Hãy đọc hết cuộc đối thoại trước khi tiếp tục.';}
      b.onclick=()=>{if(world.storyCamera.active||locked&&!sceneDialogue.complete)return;fn();};
      actions.append(b);
    }
    const unlock=()=>{for(const b of gated){b.disabled=false;b.removeAttribute('title');}};
    if(framed){
      panel.classList.add('story-shot');
      world.stageDialogue([...candidates.map(line=>line.speaker),...(options.silentCast||[])],options.reveal);
      sceneControls.show();
      sceneDialogue.start(candidates,{onBeat:world.playDialogueBeat,onLine:world.playDialogueLine,onComplete:skipped=>{
        sceneControls.hide();
        const handoff=options.handoff||(!actions.children.length||actions.children.length===1&&buttons[0]?.[1]===closeDialog?closeDialog:null);
        const finish=()=>{
          world.endDialogue();
          panel.classList.replace('story-shot','story-choice');
          unlock();
        };
        if(handoff&&skipped){finish();handoff();}
        else if(handoff){
          world.storyCamera.exit();
          sceneHandoff={left:.65,run:()=>{finish();handoff();}};
        }else{
          finish();
          actions.querySelector('button')?.focus({preventScroll:true});
        }
      }});
    }else gameAudio.tone(350,.07,'sine',.025);
  }
  function finishStoryStep(event,choiceIndex=0){
    if(event.sealTrace&&!admin.active&&!save.story.sealCore){toast('Hãy cứu Vô Danh Thú để nhận mảnh lõi ấn trước.');return;}
    if(event.sealTrace)world.senseSeal();
    const result=advanceVillageEvent(save,event.village,event.step,{choiceIndex});
    if(!result.ok){if(result.reason==='medicine'){toast(result.message);closeDialog();moveToItem(world.interactives.find(i=>i.kind==='expedition-giver'));}if(result.reason==='choice')dialog('DẤU VẾT CHƯA KHỚP',event.title,result.message,[['Xem lại tình hình',()=>storyEventDialog(world.interactives.find(i=>i.kind==='village-event'))]]);return;}
    refreshStory();toast(result.recruited?'Hạ Ly đã trở thành bạn đồng hành · Nàng sẽ đi cùng bạn qua các làng':result.completed?'Đã hoàn thành câu chuyện của làng · +45 xu':'Câu chuyện đã tiến triển · Theo dấu mục tiêu tiếp theo');
    if(result.recruited){dialogueItem=world.interactives.find(i=>i.kind==='companion');companionDialog(true);}
    if(result.separated)toast(event.village==='wood'?'Hạ Ly đi tìm cách cứu cây · Tới trường học đăng ký giải đấu':'Hạ Ly đã rời nhóm · Tiếp tục tới Làng Ám để tìm sự thật');
    if(result.reconciled)toast(event.village==='wood'?'Đã tụ họp với Hạ Ly · Trở xuống gốc cây để chữa trị':'Hạ Ly trở lại đồng hành · Quá khứ không bị xóa bỏ');
  }
  function guideMainPlot(){const objective=campaignObjective(save);dialogueItem=null;dialog('TUYẾN TRUYỆN CHÍNH',objective.title,objective.description,[['Theo tuyến truyện chính ↗',()=>{closeDialog();followCampaign();}],['Tiếp tục khám phá',closeDialog,true]]);}
  function reportAlliance(){const id=save.village;if(save.story.alliances.includes(id)){setObjectiveMarker(campaignMarker(),'campaign');toast(campaignObjective(save).title);return;}if(!canProgressPlot(save,id)||!villageEventComplete(save,id)){guideMainPlot();return;}if(id==='earth'&&earthDepartureTrialPending(save)){offerBattle('boss');return;}dialogueItem=null;dialog(PLOT.villages[id].title,'Hành động của liên minh','',[['Tiếp tục hành trình',()=>{acceptAlliance(save,id);refreshStory();followCampaign();}],['Để tôi chuẩn bị thêm',closeDialog,true]],{script:campaignLines(id==='earth'?EARTH_DEPARTURE_TRIAL.victory:PLOT.reports[id],save),requireComplete:true,cinematic:true});}
  const guardianSpeaker=id=>({id:'scene-guardian-'+id,name:REGIONS[id].boss.guardian,role:village(id).name,appearance:{kind:'creature',id}});
  function showBattleAftermath(title,script,next=closeDialog){
    dialogueItem=null;
    dialog(CINEMATIC_ROUTE.ui.afterBattle,title,'',[[CINEMATIC_ROUTE.ui.continue,next]],{script,cinematic:true,handoff:next});
  }
  function battleAftermath(battle){
    const event=currentVillageEvent(save),authored=CINEMATIC_ROUTE.aftermath[battle.storyBattle];
    const [role,text]=authored||['guide',event?.body||campaignObjective(save).description];
    const script=role==='guardian'?[{speaker:guardianSpeaker(battle.guardianVillage||battle.village),text}]:campaignLines([[role,text]],save);
    if(!script.length)script.push(...campaignLines([['guide',event?.body||campaignObjective(save).description]],save));
    const next=()=>{closeDialog();setObjectiveMarker(campaignMarker(),'campaign');};
    showBattleAftermath(event?.title||battle.name,script,next);
  }
  function fireRescueScene(){
    const mission=fireRescueMission(save),task=mission?.task;
    if(save.village!=='fire'||!task?.script)return false;
    dialogueItem=null;
    const script=campaignLines(task.script,save,'fire');
    if(task.action==='duel'){
      if(encounter)return true;
      const keeper=findJourneyItem('lore',summitKeeperId);
      encounter=lotusKeeperEncounter(save,script[0].speaker.name);encounter.field=true;
      startEncounter(keeper,script);return true;
    }
    const next=()=>{
      if(fireRescueMission(save)?.step!==mission.step){closeDialog();return;}
      if(task.action==='grant'){
        if(!save.story.questItems.includes('fire:hong-lien'))save.story.questItems.push('fire:hong-lien');
        save.expeditions.fire=2;
        addBooks(save,['fire-lance']);
      }
      if(task.action==='treat'&&!brewHongLienMedicine(save)){closeDialog();return;}
      const progress=completeFieldTask(save,mission.key,mission.step);
      if(progress?.complete)advanceVillageEvent(save,'fire',2);
      refreshStory();
      if(task.action==='grant')toast('Đã nhận Hồng Liên và sách Hỏa Long Cuồng Vũ');
    };
    const direction={
      wounded:{2:{shot:'wide',patientDown:true}},
      mother:{2:{shot:'wide',motherCare:true}},
      examine:{0:{shot:'insert'}},
      grant:{4:{shot:'reaction',gesture:'reflect',before:[{shot:'reaction',speaker:script[4]?.speaker,seconds:.65}]}},
      treat:{2:{shot:'insert'}}
    }[task.action];
    const patient=['examine','treat'].includes(task.action);
    dialog(mission.title,task.label,'',[],{script,cinematic:true,handoff:next,direction,
      ...(patient?{reveal:'ha-ly-wounded',silentCast:campaignLines([['haly','']],save,'fire').map(line=>line.speaker)}:{})});
    return true;
  }
  const summitKeeperId='fire-resident-summit-lotus';
  function speakToSummitKeeper(item){
    greeted.add(summitKeeperId);
    if(['duel','grant'].includes(fireRescueMission(save)?.task?.action))return fireRescueScene();
    const person=REGIONS.fire.npcs.find(npc=>npc.id===summitKeeperId);
    const script=campaignLines([['lotusKeeper',person.dialogue]],save,'fire');
    dialog(person.role,item.label,'',[],{script,cinematic:true,
      direction:{0:{before:[{shot:'reaction',speaker:script[0].speaker,seconds:1.2,wake:true}]}}});
    return true;
  }
  function startFieldAction(item){
    if(companionUnconscious(save)){guideMainPlot();return;}
    const route=world.fieldRoute;
    if(itemDistance(item)>INTERACTION_RANGE)return;
    const field=route.state();
    if(field?.mode==='escort'&&!field.destination){toast(CINEMATIC_ROUTE.ui.escortUnavailable);return;}
    if(!route.start(item))return;
    setObjectiveMarker(item,'campaign');
    gameAudio.tone(440,.1,'sine',.04);
  }
  function approachStory(moving){
    if(admin.active||world.spellArena||world.riding||world.surface&&world.surface!=='fire-summit'||companionUnconscious(save))return false;
    const field=world.fieldRoute.state();
    if(field?.started)return false;
    const objective=campaignMarker();
    const greeting=objective&&`${save.village}:${save.story.stage}:${objective.kind}:${objective.id||objective.label}`;
    if(storyFightTarget(objective)||!moving)return false;
    if(objective&&itemDistance(objective)<=2.8&&!greeted.has(greeting)){
      if(['village-event','npc','story-witness'].includes(objective.kind)||[MOTHER_ID,summitKeeperId].includes(objective.id)){
        greeted.add(greeting);
        approachingStory=true;try{interact(objective);}finally{approachingStory=false;}
        return fieldBattle||phase!=='explore';
      }
      if(objective.kind==='field-task'&&!field?.started){
        const event=currentVillageEvent(save),mission=fieldMission(save,event);
        if(mission?.step===0&&!event?.battle&&isStoryScene(event)){
          const text=CINEMATIC_ROUTE.openings[save.village];
          const script=campaignLines([[save.village==='nameless'?'haly':'guide',event.step===0?text:mission.task.description]],save);
          if(script.length){
            greeted.add(greeting);dialogueItem=objective;
            const next=()=>{closeDialog();startFieldAction(objective);};
            dialog(mission.title,objective.label,'',[[CINEMATIC_ROUTE.ui.handoff,next]],{script,cinematic:true,handoff:next});return true;
          }
        }
      }
    }
    if(world.surface==='fire-summit'&&!greeted.has(summitKeeperId)){
      const keeper=findJourneyItem('lore',summitKeeperId);
      if(keeper&&!storyFightTarget(keeper)&&itemDistance(keeper)<=2.8)return speakToSummitKeeper(keeper);
    }
    return false;
  }
  function finishFieldAction(action){
    const result=completeFieldTask(save,action.key,action.step);if(!result)return;
    refreshStory();
    if(result.bridge){
      if(waypointSource==='bridge-quest'){
        if(result.complete)refreshObjectiveMarker();
        else setObjectiveMarker(world.fieldRoute.state()?.entry,'bridge-quest');
      }
      toast(result.result);return;
    }
    if(action.key==='fire:2'&&fireRescueMission(save)?.task?.action==='examine'){fireRescueScene();return;}
    const event=currentVillageEvent(save);
    if(result.complete&&event){
      const item=world.interactives.find(i=>i.kind==='village-event'&&i.step===event.step);
      if(event.battle)setObjectiveMarker(item||campaignMarker(),'campaign');
      else if(event.script||fieldMission(save,event)?.script)storyEventDialog(item);
      else finishStoryStep(event,Math.max(0,event.choices?.findIndex(c=>c.correct)??0));
    }
    toast(result.result);
  }
  function storyEventDialog(item){
    const event=currentVillageEvent(save);if(!event||event.step!==item?.step)return;dialogueItem=item;
    if(!canProgressPlot(save,save.village)&&!admin.active){guideMainPlot();return;}
    const mission=fieldMission(save,event);
    if(mission&&!mission.complete){guideMainPlot();return;}
    if(event.village==='fire'&&event.step===2&&!save.story.questItems?.includes('fire:lotus-medicine')){interact(world.interactives.find(i=>i.kind==='expedition-giver'));return;}
    const live=approachingStory||save.story.fieldRouteRevision===FIELD_ROUTE_REVISION;
    const cinematic=isStoryScene(event);
    if(!cinematic&&!event.battle){finishStoryStep(event,Math.max(0,event.choices?.findIndex(c=>c.correct)??0));return;}
    if(event.battle){offerBattle('village-event',villageEventEncounter(save.village,event.step,save));return;}
    const buttons=mission?[[FIELD_ROUTE.ui.continue,()=>finishStoryStep(event,Math.max(0,event.choices?.findIndex(c=>c.correct)??0))]]:event.choices?event.choices.map((c,i)=>[c.label,()=>finishStoryStep(event,i)]):[[event.sealTrace?'Cảm nhận bằng mảnh lõi ấn':event.speakerId===HA_LY_MOTHER.id?'Nhận nhiệm vụ giải cứu Hạ Ly':event.recruit?'Băng bó và mời Hạ Ly cùng lên đường':event.style==='medicine'?'Mang thuốc về ngục':event.style==='rope'?'Kéo dây đưa người ra':event.style==='letter'?'Giữ lại chứng cứ':'Tiếp tục câu chuyện',()=>finishStoryStep(event)],['Để tôi chuẩn bị thêm',closeDialog,true]];
    const script=mission?.script||event.script||(live&&event.step===0&&event.village!=='nameless'?[[event.village==='fire'?'adoptiveMother':(['light','dark'].includes(event.village)?'haly':'guide'),CINEMATIC_ROUTE.openings[event.village]],['hero',CINEMATIC_ROUTE.ui.reply]]:null);
    const reveal=STORY_REVEALS[event.village+':'+event.step];
    const directed=reveal&&script?script.map(([key,text])=>[key,text,reveal[key]]):script;
    const lines=directed?campaignLines(directed,save):null;
    const handoff=cinematic&&(live||reveal)&&!event.choices&&!event.recruit?buttons[0][1]:null;
    dialog(event.chapter,mission?.title||event.title,mission?.steps.at(-1).result||event.body,buttons,{script:lines,requireComplete:!!lines,cinematic,handoff,reveal:reveal?.target});Array.from($('dialogActions').children).forEach((b,i)=>b.dataset.eventChoice=i);
  }
  function companionDialog(joined=false){
    if(joined){toast('Hạ Ly đã gia nhập hành trình');return;}
    const objective=findJourneyItem('village-event');
    if(objective)setObjectiveMarker(objective,'campaign');
  }
  function openingDispatch(lead=[]){
    const lines=[...lead,...FIELD_ROUTE.dispatch.slice(-1)];
    dialogueItem=null;
    dialog(PLOT.chapters[0],FIELD_ROUTE.ui.dispatchTitle,'',[[FIELD_ROUTE.ui.dispatchAction,()=>{if(reportGuardian(save)){refreshStory();followCampaign();}}]],{script:campaignLines(lines,save,'nameless'),requireComplete:true,cinematic:true});
  }
  function openingChief(){
    const stage=save.story.stage;
    const tutorial=admin.active?null:save.story.openingTutorial,step=openingTutorialStep(save);
    const markObjective=()=>{closeDialog();followCampaign();};
    if(stage==='mother'){dialog('TRƯỞNG LÀNG','Trước khi lên đường','Mẹ con đang ở nghĩa trang. Hãy tới nói chuyện với bà trước; những người đã mất cần được nhớ bằng một lời hứa, chứ không phải một cuộc trả thù.',[['Tìm mẹ',()=>{closeDialog();moveToItem(world.interactives.find(i=>i.id===MOTHER_ID));}]]);return;}
    if(stage==='chief'){
      const lines=tutorial?[...PLOT.chiefOpening,['chief',CHIEF_BLESSING_LINE]]:PLOT.chiefOpening;
      dialog('TRUYỀN THỤ · CHỌN MỘT THUẬT','Một con đường để bắt đầu','',STARTER_CHOICES.map(choice=>['Học '+choice.name,()=>{if(chooseStarter(save,choice.id)){onLearn(choice.id);refreshStory();toast('Đã học '+choice.name+' · Nhận túi, 10 phi tiêu sắt và bình thuốc cấp 1');}}]),{script:campaignLines(lines,save,'nameless'),requireComplete:true,cinematic:true,
        direction:{0:{gesture:'warn'},1:{reaction:true,gesture:'reflect'},2:{step:.65},3:{shot:'ots',gesture:'warn'},5:{gesture:'reassure'}}});return;
    }
    if(tutorial&&step==='blessing'){dialog('TRƯỞNG LÀNG',campaignObjective(save).title,CHIEF_BLESSING_LINE,[['Đánh dấu Ấn hồi sinh',markObjective]]);return;}
    if(tutorial&&step==='treatment'){dialog('TRƯỞNG LÀNG',campaignObjective(save).title,'',[['Tới trạm y tế',markObjective]],{
      script:campaignLines([['chief',openingClinicLine()]],save,'nameless'),cinematic:true,handoff:markObjective,direction:{0:{gesture:'reassure',step:.45}}});return;}
    if(stage==='guardian'){dialog('SỨ MỆNH ĐẦU TIÊN','Cứu hộ vệ quê nhà','Ba ninja Hỏa, Thủy, Lôi đã phá hỏng hộ vệ gần Đồi Chuông Gió. Mỗi tên chỉ biết một thuật cơ bản. Con phải đối đầu cả ba cùng lúc để lấy lại lõi ấn hồi sinh hộ vệ. Hãy nhìn nhịp kết ấn và né đòn. Nhấn G để lướt.',[['Theo tuyến truyện chính ↗',markObjective],['Chuẩn bị thêm',closeDialog,true]]);return;}
    if(stage==='report'){
      if(tutorial?.treated&&save.story.fieldRouteRevision===FIELD_ROUTE_REVISION){openingDispatch();return;}
      const remaining=STARTER_CHOICES.filter(s=>!save.learnedSpells.includes(s.id)),names=remaining.map(s=>s.name).join(' và ');
      dialog('BÁO CÁO · HỘ VỆ ĐÃ HỒI SINH','Buộc ba cường quốc rút quân','Đi theo dấu quân lệnh từ Thủy qua Hỏa tới Lôi.',[[`Nhận sứ mệnh · 100 xu${remaining.length?' + '+remaining.length+' thuật':''}`,()=>{if(reportGuardian(save)){refreshStory();toast(remaining.length?'Đã học '+names+' · Nhận 100 xu':'Nhận 100 xu · Ba con đường đã mở');}}]]);
    }
  }
  function openingClinicLine(){return (save.healthFraction??1)<1?CHIEF_TREATMENT_LINE:CHIEF_CHECKUP_LINE;}
  function closeDialog(){if(retreatLocked()){toast('Đối thủ đã áp sát · Phải hoàn tất giao chiến');return;}setPhase('explore');if(waypointSource==='campaign'||waypointSource==='sidequest')refreshObjectiveMarker();}
  function interact(item){
    if(world.riding||fieldBattle||!item)return;
    dialogueItem=item;
    if(waypoint===item&&!['field-task','side-story-task'].includes(item.kind)){waypoint=null;world.destination.visible=false;}
    const v=village(save.village);
    if(['field-task','side-story-task'].includes(item.kind)){startFieldAction(item);return;}
    if(item.id===summitKeeperId&&world.surface==='fire-summit'){speakToSummitKeeper(item);return;}
    if(item.kind==='village-patrol')return;
    if(item.kind==='spirit-ore'){if(mineCooldown>0)return;const result=strikeOre(save,item.id);if(result.ok){resetMovement();path=[];journeyLegs=[];automaticJourney=false;mineCooldown=ORE_SWING_COOLDOWN;world.miningStrike(item.id);world.syncMines(save);persist();refresh();gameAudio.tone(260,.08,'triangle',.05);toast(result.broken?'Linh thạch đã vỡ · +12 xu · Mỏ hồi lại sau 2 phút':'+2 xu · '+result.hits+'/5 lần gõ');}return;}
    if(item.kind==='interior-enter'&&item.id===save.village+'-council-hall'&&islandCenterLocked(save)){dialogueItem=null;dialog('PHONG ẤN TRĂNG KHUYẾT','Đường vào trung tâm đang bị khóa','Phải vượt qua các đội quân và phá những lớp phong ấn theo tuyến truyện trước khi tiến vào sở chỉ huy.',[['Theo dấu phong ấn',()=>{closeDialog();followCampaign();}],['Chuẩn bị thêm',closeDialog,true]]);return;}
    if(['interior-enter','interior-exit'].includes(item.kind)){transferMap(item);return;}
    if(item.kind==='arena-host'){arenaDialog();return;}
    if(item.kind==='tournament-board'){tournamentBoard.open(save);return;}
    if(item.kind==='school'){openProgression();return;}
    if(item.kind==='clinic'){resetMovement();path=[];journeyLegs=[];automaticJourney=false;action=null;companionTreatment=carryingCompanion(save);treatmentRemaining=companionTreatment?COMPANION_TREATMENT_SECONDS-(save.story.companion.treatmentSeconds||0):2;setPhase('treatment');world.startTreatment(treatmentRemaining);$('companionTreatmentPanel').hidden=!companionTreatment;updateCompanionTreatmentUI();if(companionTreatment)$('journeyToast').hidden=true;else toast('Đang trị thương…');return;}
    if(companionUnconscious(save)&&(['npc','envoy','treaty','village-event','intro-guardian','boss','companion'].includes(item.kind)||item.id===MOTHER_ID)){guideMainPlot();return;}
    if(item.kind==='military'){dialog('KHU QUÂN SỰ','Trại quân và nhà lao','Đây là khu đóng quân nằm ngoài tường nhà họp. Trại lính ở phía sau, nhà lao và cảnh ngục ở trong sân.',[['Tiếp tục',closeDialog]]);return;}
    if(item.kind==='village-event'){storyEventDialog(item);return;}
    if(item.kind==='companion'){companionDialog();return;}
    if(item.kind==='story-witness'){
      const rescue=fireRescueMission(save)?.task;
      if(rescue?.target?.id===item.id){fireRescueScene();return;}
      if(item.id==='ha-ly-treehouse'){dialog('HẠ LY · NHÀ TRÊN CÂY','Phương pháp cách ly độc tố','Ta và Linh Chi đã tìm được cách bảo toàn bộ rễ. Hãy hoàn thành lượt giải đấu tại trường học rồi trở lại; trưởng làng và ta sẽ chờ ngươi ở đây.',[['Theo dấu nhiệm vụ',()=>{closeDialog();followCampaign();}],['Ở lại một lát',closeDialog,true]]);return;}
      const mother=item.id===HA_LY_MOTHER.id,step=villageEventStep(save,'fire');
      const body=mother?(step>=4?'Bà Hồng cảm ơn bạn đã đưa con gái ra khỏi nhà lao. Bà dặn hai người giữ gìn sức khỏe trên đường đi.':'Xin hãy cứu Hạ Ly. Con bé bị thương trong nhà lao khu quân sự cạnh nhà họp. Y nữ Đan biết cách dùng hoa Hồng Liên trên đỉnh Vách Tro Hồng để chữa vết thương cho con bé.'):(step===0?'Hạ Ly đang bị trói và không thể đứng dậy. Hãy gặp mẹ nuôi của nàng, Bà Hồng, bên cổng Làng Hỏa để biết chuyện gì đã xảy ra.':'Hạ Ly ngồi ôm vết thương trong nhà lao đã mở cửa. Hãy hái Hồng Liên trên đỉnh Vách Tro Hồng, nhờ Y nữ Đan điều chế thuốc rồi trở lại băng bó cho nàng.');
      dialog(mother?'MẸ NUÔI CỦA HẠ LY':'HẠ LY · NHÀ LAO','Một lời hứa giữa tro tàn',body,[[step>=4?'Chào bà':'Theo dấu nhiệm vụ',()=>{closeDialog();if(step<4)moveToItem(findJourneyItem('village-event'));}],['Ở lại một lát',closeDialog,true]]);return;
    }
    if(item.kind==='home'){dialog('NGÔI NHÀ BÊN NGHĨA TRANG','Nơi lời hứa bắt đầu','Ngôi nhà vẫn còn đồ dùng của cha và em trai. Mẹ đang đặt hoa ngoài nghĩa trang. Từ nơi hoang tàn này, con đường hòa bình sẽ bắt đầu.',[['Tìm mẹ',()=>{closeDialog();moveToItem(world.interactives.find(i=>i.id===MOTHER_ID));}],['Tiếp tục',closeDialog,true]]);return;}
    if(item.id===MOTHER_ID&&save.story.stage==='mother'){
      dialog('MẸ · NGHĨA TRANG VÔ DANH','Lời hứa trước cha và em trai','Cha và em trai con đã mất trong cuộc chiến giữa ba làng Hỏa, Thủy và Lôi. Mẹ không muốn con sống với thù hận. Nếu con lên đường, hãy đem hòa bình về, để không còn người mẹ nào phải đứng trước hai nấm mộ như mẹ.',[['Con hứa sẽ đem lại hòa bình cho thế giới này',()=>{if(promiseMother(save)){refreshStory();toast('Đã lập lời hứa với mẹ · Tới gặp trưởng làng');}}],['Con muốn ở bên mẹ một lát',closeDialog,true]],{requireComplete:true,cinematic:true,
        direction:{0:{gesture:'reassure'},2:{shot:'ots',gesture:'reflect'},3:{shot:'wide',kneel:true},6:{reaction:true},8:{gesture:'reassure'}}});return;
    }
    if(item.kind==='npc'&&v.id==='nameless'&&save.story.stage!=='infiltrate'){openingChief();return;}
    if(item.kind==='npc'&&ALLIANCE_VILLAGES.includes(v.id)&&!admin.active){reportAlliance();return;}
    if(item.kind==='npc'&&WAR_VILLAGES.includes(v.id)&&!admin.active&&(!canProgressPlot(save,v.id)||!villageEventComplete(save,v.id))){guideMainPlot();return;}
    if(item.kind==='npc'&&v.id!=='nameless'&&!save.bosses[v.id]){offerBattle('boss');return;}
    if(item.kind==='intro-guardian'){if(admin.active||save.story.stage==='guardian')offerBattle('intro-trio');else setObjectiveMarker(campaignMarker(),'campaign');return;}
    if(item.kind==='village-guard'){
      if(item.guardRole==='guardian'&&!item.occupation&&!admin.active){if(!guardianOrdered(save))guardianGateDialog();else startGuardianGuard();return;}
      if(item.guardRole==='jailer'){jailerDialog(item);return;}
      offerBattle('village-guard',{guardId:item.id,name:item.label,element:item.element,occupation:!!item.occupation});return;
    }
    if(item.kind==='roamer'){offerBattle('infiltrator',infiltratorEncounter(save,item));return;}
    if(item.kind==='sidequest-target'){
      const q=villageSidequests(v.id).find(q=>q.id===item.id);if(!q||sidequestDone(save,q))return;
      if(q.type==='combat'){offerBattle('sidequest',{questId:q.id,name:q.targetName});return;}
      if(completeSidequestTarget(save,q)){refreshStory();toast((q.type==='survey'?'Đã khảo sát · ':'Đã thu thập · ')+q.targetName+' · '+(save.story.sidequests[q.id]===2?'Trở lại '+q.giverName:'Đã cất vào hành trang'));}return;
    }
    if(item.kind==='healer'&&item.id==='fire-dan'){interact(world.interactives.find(i=>i.kind==='expedition-giver'));return;}
    if(item.kind==='gate'||item.kind==='dock'){const access=travelAccess(item.id);if(!access.allowed){dialog('CON ĐƯỜNG CHƯA MỞ',village(item.id).name,access.reason,[['Theo tuyến truyện chính',()=>{closeDialog();followCampaign();}],['Tiếp tục khám phá',closeDialog,true]]);return;}return departVillage(item);}
    if(item.kind==='traversal'){if(world.startTraversal(item.routeId,item.side)){world.clearEnemy();cooldown=90;path=[];journeyLegs=[];automaticJourney=false;toast(item.label+' · '+(world.traversalState().automatic?'Đang tự động leo thang · Không cần giữ phím di chuyển':world.traversalState().kind==='raft'?'Bè đang qua sông':world.traversalState().kind==='cave'?'Đang đi qua lối hang':world.traversalState().kind==='stairs'?'Giữ ↑ để đi cầu thang, ↓ để quay lại':'Giữ ↑ để leo, ↓ để quay lại'));}return;}
    if(item.kind==='expedition-giver'){
      if(save.story.fieldRouteRevision===FIELD_ROUTE_REVISION){
        const task=fireRescueMission(save)?.task;
        if(task?.action==='escort'){
          const escort=world.fieldRoute.state()?.entry;
          if(escort)startFieldAction(escort);
        }else guideMainPlot();
        return;
      }
      const stage=save.expeditions.fire||0,hasFlower=save.story.questItems?.includes('fire:hong-lien');
      const claim=()=>{if(!brewHongLienMedicine(save))return;save.gold+=80;save.xp+=100;awardExperience('fire',100);if(villageEventStep(save,'fire')===2)advanceVillageEvent(save,'fire',2);refreshStory();dialog('VIỆC LÀNG · HOÀN THÀNH','Hồng liên cứu thương','Y nữ Đan đã điều chế thuốc Hồng Liên. Hãy mang thuốc về nhà lao để chữa thương cho Hạ Ly. Bạn nhận 80 xu và 100 kinh nghiệm.',[['Tiếp tục',closeDialog]]);};
      if(stage===3)dialog('Y NỮ ĐAN','Ngọn lửa biết cứu người','Hoa Hồng Liên đã được điều chế thành thuốc cứu Hạ Ly. Nếu chưa chữa thương cho nàng, hãy mang thuốc về nhà lao.',[['Tạm biệt',closeDialog]]);
      else if(stage===2||hasFlower){const cast=dialogueCast(item,save,REGIONS[save.village],village(save.village));dialog('NHIỆM VỤ LEO NÚI','Hồng liên trên Vách Tro','Hãy mang Hồng Liên trên đỉnh Vách Tro Hồng về để điều chế thuốc chữa thương cho Hạ Ly trong ngục.',[['Nhận thưởng',()=>{const body='Đúng là Hồng Liên ta cần. Cảm ơn bạn đã mang thuốc cứu người về!';dialog('HỒNG LIÊN · NHẬN THƯỞNG','Hồng liên cứu thương',body,[['Nhận 80 xu và 100 kinh nghiệm',claim]],{script:cast?[{speaker:cast.hero,text:stage===2?'Tôi đã mang Hồng Liên về.':'Tôi đã vô tình hái được Hồng Liên khi khám phá đỉnh núi.'},{speaker:cast.npc,text:body}]:null});}]]);}
      else dialog('NHIỆM VỤ LEO NÚI','Hồng liên trên Vách Tro','Tới chân Vách Tro Hồng, nhấn B để bám đá rồi giữ ↑ để trèo. Hái hoa trên đỉnh và mang về cho Y nữ Đan điều chế thuốc cứu Hạ Ly trong ngục.',[[stage===1?'Đánh dấu chân vách':'Nhận nhiệm vụ',()=>{save.expeditions.fire=1;persist();closeDialog();moveToItem(world.interactives.find(i=>i.routeId==='red-cliff'&&i.side===0));}],['Để sau',closeDialog,true]]);return;
    }
    if(item.kind==='expedition-goal'){
      if(['duel','grant'].includes(fireRescueMission(save)?.task?.action)){fireRescueScene();return;}
      if((save.expeditions.fire||0)>=2||save.story.questItems?.includes('fire:hong-lien'))return;
      save.story.questItems??=[];save.story.questItems.push('fire:hong-lien');if(save.expeditions.fire===1)save.expeditions.fire=2;refreshStory();toast('Đã hái Hồng Liên · Cất vào hành trang');return;
    }
    if(item.kind==='shop'){openShop();return;}
    if(item.kind==='save'){
      if(admin.active){toast('Admin · Không lưu tiến trình');return;}
      const activated=save.activated.slice(),blessing=item.id===OPENING_SAVE_POINT&&openingTutorialStep(save)==='blessing';
      if(!save.activated.includes(v.id))save.activated.push(v.id);
      if(blessing)save.story.openingTutorial.blessed=true;
      const ok=persist({checkpointPoint:item});
      if(!ok){save.activated=activated;if(blessing)save.story.openingTutorial.blessed=false;}
      refresh();
      toast(ok?(blessing?'Đã nhận lời phù hộ và lưu tiến trình tại ấn':'Đã lưu toàn bộ tiến trình tại ấn'):'Chưa lưu được');return;
    }
    if(item.kind==='npc'){setObjectiveMarker(campaignMarker(),'campaign');toast(campaignObjective(save).title);return;}
    if(item.kind==='boss'&&!save.bosses[v.id]){if(!admin.active&&!WAR_VILLAGES.includes(v.id)&&v.id!=='earth')guideMainPlot();else offerBattle('boss');return;}
    if(item.kind==='landmark')return;
    if(item.kind==='healer'){moveToItem(world.interactives.find(i=>i.kind==='clinic')||world.interactives.find(i=>i.kind==='save'));return;}
  }
  function guardianStoryDialog(){
    if(admin.active||!guardianStoryPending(save))return false;
    setObjectiveMarker(campaignMarker(),'campaign');return true;
  }
  function guardianGateDialog(){
    if(!admin.active&&(!WAR_VILLAGES.includes(save.village)||!canProgressPlot(save,save.village))){guideMainPlot();return true;}
    if(guardianStoryDialog())return true;
    if(save.village==='nameless'||save.bosses[save.village]||guardianOrdered(save)||world.interior||!inCouncilCourtyard(world.civic,world.hero.root.position))return false;
    orderGuardianGuards(save);world.syncVillageEvents(save);refresh();persist();startGuardianGuard();return true;
  }
  function startGuardianGuard(){
    if(!admin.active&&!WAR_VILLAGES.includes(save.village)){guideMainPlot();return true;}
    if(guardianStoryDialog())return true;
    const guardId=nextGuardianGuard(save);if(!guardId)return false;
    const ids=guardianGuardIds(save.village).filter(id=>!save.story.defeatedGuards.includes(id)),profile=encounterProfile(save,'guardian-guard',save.village);
    const squad=ids.map((id,i)=>({...profile,id,guardId:id,kind:'village-guard',village:save.village,name:id.endsWith('-1')?'Hộ vệ trái':'Hộ vệ phải',initialDelay:3+i*.6}));
    offerBattle('village-guard',{guardId,guardIds:ids,guardRole:'guardian',name:'Hai hộ vệ linh thú',squad,guardianChain:true});return true;
  }
  function jailerDialog(item){
    if(save.village==='fire'){
      let step=villageEventStep(save,'fire');if(step>=2)return;
      if(step===0){if(!canProgressPlot(save,'fire')){guideMainPlot();return;}advanceVillageEvent(save,'fire',0);refreshStory();}
      offerBattle('village-event',{...villageEventEncounter('fire',1,save),fireCaptors:true});return;
    }
    offerBattle('village-guard',{guardId:item.id,name:'Cai ngục',element:item.element,occupation:!!item.occupation,militaryIntrusion:true});
  }
  function roadEncounter(entry){
    if(entry.kind==='roamer')return infiltratorEncounter(save,entry);
    const {id,element,guardRole,occupation,label}=entry;
    return configureOpponent({...encounterProfile(save,occupation?'guardian-guard':'village-guard',element),
      kind:'village-guard',village:save.village,guardId:id,guardRole,occupation:!!occupation,element,name:label});
  }
  function returningTargets(){
    return phase==='explore'&&!loading&&!fieldBattle&&!world.riding&&!world.interior&&!world.surface?world.roadTargets(true):[];
  }
  function resolveReturningHit({entry,pursuit,pos}){
    if(!pursuit.returning)return;
    const battle=roadEncounter(entry);
    if(pursuit.fighter.hp<=0){
      Object.assign(battle,{field:true,admin:admin.active});
      recordDefeat('primary',pos,battle);
      resolveBattle(save,battle,true);
      if(battle.infiltrationId)world.clearEnemy(battle.infiltrationId);
      else world.resume(save.village,save,{preserveHero:true});
      refresh();persist();return;
    }
    if(encounter)engagePursuit(pursuit,true);
    else offerBattle(battle.kind,{...battle,provoked:true});
  }
  function startEncounter(trigger,authoredScript){
    const battle=encounter;
    battle.storyFight=isMajorBattle(battle);
    const pursuit=battle.field&&!battle.storyFight?world.battlePursuit(battle):null;
    if(pursuit){
      if(!engagePursuit(pursuit,battle.provoked)){encounter=null;return;}
      battle.pursuit=pursuit;
    }
    const begin=()=>{
      if(encounter!==battle||fieldBattle)return;
      if(battle.field){
        if(phase!=='explore')setPhase('explore');
        const actors=world.combatActors(battle,trigger),hero=world.hero.root.position;
        const close=point=>point&&(battle.provoked||battle.targeted||Math.hypot(point.x-hero.x,point.z-hero.z)<28&&Math.abs((point.y??hero.y)-hero.y)<8);
        battle.spawn=actors.map(actor=>{
          const point=actor?.getWorldPosition(new T.Vector3());
          return close(point)?point.toArray():null;
        });
        if(!battle.spawn[0]&&close(trigger))battle.spawn[0]=[trigger.x,trigger.y??world.heightAt(trigger.x,trigger.z),trigger.z];
        battle.fieldActors=actors;
      }else setPhase('loadout');
      persist();
      onBattle(battle);
    };
    dialogueItem=null;
    if(admin.active||!battle.storyFight){begin();return;}
    const script=authoredScript||battleConversation(battle.guardianChain?{...battle,kind:'guardian-order'}:battle,save);
    if(!script.some(line=>line.text?.trim())){begin();return;}
    dialog(CINEMATIC_ROUTE.ui.beforeBattle,battle.name,'',[],{script,cinematic:true,handoff:begin});
  }
  function offerBattle(kind,details={}){if(kind==='quest'||phase==='boarding'||loading||encounter||fieldBattle||retreatLocked())return;if(!save.learnedSpells.length){toast('Hãy gặp mẹ và học một thuật từ trưởng làng trước.');return;}
    if(!admin.active&&kind==='intro-trio'&&openingTutorialStep(save)==='blessing'){guideMainPlot();return;}
    if(!admin.active&&(save.healthFraction??1)<=0){toast('Bạn cần tới trạm y tế để trị thương trước khi giao chiến.');return;}
    const r=REGIONS[save.village],id=save.village;
    const departureTrial=kind==='boss'&&id==='earth';
    if(!admin.active&&kind==='boss'&&(!WAR_VILLAGES.includes(id)&&!departureTrial||!canProgressPlot(save,id))){guideMainPlot();return;}
    if(!admin.active&&kind==='village-event'){const event=currentVillageEvent(save);if(!event?.battle||event.step!==details.eventStep||!canProgressPlot(save,id)){guideMainPlot();return;}}
    const guardPost=kind==='village-guard'?world.interactives.find(i=>i.kind==='village-guard'&&i.id===details.guardId):null,guardRole=guardPost?.guardRole||details.guardRole;
    if(guardPost?.occupation)details={...details,occupation:true,element:guardPost.element,name:guardPost.label};
    if((kind==='boss'||kind==='village-guard'&&guardRole==='guardian'&&!details.occupation)&&guardianStoryDialog())return;
    if(kind==='boss'){
    if(!admin.active&&save.bosses[id])return;
    if(departureTrial&&!admin.active&&world.interior?.id!=='earth-council-hall'){setObjectiveMarker(campaignMarker(),'campaign');return;}
    if(id!=='nameless'&&!admin.active&&!departureTrial){
      if(!guardianOrdered(save)){guardianGateDialog();return;}
      if(nextGuardianGuard(save)){startGuardianGuard();return;}
      if(world.interior?.kind!=='council'){setObjectiveMarker(campaignMarker(),'campaign');return;}
    }

  }
    if(kind==='sidequest'){
      const q=villageSidequests(id).find(q=>q.id===details.questId);
      if(!q||q.type!=='combat'||save.story.sidequests[q.id]!==1||sidequestDone(save,q))return;
    }
    if(!admin.active&&kind==='intro-trio'&&save.story.stage!=='guardian')return;
    const profile=encounterProfile(save,kind==='infiltrator'?'village-guard':guardRole==='guardian'||details.occupation?'guardian-guard':kind,details.element||id);
    encounter={kind,village:id,name:kind==='boss'?r.boss.name:kind==='intro-trio'?'Ba ninja đột kích':'Ninja phá hoại',...profile,...details,...(guardRole?{guardRole}:{}),...(kind==='boss'?{bossId:r.boss.id,guardianName:r.boss.guardian}:{}),...(kind==='intro-trio'?{...INTRO_SQUAD[0],village:id,name:'Ba ninja Hỏa · Thủy · Lôi',squad:INTRO_SQUAD.map(n=>({...n}))}:{})};
    if(departureTrial){encounter.friendlyTrial=true;encounter.name='Trưởng làng Thổ';}
    // Authored event profiles may customize combat, but all enemies obey the same seal cadence.
    if(!encounter.storyBoss&&kind!=='infiltrator')for(const key of ['baseSealDelay','sealSpeedMultiplier','sealDelay'])encounter[key]=profile[key];
    if(encounter.squad)encounter.squad=encounter.squad.map(n=>({...n,...enemySealTiming(profile.rank,'random')}));
    if(kind==='arena'){
      const match=pendingTournamentMatch(save.arena);if(save.village!=='wood'||world.interior||!match||details.tournamentRun!==save.arena.run||details.tournamentMatch!==match.id){encounter=null;return;}
      encounter.tournamentStats={...combatStats(save.progression),elementBonuses:{...equipmentState(save).armguard.bonuses}};encounter.baseSealDelay=encounter.sealDelay=.9;encounter.sealSpeedMultiplier=1;encounter.tournamentRound=match.round;encounter.rewardAlreadyClaimed=save.arena.rewardClaimed;
    }
    if(kind==='village-event'&&!encounter.storyBoss&&!encounter.storyBeast){const scale=1+Math.max(0,(encounter.rank||1)-1)*.08;encounter.hp=Math.round(encounter.hp/BOT_HEALTH_SCALE*scale)*BOT_HEALTH_SCALE;encounter.damageMultiplier*=scale;if(encounter.squad)encounter.squad=encounter.squad.map(n=>({...n,hp:Math.round(n.hp/BOT_HEALTH_SCALE*scale)*BOT_HEALTH_SCALE,damageMultiplier:n.damageMultiplier*scale}));}
    encounter=encounter.storyBoss||encounter.storyBeast?{...configureOpponent(storyBossProfile(encounter)),kind:'village-event',village:id}:configureOpponent(encounter);encounter.admin=admin.active;encounter.forced=retreatLocked();
    encounter.field=kind!=='arena';
    const trigger=guardPost||world.interactives.find(i=>i.id===(details.infiltrationId||details.questId))||
      (kind==='village-event'?world.interactives.find(i=>i.kind==='village-event'):null)||dialogueItem;
    startEncounter(trigger);
  }
  function finishBattle(victory,drop){
    if(encounter?.road){
      onReturn();encounter=null;setPhase('road');road.finish(victory,drop);return;
    }
    if(!encounter||loading)return;
    const finish=()=>{
      const battle=encounter,gold=save.gold;
      onReturn();fieldBattle=false;world.setFieldCombat();world.hero.resetCombat();
      const sparring=battle.kind==='lotus-duel'||isEarthDepartureTrial(battle);
      const rollback=!victory&&battle.kind!=='arena'&&!sparring&&!!save.checkpointSave;
      resolveBattle(save,battle,victory);
      if(!victory&&!sparring&&battle.kind!=='arena'&&!rollback)save.healthFraction=1;
      if(battle.infiltrationId||!battle.field||!victory)world.clearEnemy(battle.infiltrationId);
      cooldown=battle.kind==='infiltrator'?12:90;distance=0;encounter=null;
      enter(true,{reuseWorld:!rollback,preserveHero:!rollback&&(victory||battle.kind==='arena'||sparring),keepControls:!!battle.field&&victory});
      if(battle.kind==='arena'){
        const newlyRewarded=save.arena.rewardClaimed&&!battle.rewardAlreadyClaimed;
        if(save.arena.status==='champion'&&newlyRewarded){dialogueItem=null;dialog('TRAO GIẢI · QUÀ TẶNG BẤT NGỜ','Bộ Giáp Thần Ninja Cực Phẩm','Trọng tài trao cho nhà vô địch bộ giáp và giáp tay lục sẫm viền vàng: áo giảm 10% sát thương mọi hệ, giáp tay tăng 10% sát thương mọi hệ. Trang bị đã được thêm vào hành trang.',[['Nhận phần thưởng',closeDialog]]);return;}
        toast(save.arena.status==='active'?(victory?'Chiến thắng · Gặp trọng tài để đấu trận tiếp theo':'Thất bại · Bạn vẫn còn cơ hội trong vòng bảng'):save.arena.status==='champion'?'Bạn đã vô địch · Có thể đăng ký lượt mới':'Đã bị loại · Nhiệm vụ thi đấu hoàn thành · Có thể đăng ký lượt mới');return;
      }
      if(admin.active){toast('ADMIN · Kết quả giao chiến chỉ áp dụng trong phiên thử nghiệm');return;}
      if(battle.kind==='lotus-duel'){
        if(victory)fireRescueScene();
        else showBattleAftermath(CINEMATIC_ROUTE.ui.regroup,campaignLines([['lotusKeeper',CINEMATIC_ROUTE.ui.lotusRetry]],save,'fire'));
        return;
      }
      if(companionUnconscious(save)){
        const next=()=>{closeDialog();guideMainPlot();};
        if(isMajorBattle(battle)){
          showBattleAftermath(CINEMATIC_ROUTE.ui.regroup,campaignLines([['hero',CINEMATIC_ROUTE.ui.companionRecovery]],save),next);
        }else next();
        return;
      }
      if(isEarthDepartureTrial(battle)){
        dialogueItem=null;dialog(EARTH_DEPARTURE_TRIAL.title,victory?'Sẵn sàng ra khơi':'Hãy chuẩn bị rồi thử lại','',victory?[['Nhận bản thiết kế và tới bến thuyền',()=>{acceptAlliance(save,'earth');refreshStory();followCampaign();}],['Ở lại chuẩn bị',closeDialog,true]]:[['Thử lại',()=>offerBattle('boss')],['Chuẩn bị thêm',closeDialog,true]],{script:campaignLines(victory?EARTH_DEPARTURE_TRIAL.victory:EARTH_DEPARTURE_TRIAL.defeat,save,'earth'),requireComplete:true,cinematic:true});return;
      }
      if(victory&&battle.kind==='village-guard'&&battle.guardianChain){
        if(nextGuardianGuard(save)){setObjectiveMarker(campaignMarker(),'campaign');return;}
        const next=()=>{closeDialog();setObjectiveMarker(campaignMarker(),'campaign');};
        showBattleAftermath(battle.name,[{speaker:guardianSpeaker(battle.village),text:CINEMATIC_ROUTE.ui.guardStandDown}],next);
        return;
      }
      if(victory&&battle.kind==='village-event'){
        if(battle.storyBattle==='fire-jail'&&fireRescueScene())return;
        if(isMajorBattle(battle))battleAftermath(battle);
        else {setObjectiveMarker(campaignMarker(),'campaign');toast(campaignObjective(save).title);}
        return;
      }
      if(!victory&&isMajorBattle(battle)){
        const script=campaignLines([[save.village==='nameless'?'mother':'chief',CINEMATIC_ROUTE.ui.regroupLine]],save);
        showBattleAftermath(CINEMATIC_ROUTE.ui.regroup,script);return;
      }
      if(victory&&battle.kind==='intro-trio'&&openingTutorialStep(save)==='treatment'){
        dialogueItem=null;
        const next=()=>{closeDialog();followCampaign();};
        dialog(PLOT.chapters[0],campaignObjective(save).title,'',[['Tới trạm y tế',next]],{
          script:campaignLines([...PLOT.guardianSaved,['chief',openingClinicLine()]],save,'nameless'),cinematic:true,handoff:next,
          direction:{2:{reaction:true},3:{gesture:'reflect'},[PLOT.guardianSaved.length]:{shot:'single',gesture:'reassure',step:.45}}});return;
      }
      if(victory&&battle.kind==='intro-trio'&&save.story.fieldRouteRevision===FIELD_ROUTE_REVISION){
        openingDispatch(PLOT.guardianSaved);return;
      }
      if(victory&&battle.kind==='intro-trio'){dialogueItem=null;dialog(PLOT.chapters[0],'Mảnh lõi của Vô Danh Thú','',[['Nhận mảnh lõi và trở về báo cáo',()=>{closeDialog();followCampaign();}]],{script:campaignLines(PLOT.guardianSaved,save,'nameless'),requireComplete:true,cinematic:true});return;}
      if(victory&&battle.kind==='boss'&&WAR_VILLAGES.includes(battle.village)){
        const next=()=>{closeDialog();setObjectiveMarker(campaignMarker(),'campaign');};dialogueItem=null;
        dialog(PLOT.villages[battle.village].title,campaignObjective(save).title,'',[[CINEMATIC_ROUTE.ui.continue,next]],{script:campaignLines(PLOT.chiefAfter[battle.village],save,battle.village),cinematic:true,handoff:next});return;
      }
      toast(victory?(battle.kind==='boss'?'Thủ lĩnh đã khuất phục · Nhận sách kỹ năng và kinh nghiệm hệ · Mở Tu luyện để học':('Chiến thắng · '+(save.gold>gold?'+'+(save.gold-gold)+' xu · ':'')+'Đã nhận kinh nghiệm hệ.')):`Bạn đã hồi sinh tại ${village(save.checkpoint).name}.`);
    };
    return encounter.field&&(victory||encounter.kind==='lotus-duel'||isEarthDepartureTrial(encounter))?finish():runLoading('Đang trở lại hành trình…',finish);
  }
  function advanceFieldPursuit(dt,enemyPosition,fighter,beforeRetreat){
    const battle=encounter,pursuit=battle?.pursuit;
    if(!fieldBattle||!pursuit)return false;
    const hero=world.hero.root.position;
    if(updatePursuit(pursuit,dt,enemyPosition,hero,world.vision.sees(enemyPosition,hero)))return false;
    const disengagePosition=enemyPosition.clone();
    beforeRetreat(battle.infiltrationId||battle.guardId);
    onReturn();
    fieldBattle=false;encounter=null;world.setFieldCombat();world.hero.resetCombat();
    world.disengage(battle,disengagePosition,fighter);
    refresh();persist();toast('Đối thủ đã ngừng truy đuổi.');
    return true;
  }
  function syncFieldPatience(enemy){
    if(phase!=='explore'||loading||document.body.classList.contains('paused')||world.storyCamera.active){renderPatience([]);return;}
    if(fieldBattle){
      const pursuit=encounter?.pursuit;
      renderPatience(pursuit&&enemy?[{...enemy,id:'battle',patience:pursuit.left,inCombat:true}]:[]);
    }else renderPatience(world.roadTargets().filter(t=>t.patience>0||t.pursuit.returning&&t.pursuit.fighter));
  }
  function cancelBattle(){
    if(encounter?.road){onReturn();encounter=null;setPhase('road');road.show();return;}if(loading)return false;if(retreatLocked()){toast('Đối thủ đã áp sát · Phải hoàn tất giao chiến');return false;}return runLoading('Đang trở lại hành trình…',()=>{onReturn();const guardId=encounter?.guardId;encounter=null;cooldown=60;world.clearEnemy();if(guardId){world.dismissGuard(guardId);setPhase('explore');refresh();persist();}else enter(true,{reuseWorld:true});return true;});}
  function openAtlas(){if(phase!=='explore'||fieldBattle)return;path=[];action=null;world.destination.visible=false;atlasSelection=save.village;setPhase('atlas');renderAtlas();}
  function renderAtlas(){const objective=campaignObjective(save),next=objective.targetKind==='complete'?null:objective.targetVillage,gate=next&&gateToward(next);
    $('atlasCampaignRoute').innerHTML=atlasCampaignRoute(VILLAGES,save.village,next,gate?.id,VILLAGES.filter(v=>plotVillageComplete(save,v.id)).map(v=>v.id));
    const v=village(atlasSelection),current=village(save.village),adjacent=current.links.includes(v.id),here=v.id===save.village,access=travelAccess(v.id);root.querySelectorAll('[data-region]').forEach(g=>{g.classList.toggle('selected',g.dataset.region===v.id);g.classList.toggle('visited',save.visited.includes(g.dataset.region));g.classList.toggle('locked',!travelAccess(g.dataset.region).allowed);});$('atlasPosition').innerHTML=`<circle cx="${current.x-6}" cy="${current.y-4}" r="1.25" fill="#fff2c9" stroke="#203c40" stroke-width=".5"/>`;
    $('atlasDetail').innerHTML=`<span class="atlas-detail-glyph" style="--biome:${v.color}">${v.glyph}</span><div class="journey-kicker">${here?'BẠN ĐANG Ở ĐÂY':save.visited.includes(v.id)?'ĐÃ KHÁM PHÁ':'CHƯA KHÁM PHÁ'}</div><h3>${v.name}</h3><h4>${v.title}</h4><p>${v.desc}</p><div class="atlas-save">◇ ${save.checkpoint===v.id?'Điểm hồi sinh hiện tại':save.activated.includes(v.id)?'Đã kích hoạt ấn hồi sinh':'Ấn hồi sinh chưa kích hoạt'}</div><button id="atlasGo" class="journey-primary" ${!here&&(admin.active||adjacent)?'':'disabled'}>${here?'Vùng đất hiện tại':admin.active?'Dịch chuyển tới làng này ↗':adjacent?(travelKind(current.id,v.id)==='dock'?'Đi tới bến thuyền ⚓':'Đi tới cổng làng ↗'):'Hãy đi qua làng liền kề'}</button><small>KẾT NỐI VỚI</small><div class="atlas-neighbors">${v.links.map(id=>`<button data-neighbor="${id}">${travelKind(v.id,id)==='dock'?'⚓ ':'↗ '}${village(id).name}</button>`).join('')}</div>`;
    if(!access.allowed){$('atlasGo').disabled=true;$('atlasGo').textContent='Chưa mở trong chương hiện tại';const reason=document.createElement('p');reason.className='atlas-lock-reason';reason.textContent=access.reason;$('atlasGo').after(reason);}
    $('atlasGo').onclick=()=>{if(!travelAccess(v.id).allowed)return;if(admin.active){adminVisit(v.id);return;}setPhase('explore');moveToItem(world.interior?findJourneyItem('interior-exit'):world.gates.find(g=>g.id===v.id));};root.querySelectorAll('[data-neighbor]').forEach(b=>b.onclick=()=>{atlasSelection=b.dataset.neighbor;renderAtlas();});
  }
  function enteredHeroName(){const input=$('heroName');input.value=input.value.trim();return input.reportValidity()?input.value:null;}
  const restartDialog=$('newJourneyDialog');let pendingHero=null;
  const chooseStage=createPracticeRoadPicker();
  let practiceStage=0,practiceName;
  function planPractice(){
    chooseStage(stored?.road?.n||1,n=>{
      practiceName=$('heroName').value.trim()||save.hero.name;
      practiceStage=n;
      setPhase('duel');onDuel(n);
    });
  }
  function startPractice(ids){
    if(!practiceStage||phase!=='duel')return;
    const data=practiceRoad(practiceName,practiceStage,ids);
    practiceStage=0;
    launchRoad(data);
  }
  function changePracticeStage(){
    if(practiceStage){
      chooseStage(practiceStage,n=>{practiceStage=n;$('practiceStep').textContent=tr('step')+' '+n;},'trainingStage');
      return;
    }
    if(!save.road?.practice)return;
    chooseStage(save.road.n,n=>{
      if(encounter){onReturn();encounter=null;}
      const next=practiceRoad(save.hero.name,n,save.fieldLoadout);
      next.progression.attributes={...save.progression.attributes};
      launchRoad(next);
    },'trainingStart');
  }
  const road=createRoad({
    changePracticeStage,
    roadVillage,explorationQuality,onPanel:handleRoadPanel,
    write(data){
      if(data.road.practice)return true;
      stored=data;
      try{localStorage.setItem(ROAD_KEY,JSON.stringify(data));return true;}catch{return false;}
    },
    sign:onRoadSign,
    home(){setPhase('home');},
    battle(profile,direct){
      onLoadJourney(save.learnedSpells,save.fieldLoadout);
      encounter=profile;onBattle(profile,direct);
    }
  });
  $('homeAdmin').hidden=true;
  $('newJourneyWarning').textContent=tr('confirm');
  const title=createTitleScene();
  function launchRoad(data){
    if(loading)return;
    save=data;encounter=null;fieldBattle=false;
    setPhase('road');road.start(save);road.persist();
  }
  function startNewJourney(hero){launchRoad(newRoad(hero.name));}
  $('heroForm').onsubmit=e=>{e.preventDefault();if(admin.active){toast('Thoát admin trước khi tạo hành trình mới.');return;}const name=enteredHeroName();if(!name)return;const hero={name};if(stored){pendingHero=hero;if(!restartDialog.open)restartDialog.showModal();return;}startNewJourney(hero);};
  $('cancelNewJourney').onclick=()=>restartDialog.close();
  restartDialog.addEventListener('close',()=>{pendingHero=null;});
  $('confirmNewJourney').onclick=()=>{if(!restartDialog.open||!pendingHero)return;const hero=pendingHero;pendingHero=null;restartDialog.close();startNewJourney(hero);};
  $('continueJourney').onclick=()=>{
    const name=enteredHeroName();if(!stored||!name)return;
    stored.hero.name=name;launchRoad(stored);
  };
  $('duelMode').onclick=planPractice;$('journeyHomeLink').onclick=e=>{e.preventDefault();menu();};
  $('openAtlas').onclick=openAtlas;$('closeAtlas').onclick=closeDialog;$('journeyMenu').onclick=menu;$('openJournal').onclick=openJournal;$('closeJournal').onclick=closeDialog;$('campaignTrack').onclick=followCampaign;
  function checkpointInfo(){const p=checkpointSummary(save);return p?.source==='manual'?{...p,canRestore:!admin.active&&!loading,description:village(p.village).name+' · '+p.label+' · '+new Date(p.savedAt).toLocaleString()}:null;}
  function restoreLastCheckpoint(){
    if(loading||admin.active||save.checkpointSave?.source!=='manual')return false;
    return runLoading('Đang khôi phục bản lưu tại ấn…',()=>{onReturn();onFieldReset();fieldBattle=false;world.setFieldCombat();encounter=null;restoreCheckpoint(save);world.clearEnemy();cooldown=45;distance=0;intrusionCooldown=0;enter(true,{reuseWorld:false,preserveHero:false});toast('Đã trở về trạng thái lưu tại ấn');return true;});
  }
  function menu(){if(phase!=='explore')return;if(fieldBattle){onFieldPause();return;}dialog('HÀNH TRÌNH ĐÃ LƯU','Dừng chân một lát','Nếu mắc ở cửa hoặc góc đá, chọn Thoát kẹt để trở lại chỗ đứng an toàn gần nhất. Bạn không mất máu, xu hay tiến trình.',[['Tiếp tục',closeDialog],[admin.active?'Công cụ admin':'Bật chế độ admin',()=>admin.active?openAdmin():setAdminEnabled(true),true],['Trở về điểm lưu',()=>window.dispatchEvent(new Event('anhoa:checkpoint-settings')),true],['Cài đặt âm thanh',()=>window.dispatchEvent(new Event('anhoa:audio-settings')),true],...(!admin.active&&save.story.fieldRouteRevision!==FIELD_ROUTE_REVISION?[[FIELD_ROUTE.ui.enable,()=>{enableFieldRoute(save);refreshStory();toast(FIELD_ROUTE.ui.enabled);},true]]:[]),...(document.body.classList.contains('android-ui')?[['Tùy chỉnh giao diện',()=>window.dispatchEvent(new Event('anhoa:mobile-layout')),true]]:[]),['Thoát kẹt',()=>{held.clear();sprinting=false;momentum.x=momentum.z=0;path=[];journeyLegs=[];automaticJourney=false;action=null;world.recoverHero();cooldown=60;closeDialog();persist();toast('Đã trở lại vị trí đứng an toàn.');},true],['Về màn hình chính',()=>{persist();setPhase('home');$('continueJourney').hidden=false;},true]]);
    explorationQuality.className='journey-secondary';
    $('dialogActions').firstElementChild.after(explorationQuality);
  }
  $('nearbyAction').onclick=()=>{const item=nearest();if(item)interact(item);};
  root.querySelectorAll('[data-region]').forEach(g=>{const select=()=>{atlasSelection=g.dataset.region;renderAtlas();};g.onclick=select;g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();select();}};});
  function nearest(){
    if(world.spellArena)return null;
    if(world.riding)return null;
    const candidates=world.interactives.filter(i=>!i.depleted&&!['landmark','gate'].includes(i.kind)&&(!['village-guard','roamer'].includes(i.kind)||i.revealed&&world.vision.visible(i.x,i.z,i.y))&&(i.kind!=='boss'||admin.active||!save.bosses[save.village])).map(i=>({i,d:itemDistance(i)}));
    return candidates.filter(({d})=>d<=INTERACTION_RANGE).sort((a,b)=>Number(['field-task','side-story-task'].includes(b.i.kind))-Number(['field-task','side-story-task'].includes(a.i.kind))||Number(a.i.kind==='companion')-Number(b.i.kind==='companion')||a.d-b.d)[0]?.i;
  }
  const thirdPersonMouse=()=>world.cameraView==='third-person'&&!document.body.classList.contains('android-ui');
  function rememberPointer(e){pointerLocation=[e.clientX,e.clientY];manualFieldCamera=true;}
  function storyFightTarget(item){
    if(!item)return false;
    if(item.kind==='intro-guardian')return save.story.stage==='guardian';
    if(item.kind==='boss')return !save.bosses[save.village];
    if(item.kind==='village-event')return !!currentVillageEvent(save)?.battle;
    if(item.kind==='village-guard')return item.guardRole==='guardian'||item.guardRole==='jailer'&&save.village==='fire'&&villageEventStep(save,'fire')<2;
    if(item.id===summitKeeperId)return fireRescueMission(save)?.task?.action==='duel';
    return item.kind==='npc'&&!save.bosses[save.village]&&(WAR_VILLAGES.includes(save.village)||
      world.interior?.kind==='council'&&save.village==='earth'&&earthDepartureTrialPending(save));
  }
  function challengeNearby(){
    if(phase!=='explore'||fieldBattle)return false;
    const target=nearest();
    if(!storyFightTarget(target))return false;
    interact(target);return true;
  }
  function pointerEnemy(x,y){
    if(phase!=='explore'||document.body.classList.contains('paused'))return null;
    if(fieldBattle)return onFieldTarget(x,y);
    if(world.riding||world.spellArena)return null;
    const targets=world.interior||world.surface?[]:world.roadTargets();
    for(const entry of world.interactives){
      if(!storyFightTarget(entry)||itemDistance(entry)>18||!world.vision.visible(entry.x,entry.z,entry.y))continue;
      const height=entry.kind==='boss'?5:3;
      targets.push({entry,pos:[entry.x,(entry.y??world.heightAt(entry.x,entry.z))+height*.55,entry.z],height});
    }
    return world.pointerActor(x,y,canvas,targets);
  }
  function attackPointerEnemy(target,shuriken=false){
    if(target.entry){
      if(storyFightTarget(target.entry)){interact(target.entry);return;}
      if(shuriken&&!ammoCount(save.equipment)){toast('Hết phi tiêu · Rút lui về cửa hàng để tiếp tế.');return;}
      if(target.pursuit?.returning){onFieldAttack(target,shuriken);return;}
      const battle=roadEncounter(target.entry);
      offerBattle(battle.kind,{...battle,targeted:true});
      if(fieldBattle)onFieldAttack(undefined,shuriken);
    }else onFieldAttack(target,shuriken);
  }
  function syncFieldCursor(){
    const target=pointerOnCanvas&&pointerLocation&&!cameraDrag&&pointerEnemy(...pointerLocation);
    canvas.classList.toggle('field-attack-cursor',!!target);
  }
  function moveOnGround(point){
    if(!point||world.riding)return false;
    const p=world.hero.root.position,nav=world.navigationBlocked(world.surface);
    const way=findPath([p.x,p.z],point,nav,{smooth:true});
    if(!way.length)return false;
    path=way;journeyLegs=[];automaticJourney=false;action=null;
    world.destination.position.set(point[0],world.heroHeightAt(...point)+.12,point[1]);world.destination.visible=true;
    return true;
  }
  function stopFieldPath(){path=[];journeyLegs=[];automaticJourney=false;action=null;world.destination.visible=false;}
  canvas.addEventListener('pointerdown',e=>{
    if(phase!=='explore'||cameraDrag||![0,2].includes(e.button)||document.body.classList.contains('paused'))return;
    focusGame();world.unlockAudio();e.preventDefault();
    if(e.button===2){
      if(thirdPersonMouse()){rememberPointer(e);onPointerAim();}
      const target=pointerEnemy(e.clientX,e.clientY);
      if(target){attackPointerEnemy(target,e.ctrlKey);return;}
      onFieldMove();
      moveOnGround(world.pick(e.clientX,e.clientY,canvas));return;
    }
    cameraDrag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,mouse:e.pointerType==='mouse'};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('contextmenu',e=>{if(phase==='explore')e.preventDefault();});
  canvas.addEventListener('pointermove',e=>{
    if(phase!=='explore')return;
    if(!cameraDrag){
      if(e.pointerType==='mouse'){
        pointerOnCanvas=true;pointerLocation=[e.clientX,e.clientY];
        if(thirdPersonMouse()){rememberPointer(e);onPointerAim();}
        syncFieldCursor();
      }
      return;
    }
    const drag=cameraDrag;
    if(e.pointerId!==drag.id)return;
    if(drag.mouse&&!(e.buttons&1)){releaseLook();return;}
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<4)return;
    drag.moved=true;canvas.classList.add('camera-dragging');
    if(thirdPersonMouse()){rememberPointer(e);onPointerAim();}
    else manualFieldCamera=true;
    world.orbit(dx,dy);drag.x=e.clientX;drag.y=e.clientY;
  });
  const endCameraDrag=e=>{
    const drag=cameraDrag;
    if(!drag||drag.id!==e.pointerId||(e.type==='pointerup'&&e.button!==0))return;
    releaseLook();
    if(e.type==='pointerup'&&drag.mouse){
      pointerOnCanvas=e.target===canvas;pointerLocation=[e.clientX,e.clientY];
      if(thirdPersonMouse()){rememberPointer(e);onPointerAim();}
      syncFieldCursor();
    }
  };
  window.addEventListener('pointerup',endCameraDrag);window.addEventListener('pointercancel',endCameraDrag);canvas.addEventListener('lostpointercapture',endCameraDrag);
  canvas.addEventListener('pointerleave',()=>{pointerOnCanvas=false;syncFieldCursor();});
  canvas.addEventListener('wheel',e=>{if(phase==='explore'){e.preventDefault();world.zoom(e.deltaY);}},{passive:false});
  window.addEventListener('keydown',e=>{if($('shurikenPurchase').open||inventoryPopup.open||villageMapDialog.open||tournamentBoard.isOpen)return;const key=physicalKey(e);if(textInputTarget(e.target)||e.ctrlKey||e.metaKey||e.altKey)return;
    if(phase==='explore'&&['arrowup','arrowleft','arrowdown','arrowright'].includes(key)){
      if(!e.repeat)onFieldMove();
      held.add(key);e.preventDefault();return;
    }
    if(phase==='explore'&&onFieldKey(e,key))return;
    if(phase==='explore'&&(key===' '))e.preventDefault();
    if(key==='3'&&!e.repeat&&['explore','progression','equipment','shop'].includes(phase)){e.preventDefault();if(phase==='equipment')closeDialog();else openEquipment();}
    if(key==='2'&&!e.repeat&&['explore','progression','equipment','shop'].includes(phase)){e.preventDefault();if(phase==='progression')closeDialog();else{if(phase==='shop')closeDialog();openProgression();}}
  });
  window.addEventListener('keyup',e=>releaseMovementKeys(held,e));
  function resetMovement(){held.clear();touchHeld.clear();sprinting=false;mobileAutoRun=false;momentum.x=momentum.z=0;}
  window.addEventListener('blur',()=>{resetMovement();releaseLook();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){resetMovement();releaseLook();}});
  document.addEventListener('focusin',e=>{if(textInputTarget(e.target))resetMovement();});
  window.addEventListener('beforeinput',e=>{if(phase==='explore'&&!textInputTarget(e.target))e.preventDefault();},{capture:true});
  window.addEventListener('keydown',e=>{if(villageMapDialog.open){if(!e.repeat&&physicalKey(e)==='n'&&!textInputTarget(e.target)){e.preventDefault();villageMapDialog.close();}return;}if(tournamentBoard.isOpen)return;if(restartDialog.open||$('shurikenPurchase').open||inventoryPopup.open)return;if(phase==='peace-ceremony'){if(!document.getElementById('peaceCeremony').contains(e.target))e.preventDefault();return;}if(phase==='opening'){opening.keydown(e);return;}if(world.storyCamera.active){sceneControls.keydown(e);return;}if(phase==='treatment'){e.preventDefault();if(physicalKey(e)==='escape')stopClinicTreatment();return;}if(['transition','boarding'].includes(phase)){e.preventDefault();return;}if(['duel','combat','loadout'].includes(phase)||textInputTarget(e.target)||e.ctrlKey||e.metaKey||e.altKey)return;if(e.repeat)return;const k=physicalKey(e);if(e.defaultPrevented)return;if(k==='m'&&['explore','atlas'].includes(phase)){e.preventDefault();if(phase==='atlas')closeDialog();else openAtlas();return;}if(k==='n'&&phase==='explore'){e.preventDefault();openVillageMap();return;}if(k==='i'&&['explore','journal'].includes(phase)){e.preventDefault();if(phase==='journal')closeDialog();else openJournal();}if(k==='escape'){e.preventDefault();if(retreatLocked()&&!fieldBattle){toast('Đối thủ đã áp sát · Phải hoàn tất giao chiến');return;}if(['dialog','atlas','journal','progression','equipment','shop','admin'].includes(phase)){const retreat=!!encounter;if(encounter?.guardId)world.dismissGuard(encounter.guardId);encounter=null;if(retreat){world.clearEnemy();cooldown=90;distance=0;}closeDialog();}else menu();}if(k==='b'&&phase==='explore'&&!fieldBattle){e.preventDefault();const i=nearest();if(i)interact(i);}});
  window.addEventListener('resize',()=>{world.resize();if(!$('equipmentScreen').hidden)heroPreview.show($('heroPreview'),equipmentState(save));});window.addEventListener('pagehide',()=>{if(!loading&&phase!=='boarding'&&phase!=='home'&&phase!=='duel')persist();});
  function update(dt,heroPose=null){
    tickRewards(dt);
    if(phase==='boarding'){
      const trip=world.advanceBoarding(dt);world.update(dt,!!trip?.walking,false,true);
      if(trip?.complete){
        if(trip.incoming){boardingTarget=null;setPhase('explore');$('journeyTravel').hidden=true;refresh();persist();cooldown=35;distance=0;toast('Đã cập bến · '+village(save.village).name);}
        else {const target=boardingTarget;boardingTarget=null;arriveVillage(target);}
      }else if(trip){$('journeyTravel').hidden=false;$('journeyTravel').textContent=(trip.stage==='boarding'?'Đang lên thuyền · ':trip.stage==='outbound'?'Thuyền đang rời bến · ':trip.stage==='inbound'?'Thuyền đang vào bến · ':'Đang xuống thuyền · ')+village(trip.incoming?save.village:boardingTarget).name;}
      return;
    }
    if(loading||['duel','combat'].includes(phase))return;
    if(phase==='opening'){world.update(dt,false,false,true);opening.update(dt);return;}
    peaceCeremony.update(dt);time+=dt;sceneDialogue.update(dt);let moving=false;
    if(phase==='dialog'&&sceneHandoff){sceneHandoff.left-=dt;if(sceneHandoff.left<=0){const {run}=sceneHandoff;sceneHandoff=null;run();}}
    if(phase==='treatment'){
      treatmentRemaining=Math.max(0,treatmentRemaining-dt);
      if(companionTreatment){treatCompanion(save,dt);updateCompanionTreatmentUI();saveTimer+=dt;if(saveTimer>=5)persist();}
      world.update(dt,false,false,false);
      if(treatmentRemaining<=0){
        const openingTreatment=!admin.active&&save.village==='nameless'&&openingTutorialStep(save)==='treatment';
        $('companionTreatmentPanel').hidden=true;
        save.healthFraction=1;refillFlask(save);healCompanion(save);
        if(openingTreatment)save.story.openingTutorial.treated=true;
        world.syncVillageEvents(save);setPhase('explore');persist();refresh();
        toast(companionTreatment?'Hạ Ly đã tỉnh lại · Có thể tiếp tục tuyến truyện chính':'Đã trị thương và nạp đầy bình thuốc.');
        companionTreatment=false;
        if(openingTreatment&&save.story.fieldRouteRevision===FIELD_ROUTE_REVISION)openingDispatch();
      }
      return;
    }
    if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('journeyToast').hidden=true;}
    if(phase==='explore'&&!tournamentBoard.isOpen){
      cooldown=Math.max(0,cooldown-dt);mineCooldown=Math.max(0,mineCooldown-dt);saveTimer+=dt;if(world.syncMines(save))refresh();
      const turning=steerCamera(dt);
      const {forward,side}=movementInput();
      const beforeGate=world.hero.root.position.clone();
      if(world.riding){const completed=world.advanceTraversal(dt*(world.traversalState().automatic?companionMoveMultiplier(save):1),forward,automaticJourney);if(completed){persist();if(waypoint)markWaypoint(waypoint,waypointSource);}}
      else if(!heroPose?.swordMotion){
        const dash=onExploreDash(dt);
        if(dash){
          path=[];journeyLegs=[];automaticJourney=false;action=null;world.destination.visible=false;
          const delta=world.moveHero(...dash);moving=Math.hypot(delta.x,delta.z)>.001;distance+=Math.hypot(delta.x,delta.z);if(moving)faceTravel(...dash,dt);
        }else if(forward||side||turning||save.village==='ice'&&Math.hypot(momentum.x,momentum.z)>.015){
          path=[];journeyLegs=[];automaticJourney=false;action=null;world.destination.visible=false;const axes=world.movementAxes(),dx=axes.forward[0]*forward+axes.right[0]*side,dz=axes.forward[1]*forward+axes.right[1]*side,length=Math.hypot(dx,dz)||1,speed=onMoveSpeed(ADVENTURE_RUN_SPEED*companionMoveMultiplier(save)),blend=save.village==='ice'?1-Math.exp(-dt*(forward||side?9:5.5)):1;
          momentum.x+=(dx/length*speed-momentum.x)*blend;momentum.z+=(dz/length*speed-momentum.z)*blend;
          const delta=world.moveHero(momentum.x*dt,momentum.z*dt);if(Math.abs(delta.x)<.0001)momentum.x=0;if(Math.abs(delta.z)<.0001)momentum.z=0;moving=Math.hypot(delta.x,delta.z)>.001;if(moving){faceTravel(dx,dz,dt);distance+=Math.hypot(delta.x,delta.z);}
        }
        nextJourneyLeg();
        if(path.length){
          const speed=onMoveSpeed(ADVENTURE_RUN_SPEED*companionMoveMultiplier(save)),p=world.hero.root.position;
          let remaining=speed*dt;
          while(path.length&&remaining>.001){
            const target=path[0],dx=target[0]-p.x,dz=target[1]-p.z,d=Math.hypot(dx,dz);
            if(d<=.015){path.shift();continue;}
            const step=Math.min(d,remaining),delta=world.moveHero(dx/d*step,dz/d*step),travelled=Math.hypot(delta.x,delta.z);
            if(travelled>.001){moving=true;distance+=travelled;faceTravel(dx,dz,step/speed,true);}
            remaining-=step;
            if(Math.hypot(target[0]-p.x,target[1]-p.z)<=.015)path.shift();
            else if(step>.01&&travelled<step*.1){
              if(!replanWalkingLeg(p)){const wasAutomatic=automaticJourney;stopFieldPath();if(wasAutomatic)toast('Địa hình chắn lối. Hãy tìm bến bè hoặc đường leo.');}
              break;
            }
          }
          if(!path.length){if(!automaticJourney)world.destination.visible=false;nextJourneyLeg();}
        }
      }
      if(phase!=='explore'||loading)return;
      const p=world.hero.root.position;
      if(moving&&!world.spellArena&&!world.interior&&!world.riding&&!world.surface){
        const gate=crossedRoadGate(world.gates,beforeGate,p,world.heightAt);
        if(gate){interact(gate);return;}
      }
      if(!world.interior&&!world.riding&&!world.surface&&(save.healthFraction??1)>0){
        const intruder=world.caughtInfiltrator();
        if(randomEnabled&&intruder&&itemDistance(intruder)<7&&world.vision.sees(intruder,p)){
          offerBattle('infiltrator',infiltratorEncounter(save,intruder));if(fieldBattle)return;
        }
        world.advanceGuards(dt,randomEnabled&&save.learnedSpells.length>0,plotHostile(save));
        const sentry=world.caughtGuard();
        if(sentry&&world.vision.sees(sentry,p)){
          offerBattle('village-guard',{guardId:sentry.id,name:sentry.label,element:sentry.element,occupation:!!sentry.occupation});
          if(phase!=='explore'||fieldBattle)return;
        }
      }
      if(approachStory(moving))return;
      const task=world.spellArena||world.riding||world.surface?null:world.fieldRoute.update(dt,time);
      if(task){finishFieldAction(task);return;}
      const field=world.fieldRoute.state(),panel=$('fieldProgress');
      panel.hidden=!field?.started;
      let escortTarget=null;
      if(field?.started){
        const obstacle=field.obstruction;
        const hint=field.mode==='hold'?(field.near?FIELD_ROUTE.ui.holding:FIELD_ROUTE.ui.return):obstacle
          ? `${obstacle.text} ${obstacle.clearing?field.near?FIELD_ROUTE.ui.holding:FIELD_ROUTE.ui.return:CINEMATIC_ROUTE.ui.escortClear}`
          : field.waiting?CINEMATIC_ROUTE.ui.waitingEscort:field.destination?`${CINEMATIC_ROUTE.ui.escortDestination} · ${field.destination.label}`:FIELD_ROUTE.ui[field.mode];
        panel.querySelector('span').textContent=hint;
        const progress=panel.querySelector('progress');progress.hidden=field.progress===null;if(!progress.hidden)progress.value=field.progress;
        if(waypoint===field.entry&&!waypointVia){
          escortTarget=field.waiting||obstacle?null:field.destination;
          const target=escortTarget||field.entry;world.destination.position.set(target.x,target.y+.12,target.z);
        }
      }
      $('waypointHint').hidden=!waypoint;if(waypoint){
        const target=escortTarget||waypointVia||waypoint,d=Math.hypot(target.x-p.x,target.z-p.z),angle=-(Math.atan2(target.x-p.x,target.z-p.z)-world.cameraState().yaw-Math.PI);
        const hint=target.kind==='gate'?CINEMATIC_ROUTE.ui.walkThroughGate:['landmark','escort-destination'].includes(target.kind)?'':d<2.1?'Nhấn B':waypointVia?'Tới bến / chân đường leo':'';
        $('waypointHint').innerHTML=`<b style="transform:rotate(${angle}rad)">↑</b><span title="${esc(target.label)}">${esc(target.label)}<small>${Math.ceil(d)} m${hint?' · '+hint:''}</small></span>`;
      }
      let newDiscovery=false;
      if(!world.riding)for(const zone of REGIONS[save.village].zones){
        const sameArea=world.interior?world.interior.zones.includes(zone.id):!zone.platform?!world.surface:zone.platform===world.surface;
        if(!sameArea||Math.hypot(zone.x-p.x,zone.z-p.z)>zone.radius||!discoverZone(save,save.village,zone.id))continue;
        newDiscovery=true;
        if(waypoint?.kind==='landmark'&&waypoint.id===zone.id){waypoint=null;waypointVia=null;world.destination.visible=false;}
      }
      if(newDiscovery){persist();if(waypointSource==='campaign')refreshObjectiveMarker();}
      updateDiscoveries();
      intrusionCooldown=Math.max(0,intrusionCooldown-dt);
      if(!world.interior&&!world.riding&&!world.surface&&(save.healthFraction??1)>0&&intrusionCooldown<=0){
        const jailer=world.interactives.find(i=>i.kind==='village-guard'&&i.guardRole==='jailer');
        if(jailer&&!storyFightTarget(jailer)&&militaryIntrusion(world.military,p)&&Math.hypot(jailer.x-p.x,jailer.z-p.z)<10&&world.vision.sees(jailer,p)){
          intrusionCooldown=1.5;
          jailerDialog(jailer);return;
        }
      }
      if(saveTimer>=AUTO_SAVE_SECONDS&&(moving||storageFailed))persist();
      const near=nearest();
      $('nearbyAction').hidden=phase!=='explore'||!near;if(near){
        const facility=FACILITY_ACTIONS[near.kind];
        $('nearbyAction').innerHTML=facility?`<kbd>B</kbd> ${esc(facility)}`:`<kbd>B</kbd> ${questAction(near)||(['field-task','side-story-task'].includes(near.kind)?FIELD_ROUTE.ui.action:near.kind==='spirit-ore'?'Gõ linh thạch · ':near.kind==='interior-enter'?'Đi vào · ':near.kind==='interior-exit'?'Đi ra · ':near.kind==='arena-host'?'Thi đấu · ':near.kind==='dock'?'Lên thuyền tới ':near.kind==='gate'?'Đi tới ':near.kind==='save'?'Lưu tiến trình · ':['quest','boss','roamer','village-guard','intro-guardian'].includes(near.kind)?'Đối mặt ':near.kind==='traversal'?'Sử dụng · ':near.kind==='expedition-goal'?'Thu thập · ':'Tương tác · ')}${esc(near.label)}`;
      }
      updateMinimap();
    }
    const ride=world.traversalState();$('journeyTravel').hidden=phase!=='explore'||!ride;if(ride)$('journeyTravel').innerHTML=`<strong>${ride.automatic?'Đang tự động leo thang':ride.kind==='raft'?'Bè đang qua sông':ride.kind==='cave'?'Đang đi qua lối hang':ride.kind==='stairs'?'Đang đi cầu thang · Giữ ↑ để tiếp tục':'Đang leo · Giữ ↑ để tiếp tục'}</strong><small>${ride.automatic?'Không cần giữ phím di chuyển': ['raft','cave'].includes(ride.kind)?'Tự cập bến / đến cửa ở cuối đường':'↓ để quay lại · thả phím để nghỉ'} · ${Math.round(ride.progress*100)}%</small>`;
    sprinting=moving&&phase==='explore'&&!world.riding;
    world.update(dt,moving,phase==='home',phase!=='explore',sprinting,null,heroPose);
    root.querySelectorAll('[data-world]').forEach(b=>{const i=world.interactives[Number(b.dataset.world)];if(!i){b.hidden=true;return;}const offset=i.y===undefined?0:i.y-world.heightAt(i.x,i.z),p=world.project(i.x,i.z,offset+(i.kind==='gate'?5.2:i.kind==='save'?3.5:i.kind==='boss'?9:3.3)),distance=Math.hypot(i.x-world.hero.root.position.x,i.z-world.hero.root.position.z);b.style.left=p.left+'px';b.style.top=p.top+'px';b.hidden=i.depleted||['village-guard','roamer','intro-guardian','boss'].includes(i.kind)&&!world.vision.visible(i.x,i.z,i.y)||['village-guard','roamer'].includes(i.kind)&&!i.revealed||!p.visible||!!world.surface&&i.platform!==world.surface||distance>(i.kind==='boss'?38:i.kind==='gate'?27:22);});
    return moving;
  }
  function closeFieldLoadout(confirmed=false){if(phase!=='field-loadout')return;if(!confirmed)onFieldLoadoutCancel();setPhase('explore');}
  const keyboardTurn=()=>Number(held.has('arrowright'))-Number(held.has('arrowleft'));
  function faceTravel(dx,dz,dt,pathing=false){
    if(world.cameraView==='third-person')world.faceMovement(dx,dz,dt);
    else if(pathing){world.hero.root.rotation.y=Math.atan2(dx,dz);world.followHeading(world.hero.root.rotation.y,dt);}
    else world.faceView();
  }
  function movementInput(locked=false){
    const forward=Number(mobileAutoRun||held.has('arrowup')||touchHeld.has('arrowup'))-Number(held.has('arrowdown')||touchHeld.has('arrowdown'));
    const strafe=locked||world.cameraView==='third-person';
    const side=Number(touchHeld.has('arrowright')||strafe&&held.has('arrowright'))-Number(touchHeld.has('arrowleft')||strafe&&held.has('arrowleft'));
    return {forward,side};
  }
  const fieldTargetLocked=target=>!!target&&!manualFieldCamera&&!cameraDrag;
  function steerCamera(dt,target){
    if(fieldTargetLocked(target)){world.trackCombatTarget(target,dt);return false;}
    const turn=world.cameraView==='first-person'?keyboardTurn():0;
    if(!turn||cameraDrag)return false;
    world.orbit(turn*360*dt,0);
    return true;
  }
  function fieldDirection(locked,dt=0){
    const axes=world.movementAxes();
    const {forward,side}=movementInput(locked);
    if(forward||side){if(path.length){path=[];world.destination.visible=false;}}
    else if(path.length){
      const p=world.hero.root.position;
      while(path.length&&Math.hypot(path[0][0]-p.x,path[0][1]-p.z)<.10)path.shift();
      if(path.length){const dx=path[0][0]-p.x,dz=path[0][1]-p.z,d=Math.hypot(dx,dz);return {x:dx/d,z:dz/d,speed:Math.min(onMoveSpeed(ADVENTURE_RUN_SPEED*companionMoveMultiplier(save)),dt?d/dt:Infinity)};}
      world.destination.visible=false;
    }
    const length=Math.hypot(side,forward)||1;
    return {x:(axes.forward[0]*forward+axes.right[0]*side)/length,z:(axes.forward[1]*forward+axes.right[1]*side)/length,
      speed:onMoveSpeed(ADVENTURE_RUN_SPEED*companionMoveMultiplier(save))};
  }
  function advanceField(dt,step,combat,locked){
    tickRewards(dt);
    const delta=world.moveHero(...step);
    const moving=Math.hypot(delta.x,delta.z)>.001;
    if(moving&&!locked)faceTravel(...step,dt);
    sprinting=moving&&!world.riding;
    world.update(dt,moving,false,false,sprinting,combat);
    time+=dt;
    if(toastTimer>0&&(toastTimer-=dt)<=0)$('journeyToast').hidden=true;
    updateMinimap();
    return moving;
  }
  setPhase('home');
  const homeButton=document.createElement('button');homeButton.className='outline adventure-back';homeButton.textContent=tr('return');$('startScreen').querySelector('.scroll-heading>div').append(homeButton);homeButton.onclick=()=>{if(retreatLocked()){toast('Đối thủ đã áp sát · Phải hoàn tất giao chiến');return;}if(phase==='field-loadout')closeFieldLoadout();else if(encounter)cancelBattle();else runLoading('Đang trở lại hành trình…',()=>{onReturn();setPhase('home');$('continueJourney').hidden=!stored;});};
  return {road,title,world,update,startPractice,changePracticeStage,
    get practiceStage(){return practiceStage;},
    get practicing(){return !!save.road?.practice;},
    recordDefeat,syncControlHint,syncFieldCursor,syncFieldPatience,advanceFieldPursuit,challengeNearby,get pointerAiming(){return thirdPersonMouse()&&!!pointerLocation&&manualFieldCamera;},pointerAim(targets){return this.pointerAiming?world.pointerPoint(...pointerLocation,canvas,{targets}):null;},fieldDirection,advanceField,steerCamera,fieldTargetLocked,followFieldTarget(){manualFieldCamera=false;},clearFieldInput(){resetMovement();releaseLook();},get journeyStats(){return combatStats(save.progression);},get fieldBattle(){return fieldBattle;},setFieldLoadout(ids){save.fieldLoadout=[...ids];persist();},openFieldLoadout(){if(phase!=='explore'||fieldBattle)return false;setPhase('field-loadout');return true;},closeFieldLoadout,checkpointInfo,restoreLastCheckpoint,recordBattleOutcome(victory){if(!admin.active&&!victory&&encounter&&encounter.kind!=='arena'&&encounter.kind!=='lotus-duel'&&!isEarthDepartureTrial(encounter)&&save.checkpointSave){save.pendingCheckpointRestore=true;persist();}},sacrificeCompanion(){if(!sacrificeForHero(save,encounter))return false;if(encounter.road)road.persist();else persist();return true;},get companionHealth(){return {...save.story.companion};},recordCompanionHealth(hp){const was=companionUnconscious(save);saveCompanionHealth(save,hp);if(!was&&companionUnconscious(save))persist();},get healthFraction(){return encounter?.kind==='arena'||encounter?.kind==='lotus-duel'||isEarthDepartureTrial(encounter)?1:save.healthFraction??1;},recordRoadResources(mana,ids){save.road.mana=mana;save.fieldLoadout=[...ids];},recordHealth(hp,maxHp){if(encounter?.kind==='arena'||encounter?.kind==='lotus-duel'||isEarthDepartureTrial(encounter))return;save.healthFraction=Math.max(0,Math.min(1,hp/maxHp));persist();},awardExperience,awardCombatExperience,get adminEnabled(){return admin.active;},setAdminEnabled,openAdmin,get retreatLocked(){return retreatLocked();},get flask(){return flaskState(save);},useHealingFlask(hp,maxHp,healScale=1){if(encounter?.kind==='arena')return {ok:false,reason:'tournament'};const result=useFlask(save,hp,maxHp,healScale);if(result.ok){if(encounter?.kind!=='lotus-duel'&&!isEarthDepartureTrial(encounter))save.healthFraction=result.hp/maxHp;persist();}return result;},get equipment(){return equipmentState(save);},cycleShuriken(){if(!cycleShuriken(save))return false;persist();refreshAmmunition();return true;},selectShuriken(id){if(save.equipment.ammo[id]>0&&equipItem(save,'shuriken',id)){persist();refreshAmmunition();return true;}return false;},get ammoAvailable(){return ammoCount(save.equipment)>0;},takeShuriken(){const item=takeShuriken(save);if(item){persist();refreshAmmunition();}return item;},get combatStats(){return {...combatStats(save.progression),resistances:{...equipmentState(save).armor.resistances},elementBonuses:{...equipmentState(save).armguard.bonuses}};},get trainingElement(){const e=regionElement(save.village);return systemLevel(save.progression,e)?e:spellElement(save.story.starter)||'water';},get activeView(){return !fieldBattle&&!['duel','combat'].includes(phase);},get village(){return save.village;},get phase(){return phase;},get encounter(){return encounter;},get inBattle(){return (phase==='combat'||fieldBattle)&&!!encounter;},beginCombat(){if(encounter?.road)road.view.setBattle(true);if(encounter?.field){fieldBattle=true;manualFieldCamera=thirdPersonMouse()&&!!pointerLocation;path=[];journeyLegs=[];automaticJourney=false;action=null;world.destination.visible=false;world.setFieldCombat(encounter.fieldActors,companionPresent(save));delete encounter.fieldActors;$('nearbyAction').hidden=$('fieldProgress').hidden=true;}else setPhase('combat');},finishBattle,cancelBattle,showLoadout(){setPhase('loadout');},state:()=>({tournament:JSON.parse(JSON.stringify(save.arena)),companionHealth:{...save.story.companion},carryingCompanion:carryingCompanion(save),companionMoveMultiplier:companionMoveMultiplier(save),treatment:{active:phase==='treatment',remaining:treatmentRemaining,companion:companionTreatment},opening:opening.state(),harborPassage:world.harborPassageState(),harbors:world.harborsState(),skirmish:world.skirmishState(),dialogue:sceneDialogue.state(),peaceCeremony:peaceCeremony.state(),interior:world.interior?.id||null,mapTransition:!!mapTransfer,loading,villageStory:world.storyState(),retreatLocked:retreatLocked(),sacredTree:world.sacredTreeState(),presentation:world.presentationState(),guardSmoke:world.guardSmokeState(),guards:world.guardsState(),sabotage:world.sabotageState(),infiltrators:world.infiltrationState(),ending:storyEnding(save),sidequests:villageSidequests(save.village).map(q=>({...q,status:save.story.sidequests[q.id]||0})),residents:world.residentsState(),shops:world.interactives.filter(i=>i.kind==='shop').map(i=>({...i})),equipment:equipmentState(save),heroAppearance:{name:world.hero.root.name,...world.hero.root.userData.equipment},phase,fieldBattle,adminEnabled:admin.active,sprinting,input:{held:[...new Set([...held,...touchHeld])],focused:document.activeElement===canvas},physics:world.physicsState(),solids:world.solids.map(({name,x,z,w,d,yaw,bottom,top})=>({name,x,z,w,d,yaw,bottom,top})),metrics:world.metrics,surface:world.surface,height:world.hero.root.position.y,weather:world.weatherState(),traversal:world.traversalState(),routes:world.routes.map(r=>({id:r.id,kind:r.kind,name:r.name,from:r.from,to:r.to,fromY:r.fromY,toY:r.toY,platform:r.platform})),momentum:{...momentum},lookLocked:document.pointerLockElement===canvas,waypoint:waypoint?{kind:waypoint.kind,id:waypoint.id,label:waypoint.label}:null,encounters:{cooldown,distance,spawnAt},stats:combatStats(save.progression),camera:world.cameraState(),locomotion:world.hero.locomotionState(),save:{...JSON.parse(JSON.stringify(save)),gold:save.gold},position:[world.hero.root.position.x,world.hero.root.position.z],path:path.map(p=>[...p]),encounter:encounter?{...encounter}:null,randomEnemy:world.randomEnemy?[world.randomEnemy.root.position.x,world.randomEnemy.root.position.z]:null,obstacles:world.obstacles,gates:world.gates,storageFailed,manualSave:checkpointSummary(save)}),
    // Deterministic hooks are attached to the public API only by the test-mode caller.
    setTouchMovement(key,down){if(down&&phase==='explore')touchHeld.add(key.toLowerCase());else touchHeld.delete(key.toLowerCase());},
    setMobileSprint(running,locked=false){mobileAutoRun=phase==='explore'&&running&&locked;},
    returningTargets,roadEncounter,resolveReturningHit,stopFieldPath,moveOnGround,
    test:{launchRoad,duel(){setPhase('duel');onDuel();},moveTo,routeTo,interact:(kind,id)=>{const i=findJourneyItem(kind,id);if(i)moveToItem(i,true);},setRandom:enabled=>{randomEnabled=enabled;},spawn:()=>{cooldown=0;distance=999;spawnAt=0;},offerBattle,travel:id=>{const g=world.gates.find(g=>g.id===id);if(g)moveToItem(g,true);},project:(x,z)=>world.project(x,z,0),openAtlas,openJournal,openProgression,openEquipment,gainExperience:(element,amount)=>{awardExperience(element,amount);persist();refresh();}}};
}
