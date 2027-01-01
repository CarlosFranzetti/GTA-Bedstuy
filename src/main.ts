import * as THREE from 'three';
import { Game, PoseSnapshots, type BlendedPose } from '@/core/Game';
import { Input } from '@/core/Input';
import { Rng } from '@/core/Rng';
import { EventBus } from '@/core/Events';
import { ThirdPersonCamera } from '@/core/Camera';
import { loadAimView, loadCameraStyle, onAimViewChange, onCameraStyleChange } from '@/core/CameraViews';
import { clamp, type Vec2 } from '@/core/Math2';
import type { Entity, IVehicle, VehicleType, GraphNode, HudState } from '@/world/types';
import { loadBedstuyData } from '@/world/Grid';
import { buildWorld, buildGridModelOnly, SIDEWALK_HEIGHT } from '@/world/WorldBuilder';
import { ringGround, setGround, slabGround } from '@/world/Ground';
import { loadPeople } from '@/entities/models/pedMesh';
import { updateSignalMeshes } from '@/world/props/signals';
import { TrafficLights } from '@/game/TrafficLights';
import { MaterialLibrary } from '@/textures/MaterialLibrary';
import { World2D } from '@/physics/World2D';
import { Player, ENTER_RANGE, doorDistance } from '@/entities/Player';
import { setPedDayContext } from '@/entities/models/pedBody';
import { Vehicle, VEHICLE_SPECS } from '@/entities/Vehicle';
import { Pedestrian } from '@/entities/Pedestrian';
import { resolveCharacterSource, GltfCharacterSource } from '@/entities/models/gltf/CharacterSource';
import { resolveVehicleSources } from '@/entities/models/gltf/VehicleSource';
import { Cutscenes, throopAnchor } from '@/game/cutscene/Cutscenes';
import { CutsceneView } from '@/game/cutscene/view';
import { cutsceneRows, newGameScenes, takeOpeningDue } from '@/game/cutscene/settings';
import { appLinks } from '@/game/appLinks';
import { poiSpot } from '@/game/missions/content/places';
import { TrafficSystem } from '@/game/TrafficSystem';
import { CopSystem } from '@/game/CopSystem';
import { WantedSystem } from '@/game/WantedSystem';
import { Combat, type Victim } from '@/game/combat/Combat';
import { Blood, bloodOn, setBlood } from '@/game/combat/blood';
import { PlayerVitals, applyKnockout, hospitalFor } from '@/game/combat/vitals';
import { PoliceSystem } from '@/game/police/PoliceSystem';
import { precinctFor, precinctPlace } from '@/game/police/precincts';
import type { BustHost } from '@/game/police/bust';
import { Officer } from '@/entities/Officer';
import { BustCard } from '@/ui/BustCard';
import { CombatSfx } from '@/game/combat/sfx';
import { CombatView } from '@/game/combat/view';
import { placePickups, placeRealPickups } from '@/game/combat/pickups';
import { DayNight } from '@/game/DayNight';
import { Hud, type RadioHudState, type BlockedHudState, type PoliceHudState, type WantedHudState, type VitalsHudState } from '@/ui/Hud';
import { Minimap } from '@/ui/Minimap';
import { TouchControls } from '@/ui/TouchControls';
import { AudioSystem } from '@/audio/AudioSystem';
import { RenderPipeline } from '@/render/Pipeline';
import { BlobShadows } from '@/render/BlobShadows';
import { applyTierFog } from '@/render/QualityTier';
import { setupShadows, updateShadowCamera, applyShadowFlags, SHADOWS_ENABLED, SUN_SHADOW, type Quality } from '@/render/Shadows';
import { SkyDome } from '@/render/SkyDome';
import { NightLights } from '@/render/NightLights';
import { SunFlare } from '@/render/LensFlare';
import { setLampsLit } from '@/world/FurnitureGen';
import { loadTexturePacks } from '@/textures/packs';
import { setStorefrontHour } from '@/world/buildings/mixeduse';
import { resolveQuality, startHostedTextures } from '@/textures/hosted';
import { Weather } from '@/game/Weather';
import { WeatherAudio } from '@/audio/weather/WeatherAudio';
import { LIGHTING } from '@/render/LightingConfig';
import { tierConfig, pixelRatioFor } from '@/render/QualityTier';
import { classifyGpu, readGpuInfo, profilePixelRatio } from '@/render/GpuProfile';
import { BlinkProbe } from '@/render/BlinkProbe';
import { ContextGuard } from '@/render/ContextGuard';
import { gfxDebugRequested, mountGfxDebug, flagToggle } from '@/render/GfxDebug';
import { FrameGovernor, GOVERNOR_LEVELS, type GovernorLevel } from '@/render/Governor';
import { compiledPrograms, drawOneOfEach } from '@/render/DrawWarm';
import { PerfRecorder, mountPerfOverlay, perfDebugRequested } from '@/render/PerfRecord';
import { storefrontSheetStats } from '@/world/buildings/mixeduse';
import { setNormalMaps, setAnisotropy } from '@/render/TierDetail';
import { setPhoneDetailHidden } from '@/render/TierGeometry';
import { Menu, missionLogOf } from '@/ui/Menu';
import type { RowSpec } from '@/ui/menuRows';
import { GraphicsStore, deriveGraphics } from '@/ui/GraphicsSettings';
import { createLoadingMusic } from '@/render/LoadingMusic';
import { createTitleMusic } from '@/render/TitleMusic';
import { Credits } from '@/ui/Credits';
import { PanelManager } from '@/ui/PanelManager';
import { Tutorial, tutorialRows } from '@/ui/tutorial';
import { getWaypoint } from '@/game/missions/Waypoint';
import { RadioUi } from '@/ui/RadioUi';
import { GamepadInput } from '@/core/Gamepad';
import { startAnalytics } from '@/core/Analytics';
import { chooseMap } from '@/world/mapChoice';
import { setLitterClock } from '@/world/props/litterClock';
import { SaveManager, SaveStore, poseOnMap, formatClock } from '@/ui/GameSave';
import { MapScreen, navPlaces, placesFromLots } from '@/ui/MapScreen';
import { getPlayerLook, setPlayerLook, type PlayerLook as RosterLook } from '@/textures/painters/pedRoster';
import { PEDRO_LOOK, castBootLook, installCastLook, sameLook } from '@/game/story/cast/player';
import { LoadingScreen, nextPaint, withTimeout } from '@/render/Loading';
import { PerfMonitor, PassCounter } from '@/render/Perf';
import { MissionSystem } from '@/game/missions/MissionSystem';
import { StoryDirector } from '@/game/story/StoryDirector';
import { AmbientNotices } from '@/game/story/AmbientNotices';
import { createPointerRouter } from '@/game/missions/PointerRoute';
import { buildMissions } from '@/game/missions/content';
import { MissionMarkerView } from '@/game/missions/MissionMarkerView';
import { saveMissionData, loadMissionData, clearMissionData } from '@/game/missions/MissionStore';
import { MissionHud } from '@/ui/MissionHud';
import { DistanceCuller, InstanceCuller, ChunkCuller, chunkRangeFor } from '@/render/Culling';
import { CarLod, applyCarShadowFlags } from '@/render/CarLod';
import { RenderProxies, personProxy } from '@/render/AoProxy';
import { PeoplePrewarm, PREWARM_REST_SHARE, PREWARM_REST_SHARE_MENU } from '@/entities/models/pedPrewarm';
import { PeopleForge, FORGE_BUDGET_MS, FORGE_BUDGET_SCENE_MS } from '@/entities/models/pedForge';
import { pedVariantIndex } from '@/entities/models/pedBody';
import { CarWarm } from '@/render/carWarm';
import { installMobileViewportFixes } from '@/render/MobileViewport';
import { buildCarModel } from '@/entities/models/carModel';
import { applyClutterState } from '@/world/PropsGen';
import { Inventory } from '@/game/Inventory';
import { PROCEDURAL_RECORDS, RecordSource, bundledDropRecords, type BufferContext } from '@/game/records';
import { DjGame } from '@/game/DjGame';
import { WebDjAudio, RecordPreview } from '@/game/DjAudio';
import { DjUi } from '@/ui/DjUi';
import { ShopUi } from '@/ui/ShopUi';
import { Interiors, FadeOverlay, WebAmbient } from '@/world/interiors';
import { speakerSound } from '@/world/interiors/speakerDaze';
import { Phone, savePhoneData, loadPhoneData, clearPhoneData } from '@/game/Phone';
import { PhoneHud } from '@/ui/PhoneHud';
import { CarFireSim } from '@/entities/vehicleFire';
import { VehicleFireView } from '@/render/fx/vehicleFireView';
import type { MissionHudState } from '@/game/missions/types';

startAnalytics(); // live site only: counts page views (no cookies); off in the single-file and desktop builds and on localhost

declare global {
  interface Window { __gtaReady?: boolean; __gtaStats?: Record<string, number>; }
}

const app = document.getElementById('app')!;

// ---- renderer / scene
const isTouch = Input.isTouchDevice();
const params = new URLSearchParams(location.search);
// A/B switches for perf measurements and bug reports: ?proxies=0 (full shadow/AO scene renders), ?lod=0 (full cars everywhere)
const proxiesAllowed = params.get('proxies') !== '0';
/** Render proxies (shadow / AO stand-ins) are only built for tiers that draw shadows or AO; the phone tier builds them on its first switch up. */
let useProxies = false;
const useCarLod = params.get('lod') !== '0';
// device profile: Apple Silicon and capable Windows GPUs start on high, integrated GPUs lower, phones on the phone tier
const gpuInfo = readGpuInfo();
const gpu = classifyGpu(gpuInfo);
const resolvedQuality = params.get('q') ? resolveQuality(params.get('q'), isTouch) : { quality: gpu.tier, ultra: false }; // ?q=ultra exists only in the hosted build: 'high' + ultra textures
let quality: Quality = resolvedQuality.quality;
// the scene is drawn into the composer's targets, so the canvas MSAA only multisamples the final full-screen quad: skip it on phones
const renderer = new THREE.WebGLRenderer({ ...gpu.contextAttributes });
// asking the driver whether each shader linked makes the page wait for it at first use: only on our own machines, where the checks read the errors
renderer.debug.checkShaderErrors = import.meta.env.DEV || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const tier0 = tierConfig(quality);
// Advanced graphics settings (Menu > Settings): per-setting overrides on top of the tier, persisted
const graphicsStore = new GraphicsStore();
const deriveNow = (q: Quality) => deriveGraphics(q, graphicsStore.effective(q), { devicePixelRatio: window.devicePixelRatio, cssWidth: window.innerWidth });
let gfx = deriveNow(quality);
// SLOWDOWN: the frame governor's current rung (Governor.ts); the pixel ratio never goes under 0.75 because of it
let govLevel: GovernorLevel = GOVERNOR_LEVELS[0];
const ratioFor = (q: Quality): number => { const base = profilePixelRatio(deriveNow(q).pixelRatio, gpu, window.innerWidth); return Math.max(Math.min(base, 0.75), base * govLevel.pixelScale); };
renderer.setPixelRatio(ratioFor(quality));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
// The composer calls renderer.render() once per pass; with autoReset on, info.render.calls only holds the last pass.
// Reset manually once per frame instead so the stats are the real per-frame total.
renderer.info.autoReset = false;
renderer.domElement.className = 'game';
app.appendChild(renderer.domElement);
const scene = new THREE.Scene();

// ---- loading screen (steps paint between the long synchronous build stages)
const loadMusic = createLoadingMusic(); // starts on the first click or key while the loading screen is up
const loading = new LoadingScreen(app, undefined, document, { onFirstGesture: () => loadMusic.start() });
await nextPaint();

// ---- world
loading.begin('materials');
const data = loadBedstuyData();
const rng = new Rng(data.seed);
const events = new EventBus();
const materials = new MaterialLibrary(rng.fork('materials'), undefined, { maxAnisotropy: Math.min(tier0.anisotropy, renderer.capabilities.getMaxAnisotropy()) });
materials.carPaintDetail();
loading.done('materials');
loading.begin('textures'); // finished when the async packs are awaited below, before the splash
const packsReady = loadTexturePacks(materials, renderer.capabilities.getMaxAnisotropy()).catch((e) => { console.warn('texture packs failed', e); return 0; });
await nextPaint();
loading.begin('world');
// The real map is the main map. It needs the grid's MODEL (graphs, crosswalks) but none of the grid's meshes, so those are not built (a phone with no ?map= stays on the grid: mapChoice.ts).
const realMapChosen = import.meta.env?.VITE_HOSTED === '1' && chooseMap(true, params.get('map'), quality === 'phone') === 'real';
const world = realMapChosen ? buildGridModelOnly(data) : buildWorld(data, materials, rng);
// The real-street map is the main map of the hosted and native builds (`?map=grid` opens the older grid). The flag is a build-time constant, so the single-file
// build drops this branch and never carries the real street network or the 1.5 MB lot data.
const realWorld = realMapChosen
  ? await (await import('@/world/roadnet/realWorld')).buildRealWorld({ materials, rng: rng.fork('real'), tier: quality })
  : null;
if (realWorld) Object.assign(world, { group: realWorld.group, colliders: realWorld.colliders, chunkMeshes: realWorld.chunkMeshes, propCells: [], lamps: realWorld.lamps, lots: realWorld.lots, furnitureGroup: realWorld.furnitureGroup });
realWorld?.applyDoors(); // home, deli and club doors move to their real lots; must run before the interiors are built
// Real map as a game (missions, pointer, minimap, saves). If its places table fell back the preview stays walk-only.
let realGame: Awaited<ReturnType<typeof import('@/world/roadnet/gameReal')['buildRealGame']>> | null = null;
if (import.meta.env?.VITE_HOSTED === '1' && realWorld) {
  try { realGame = (await import('@/world/roadnet/gameReal')).buildRealGame(realWorld); } catch (e) { console.warn('[real map] missions and saves are off:', e); }
}
const mapName: 'grid' | 'real' = realWorld ? 'real' : 'grid';
(window as unknown as { __gtaMap: unknown }).__gtaMap = { name: mapName, handheld: quality === 'phone' }; // read by the Settings "Map" row (Menu.ts)
scene.add(world.group);
const { grid } = world;
// characters are drawn on the walking surface: a sidewalk slab is 0.15 m above the roadway (their shoes used to be inside it)
setGround(realWorld ? ringGround(realWorld.derived.curbRings, (p) => realWorld.net.isOnRoad(p), SIDEWALK_HEIGHT) : slabGround(grid.blocks.map((b) => b.curb), SIDEWALK_HEIGHT));

const physics = new World2D(12);
// real-map preview: buildings stream in and out around the player, so their colliders come and go at run time
realWorld?.setColliderHost({ add: (cs) => { for (const c of cs) physics.addStatic(c.shape, c.pos, c.id); }, remove: (ids) => { for (const id of ids) physics.removeBody(id); } });
for (const c of world.colliders) physics.addStatic(c.shape, c.pos, c.id);
loading.done('world');
await nextPaint();

loading.begin('lights');
const dayNight = new DayNight(scene, materials, { startHour: LIGHTING.startHour });
scene.add(dayNight.sun.target);
const blobs = new BlobShadows(); // phone tier: instanced soft decals under cars and pedestrians instead of a shadow map
scene.add(blobs.group);
blobs.setEnabled(tierConfig(quality).blobShadows);
blobs.pedContact = true; // STREETREAL: a soft contact shadow under people's feet on tiers with a sun shadow too (one instanced draw)
blobs.buildSunCasters(world.lots); // phone sun shadow: boxes under cars / peds + building-lot prisms (3 shadow draws), see BlobShadows.ts
scene.add(blobs.casterGroup);
blobs.wrapShadowRender(renderer);
/** Phone: the sun shadow map is fed by the blob casters only, so the world meshes (and the player model) stop casting; other tiers restore them. */
let phoneSunOn: boolean | null = null;
function syncSunCasters(q: Quality): void {
  const phoneSun = SUN_SHADOW[q] && !SHADOWS_ENABLED[q];
  if (phoneSun === phoneSunOn) return;
  phoneSunOn = phoneSun;
  blobs.setSunCasters(phoneSun);
  applyShadowFlags(world.group, !phoneSun, true);
  if (!phoneSun) for (const m of proxies.covered) m.castShadow = false; // proxied meshes stay out of the shadow pass (the proxies cast for them)
  proxies.shadowGroup.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = !phoneSun; });
  applyShadowFlags(player.object3D, !phoneSun, false);
}
setupShadows(renderer, dayNight.sun, quality);
applyShadowFlags(world.group, true, true);
// Shadow pass + AO G-buffer draw merged position-only stand-ins instead of every material mesh (see AoProxy.ts)
const proxies = new RenderProxies();
let carLodReady = false;
/** vehicles whose shadow flags are already set; declared before ensureProxies(), which resets it at boot */
let shadowFlagged = new WeakSet<object>();
let instanceCuller: InstanceCuller | null = null;
function ensureProxies(): void {
  if (useProxies || !proxiesAllowed || !SHADOWS_ENABLED[quality]) return;
  useProxies = true;
  instanceCuller?.setRange(Infinity); // the proxies read the full instance matrices
  const t0 = performance.now();
  const build = proxies.addStatic([world.group], 100, 100);
  scene.add(proxies.shadowGroup);
  console.info(`[perf] render proxies: ${proxies.ao.children.length} cells, ${build.vertices} verts, ${build.triangles} tris from ${build.covered.length} meshes (${build.skipped.length} kept real) in ${Math.round(performance.now() - t0)} ms`);
  proxies.wrapShadowRender(renderer);
  if (carLodReady) registerHulls();
  shadowFlagged = new WeakSet<object>();
  instanceCuller?.setRange(tierConfig(quality).instanceDistance);
}
ensureProxies();
const sky = new SkyDome(scene, renderer, materials);
sky.starsEnabled = tier0.stars;
dayNight.attachSky(sky);
scene.environmentIntensity = dayNight.isNight ? LIGHTING.envIntensityNight : LIGHTING.envIntensityDay;
const nightLights = new NightLights(scene, world.lamps, { poolSize: LIGHTING.lampPool[quality] });
nightLights.setExtraLamps(realWorld?.ringProps?.lamps ?? []); // real map: lamps streamed in the outer rings get pooled lights too
const sunFlare = new SunFlare(scene);
// wet-street / rain state: patches the ground materials in place, so it is built before the shader warm-up compile
const weather = new Weather(scene, materials, { rainStreaks: 2000, lanePaint: realMapChosen && import.meta.env.VITE_LANES !== '0' }); // streak pool; the tier sets how many are drawn
weather.setRainStreaks(tier0.rainStreaks);
weather.attach({ dayNight, audio: new WeatherAudio(() => audio.ambienceHost) });
weather.setTier(quality);
weather.startForecast(data.seed);
loading.done('lights');
await nextPaint();

// distance culling: prop cells (static) and, per frame, traffic cars and peds
const culler = new DistanceCuller(tier0.cullDistance);
for (const m of world.propCells) culler.addStatic(m);
const chunkCuller = new ChunkCuller(chunkRangeFor(quality)); // 2x2-block chunks hidden by distance (GRID9)
for (const m of world.chunkMeshes) chunkCuller.add(m);
// street trees, lamps, hydrants: one InstancedMesh per kind covers the whole city, so thin them by distance on the phone tier
instanceCuller = new InstanceCuller();
for (const o of world.furnitureGroup.children) if ((o as THREE.InstancedMesh).isInstancedMesh) instanceCuller.add(o as THREE.InstancedMesh);
instanceCuller.setRange(tier0.instanceDistance);

// ---- entities (optional real models: src/assets/models/README.md)
loading.begin('entities');
Vehicle.sources = await resolveVehicleSources();
await withTimeout(loadPeople(), 8_000, 0); // MakeHuman-based people (HUMAN); falls back to procedural if a glb is missing
if (quality === 'medium' || quality === 'high') await withTimeout((await import('@/entities/models/carSet')).preloadCarSet(), 8_000, undefined); // CARS6: open car models before the first cars are built
{ const chars = await resolveCharacterSource(materials, rng.fork('characters')); if (chars instanceof GltfCharacterSource) { Pedestrian.characterSource = chars; Player.characterSource = chars; } }
let vehicleSeq = 0;
const makeVehicle = (type: VehicleType, pos: Vec2, heading: number, color: string): IVehicle =>
  new Vehicle(`veh${vehicleSeq++}`, { ...VEHICLE_SPECS[type], color }, pos, heading, materials, events);
// far cars are drawn as instances of a per-type model (see CarLod); GLB models and cop cars always use the full model
const carLod = new CarLod(materials, {
  buildModel: (t) => (Vehicle.sources[t as VehicleType] ? null : buildCarModel(t as VehicleType, VEHICLE_SPECS[t as VehicleType], materials)),
  exclude: ['cop'],
  nearDist: useCarLod ? tier0.carNearDist : Infinity,
});
scene.add(carLod.group);
const HULL_TYPES = ['sedan', 'suv', 'boxtruck', 'cargovan', 'hatch', 'beater', 'bus', 'pickup', 'crossover', 'minivan', 'luxury', 'towncar', 'pony', 'garbage', 'ambulance', 'dollarvan', 'coupe911', 'exotic', 'jdmcoupe', 'hothatch', 'muscle', 'wedgetruck', 'evsedan'];
function registerHulls(): void {
  for (const t of HULL_TYPES) { const g = carLod.hullFor(t); if (g) proxies.addHull(t, g, true); }
  proxies.addHull('capsule', personProxy(), false);
}
carLodReady = true;
if (useProxies) registerHulls();
const hullKey = (t: string): string => (t === 'cop' || t === 'cab' ? 'sedan' : t);
const crosswalkNodes = new Set<string>();
for (const cw of grid.crosswalks) {
  for (const p of [cw.a, cw.b]) crosswalkNodes.add(grid.nearestSidewalkNode(p).id);
}
const makePed = (id: string, node: GraphNode) =>
  new Pedestrian(id, node, grid.sidewalks, physics, materials, events, rng.fork(id), crosswalkNodes);

// spawn on foot at the saved position (clamped to the map), else at the default spot
const SPAWN = { x: 9, z: 20 };
const saves = new SaveManager(new SaveStore(undefined, mapName)); // each map keeps its own save slots (GameSave.savePrefix)
// home and bounds of the map in play; a save made on the other map loads with the player at home (GameSave.poseOnMap)
const HOME = realGame ? realGame.home : realWorld ? realWorld.homeSpawn : { ...SPAWN, heading: 0 };
const BOUNDS = realGame ? realGame.bounds : realWorld ? realWorld.net.bounds : grid.bounds;
const canSaveHere = !realWorld || !!realGame; // real map without its places table: walk-only, no saving
const saved = canSaveHere ? saves.bootSave() : null;
const bootPose = saved ? poseOnMap(saved.pose, mapName, HOME, BOUNDS) : null;
// player look: restored from the save (an old save keeps the stranger it had), else Pedro (owner, 26 Dec: every new game starts as Pedro)
{ const l = saved?.playerLook as unknown as Partial<RosterLook> | null | undefined; if (l && typeof l.group === 'string' && typeof l.variant === 'number') setPlayerLook(l as RosterLook); }
{ const cast = castBootLook(saved?.playerLook, !!saved); if (cast) setPlayerLook(cast); }
const bootLook = getPlayerLook();
installCastLook(bootLook); // before the first person is built: his registered spec becomes the player's
const spawn = bootPose ? { x: bootPose.x, z: bootPose.z } : { x: HOME.x, z: HOME.z };
// The realistic people (RP seats): only with ?rocket=1 so far. Before the first person is built, the player included.
let rocketStep: ((ms: number) => void) | null = null;
if (import.meta.env?.VITE_HOSTED === '1') {
  const r = await import('@/entities/rocketSwitch');
  if ((await r.maybeEnableRocket(quality, scene)) > 0) { TrafficSystem.spreadOpening = true; rocketStep = r.stepRocketPeople; await (await import('@/entities/models/rocketNamed')).enableRocketNamed(); }
}
const player = new Player('player', spawn, materials, events);
if (realWorld) player.body.heading = HOME.heading;
player.blockedAt = (p, r, ignoreId) => physics.overlapsSolid(p, r, ignoreId);
// MOVE2: vaulting over the low part of a car. The vehicles near a point come from the physics world (each car body's userData is the vehicle); the
// body leaves the physics world for the length of the scripted vault, like the walk to a car door.
player.vehiclesNear = (p, r) => physics.queryCircle(p, r).map((b) => b.userData as IVehicle).filter((v) => !!v && !!v.spec && v.body.kind !== 'player');
player.onVaultStart = () => physics.removeBody(player.body.id);
player.onVaultEnd = () => physics.addBody(player.body);
let vaultPromptUp = false;
player.onBump = (strength) => cam.addShake(0.12 * strength); // a hard bump into a wall or a person shakes the view a little
Pedestrian.lookAtPoint = player.body.pos; // a live point: people nearby glance at the player
if (saved && bootPose) { player.body.heading = bootPose.heading; dayNight.timeOfDay = saved.hour; }
scene.add(player.object3D);
physics.addBody(player.body);

const wanted = new WantedSystem(events);
wanted.onStarAdded = (m) => hud.showToast(m); // name the crime whenever a star is added (H8)
const drop = bundledDropRecords();
const inventory = new Inventory(PROCEDURAL_RECORDS);
const missions = new MissionSystem(buildMissions(grid, data, world.lots, realGame?.features), {
  persist: saveMissionData,
  bus: events,
  raiseWanted: (stars) => wanted.raiseTo(stars),
  pay: (n) => { inventory.add(n); },
  spend: (n) => inventory.spend(n),
  setFlag: (f) => { inventory.setFlag(f); },
});
missions.restore(loadMissionData());
const missionMarkers = new MissionMarkerView();
scene.add(missionMarkers.group);
const lights = new TrafficLights(grid); // clocked by TrafficSystem only; main just mirrors it onto the signal meshes
const rt = realWorld?.traffic ?? null; // real map: lanes, sidewalks, crossings and signals in the shape TrafficSystem reads
// real map: makePed and world.lots belong to the GRID map (its sidewalk graph, its stoops and doors). People built on them never took a step there, so
// TrafficSystem builds them on the real sidewalks itself, as the real-map sims do (tests/unit/sim/realtraffic-run.ts)
const traffic = new TrafficSystem(rt ? rt.grid : grid, physics, events, rng.fork('traffic'), scene, materials, rt ? rt.fitVehicles(makeVehicle) : makeVehicle, rt ? undefined : makePed, rt ? rt.lights : lights, rt ? undefined : world.lots, rt ? rt.density(tier0.traffic) : tier0.traffic, rt ? { x: HOME.x, z: HOME.z } : undefined);
void traffic.startNpc(world.lots).then((n) => { n?.connect(missions, inventory); if (n?.taco) n.taco.onEat = (h) => vitals.heal(h); if (n?.ambulance) n.ambulance.sound = () => audio.sfxHost; }); // NPCMIND; MCBIBBIMS keeps the flyer in the bag
const cops = new CopSystem(rt ? rt.grid : grid, physics, events, rng.fork('cops'), scene, makeVehicle, wanted, { lights: rt ? rt.lights : lights, patrolCount: tier0.traffic.cops });
const audio = new AudioSystem(events);
audio.setStoryProgress({ isDone: (id) => missions.isCompleted(id), has: (f) => missions.story.has(f) });
audio.radio.onToast = (m) => hud.showToast(m); // a station that fails to play skips ahead and says so
const phone = new Phone();
phone.restore(loadPhoneData());
phone.persist = savePhoneData;
phone.bind(missions);

// DJ audio, record source and the shop / decks UIs need the audio context, so they are built on the first interior action
// (the F press is a user gesture, so the context exists by then)
let djAudio: WebDjAudio | null = null, preview: RecordPreview | null = null, recSource: RecordSource | null = null;
let dj: DjGame | null = null, shopUi: ShopUi | null = null, djUi: DjUi | null = null;
const fade = new FadeOverlay(document.body);
const ambient = new WebAmbient(() => audio.ambienceHost, () => recSource); // interior beds, birds, rain: on the Ambience slider
const uiOpen = (): boolean => !!(shopUi?.isOpen || djUi?.isOpen);

events.on('enterVehicle', () => { physics.removeBody(player.body.id); if (player.vehicle) nightLights.attachHeadlights(player.vehicle.object3D, player.vehicle.spec.length); });
events.on('exitVehicle', () => { physics.addBody(player.body); nightLights.attachHeadlights(null); });
events.on('enterVehicle', () => { touchControls?.setDriving(true); audio.playDoor(false, player.vehicle?.spec.type ?? null); });
events.on('exitVehicle', () => { touchControls?.setDriving(false); audio.playDoor(true, null); });
// pooled scratch for the AI engine voices (no per-frame allocation)
const NEAR_AUDIO_CARS = Array.from({ length: 12 }, () => ({ id: '', type: 'sedan', x: 0, z: 0, vx: 0, vz: 0, speed: 0, throttle: 0 }));
const nearAudioList: typeof NEAR_AUDIO_CARS = [];
const audioListener = { x: 0, z: 0, vx: 0, vz: 0, rx: 1, rz: 0 };
player.onEnterStart = () => physics.removeBody(player.body.id); // the glide to the door crosses the car's box: no collisions while entering

loading.done('entities');

// ---- ui
const overlay = document.createElement('div');
overlay.id = 'overlay';
app.appendChild(overlay);
const hud = new Hud(overlay);
// the action button on foot: fists, thrown bottles and bricks, a pistol (pickups on the grid map only for now)
// COMBAT2: everyone on the street can be hit, police officers on foot too; blood (a setting), the player's health, people who fight back
const hittable: Victim[] = [];
const blood = new Blood(quality);
const vitals = new PlayerVitals();
const combat = new Combat({ nudge: (a) => cam.addShake(a), events,
  kick: (a) => cam.addKick(a), onShotHit: (down) => hud.hitMark(down), onPlayerStruck: (hard) => gamepad.rumble(hard ? 0.7 : 0.4, 0.4, hard ? 200 : 120),
  world: physics, blood, vitals, inScene: () => cutscene.active, noteAttacked: () => police.noteAttacked(), onKnockedOut: () => knockedOut(),
  peds: () => { hittable.length = 0; for (const p of traffic.peds) hittable.push(p); for (const o of police.officers) hittable.push(o); return hittable; }, player, fx: new CombatView(scene, blood), sfx: new CombatSfx(() => audio.sfxHost), pickups: realWorld ? placeRealPickups({ home: HOME, shops: (realGame?.mapPlaces ?? []).filter((m) => m.kind === 'shop'), lots: world.lots }, (p, r) => physics.overlapsSolid(p, r)) : placePickups(world.lots, HOME, (p, r) => physics.overlapsSolid(p, r)), onHands: (s) => hud.setHands(s) });
hud.onCycleHands = () => combat.cycle(1);
// Title theme: plays on the title screen once the browser lets audio start (a click during loading, or the native app),
// fades out a few seconds after the player presses start, and plays again under the credits roll.
const titleMusic = createTitleMusic({ volume: 0.7 });
let splashUp = false;
// MENU2: one stack of open screens owns the mouse, the keys and Esc (src/ui/PanelManager.ts). Built before the screens so its Esc handler runs first.
const panels = new PanelManager(document);
const credits = new Credits(overlay, { onOpen: () => { titleMusic.start(); panels.sync(); }, onClose: () => { if (!splashUp) titleMusic.stop(1.5); panels.sync(); } });
panels.register({ id: 'credits', isOpen: () => credits.isOpen, close: () => credits.close() });
panels.register({ id: 'arcade', isOpen: () => document.body.classList.contains('arcade-open'), close: () => window.dispatchEvent(new Event('arcade:close')) });      // ARCADEIN: a game on a cabinet's screen
hud.onSplash = (shown) => { splashUp = shown; input.lockBlocked = shown; document.body.classList.toggle('title-up', shown); if (shown) titleMusic.start(); else if (!credits.isOpen && !openingDue) titleMusic.stop(3); }; // title-up: the game's interface is hidden behind the title (hud.css)
hud.onCredits = () => credits.open();
const missionHud = new MissionHud(overlay);
missionHud.connect(events);
missionHud.setRouter(realGame ? realGame.router : createPointerRouter(grid));
setTimeout(() => missionHud.showHomeHint(), 2500); // one-time 'your place is the green awning' toast at first spawn
const minimap = new Minimap(overlay, grid, realGame?.minimapRoads);
const precinct = precinctFor(realWorld ? 'real' : 'grid', realWorld?.landmarks?.rows ?? [], (p) => (rt ? rt.grid : grid).nearestSidewalkNode(p).pos); // POLICE2: the jail: the station house landmark on the real map, a marked door on the grid
const map = new MapScreen(overlay, grid, realGame ? { places: realGame.mapPlaces, streets: realGame.streetSource, router: realGame.router } : { places: [...navPlaces(), ...placesFromLots(world.lots), ...(realGame ? [] : [precinctPlace(precinct)])] });

const input = new Input(renderer.domElement);
panels.configure({ input, openPause: () => menu.open(), canOpenPause: () => !cutscene.active }); // the gate: no keys, clicks or pointer lock reach the game while a screen is open
let lastOutside: Vec2 = { x: HOME.x, z: HOME.z };
function ensureAudio(): boolean {
  if (recSource) return true;
  const h = audio.djHost;
  if (!h) return false;
  recSource = new RecordSource(h.ctx as unknown as BufferContext, (def) => (def.kind === 'library' ? audio.library.getTrack(def.ref!)?.url : drop.urls.get(def.id)));
  djAudio = new WebDjAudio(h);
  preview = new RecordPreview(h);
  dj = new DjGame(djAudio, events);
  shopUi = new ShopUi(overlay, { releasePointerLock: true, 
    inventory, stock: PROCEDURAL_RECORDS, source: recSource, preview, events, dropRecords: drop.defs,
    post: { onListen: (on) => (on ? audio.pause('listening-post') : audio.resume('listening-post')) }, // one SoundCloud player at a time
    libraryTracks: () => audio.library.serialize().pool.map((t) => ({ id: t.id, name: t.name, path: t.path })),
  });
  djUi = new DjUi(overlay, { game: dj, inventory, source: recSource, onToggle: (o) => ambient.duck(o), releasePointerLock: true });
  panels.register({ id: 'shop', isOpen: () => !!shopUi?.isOpen, close: () => shopUi?.close(), back: () => shopUi?.navigate('back') });
  panels.register({ id: 'decks', isOpen: () => !!djUi?.isOpen, close: () => djUi?.leave() });
  return true;
}
speakerSound.host = () => audio.sfxHost;      // CLUB3: the club's speaker stacks thump and ring
const interiors = new Interiors({
  onPlay: (p) => { game.paused = p || document.hidden || menu.isOpen; gamepad.paused = p; audio.setPaused(p); if (!p) input.endFrame(); },      // ARCADEIN: the world waits while a cabinet is played
  scene, world: physics, materials, inventory, getHour: () => dayNight.timeOfDay,
  teleport: (x, z, h) => { const b = player.body; b.pos.x = x; b.pos.z = z; b.vel.x = 0; b.vel.z = 0; b.heading = h; player.prevPos.x = x; player.prevPos.z = z; },
  events, onMessage: (m) => hud.showToast(m), onFade: (a) => fade.set(a),
  onEat: (n) => vitals.heal(n),
  onWait: (h) => { const t = dayNight.timeOfDay + h; if (t >= 24) { gameDay++; applyClutterState(world.group, quality, gameDay); } dayNight.timeOfDay = t % 24; prevHour = dayNight.timeOfDay; dayNight.update(0); }, // INSIDE2: an hour on the roof
  onLaunder: () => { if (wanted.stars !== 1) return false; police.heat.reset(); wanted.clear(); return true; }, // INSIDE3: clean clothes lose one star, never two
  onChange: (id) => { ensureAudio(); ambient.set(id); },
  onAction: (a) => {
    if (!ensureAudio()) { hud.showToast('Audio is still starting. Try again in a moment.'); return; }
    if (a.kind === 'shop' || a.kind === 'listen') shopUi!.open();
    else djUi!.open(a.venue, { minutes: missions.djRequest?.venue === a.venue ? missions.djRequest.minutes : undefined });
  },
  dancerCount: quality === 'phone' ? 12 : 16,
});
// event bridge: interiors / shop / DJ events -> missions; the power-cut twist -> club blackout
events.on('interior:entered', (e) => missions.notify({ type: 'interior:entered', id: e.id }));
events.on('interior:exited', (e) => missions.notify({ type: 'interior:exited', id: e.id }));
events.on('shop:bought', (e) => missions.notify({ type: 'shop:bought', recordId: e.recordId, shop: e.shop, price: e.price }));
events.on('dj:setFinished', (e) => missions.notify({ type: 'dj:setFinished', venue: e.venue, score: e.score, minutes: e.minutes }));
events.on('mission:twist', (e) => { if (e.id === 'aftersloth-residency') interiors.setBlackout(true); });
events.on('mission:objective', (e) => { if (e.id === 'aftersloth-residency' && e.index >= 5) interiors.setBlackout(false); });
events.on('mission:completed', (e) => { if (e.id === 'aftersloth-residency') interiors.setBlackout(false); });
events.on('mission:failed', (e) => { if (e.id === 'aftersloth-residency') interiors.setBlackout(false); });
// POLICE2: heat, witnesses, officers on foot, arrest, BUSTED and the precinct door (src/game/police, docs/swarm/tasks/POLICE2.md)
let beatUntil = 0; // a scripted mission beat (letterbox) is on: nobody is arrested during it
events.on('mission:beat', (e) => { beatUntil = performance.now() / 1000 + e.seconds; });
const bustCard = new BustCard(overlay);
const police = new PoliceSystem({
  events, world: physics, wanted, cops, player, scene, rng: rng.fork('police'),
  peds: () => traffic.peds,
  makeOfficer: (id, pos, h) => new Officer(id, pos, h, materials, rng.fork(id)),
  isNight: () => dayNight.timeOfDay < 5.5 || dayNight.timeOfDay >= 20,
  blocked: () => interiors.state !== 'outside' || interiors.locked || uiOpen() || splashUp || cutscene.active || game.paused || performance.now() / 1000 < beatUntil,
  tryingToFlee: () => Math.hypot(player.body.vel.x, player.body.vel.z) > 3.5, // read between player.control and player.update: the intent of this frame
  ejectPlayer: () => player.exit(),
  precinct: () => precinct,
  router: realGame ? realGame.router : createPointerRouter(grid),
  say: (t) => hud.showToast(t, 1800),
  onBusted: () => { void bustCard.play(() => police.completeBust(bustHost), () => formatClock(dayNight.timeOfDay)); },
});
const bustHost: BustHost = {
  cash: () => inventory.cash,
  addCash: (n) => { inventory.add(n); },
  dropWeapons: () => combat.reset(),
  teleport: (s) => {
    cutscene.abort();
    interiors.abandon(); if (player.inVehicle) player.exit(); // the car stays where it was
    const b = player.body; b.pos.x = s.spot.x; b.pos.z = s.spot.z; b.vel.x = 0; b.vel.z = 0; b.heading = s.heading;
    player.prevPos.x = s.spot.x; player.prevPos.z = s.spot.z; lastOutside.x = s.spot.x; lastOutside.z = s.spot.z;
    input.endFrame();
  },
  advanceClock: (h) => { const t = dayNight.timeOfDay + h; if (t >= 24) { gameDay++; applyClutterState(world.group, quality, gameDay); } dayNight.timeOfDay = t % 24; prevHour = dayNight.timeOfDay; dayNight.update(0); },
  clearWanted: () => { wanted.stars = 0; events.emit('wantedChanged', { stars: 0 }); },
  addBust: () => {},
};
// COMBAT2: the player's health ran out: he wakes outside the hospital landmark (real map) or at home (grid), seven hours later, with a bill
const hospital = hospitalFor(realWorld ? 'real' : 'grid', HOME, realWorld?.landmarks?.rows ?? [], (p) => (rt ? rt.grid : grid).nearestSidewalkNode(p).pos);
function knockedOut(): void {
  cutscene.abort(); // a scene that ran on would put him back where it began
  applyKnockout({
    cash: () => inventory.cash, addCash: (n) => { inventory.add(n); },
    teleport: (s) => { interiors.abandon(); if (player.inVehicle) player.exit(); const b = player.body; b.pos.x = s.spot.x; b.pos.z = s.spot.z; b.vel.x = 0; b.vel.z = 0; b.heading = s.heading; player.prevPos.x = s.spot.x; player.prevPos.z = s.spot.z; lastOutside.x = s.spot.x; lastOutside.z = s.spot.z; input.endFrame(); },
    advanceClock: (h) => { const t = dayNight.timeOfDay + h; if (t >= 24) { gameDay++; applyClutterState(world.group, quality, gameDay); } dayNight.timeOfDay = t % 24; prevHour = dayNight.timeOfDay; dayNight.update(0); },
    say: (t) => hud.showToast(t, 4200),
  }, vitals, hospital);
  police.heat.reset(); wanted.stars = 0; events.emit('wantedChanged', { stars: 0 }); // the police lose interest in a man in a hospital bed
}
const phoneHud = new PhoneHud(overlay, phone, { saves, apps: { map: () => map.toggle(), radio: () => radioUi.open(), settings: () => { menu.open(); menu.showTab('settings'); } } });
map.onOpen = () => { if (phoneHud.isOpen) phoneHud.toggle(); };
const missionHudScratch = {} as MissionHudState;
const cam = new ThirdPersonCamera(window.innerWidth / window.innerHeight);
cam.setStyle(loadCameraStyle()); onCameraStyleChange((st) => cam.setStyle(st));
cam.aimView = loadAimView() === 'shoulder'; onAimViewChange((v) => { cam.aimView = v === 'shoulder'; });
cam.attachLetterbox(overlay);
// CUTSCENE: short scenes with captions (src/game/cutscene, docs/swarm/tasks/CUTSCENE.md). Off in review scripts (?perf=0) unless ?cutscene=1.
const poiCtx = { grid, data, lots: world.lots };
const cutscene = new Cutscenes({
  player, camera: cam.camera, map: realWorld ? 'real' : 'grid', physics, peds: () => traffic.peds, cars: () => traffic.vehicles,
  anchor: (id) => (id === 'junction' ? { x: 0, z: 0, outX: 1 } : throopAnchor(id === 'home' ? HOME : poiSpot(poiCtx, id === 'deli' ? 'troop-deli' : 'komat', id === 'tay' ? 14 : 0))),
  gate: (closed) => { input.blocked = closed || panels.anyOpen; },
  chrome: (shown) => { missionMarkers.group.visible = shown; },
  onEnd: (id) => { if (id === 'opening' && !credits.isOpen) titleMusic.stop(3); },
  view: new CutsceneView(overlay, () => input.mode), enabled: params.get('cutscene') !== '0' && (params.get('perf') !== '0' || params.get('cutscene') === '1'),
  volume: () => audio.mixer.level('voices'),
  still: matchMedia('(prefers-reduced-motion: reduce)').matches,
});
let openingDue = takeOpeningDue() || !saved; // a new game: nothing saved yet, or "New game" in the menu just reloaded the page
events.on('mission:started', (e) => { if (wanted.stars > 0 || vitals.out || vitals.stunned || !cutscene.mission(e.id)) cam.setLetterbox(true, 2.5); });
// camera views and jump (CONTROLS14)
cam.views.onChange = (label) => hud.showToast(label);
player.onJump = () => audio.playJump?.();
player.onLand = (st) => { audio.playLand?.(st); cam.addDip(st); }; // the landing is heard, and the view sinks a little
// story ("Air Rights"): phone follow-ups, radio bulletins and ads, letterbox beats, flag-driven street notices, cargo damage
const story = new StoryDirector(missions, phone, { onBeat: (sec) => cam.setLetterbox(true, sec), onBroadcast: (b) => audio.setBroadcast(b) });
const storyNotices = new AmbientNotices(grid, realGame?.frontage); scene.add(storyNotices.group);
// talk radio news reacts to finished missions
let missionsDone = 0;
events.on('mission:completed', (e) => { missionsDone++; audio.setBroadcast({ lastMission: e.title, missionsDone }); });
events.on('impact', (e) => { const v = player.vehicle; if (v && (e.a === v.body.id || e.b === v.body.id)) { missions.notify({ type: 'impact', strength: e.strength }); gamepad.crash(e.strength); } });
const pipeline = new RenderPipeline(renderer, scene, cam.camera, { quality });
if (useProxies) proxies.attachToPipeline(pipeline);
pipeline.setNight(dayNight.isNight);
pipeline.setExposure(LIGHTING.exposure);
setLampsLit(world.furnitureGroup, dayNight.isNight);
// Title screen: SPACE is the start button (Enter too; a tap on a touch screen; A or Start on a gamepad; a click on the prompt).
// Any other key or click only wakes the audio, so the title theme plays while the title stays up.
const startGame = (): void => { if (!splashUp) return; menu.startGesture(); hud.hideSplash(); input.consume('Space'); input.consume('KeyF'); input.requestLock();
  if (openingDue) { openingDue = false; if (Math.hypot(player.body.pos.x - HOME.x, player.body.pos.z - HOME.z) > 3 || !cutscene.opening()) titleMusic.stop(3); } };
hud.onStart = startGame;
input.onFirstGesture = () => { events.emit('userGesture', {}); if (splashUp) titleMusic.start(); };
window.addEventListener('keydown', (e) => {
  if (!splashUp || credits.isOpen || panels.anyOpen || e.repeat) return;
  if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); startGame(); }
});
overlay.addEventListener('mousedown', () => input.notifyGesture());
overlay.addEventListener('pointerdown', (e) => { input.notifyGesture(); if (e.pointerType === 'touch' || e.pointerType === 'pen') startGame(); });
const touchControls = isTouch ? new TouchControls(overlay, input) : null;

/** Game day counter (0 = Monday; advances when the clock wraps past midnight) for the rotating trash-bag piles. */
const camFwd = new THREE.Vector3();
let gameDay = 0;
let prevHour = dayNight.timeOfDay;

// ---- quality switching (debug hook and the automatic drop share this path)
let recompiling = false; // an "Applying" card is up: drawFrame waits
function applyQuality(q: Quality): void {
  const prev = quality;
  quality = q;
  gfx = deriveNow(q);
  const t = tierConfig(q);
  syncSunCasters(q);
  ensureProxies(); // first switch up from the phone tier: build the shadow / AO stand-ins before the pipeline attaches to them
  renderer.setPixelRatio(ratioFor(q));
  renderer.setSize(window.innerWidth, window.innerHeight);
  pipeline.setQuality(q);
  if (useProxies) proxies.attachToPipeline(pipeline);
  pipeline.setSize(window.innerWidth, window.innerHeight);
  chunkCuller.setMaxDist(chunkRangeFor(q));
  setupShadows(renderer, dayNight.sun, q);
  blobs.setEnabled(t.blobShadows);
  if (q === prev) return;
  // everything below changes with the tier (see QualityTier.ts)
  culler.setMaxDist(t.cullDistance);
  instanceCuller?.setRange(t.instanceDistance);
  carLod.setNearDist(useCarLod ? t.carNearDist : Infinity);
  weather.setRainStreaks(t.rainStreaks);
  weather.setTier(q);
  sky.starsEnabled = t.stars;
  nightLights.setPoolSize(LIGHTING.lampPool[q]);
  traffic.setDensity(rt ? rt.density(t.traffic) : t.traffic);
  cops.setPatrolCount(t.traffic.cops);
  applyDetail(t);
}
/** Material detail of a tier: normal / roughness maps and texture anisotropy (re-run after late texture loads). */
function applyDetail(t = tierConfig(quality)): void {
  setNormalMaps(scene, gfx.normalMaps);
  setPhoneDetailHidden(world.group, t.simpleGeometry);
  setAnisotropy(scene, Math.min(gfx.anisotropy, renderer.capabilities.getMaxAnisotropy()));
  applyClutterState(world.group, quality, gameDay);
}
/** Applies the advanced graphics settings on top of the current tier (resolution, shadows, ranges, densities, post effects, fov, fps cap). */
function applyGraphics(): void {
  gfx = deriveNow(quality);
  renderer.setPixelRatio(ratioFor(quality)); renderer.setSize(window.innerWidth, window.innerHeight); pipeline.setSize(window.innerWidth, window.innerHeight);
  applyGovernorRanges();
  cops.setPatrolCount(gfx.traffic.cops); blobs.setEnabled(gfx.blobs);
  if (gfx.shadowMap) setupShadows(renderer, dayNight.sun, gfx.shadowMap); else { renderer.shadowMap.enabled = false; dayNight.sun.castShadow = false; }
  setNormalMaps(scene, gfx.normalMaps); setAnisotropy(scene, Math.min(gfx.anisotropy, renderer.capabilities.getMaxAnisotropy()));
  pipeline.setPostOptions({ ...gfx.post, ao: gfx.post.ao && govLevel.ao, dof: gfx.post.dof && govLevel.dof, bloom: gfx.post.bloom && govLevel.bloom }); cam.fovOffset = gfx.fovOffset; game.maxFps = gfx.maxFps;
  governor.setFrameCap(gfx.maxFps);
}
/** SLOWDOWN: view distance and crowd of the current settings, times the governor's rung */
function applyGovernorRanges(): void {
  const v = govLevel.view, c = govLevel.crowd;
  culler.setMaxDist(gfx.cullDistance * v); chunkCuller.setMaxDist(chunkRangeFor(quality) * gfx.chunkScale * v); instanceCuller?.setRange(gfx.instanceDistance * v);
  const tr = c === 1 ? gfx.traffic : { ...gfx.traffic, maxMoving: Math.round(gfx.traffic.maxMoving * c), peds: Math.round(gfx.traffic.peds * c) };
  traffic.setDensity(rt ? rt.density(tr) : tr);
}
/** SLOWDOWN: the governor moved a rung. Only what changed is touched; none of it rebuilds a shader. */
function applyGovernor(l: GovernorLevel): void {
  const prev = govLevel;
  govLevel = l;
  if (l.pixelScale !== prev.pixelScale) { renderer.setPixelRatio(ratioFor(quality)); renderer.setSize(window.innerWidth, window.innerHeight); pipeline.setSize(window.innerWidth, window.innerHeight); }
  if (l.ao !== prev.ao || l.dof !== prev.dof || l.bloom !== prev.bloom) pipeline.setPostOptions({ ao: gfx.post.ao && l.ao, dof: gfx.post.dof && l.dof, bloom: gfx.post.bloom && l.bloom });
  if (l.view !== prev.view || l.crowd !== prev.crowd) applyGovernorRanges();
  if (l.shadowEvery === 1) renderer.shadowMap.autoUpdate = true;
}
// on unless a tier was asked for in the URL (review scripts) or ?perf=0; ?governor=1 forces it on, ?governor=0 off
const governor = new FrameGovernor({ apply: applyGovernor, enabled: params.get('governor') === '1' || (!params.has('q') && params.get('perf') !== '0' && params.get('governor') !== '0'), log: (m) => console.info(m) });
let shadowTick = 0, lastFrameAt = 0;
let perfRec: PerfRecorder | null = null;
const heapMB = (): number => ((performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? -1048576) / 1048576;
/** Runs a settings change that alters the shaders behind a card: the canvas keeps its last picture while the new set compiles. */
async function withApplyingCard(change: () => void): Promise<void> {
  if (recompiling || !window.__gtaReady) { change(); return; } // while loading, the warm-up compiles whatever is set by then
  recompiling = true;
  const card = document.createElement('div');
  card.textContent = 'Applying...';
  card.setAttribute('role', 'status');
  card.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(12,9,7,.82);color:#f4ead8;font:600 28px "Barlow Condensed",sans-serif;z-index:1000';
  document.body.appendChild(card);
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  try {
    await nextPaint();
    change();
    renderer.setRenderTarget(target);
    const compiled = renderer.extensions.has('KHR_parallel_shader_compile') ? renderer.compileAsync(scene, cam.camera) : void renderer.compile(scene, cam.camera);
    renderer.setRenderTarget(null);
    if (compiled) await withTimeout(compiled.then(dropHandleUniforms), 30_000, undefined); else dropHandleUniforms();
    pipeline.render();
  } catch (e) { console.warn('settings warm-up failed', e); renderer.setRenderTarget(null); } finally { target.dispose(); card.remove(); recompiling = false; }
}
/** STOPS6: compile() also prepares the lamp handles of merged cars (empty meshes that never draw), each with a full copy of the uniforms: about 18 MB. A handle that ever did draw would simply be prepared again. */
function dropHandleUniforms(): void {
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !m.visible && (o.name === 'headlight' || o.name === 'taillight' || o.name === 'lightbarA' || o.name === 'lightbarB') && !m.geometry.getAttribute('position')) renderer.properties.remove(m.material);
  });
}
const setTier = (q: Quality): void => { if (blinkProbe) blinkProbe.tierSwitches++; applyQuality(q); applyGraphics(); governor.restartWindow(3000); };
// Explicit ?q= (review scripts, bug reports) or ?perf=0 keeps the requested quality for the whole session.
const perf = new PerfMonitor({
  getQuality: () => quality,
  setQuality: setTier,
  autoDrop: !params.has('q') && params.get('perf') !== '0',
  touch: isTouch,
});

// ---- flicker diagnosis (?debug=gfx only): blink counters and a switch that bypasses the whole post chain
const blinkProbe = gfxDebugRequested(location.search) ? new BlinkProbe() : null;
let gfxBypassPost = false;
const blinkReader = { read(x: number, y: number, out: Uint8Array): void { const gl = renderer.getContext(); gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, out); } };

// ---- loop
const vehicleScratch: IVehicle[] = [];
/** Traffic + cop cars in one reusable array (valid until the next call). */
const allVehicles = (): IVehicle[] => {
  vehicleScratch.length = 0;
  for (const v of traffic.vehicles) vehicleScratch.push(v);
  for (const v of cops.cops) vehicleScratch.push(v);
  return vehicleScratch;
};
// CARFIRE (15 Dec): smoke, fire, explosion and burnt shells for wrecked cars. The view's particle caps follow the tier at boot.
const blastVictims: unknown[] = [];
const fireView = new VehicleFireView(scene, quality);
const carFire = new CarFireSim({
  events, fx: fireView, tier: quality,
  vehicles: () => allVehicles() as never,
  peds: () => { blastVictims.length = 0; for (const p of traffic.peds) blastVictims.push(p); for (const o of police.officers) blastVictims.push(o); return blastVictims as never; },
  hurt: (p, from, dmg) => combat.hurt(p as never, 'blast' as never, 'shot', from, false, dmg),
  player: { get body() { return player.body; }, get inVehicle() { return player.inVehicle; }, get vehicle() { return player.vehicle as never; } },
  vitals, nudge: (a) => cam.addShake(a),
  wind: () => weather.windVector(),
});
const entityById = new Map<string, Entity>();
let fps = 60, frames = 0, fpsClock = 0;
let lastNight = dayNight.isNight;
const copPositions: Vec2[] = [];

// render interpolation: poses are snapshotted at the start of every fixed step and blended by alpha at draw time
const poses = new PoseSnapshots();
const blended: BlendedPose = { x: 0, z: 0, h: 0 };
const camTarget: Vec2 = { x: 0, z: 0 };
let camHeading = 0;
const sunDir = dayNight.sunDirection; // true astronomical sun (the shadow light is mirrored/lifted at night)
const focusPoint = new THREE.Vector3();
const camCtx: { world: typeof physics; vehicle: IVehicle | null; ignoreId?: string | null } = { world: physics, vehicle: null, ignoreId: null };
const nearDoor = (v: IVehicle, p: Vec2): boolean => doorDistance(v, p) <= ENTER_RANGE;
let saveTick = 0;
let minimapAcc = 0;
/** seconds between minimap redraws (phone: 30 Hz; 0 = every frame) */
const minimapPeriod = (): number => { const hz = tierConfig(quality).minimapHz; return hz > 0 ? 1 / hz - 0.004 : 0; };

let freeCam: { pos: THREE.Vector3; look: THREE.Vector3 } | null = null;
function updateCamera(dt = 1 / 60): void {
  if (freeCam) { cam.camera.position.copy(freeCam.pos); cam.camera.lookAt(freeCam.look); }
  else if (cutscene.active) cutscene.camera(camTarget, game.alpha);
  else if (world.transit.ride) { const c = world.transit.ride.cam; cam.camera.position.set(c.px, c.py, c.pz); cam.camera.lookAt(c.lx, c.ly, c.lz); }
  else {
    camCtx.vehicle = player.camVehicle; // the car being driven, or the one being entered once the camera has cut to it
    camCtx.ignoreId = player.cameraIgnoreId; // only a car being vaulted: the lens stays outside the car being entered
    cam.holdView = combat.holdView; // aiming: the view stays where the player put it
    cam.aimBias = combat.aimBias; // over the shoulder while the action button is held with something to aim
    cam.update(dt, camTarget, camHeading, player.camVehicle ? 'vehicle' : 'foot', input, camCtx);
    player.setFirstPerson(!player.inVehicle && cam.firstPersonAmount > 0.85);
    // consumed here: otherwise frames that run no fixed step (display > 60 Hz) would re-apply the same mouse delta
    input.mouseDX = 0; input.mouseDY = 0;
  }
}
/** Writes the interpolated pose of an entity to its object (x, z, yaw only; physics bodies are untouched). */
function placeInterpolated(e: Entity, alpha: number): BlendedPose {
  poses.blend(e.body, alpha, blended);
  const o = e.object3D;
  o.position.x = blended.x; o.position.z = blended.z; o.rotation.y = -blended.h;
  return blended;
}
function interpolateAll(alpha: number, refX: number, refY: number, refZ: number): void {
  const pedRange = gfx.pedDistance * govLevel.view;
  const veh = player.vehicle;
  const camVeh = player.camVehicle;
  carLod.setView(cam.camera);
  carLod.beginFrame();
  proxies.beginFrame();
  blobs.beginFrame();
  for (const v of traffic.vehicles) {
    const b = placeInterpolated(v, alpha);
    if (v === veh || v === camVeh) { carLod.release(v); v.object3D.visible = true; proxies.addCar(hullKey(v.spec.type), b.x, b.z, b.h); blobs.addCar(b.x, b.z, b.h, v.spec.length, v.spec.width); continue; }
    if (culler.applyTo(v.object3D, b.x, b.z, refX, refZ, v.spec.length)) continue;
    const dy = refY - 0.8, dx = b.x - refX, dz = b.z - refZ;
    carLod.place(v, b.x, b.z, b.h, Math.sqrt(dx * dx + dy * dy + dz * dz));
    proxies.addCar(hullKey(v.spec.type), b.x, b.z, b.h);
    blobs.addCar(b.x, b.z, b.h, v.spec.length, v.spec.width);
  }
  carLod.endFrame();
  for (const v of cops.cops) { const b = placeInterpolated(v, alpha); proxies.addCar(hullKey(v.spec.type), b.x, b.z, b.h); blobs.addCar(b.x, b.z, b.h, v.spec.length, v.spec.width); }
  for (const p of traffic.peds) { const b = placeInterpolated(p, alpha); if (!culler.applyTo(p.object3D, b.x, b.z, refX, refZ, 1, pedRange)) { proxies.addPerson(p.object3D, b.x, b.z, refX, refZ); blobs.addPed(b.x, b.z); } }
  for (const o of police.officers) { const b = placeInterpolated(o, alpha); blobs.addPed(b.x, b.z); }
  if (veh) {
    const b = poses.blend(veh.body, alpha, blended);
    camTarget.x = b.x; camTarget.z = b.z; camHeading = b.h;
    player.object3D.position.x = b.x; player.object3D.position.z = b.z;
  } else {
    const b = placeInterpolated(player, alpha);
    camTarget.x = b.x; camTarget.z = b.z; camHeading = b.h;
    proxies.addPerson(player.object3D, b.x, b.z, refX, refZ);
    blobs.addPed(b.x, b.z, player.shadowScale);
  }
  // the camera follows the car being entered from the key press
  if (camVeh && camVeh !== veh) { const b = poses.blend(camVeh.body, alpha, blended); camTarget.x = b.x; camTarget.z = b.z; camHeading = b.h; }
  proxies.endFrame();
  blobs.endFrame();
}

const PROMPT_KEY = isTouch ? 'CAR' : 'F';
const PROMPT_EXIT = `${PROMPT_KEY}  Exit car`;
const PROMPT_ENTER = `${PROMPT_KEY}  Enter car`;
let slowTick = 0;
let streetName = '';
let prompt = '';
const hudState: HudState & RadioHudState & BlockedHudState & PoliceHudState & WantedHudState & VitalsHudState = { stars: 0, speedKmh: 0, inVehicle: false, radioStation: '', prompt: '', timeOfDay: 0, streetName: '', fps: 60 };
const passes = new PassCounter();
passes.attach(renderer);
const stats: Record<string, number> = { drawCalls: 0, drawCallsShadow: 0, drawCallsScene: 0, drawCallsGBuffer: 0, drawCallsPost: 0, triangles: 0, fps: 60, fps1pctLow: 0, heapMBPerMin: 0, culledObjects: 0, carsFar: 0, vehicles: 0, peds: 0, cops: 0, meshes: world.stats.meshes, colliders: world.stats.colliders };
window.__gtaStats = stats;

/** Draws one frame (interpolation, camera, culling, shadow box, post chain). Also used by `__gtaDebug.renderOnce`. */
function drawFrame(alpha: number, frameDt: number): void {
    if (recompiling || (window.__gtaReady && credits.isOpen)) return; // the credits are opaque: do not draw the city behind them
    // reference for distance culling: the camera, so free-cam review shots are unaffected
    interpolateAll(alpha, cam.camera.position.x, cam.camera.position.y, cam.camera.position.z);
    updateCamera(frameDt);
    updateSignalMeshes(world.signalsGroup, lights);
    // elevated line: trains on a timetable, station doors, rumble with distance falloff
    world.transit.attachAudio(audio.sfxHost?.ctx, audio.sfxHost?.dest); // trains: on the Sound effects slider
    world.transit.update(frameDt, cam.camera.position, dayNight.isNight);
    realWorld?.update(frameDt, player.body.pos.x, player.body.pos.z, cam.camera.position, dayNight.isNight, interiors.current !== null); // building streamer and el trains
    weather.inVehicle = player.inVehicle;
    weather.update(frameDt, cam.camera.position);
    Vehicle.roadGrip = weather.roadGrip;
    pipeline.setWeather(weather.wetness, weather.hazeRain);
    culler.update(cam.camera.position.x, cam.camera.position.z);
    chunkCuller.update(cam.camera.position.x, cam.camera.position.z, cam.camera.position.y); // range grows with camera height so aerials see every chunk
    instanceCuller?.update(cam.camera.position.x, cam.camera.position.z);
    updateShadowCamera(dayNight.sun, camTarget);
    sky.update(dayNight.timeOfDay, sunDir, dayNight.isNight, cam.camera.position);
    applyTierFog(scene.fog as THREE.Fog | null, quality); // phone: nearer, denser ramp (DayNight rewrites near/far and sets the colour to the sky horizon every step)
    blobs.setStrength((dayNight.isNight ? 0 : Math.min(1, sunDir.y * 2.5)) * (1 - weather.overcast));
    sunFlare.suppress = cam.flareSuppress; // no flare when the camera sits inside another car while reversing
    sunFlare.update(sunDir, (dayNight.isNight ? 0 : 1) * (1 - weather.overcast), cam.camera.position);
    pipeline.setHour(dayNight.timeOfDay);
    focusPoint.set(camTarget.x, 1.2, camTarget.z);
    pipeline.setFocus(cam.camera.position.distanceTo(focusPoint));
    renderer.info.reset();
    passes.gbufferIndex = quality === 'low' || quality === 'phone' ? -1 : 1;
    passes.beginFrame();
    // SLOWDOWN: on the governor's lower rungs the sun shadow map is redrawn every n-th frame (the map and its matrix stay a pair)
    if (govLevel.shadowEvery > 1) { renderer.shadowMap.autoUpdate = false; if (++shadowTick % govLevel.shadowEvery === 0) renderer.shadowMap.needsUpdate = true; }
    if (!contextGuard.isLost) {
      if (gfxBypassPost) renderer.render(scene, cam.camera); else pipeline.render();
      // ?debug=gfx: read a few pixels of the finished frame to count whole-screen blinks (see BlinkProbe)
      if (blinkProbe) { renderer.setRenderTarget(null); blinkProbe.sample(blinkReader, renderer.domElement.width, renderer.domElement.height); }
    }
}

const peoplePrewarm = new PeoplePrewarm(materials);
// STOPS2: looks made in slices during play (a newcomer whose look is not made yet is somebody who exists), and car types made ahead. ?forge=0 and ?carwarm=0 switch them off.
const peopleForge = new PeopleForge(materials, { upload: (map) => renderer.initTexture(map) }); // the finished map goes to the graphics card at once (phone: its canvas is emptied then)
peopleForge.want(pedVariantIndex('cop')); // the first officer on foot arrives in the middle of a chase: made ahead, before any new neighbour
const forgeOn = params.get('forge') !== '0', carWarmOn = params.get('carwarm') !== '0' && quality !== 'phone'; // phone: far models only for types that are seen (memory)
const CAR_WARM_FIRST: VehicleType[] = ['sedan', 'suv', 'cab', 'hatch', 'crossover', 'pickup', 'minivan', 'cargovan', 'boxtruck', 'cop', 'bus'];
const carWarm = new CarWarm(carLod, materials, { types: [...CAR_WARM_FIRST, ...(Object.keys(VEHICLE_SPECS) as VehicleType[]).filter((t) => !CAR_WARM_FIRST.includes(t))], specs: VEHICLE_SPECS, skip: (t) => !!Vehicle.sources[t] });
const game = new Game(
  (alpha, frameDt) => {
    const pos = player.body.pos;
    const drawFrom = perfRec ? performance.now() : 0;
    drawFrame(alpha, frameDt);
    const drawTo = perfRec ? performance.now() : 0;
    if (window.__gtaReady && (splashUp || game.paused)) peoplePrewarm.step(splashUp ? PREWARM_REST_SHARE : PREWARM_REST_SHARE_MENU); // PICFIX: the first person of a look costs a long frame; make them while nobody plays
    if (window.__gtaReady) {
      const idle = splashUp || game.paused;
      if (carWarmOn && idle) carWarm.step(); // one type a frame while nobody plays; in play a type would be a hitch of its own (measured), so the rest is made at first sight as before
      if (forgeOn) { peopleForge.enable(!idle); if (!idle) peopleForge.step(cutscene.active ? FORGE_BUDGET_SCENE_MS : FORGE_BUDGET_MS); }
      rocketStep?.(1.5);
    }
    frames++; fpsClock += frameDt;
    if (fpsClock >= 0.5) { fps = Math.round(frames / fpsClock); frames = 0; fpsClock = 0; }
    perf.frame(frameDt);
    { // SLOWDOWN: real time between frames (frameDt is clamped at 50 ms) for the governor and the ?debug=perf record
      const nowMs = performance.now(), realMs = lastFrameAt ? nowMs - lastFrameAt : 0;
      lastFrameAt = nowMs;
      if (window.__gtaReady && !splashUp && !recompiling && !document.hidden) { governor.frame(realMs); perfRec?.frame(realMs, {
        beforeMs: Math.max(0, drawFrom - Number(document.timeline?.currentTime ?? drawFrom)), drawMs: drawTo - drawFrom, programs: renderer.info.programs?.length ?? 0, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, heapMB: heapMB(),
        extra: { people: traffic.peds.length, cars: traffic.vehicles.length, looks: peopleForge.built },
      }); } else governor.restartWindow();
    }
    const nowPad = performance.now(); // gamepad polling runs while paused too (Start / menu navigation)
    gamepad.inVehicle = player.inVehicle; gamepad.update(Math.min(0.1, (nowPad - lastPad) / 1000)); lastPad = nowPad;

    // street name and the enter/exit prompt change slowly: refresh ~15 times per second
    if (slowTick++ % 4 === 0) {
      streetName = realGame ? realGame.streetName(pos) : grid.nearestStreet(pos).signName;
      prompt = '';
      if (player.inVehicle) prompt = PROMPT_EXIT;
      else { for (const v of allVehicles()) if (nearDoor(v, pos)) { prompt = PROMPT_ENTER; break; } }
      if (!player.inVehicle) { const ip = interiors.prompt(pos); if (ip) prompt = isTouch ? ip.replace(/^F  /, `${PROMPT_KEY}  `) : ip; }
      if (!player.inVehicle && !prompt) { const tp = traffic.npc?.taco?.prompt(pos); if (tp) prompt = isTouch ? tp.replace(/^F  /, `${PROMPT_KEY}  `) : tp; }      // TACOTRUCK: the window says what it sells
      { const ap = appLinks.prompt(pos, isTouch ? PROMPT_KEY : 'F', uiOpen() || player.inVehicle || !!prompt); if (ap) prompt = ap; } // POSTERS: the owner's app posters open his own sites
    }
    hudState.stars = wanted.stars;
    hudState.health = vitals.fraction; // COMBAT2
    hudState.heat = police.heatFraction; hudState.policeLine = police.stateLine; hudState.wantedCooling = wanted.stars > 0 && police.state === 'searching';
    hudState.speedKmh = player.vehicle ? Math.hypot(player.vehicle.body.vel.x, player.vehicle.body.vel.z) * 3.6 : 0;
    hudState.blockedSeconds = (player.vehicle as { blockedSeconds?: number } | null)?.blockedSeconds ?? 0;
    hudState.inVehicle = player.inVehicle;
    hudState.radioStation = audio.stationName;
    hudState.radioTrack = audio.trackName;
    audio.setBroadcast({ weather: weather.state, rain: weather.rain, street: hudState.streetName, stars: wanted.stars });
    hudState.talkProgress = audio.talkProgress;
    hudState.prompt = uiOpen() || interiors.locked ? '' : prompt;
    hudState.timeOfDay = dayNight.timeOfDay;
    hudState.streetName = streetName;
    hudState.fps = fps;
    hud.update(hudState);
    Object.assign(missionHudScratch, missions.hud); missionHudScratch.cash = inventory.cash; // Inventory owns the wallet
    missionHud.update(missionHudScratch, frameDt);
    missionHud.updatePointer(missions.markers, camTarget, cam.yaw);
    tutorial.update(frameDt);
    missionMarkers.sync(missions.markers, missions.markersVersion); missionMarkers.update(performance.now() / 1000);
    interiors.update(frameDt, dj?.roomBeat ?? null);
    phone.update(frameDt, pos, dayNight.timeOfDay);
    phoneHud.update(missions.hud.prompt, pos, camHeading);
    map.update(camTarget, camHeading, missions.markers, frameDt);
    copPositions.length = 0;
    for (const c of cops.cops) copPositions.push(c.body.pos);
    minimapAcc += frameDt;
    if (minimapAcc >= minimapPeriod()) { if (!interiors.inside) minimap.update(camTarget, camHeading, copPositions, minimapAcc, missions.markers); minimapAcc = 0; }

    stats.drawCalls = renderer.info.render.calls;
    stats.drawCallsShadow = passes.shadow; stats.drawCallsScene = passes.scene; stats.drawCallsGBuffer = passes.gbuffer; stats.drawCallsPost = passes.post;
    stats.triangles = renderer.info.render.triangles;
    stats.fps = fps;
    pipeline.setMeasuredFps(fps);
    stats.fps1pctLow = Math.round(perf.fps1pctLow * 10) / 10;
    stats.heapMBPerMin = Math.round(perf.heapMBPerMin * 10) / 10;
    stats.culledObjects = culler.hiddenCount; stats.carsFar = carLod.farCount;
    stats.vehicles = traffic.vehicles.length; stats.peds = traffic.peds.length; stats.cops = cops.cops.length;
  },
  () => input.endFrame(),
);

// pause menu, gamepad, settings (Menu fires its persisted-setting callbacks once at construction)
let lastPad = performance.now();
const gamepad = new GamepadInput(input, { onBumper: (d) => { if (phoneHud.isOpen || shopUi?.isOpen || djUi?.isOpen || !menu.isOpen) return false; menu.tab(d); return true; }, onToast: (m) => hud.showToast(m), onStart: () => { if (splashUp) { startGame(); return; } if (cutscene.active) { cutscene.skip(); return; } if (panels.anyOpen && panels.top !== 'menu') panels.back(); else menu.toggle(); }, onNav: (d) => { if (cutscene.active) { if (d === 'confirm') cutscene.skip(); return; } if (panels.top === 'radio') { if (d === 'back') panels.back(); else radioUi.navigate(d); return; } if (phoneHud.isOpen) phoneHud.navigate(d); else if (shopUi?.isOpen) shopUi.navigate(d); else if (djUi?.isOpen) djUi.navigate(d); else menu.navigate(d); } });
events.on('gunshot', () => gamepad.rumble(0.45, 0.2, 90)); // a pad shivers with a shot
events.on('pedHit', (e) => { if (e.by !== 'shot') gamepad.rumble(0.3, 0.5, 120); }); // and thumps with a punch or a thrown brick
const radioUi = new RadioUi(overlay, audio, { onToggle: () => panels.sync() });
// TUTORIAL: the mini tutorial and the one-time hints. It owns the new-game police grace period (it sets 120 s here when nothing is loaded, tops it up while it runs).
const tutorial = new Tutorial({
  root: overlay, events, police, loadedSave: !!saved, splashUp: () => splashUp || cutscene.active,
  host: {
    input, player, camera: cam, vehicles: () => allVehicles(), pickups: () => combat.pickups.active(), handsSig: () => JSON.stringify(combat.hands.serialize()),
    panelTop: () => panels.top, blocked: () => interiors.locked || uiOpen() || splashUp || cutscene.active || game.paused || performance.now() / 1000 < beatUntil,
    waypoint: () => !!getWaypoint(), homeDist: () => Math.hypot(player.body.pos.x - HOME.x, player.body.pos.z - HOME.z),
    stars: () => wanted.stars, heat: () => police.heatFraction * 100, raining: () => weather.rain > 0.2, prompt: () => hudState.prompt, mission: () => missions.hud.status === 'active',
    indoors: () => interiors.inside, unread: () => phone.unread,
    jobDist: () => { let d = Infinity; for (const m of missions.markers) if (m.kind === 'giver') d = Math.min(d, Math.hypot(m.x - player.body.pos.x, m.z - player.body.pos.z)); return d; },
  },
});
panels.register({ id: 'radio', isOpen: () => radioUi.isOpen, close: () => radioUi.close() });
const menu = new Menu(overlay, {
  onPause: (p) => { game.paused = p || document.hidden; gamepad.paused = p; audio.setPaused(p); if (!p) input.endFrame(); }, // the PanelManager gives the pointer back to the game from the Resume click or key
  onQuality: (q) => { void withApplyingCard(() => setTier(q)); },
  onAuto: (a) => { perf.setAutoDrop(a); if (params.get('governor') !== '1') governor.setEnabled(a && !params.has('q') && params.get('perf') !== '0' && params.get('governor') !== '0'); },
  onGraphics: (_g, changed) => { if (changed.includes('shadows') || changed.includes('textures')) void withApplyingCard(applyGraphics); else applyGraphics(); },
  onCredits: () => credits.open(),
  onMasterVolume: (v) => audio.setMasterVolume(v),
  onRadioVolume: (v) => audio.setRadioVolume(v),
  onRadioLibrary: () => radioUi.open(),
  onInvertLookY: (b) => { input.invertLookY = b; },
  onReset: () => { missions.restore({ v: 1, completed: [], cash: 0 }); clearMissionData(); missions.story.reset(); inventory.reset(PROCEDURAL_RECORDS); clearPhoneData(); phone.messages.length = 0; phone.version++; interiors.abandon(); const b = player.vehicle ? player.vehicle.body : player.body; b.pos.x = HOME.x; b.pos.z = HOME.z; b.vel.x = 0; b.vel.z = 0; },
}, {
  touch: isTouch, openOnPointerUnlock: false, initialQuality: quality, ignoreSavedQuality: params.has('q'), saves,
  mixer: audio.mixer, graphics: graphicsStore, getQuality: () => quality, auto: !params.has('q') && params.get('perf') !== '0', map,
  info: () => ({ cash: inventory.cash, hour: dayNight.timeOfDay, day: gameDay, street: streetName, station: audio.stationName, stats: [
    ['Missions done', `${missions.missions.filter((m) => missions.isCompleted(m.id)).length} / ${missions.missions.length}`],
    ['Records owned', String(inventory.records.length)], ['Wanted level', String(wanted.stars)], ...(traffic.npc?.sideJobs?.statRows() ?? [])] }),
  missionLog: () => missionLogOf(missions),
  hdVoices: { get: () => audio.hdVoices, set: (v) => audio.setHdVoices(v), label: () => audio.hdLabel },
  gameRows: [...tutorialRows(tutorial, () => menu.close()), ...cutsceneRows(), { id: 'blood', label: 'Blood', kind: 'toggle', def: () => true, desc: 'Blood on or off: a few dark drops on a hard hit, a pool under someone knocked out, marks on the pavement that fade. Off removes all of it.', get: () => bloodOn(), set: ((v: boolean) => setBlood(v)) as RowSpec['set'] }],
});
panels.register({ id: 'menu', isOpen: () => menu.isOpen, close: () => menu.close(), back: () => menu.back(), keepsEscape: () => menu.keepsEscape });
panels.register({ id: 'map', isOpen: () => map.isOpen, close: () => map.close(), insideOf: 'menu' });
panels.register({ id: 'phone', isOpen: () => phoneHud.isOpen, close: () => { if (phoneHud.isOpen) phoneHud.toggle(); }, back: () => phoneHud.navigate('back') });
input.onModeChange = (m) => { hud.setInputMode(m); menu.setInputMode(m); };
hud.setInputMode(input.mode); menu.setInputMode(input.mode);
let pendingLook: RosterLook | null = null;
saves.bind({
  getPose: () => { const door = interiors.doorway; if (door) return { ...door, inCar: false, map: mapName }; const b = player.vehicle ? player.vehicle.body : player.body; return { x: b.pos.x, z: b.pos.z, heading: b.heading, inCar: player.inVehicle, vehicleType: player.vehicle?.spec.type, car: player.vehicle?.spec.body, map: mapName }; },
  setPose: (p0) => { const p = poseOnMap(p0, mapName, HOME, BOUNDS); interiors.abandon(); if (player.inVehicle) player.exit(); const b = player.body; b.pos.x = p.x; b.pos.z = p.z; b.vel.x = 0; b.vel.z = 0; b.heading = p.heading; player.prevPos.x = p.x; player.prevPos.z = p.z; lastOutside.x = p.x; lastOutside.z = p.z; if (p.inCar) { if (p.car === 'italo') traffic.npc?.friends?.italo.bring(p.x, p.z, p.heading, gameDay); player.tryEnter(allVehicles()); } },
  getHour: () => dayNight.timeOfDay, setHour: (h) => { dayNight.timeOfDay = h; prevHour = h; dayNight.update(0); },
  getDay: () => gameDay, setDay: (d) => { gameDay = d; applyClutterState(world.group, quality, gameDay); },
  inventory, missions, phone,
  getBusts: () => police.busts, setBusts: (n) => police.setBusts(n),
  getWanted: () => wanted.stars, setWanted: (n) => { wanted.stars = n; events.emit('wantedChanged', { stars: n }); },
  getWeather: () => weather.state, setWeather: (w) => weather.setState(w as 'dry' | 'rain' | 'wet' | 'drying', true),
  getStation: () => audio.stationName, setStation: (st) => { audio.setStation(st); },
  getLook: () => ({ seed: 0, ...(pendingLook ?? bootLook) }),
  setLook: (l) => { const r = l as unknown as Partial<RosterLook> | null; if (r && typeof r.group === 'string' && typeof r.variant === 'number' && !sameLook(r as RosterLook, bootLook)) pendingLook = r as RosterLook; },
  getStreet: () => streetName,
  hands: combat,
}, {
  newGame: () => {
    newGameScenes();
    missions.restore({ v: 1, completed: [], cash: 0 }); // REVIEW5: drops the running job and what was done, or the next save writes them into the new game
    clearMissionData(); missions.story.reset(); inventory.reset(PROCEDURAL_RECORDS); clearPhoneData(); phone.messages.length = 0; phone.version++;
    interiors.abandon(); if (player.inVehicle) player.exit();
    const b = player.body; b.pos.x = HOME.x; b.pos.z = HOME.z; b.vel.x = 0; b.vel.z = 0;
    dayNight.timeOfDay = 8; prevHour = 8; gameDay = 0; weather.setState('dry', true); wanted.stars = 0; police.setBusts(0); police.heat.reset(); tutorial.newGame(); vitals.reset(); blood.clear();
    pendingLook = { ...PEDRO_LOOK }; // always, also when he is Pedro already: the reload starts everything fresh and plays the opening
  },
  // the player model is built once at boot, so a different look (new game, or a save with another look) is applied by autosaving and reloading
  afterApply: (kind) => { if (kind === 'load') tutorial.cancel(); input.endFrame(); story.resync(); if (pendingLook) { saves.autosave(Date.now(), true, true); location.reload(); } },
});
if (canSaveHere) saves.applyCarryOver(); // first visit to the real map with only grid saves: cash, records and look come along, everything else starts fresh
window.addEventListener('pagehide', () => { cutscene.abort(); if (canSaveHere) saves.autosave(Date.now(), true, true); });

// 1) first system: snapshot every dynamic body's pose before the step moves it (render lerps prev -> current)
game.add({
  update() {
    poses.beginCapture();
    for (const v of traffic.vehicles) poses.capture(v.body);
    for (const v of cops.cops) poses.capture(v.body);
    for (const p of traffic.peds) poses.capture(p.body);
    for (const o of police.officers) poses.capture(o.body);
    poses.capture(player.body);
    poses.endCapture();
  },
});

// 2) the simulation
game.add({
  update(dt) {
    // input
    const away = interiors.state !== 'outside'; // inside a room (3 km off the map) or fading: the street sim keeps watching the door
    if (splashUp && input.mode === 'gamepad' && (input.pressed('PadConfirm') || input.pressed('KeyF'))) startGame(); // A (or Y) on the title screen
    const blocked = interiors.locked || uiOpen() || splashUp || cutscene.active; // nothing moves behind the title screen
    if (!away) { lastOutside.x = player.body.pos.x; lastOutside.z = player.body.pos.z; }
    player.jumpLocked = away || blocked;
    if (blocked) { for (const k of ['KeyF', 'KeyE', 'KeyR', 'KeyX', 'KeyP', 'RadioPrev']) input.consume(k); if (cutscene.active) cutscene.control(); }
    else {
      cam.views.handleKeys(input, player.inVehicle ? 'vehicle' : 'foot'); // V cycles views, double-tap swaps, B swaps shoulder
      // riding the el: the player is carried by the train until the next stop
      const ride = world.transit.ride;
      if (ride) { player.body.pos.x = ride.x; player.body.pos.z = ride.z; player.body.vel.x = 0; player.body.vel.z = 0; } else { input.vehicleContext = player.inVehicle; player.control(input, cam.yaw); }
      const alight = world.transit.takeAlight(); if (alight) { player.body.pos.x = alight.x; player.body.pos.z = alight.z; }
      const tm = world.transit.takeMessage(); if (tm) hud.showToast(tm);
      if (input.consume('KeyP') && !map.isOpen) phoneHud.toggle();
      if (player.inVehicle && input.consume('RadioPrev')) audio.prevStation(); // , or wheel up: previous station
      if (input.consume('KeyF')) {
        const fpos = player.body.pos;
        if (!player.inVehicle && interiors.interact(fpos)) { /* door / shop / decks / bar handled */ }
        else if (missions.interact(fpos)) { /* mission talk / knock / crank handled */ }
        else if (!player.inVehicle && appLinks.use()) { /* POSTERS */ }
        else if (player.inVehicle) { player.exit(); poses.capture(player.body); }
        else if (!away && world.transit.tryBoard(fpos.x, fpos.z)) { const m = world.transit.takeMessage(); if (m) hud.showToast(m); }
        else if (!away && (player.tryEnter(allVehicles()) || player.isEntering || !traffic.npc?.talk(fpos, player.body.heading))) poses.capture(player.body); // NPCMIND
      }
    }

    // ai + systems
    traffic.update(dt, away ? lastOutside : player.body.pos, away || cutscene.active ? undefined : cam.camera.getWorldDirection(camFwd)); // COMPANY2: nobody appears where the camera looks
    cops.update(dt, away ? lastOutside : player.body.pos, player.vehicle ? player.vehicle.body : player.body);
    wanted.update(dt);
    police.update(dt); // after player.control, before player.update: a held player's velocity is zeroed here
    combat.update(dt, { viewYaw: cam.aimYaw(player.body.pos, physics), exact: cam.aimAmount > 0.5, blocked: blocked || away || phoneHud.isOpen || map.isOpen, input });
    carFire.update(dt, player.body.pos); fireView.update(dt, weather.windVector());
    {
      const pv = player.vehicle; const mb = (pv ?? player).body;
      if (!cutscene.active) missions.update(uiOpen() ? 0 : dt, mb.pos, player.inVehicle, wanted.stars, pv ? Math.abs(pv.speed) : Math.hypot(mb.vel.x, mb.vel.z), dayNight.timeOfDay, pv?.spec.type ?? '');
      if (!cutscene.active) traffic.npc?.host(uiOpen() ? 0 : dt, { pos: mb.pos, inVehicle: player.inVehicle, hour: dayNight.timeOfDay, day: gameDay, stars: wanted.stars, raining: weather.rain > 0.2, blocked: away }); // NPCMIND
      storyNotices.sync(missions.story);
      if (input.consume('KeyR')) missions.retry(dayNight.timeOfDay);
      if (input.consume('KeyX')) missions.abandon();
    }

    // entities
    let entityCount = 0; // the map is kept from frame to frame: clearing and refilling it was the largest steady source of garbage (STOPS4)
    for (const v of traffic.vehicles) { if (!shadowFlagged.has(v)) { shadowFlagged.add(v); if (useProxies) applyCarShadowFlags(v.object3D, proxies.hasHull(hullKey(v.spec.type))); } if (v.headlights !== lastNight) v.headlights = lastNight; v.update(dt); entityById.set(v.body.id, v); entityCount++; }
    for (const v of cops.cops) { if (!shadowFlagged.has(v)) { shadowFlagged.add(v); if (useProxies) applyCarShadowFlags(v.object3D, proxies.hasHull(hullKey(v.spec.type))); } if (v.headlights !== lastNight) v.headlights = lastNight; v.update(dt); entityById.set(v.body.id, v); entityCount++; }
    for (const p of traffic.peds) { p.update(dt); entityById.set(p.body.id, p); entityCount++; }
    player.update(dt);
    entityById.set(player.body.id, player); entityCount++;
    if (entityById.size !== entityCount) { // somebody left since the last frame (or an id came twice): start the map again
      entityById.clear();
      for (const v of traffic.vehicles) entityById.set(v.body.id, v);
      for (const v of cops.cops) entityById.set(v.body.id, v);
      for (const p of traffic.peds) entityById.set(p.body.id, p);
      entityById.set(player.body.id, player);
    }
    if (player.vaultPrompt !== vaultPromptUp) { vaultPromptUp = player.vaultPrompt; if (vaultPromptUp) hud.showToast('Jump: climb over'); } // boxed in for 1.5 s: say how to get out

    // physics
    const contacts = physics.step(dt);
    for (const c of contacts) {
      entityById.get(c.a.id)?.onContact?.(c, c.b);
      entityById.get(c.b.id)?.onContact?.(c, c.a);
    }
    // re-sync meshes to corrected positions
    for (const e of entityById.values()) { e.object3D.position.x = e.body.pos.x; e.object3D.position.z = e.body.pos.z; }
    if (player.inVehicle && player.vehicle) { player.object3D.position.x = player.vehicle.body.pos.x; player.object3D.position.z = player.vehicle.body.pos.z; }

    cutscene.step(dt); // after the physics: a scene has the last word on where its people and cars stand
    // keep the player on the map
    const b = realWorld ? realWorld.net.bounds : grid.bounds, m = 25;
    const pb = player.vehicle ? player.vehicle.body : player.body;
    if (!away) { pb.pos.x = clamp(pb.pos.x, b.minX - m, b.maxX + m); pb.pos.z = clamp(pb.pos.z, b.minZ - m, b.maxZ + m); }

    // environment + audio
    if (interiors.state !== 'inside') dayNight.update(dt); // the clock stops while the player is in a room, so a DJ set cannot run the club past closing
    if (dayNight.timeOfDay < prevHour - 12) { gameDay++; applyClutterState(world.group, quality, gameDay); }
    setPedDayContext(dayNight.timeOfDay, gameDay % 7 === 6); // Sunday-only church clothes
    setLitterClock(gameDay, dayNight.timeOfDay); // TRASH: bags go out on two evenings a week
    prevHour = dayNight.timeOfDay;
    setStorefrontHour(dayNight.timeOfDay);
    traffic.setHour(dayNight.timeOfDay);
    audio.sc?.setGameHour(dayNight.timeOfDay);
    if (dayNight.isNight !== lastNight) {
      lastNight = dayNight.isNight; audio.setNight(lastNight); pipeline.setNight(lastNight); setLampsLit(world.furnitureGroup, lastNight);
      scene.environmentIntensity = lastNight ? LIGHTING.envIntensityNight : LIGHTING.envIntensityDay;
      for (const v of allVehicles()) v.headlights = lastNight;
    }
    nightLights.update(away ? lastOutside : player.body.pos, dayNight.isNight, dt);
    // per-type engine voice, horn, reverse and brake sounds (SFX14); the nearest few AI cars get a cheap engine voice
    audio.setEngine(player.vehicle ? Math.abs(player.vehicle.speed) : 0, player.vehicle ? Math.abs(player.lastVehicleInput.throttle) : 0, player.inVehicle, player.vehicle?.spec.enginePitch ?? 1, player.vehicle?.spec.type ?? null);
    audio.setHornHeld(player.inVehicle && player.lastVehicleInput.horn);
    audio.setReverse(!!player.vehicle && player.vehicle.speed < -0.3);
    audio.setBraking(player.inVehicle && player.lastVehicleInput.brake);
    {
      const lp = (player.vehicle ?? player).body; let n = 0;
      if (!away) for (const v of traffic.vehicles) {
        if (n >= NEAR_AUDIO_CARS.length) break;
        if (v === player.vehicle) continue;
        if (Math.abs(v.speed) < 0.5) continue; // parked and waiting cars have no engine voice, and must not take the twelve slots from moving ones
        const dx = v.body.pos.x - lp.pos.x, dz = v.body.pos.z - lp.pos.z;
        if (dx * dx + dz * dz > 45 * 45) continue;
        const c = NEAR_AUDIO_CARS[n++]!;
        c.id = v.id; c.type = v.spec.type; c.x = v.body.pos.x; c.z = v.body.pos.z; c.vx = v.body.vel.x; c.vz = v.body.vel.z; c.speed = Math.abs(v.speed); c.throttle = c.speed > 1 ? 0.5 : 0.1;
      }
      nearAudioList.length = n; for (let i = 0; i < n; i++) nearAudioList[i] = NEAR_AUDIO_CARS[i]!;
      audioListener.x = lp.pos.x; audioListener.z = lp.pos.z; audioListener.vx = lp.vel.x; audioListener.vz = lp.vel.z;
      audioListener.rx = Math.cos(cam.yaw); audioListener.rz = -Math.sin(cam.yaw);
      audio.setTraffic(audioListener, nearAudioList, dt);
    }
    const pv = player.vehicle as ({ slip?: number } & IVehicle) | null;
    audio.setSlip(pv?.slip ?? 0); audio.setHandbrake(player.inVehicle && player.lastVehicleInput.handbrake);
    // city bed by hour, and footsteps that follow the player's speed and gait (silent in a car or indoors)
    audio.setHour(dayNight.timeOfDay);
    audio.setFoot(player.inVehicle || away ? 0 : Math.hypot(player.body.vel.x, player.body.vel.z), player.sprint, !player.inVehicle && !away);
    audio.update(dt);
    if (++saveTick >= 120 && !cutscene.active && canSaveHere) { saveTick = 0; saves.autosave(Date.now(), true); }
  },
});

// resize: the canvas is stretched by CSS while the drag is in progress; buffers are reallocated once it settles
let resizeTimer: ReturnType<typeof setTimeout> | undefined;
const applyResize = (): void => {
  if (blinkProbe) blinkProbe.resizes++;
  renderer.setPixelRatio(ratioFor(quality)); // the phone tier caps the buffer width, so it follows rotation
  renderer.setSize(window.innerWidth, window.innerHeight);
  pipeline.setSize(window.innerWidth, window.innerHeight);
};
// a lost WebGL context (GPU reset, tab eviction) must not leave a black screen: skip drawing, then rebuild sizes on restore
const contextGuard = new ContextGuard(renderer.domElement, { onRestored: applyResize });
// phones: re-apply the size after a rotation, the address bar hiding and a return from the background
installMobileViewportFixes(applyResize);
// moving the window between displays changes devicePixelRatio without a resize event
{ let mq: MediaQueryList | null = null; const watchDpr = (): void => { mq?.removeEventListener('change', onDpr); mq = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`); mq.addEventListener('change', onDpr); }; const onDpr = (): void => { applyResize(); watchDpr(); }; if (typeof window.matchMedia === 'function') watchDpr(); }
// ?debug=perf: a short text the player can copy and send back (PerfRecord.ts). Nothing leaves the page.
perfRec = perfDebugRequested(location.search) ? new PerfRecorder(() => ({
  draws: stats.drawCalls, triangles: stats.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries, programs: renderer.info.programs?.length ?? 0,
  heapMB: heapMB(),
  extra: { level: governor.index, ratio: renderer.getPixelRatio(), people: traffic.peds.length, cars: traffic.vehicles.length, sheets: storefrontSheetStats().live },
})) : null;
if (perfRec) { const rec = perfRec; mountPerfOverlay(() => rec.text(
  [`tier ${quality} (device profile: ${gpu.tier}, ${gpu.reason}) on the ${mapName} map`, `pixel ratio ${renderer.getPixelRatio().toFixed(2)} of the screen's ${window.devicePixelRatio}, picture ${renderer.domElement.width} x ${renderer.domElement.height}`, `graphics: ${gpuInfo.renderer || '(not told)'}`],
  [`governor ${governor.enabled ? 'on' : 'off'}: rung ${governor.index} of ${GOVERNOR_LEVELS.length - 1}, stepped down ${governor.downs} times and up ${governor.ups}, last median ${governor.lastMedian.toFixed(1)} ms`, ...governor.history],
)); }
// ?debug=gfx: overlay with the renderer string, tier, DPR, active passes and switches to turn each effect off (for bug reports)
if (gfxDebugRequested(location.search)) {
  const po = (k: 'ao' | 'bloom' | 'dof' | 'aa' | 'vignette' | 'grain', label: string) => flagToggle(k, label, () => pipeline.postState[k], (on) => pipeline.setPostOptions({ [k]: on }));
  mountGfxDebug(document.body, {
    rendererString: gpuInfo.renderer, profile: gpu, tier: () => quality, pixelRatio: () => renderer.getPixelRatio(),
    bufferSize: () => ({ w: renderer.domElement.width, h: renderer.domElement.height }),
    activePasses: () => pipeline.activePassNames, contextLosses: () => contextGuard.lostCount,
    stats: () => blinkProbe?.report() ?? {},
    toggles: [
      flagToggle('post', 'All post effects (off = plain render)', () => !gfxBypassPost, (on) => { gfxBypassPost = !on; }),
      flagToggle('hud', 'HUD and page overlays', () => overlay.style.display !== 'none', (on) => { overlay.style.display = on ? '' : 'none'; }),
      flagToggle('shadows', 'Shadows', () => renderer.shadowMap.enabled, (on) => { renderer.shadowMap.enabled = on; scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; if (m) for (const x of Array.isArray(m) ? m : [m]) x.needsUpdate = true; }); }),
      po('ao', 'Ambient occlusion'), po('bloom', 'Bloom'), po('dof', 'Depth of field'), po('aa', 'Anti-aliasing'), po('vignette', 'Vignette'), po('grain', 'Film grain'),
    ],
  });
}
window.addEventListener('resize', () => {
  cam.setAspect(window.innerWidth / window.innerHeight);
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(applyResize, 120);
});
syncSunCasters(quality);
packsReady.then((n) => { stats.packs = n; applyDetail(); });
// AudioSystem pauses itself when the tab is hidden; the simulation pauses here
document.addEventListener('visibilitychange', () => { game.paused = document.hidden || menu.isOpen || document.body.classList.contains('arcade-open'); });

// debug/review hooks (harmless in production)
(window as unknown as { __gtaDebug: unknown }).__gtaDebug = {
  setFreeCam(x: number, y: number, z: number, lx: number, ly: number, lz: number) { freeCam = { pos: new THREE.Vector3(x, y, z), look: new THREE.Vector3(lx, ly, lz) }; },
  clearFreeCam() { freeCam = null; },
  cam, saves, map, audio, transit: world.transit,
  /** Freeze/unfreeze the simulation and render loop (review scripts take deterministic A/B shots with renderOnce). */
  setPaused(p: boolean) { game.paused = p; },
  /** Stops the requestAnimationFrame loop (headless review scripts then draw frames by hand with renderOnce). */
  stopLoop() { game.stop(); },
  setHour(h: number) { dayNight.timeOfDay = h; prevHour = h; dayNight.update(0); setStorefrontHour(h); traffic.setHour(h, true); },
  setQuality(q: Quality) { applyQuality(q); },
  setWeather(s: 'dry' | 'rain' | 'wet' | 'drying', snap = false) { weather.setState(s, snap); },
  /** Renders one frame synchronously and returns the per-pass draw-call split (for perf scripts). */
  renderOnce(alpha = 1, dt = 1 / 60) {
    drawFrame(alpha, dt);
    return { total: renderer.info.render.calls, shadow: passes.shadow, scene: passes.scene, gbuffer: passes.gbuffer, post: passes.post, triangles: renderer.info.render.triangles, shadowTris: passes.shadowTris, sceneTris: passes.sceneTris, gbufferTris: passes.gbufferTris };
  },
  packsReady,
  get hostedTextures() { return hostedTextures.done; },
  teleport(x: number, z: number, heading?: number) { const b = player.vehicle ? player.vehicle.body : player.body; b.pos.x = x; b.pos.z = z; b.vel.x = 0; b.vel.z = 0; if (heading !== undefined) b.heading = heading; },
  /** run n fixed simulation steps synchronously (for scripted review) */
  step(n: number) { for (let i = 0; i < n; i++) { for (const sys of game.systems) sys.update(game.step); input.endFrame(); } },
  settle(n: number) {
    // review scripts call this after teleport/step without a render: align the camera target with the bodies first
    const veh = player.camVehicle;
    camTarget.x = (veh ? veh.body : player.body).pos.x; camTarget.z = (veh ? veh.body : player.body).pos.z;
    camHeading = (veh ? veh.body : player.body).heading;
    for (let i = 0; i < n; i++) updateCamera();
  },
  cutscene, panels, menu, input, interiors, inventory, phone, combat, vitals, blood, tutorial, get dj() { return dj; }, get shopUi() { return shopUi; }, get djUi() { return djUi; }, ensureAudio, missions,
  peoplePrewarm, peopleForge, carWarm, player, cops, police, bustCard, traffic, wanted, physics, grid, events, scene, sky, pipeline, blobs, nightLights, dayNight, renderer, materials, perf, culler, carLod, proxies, weather,
  nearby(r: number) { const p = player.body.pos; const out: unknown[] = []; for (const b of physics.bodies()) { const d = Math.hypot(b.pos.x - p.x, b.pos.z - p.z); if (b.shape.kind === 'circle' && d < r) out.push({ id: b.id, kind: b.kind, d: +d.toFixed(2) }); } return out; },
};

// ---- finish loading: textures (bounded wait), then GPU warm-up so the first visible frame has neither pop-in nor a compile hitch
camTarget.x = player.body.pos.x; camTarget.z = player.body.pos.z; camHeading = player.body.heading;
const packCount = await withTimeout(packsReady, 10_000, -1);
if (packCount < 0) loading.skip('textures', 'Textures are still loading; continuing without waiting.');
else loading.done('textures');
loading.begin('shaders');
await nextPaint();
applyDetail(); // strips normal maps / lowers anisotropy for the phone tier before the first compile
applyGraphics(); // saved graphics settings, BEFORE the compile: shadows and post switches are part of every shader's variant
updateCamera();
sky.update(dayNight.timeOfDay, sunDir, dayNight.isNight, cam.camera.position); // first environment capture: the environment map is part of every lit shader's variant
// Shader variants depend on where the scene is drawn: into the composer's float buffer it is linear and not tone mapped, straight to
// the screen it is neither. Compiling with no target bound built the wrong set, and the first frame then built the right one in one block.
const warmTarget = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
try {
  renderer.setRenderTarget(warmTarget);
  const compiled = renderer.extensions.has('KHR_parallel_shader_compile') ? renderer.compileAsync(scene, cam.camera) : void renderer.compile(scene, cam.camera);
  renderer.setRenderTarget(null); // compile() has read the target by now; only the waiting is asynchronous
  if (compiled) await withTimeout(compiled.then(dropHandleUniforms), 30_000, undefined); else dropHandleUniforms();
  await nextPaint();
  // upload the textures in slices; otherwise they all go up at the first turn of the head
  const textures = new Set<THREE.Texture>();
  scene.traverse((o) => {
    const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    for (const m of mat ? (Array.isArray(mat) ? mat : [mat]) : []) {
      for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'alphaMap'] as const) { const t = (m as THREE.MeshStandardMaterial)[k]; if (t?.image) textures.add(t); }
    }
  });
  let sliceStart = performance.now();
  for (const t of textures) { renderer.initTexture(t); if (performance.now() - sliceStart > 50) { await nextPaint(); sliceStart = performance.now(); } }
  // DRAWWARM: compiled is not yet built on a Mac; one of everything is drawn once here. Not on phones (it uploads hidden rooms and effects). ?drawwarm=0 to compare
  if (quality !== 'phone' && params.get('drawwarm') !== '0') { drawOneOfEach(scene, cam.camera, () => pipeline.render(), compiledPrograms(renderer)); await nextPaint(); }
  pipeline.render(); // builds the post-processing, shadow and AO targets/programs once
} catch (e) { console.warn('shader warm-up failed', e); renderer.setRenderTarget(null); }
warmTarget.dispose();
renderer.info.reset();
loading.done('shaders');

loadMusic.stop(0.8);
hud.showSplash(); // starts the title theme (hud.onSplash)
void loading.hide();
window.__gtaReady = true;
game.start();
// hosted build only (no-op in the single-file artifact): swaps larger texture tiers in after the first paint
const hostedTextures = startHostedTextures(materials, { ultra: resolvedQuality.ultra, maxAnisotropy: renderer.capabilities.getMaxAnisotropy() });
