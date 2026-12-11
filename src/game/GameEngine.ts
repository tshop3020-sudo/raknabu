import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  calcMaxExp,
  calcMaxJobExp,
  computeDerivedStats,
  DEBUFF_META,
  ELEMENT_INFO,
  ITEM_CATALOG,
  JOB_INFO,
  MAPS,
  MONSTERS,
  NPCS,
  QUESTS,
  SKILLS_BY_JOB,
  getElementMultiplier,
} from './data';
import { soundEngine } from './audio';
import {
  ArticulatedCharacter,
  buildArchedBridge,
  buildCharacterMesh,
  buildDistantHill,
  buildFantasyTree,
  buildFlowerBush,
  buildLanternPost,
  buildLootDropMesh,
  buildMedievalHouse,
  buildMonsterMesh,
  buildMountMesh,
  buildNavArrowMesh,
  buildNpcMarker,
  buildPetMesh,
  buildPronteraFountain,
  buildRockCluster,
  buildStoneArchRuin,
  buildVillageTower,
  buildWarpPortal,
  buildWindmill,
  buildWoodenFence,
} from './models';
import { createDirtPathTexture, createGroundTexture, createWaterTexture } from './textures';
import {
  ActiveBuffInfo,
  ActiveDebuffInfo,
  AutoBattleMode,
  CharacterCustomization,
  ChatMessage,
  CoreStats,
  DebuffType,
  ElementType,
  FloatingDamage,
  GameItem,
  GameSettings,
  GuildWarSummary,
  HeadgearId,
  JobClass,
  JobTier,
  MapId,
  MinimapBlip,
  MountId,
  MvpRankEntry,
  MvpResultSummary,
  PartyMemberState,
  PetId,
  QuestProgress,
  SaveState,
  SkillBuffType,
  WingId,
} from './types';
import { disposeObject3D, VfxManager } from './vfx';

type CharAnimAction =
  | 'none'
  | 'slash'
  | 'slash_alt'
  | 'bow'
  | 'rapid_shot'
  | 'cast'
  | 'spin'
  | 'leap_slam'
  | 'asura';

interface ObstacleCircle {
  x: number;
  z: number;
  radius: number;
}

interface ActiveMonster {
  uid: string;
  templateId: string;
  name: string;
  lv: number;
  element: ElementType;
  hp: number;
  maxHp: number;
  atk: number;
  exp: number;
  jobExp: number;
  zenyMin: number;
  zenyMax: number;
  speed: number;
  isMvp: boolean;
  aggressive: boolean;
  mesh: THREE.Group;
  homeX: number;
  homeZ: number;
  attackCd: number;
  hitFlash: number;
  damageContributors: Record<string, number>;
  dead: boolean;
  respawnTimer: number;
  skillCd: number;
  fightTime: number;
  phase: number;
  isWoeDefender?: boolean;
  defenderJob?: JobClass;
  defenderChar?: ArticulatedCharacter;
  defenderSkillCd?: number;
}

interface PendingBossSkill {
  id: string;
  bossUid: string;
  bossName: string;
  skillName: string;
  shape: 'circle' | 'line';
  x: number;
  z: number;
  radius: number;
  yaw: number;
  width: number;
  length: number;
  elapsed: number;
  duration: number;
  damageRatio: number;
  color: string;
}

interface ActiveLoot {
  uid: string;
  itemId?: string;
  zenyAmount?: number;
  name: string;
  mesh: THREE.Group;
  x: number;
  z: number;
  age: number;
}

interface ActiveNpc {
  id: string;
  role: string;
  mesh: THREE.Group;
  markerMesh?: THREE.Group;
  x: number;
  z: number;
}

interface ActiveBot {
  id: string;
  name: string;
  job: JobClass;
  char: ArticulatedCharacter;
  targetX: number;
  targetZ: number;
  waitTimer: number;
  attackCd: number;
  skillCd: number;
  emoticonTimer: number;
}

interface ActiveAiAlly {
  id: string;
  name: string;
  job: JobClass;
  lv: number;
  hp: number;
  maxHp: number;
  sp: number;
  maxSp: number;
  char: ArticulatedCharacter;
  attackCd: number;
  skillCd: number;
}

interface RemotePeer {
  id: string;
  name: string;
  job: JobClass;
  lv: number;
  hp: number;
  maxHp: number;
  sp: number;
  maxSp: number;
  mapId: MapId;
  char: ArticulatedCharacter;
  targetX: number;
  targetZ: number;
  lastSeen: number;
}

export interface EngineCallbacks {
  onHudSync: (snapshot: HudSnapshot) => void;
  onFloatingDamage: (dmg: FloatingDamage) => void;
  onMvpBanner: (winnerName: string, bossName: string) => void;
  onMvpResult: (summary: MvpResultSummary) => void;
  onGuildWarResult?: (summary: GuildWarSummary) => void;
  onChat: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  onOpenNpc: (npcId: string) => void;
  onLootItem: (itemId: string, zeny: number) => void;
  onQuestProgress: (type: 'kill_monster' | 'kill_mvp', targetId: string) => void;
  onTowerFloorCleared?: (floor: number) => void;
  onTrackMonsterKill?: (templateId: string, isMvp: boolean) => void;
  onAutoSellJunk?: () => void;
  onSaveRequest: () => void;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  sp: number;
  maxSp: number;
  exp: number;
  maxExp: number;
  jobExp: number;
  maxJobExp: number;
  baseLv: number;
  jobLv: number;
  zeny: number;
  statPoints: number;
  skillPoints: number;
  lifestealPerHit: number;
  mapId: MapId;
  mvpTimerSec: number;
  mvpAliveName: string | null;
  targetInfo: {
    name: string;
    lv: number;
    element: ElementType;
    hp: number;
    maxHp: number;
    isMvp: boolean;
  } | null;
  skillCooldowns: Record<string, number>;
  blessingTimer: number;
  activeBuffs: ActiveBuffInfo[];
  debuffs: ActiveDebuffInfo[];
  timeOfDayLabel: string;
  instanceWave: number;
  instanceMaxWaves: number;
  towerFloor?: number;
  towerCleared?: boolean;
  navLabel?: string | null;
  isMounted?: boolean;
  inCombat?: boolean;
  partyMembers: PartyMemberState[];
  minimapBlips: MinimapBlip[];
  botEmoticons: { id: string; text: string; x: number; y: number }[];
  npcLabels: { id: string; name: string; title: string; x: number; y: number }[];
  monsterBars: {
    uid: string;
    name: string;
    element: ElementType;
    hpPct: number;
    isMvp: boolean;
    x: number;
    y: number;
  }[];
  playerOverlayPos: { x: number; y: number };
  dodgeCooldown: number;
  bossAlert: {
    bossName: string;
    skillName: string;
    progress: number;
    remainingSec: number;
  } | null;
  mvpBossHud: {
    name: string;
    lv: number;
    element: ElementType;
    hp: number;
    maxHp: number;
    phase: number;
    fightTimeSec: number;
  } | null;
  guildWar?: {
    active: boolean;
    timeRemainingSec: number;
    gatesRemaining: number;
    totalGates: number;
    emperiumHp: number;
    emperiumMaxHp: number;
    defendersAlive: number;
    defendersDefeated: number;
    castleConquered: boolean;
  } | null;
}

// Module-scope reusable math temporaries (Zero GC in render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _proj = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _skyDayCol = new THREE.Color();
const _skyNightCol = new THREE.Color();
const _skySunsetCol = new THREE.Color('#f97316');
const _curSkyCol = new THREE.Color();

export class GameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private vfx: VfxManager;
  private raycaster = new THREE.Raycaster();
  private clock = new THREE.Clock();

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private skyUniforms: {
    uTopColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uNightFactor: { value: number };
  };
  private skyDome: THREE.Mesh;
  private sunDisc: THREE.Mesh;
  private starField: THREE.Points;

  private mapGroup = new THREE.Group();
  private entitiesGroup = new THREE.Group();
  private waterTexture: THREE.CanvasTexture | null = null;
  private animatableProps: THREE.Object3D[] = [];
  private windmillSails: THREE.Object3D[] = [];
  private ambientParticles: THREE.Points | null = null;
  private nightLights: THREE.PointLight[] = [];
  private obstacles: ObstacleCircle[] = [];

  private playerChar!: ArticulatedCharacter;
  private playerPos = new THREE.Vector3(0, 0, 0);
  private playerYaw = 0;
  private moveTarget: THREE.Vector3 | null = null;
  private targetMonsterUid: string | null = null;
  private targetNpcId: string | null = null;
  private attackCooldown = 0;
  private swingAnimTimer = 0;
  private castAnimTimer = 0;
  private playerAnimAction: CharAnimAction = 'none';
  private playerAnimTimer = 0;
  private playerAnimDuration = 0.28;
  private swingComboStep = 0;
  private camShake = 0;
  private hitComboCounter = 0;
  private dodgeCooldown = 0;
  private dodgeActiveTimer = 0;
  private dodgeIFrameTimer = 0;
  private dodgeDirX = 0;
  private dodgeDirZ = 1;

  // Camera orbit parameters
  private camYaw = 0;
  private camPitch = 0.68;
  private camDist = 17.5;
  private camLookAt = new THREE.Vector3();
  private isRightDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Input state
  private keys: Record<string, boolean> = {};
  private joystickVec = new THREE.Vector2(0, 0);

  // Game state mirror
  private saveState: SaveState;
  private callbacks: EngineCallbacks;
  private monsters: ActiveMonster[] = [];
  private pendingBossSkills: PendingBossSkill[] = [];
  private loots: ActiveLoot[] = [];
  private npcs: ActiveNpc[] = [];
  private bots: ActiveBot[] = [];
  private aiAllies: ActiveAiAlly[] = [];
  private remotePeers: Map<string, RemotePeer> = new Map();
  private portals: {
    id: string;
    label: string;
    targetMap: MapId;
    x: number;
    z: number;
    spawnX: number;
    spawnZ: number;
    mesh: THREE.Group;
  }[] = [];

  private skillCooldowns: Record<string, number> = {};
  private blessingTimer = 0;
  private activeBuffTimers: Record<SkillBuffType, number> = {
    blessing: 0,
    endure: 0,
    true_sight: 0,
    energy_coat: 0,
    kyrie: 0,
    steel_body: 0,
    edp: 0,
  };
  private playerDebuffs: Record<DebuffType, number> = {
    curse: 0,
    armor_break: 0,
    bleed: 0,
    slow: 0,
    silence: 0,
  };
  private bleedTickAccum = 0;
  private slowMoTimer = 0;
  private timeCycle = 0.35; // 0..1 day-night
  private instanceWave = 0;
  private instanceMaxWaves = 3;
  private towerClearedFlag = false;
  private hudSyncAccum = 0;
  private saveAccum = 0;
  private lastLifestealPop = 0;
  private autoSkillStagger = 0;
  private autoHealHpCd = 0;
  private autoHealSpCd = 0;
  private nextDamageId = 1;
  private damageSideIdx = 0;
  private portalCooldown = 0;
  private inCombatTimer = 0;
  private aiPartyEnabled = false;
  private woeActive = false;
  private woeTimerSec = 300;
  private woeDefendersDefeated = 0;
  private woeCastleConquered = false;
  private woeGateWarnCd = 0;
  private roomCode: string | null = null;
  private broadcastChannel: BroadcastChannel | null = null;
  private peerId = `p_${Math.random().toString(36).slice(2, 9)}`;
  private peerSyncAccum = 0;

  private petMesh: THREE.Group | null = null;
  private petPos = new THREE.Vector3();
  private currentPetId: PetId = 'none';
  private mountMesh: THREE.Group | null = null;
  private currentMountVisual = 'none';
  private navArrowMesh: THREE.Group;
  private autoAnchorPos = new THREE.Vector3();
  private autoPathTarget: { mapId: MapId; x: number; z: number; label: string } | null = null;

  private frameId = 0;
  private disposed = false;

  constructor(container: HTMLElement, initialSave: SaveState, callbacks: EngineCallbacks) {
    this.container = container;
    this.saveState = initialSave;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    const initW = container.clientWidth || window.innerWidth;
    const initH = container.clientHeight || window.innerHeight;
    this.renderer.setSize(initW, initH);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#7cc4fa', 0.0085);
    this.scene.add(this.mapGroup, this.entitiesGroup);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.34;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(46, initW / initH, 0.5, 280);

    // Procedural Gradient Sky Dome + Sun Halo + Starfield
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color('#2563eb') },
      uHorizonColor: { value: new THREE.Color('#bae6fd') },
      uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.4).normalize() },
      uNightFactor: { value: 0 },
    };
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(175, 24, 16),
      new THREE.ShaderMaterial({
        uniforms: this.skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: `
          varying vec3 vWorldDir;
          void main() {
            vWorldDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uTopColor;
          uniform vec3 uHorizonColor;
          uniform vec3 uSunDir;
          uniform float uNightFactor;
          varying vec3 vWorldDir;
          void main() {
            float h = clamp(vWorldDir.y * 1.15, 0.0, 1.0);
            vec3 sky = mix(uHorizonColor, uTopColor, pow(h, 0.58));
            float sunDot = max(dot(normalize(vWorldDir), normalize(uSunDir)), 0.0);
            vec3 sunGlow = mix(vec3(1.0, 0.88, 0.62), vec3(0.75, 0.85, 1.0), uNightFactor);
            sky += sunGlow * pow(sunDot, 10.0) * 0.35;
            gl_FragColor = vec4(sky, 1.0);
          }
        `,
      })
    );
    this.scene.add(this.skyDome);

    this.sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(4.8, 16, 12),
      new THREE.MeshBasicMaterial({ color: '#fef08a', fog: false })
    );
    this.scene.add(this.sunDisc);

    const starCount = 260;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.15 + Math.random() * 0.85);
      const r = 158;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starField = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        color: '#f8fafc',
        size: 1.15,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        fog: false,
      })
    );
    this.scene.add(this.starField);

    // Balanced 3-Point Lighting Rig (<= 1 shadow caster)
    this.hemiLight = new THREE.HemisphereLight('#cbeafe', '#4d7c0f', 0.86);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff6df', 1.62);
    this.sunLight.position.set(28, 42, 24);
    this.sunLight.shadow.mapSize.set(
      initialSave.settings.quality === 'high' ? 2048 : 1024,
      initialSave.settings.quality === 'high' ? 2048 : 1024
    );
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 115;
    const d = 40;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight('#93c5fd', 0.55);
    this.rimLight.position.set(-24, 18, -28);
    this.scene.add(this.rimLight);

    // GPU Post-Processing Bloom Pipeline (bypassed on SwiftShader/software WebGL)
    if (!this.isSoftwareGl) {
      const composer = new EffectComposer(this.renderer);
      composer.addPass(new RenderPass(this.scene, this.camera));
      const bloom = new UnrealBloomPass(
        new THREE.Vector2(initW, initH),
        initialSave.settings.quality === 'high' ? 0.22 : 0.12,
        0.48,
        1.16
      );
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
      this.composer = composer;
      this.bloomPass = bloom;
    }

    this.vfx = new VfxManager(this.scene);

    this.navArrowMesh = buildNavArrowMesh();
    this.navArrowMesh.visible = false;
    this.scene.add(this.navArrowMesh);

    this.rebuildPlayerMesh();
    this.applyGraphicsQuality(initialSave.settings.quality);
    this.loadMap(initialSave.mapId, 0, 0);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.tick();
  }

  public applyGraphicsQuality(quality: GameSettings['quality']): void {
    this.saveState.settings.quality = quality;
    const maxDpr = quality === 'high' ? 2 : quality === 'medium' ? 1.5 : 1;
    const pr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, maxDpr);
    this.renderer.setPixelRatio(pr);
    if (this.composer) {
      this.composer.setPixelRatio(pr);
    }
    if (this.bloomPass) {
      this.bloomPass.strength = quality === 'high' ? 0.22 : 0.12;
      this.bloomPass.threshold = 1.16;
      this.bloomPass.enabled = quality !== 'low';
    }

    const shadowsOn = !this.isSoftwareGl && quality !== 'low';
    this.renderer.shadowMap.enabled = shadowsOn;
    this.renderer.shadowMap.type =
      quality === 'high' ? THREE.PCFSoftShadowMap : THREE.BasicShadowMap;
    this.sunLight.castShadow = shadowsOn;
    const desiredShadowSize = quality === 'high' ? 2048 : 1024;
    if (this.sunLight.shadow.mapSize.x !== desiredShadowSize) {
      this.sunLight.shadow.mapSize.set(desiredShadowSize, desiredShadowSize);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }
  }

  public updateSettings(settings: GameSettings): void {
    const prevBots = this.saveState.settings.botCount;
    const prevQuality = this.saveState.settings.quality;
    this.saveState.settings = { ...settings };
    if (prevQuality !== settings.quality) {
      this.applyGraphicsQuality(settings.quality);
    }
    if (prevBots !== settings.botCount) {
      this.rebuildBots();
    }
  }

  public getSaveState(): SaveState {
    return this.saveState;
  }

  public updateSaveState(next: SaveState): void {
    const prevWeaponRef = this.saveState.inventory.find(
      (i) => i.id === this.saveState.equippedWeaponId
    )?.refine;
    const nextWeaponRef = next.inventory.find(
      (i) => i.id === next.equippedWeaponId
    )?.refine;
    const prevArmorRef = this.saveState.inventory.find(
      (i) => i.id === this.saveState.equippedArmorId
    )?.refine;
    const nextArmorRef = next.inventory.find(
      (i) => i.id === next.equippedArmorId
    )?.refine;
    const customChanged =
      JSON.stringify(this.saveState.customization) !== JSON.stringify(next.customization) ||
      this.saveState.equippedHeadgearId !== next.equippedHeadgearId ||
      this.saveState.equippedWingId !== next.equippedWingId ||
      this.saveState.equippedWeaponId !== next.equippedWeaponId ||
      this.saveState.equippedArmorId !== next.equippedArmorId ||
      prevWeaponRef !== nextWeaponRef ||
      prevArmorRef !== nextArmorRef ||
      (this.saveState.jobTier ?? 1) !== (next.jobTier ?? 1) ||
      (this.saveState.rebirthCount ?? 0) !== (next.rebirthCount ?? 0) ||
      Boolean(this.saveState.isCastleLord) !== Boolean(next.isCastleLord);
    const tierScaled =
      (this.saveState.jobTier ?? 1) !== (next.jobTier ?? 1) ||
      (this.saveState.rebirthCount ?? 0) !== (next.rebirthCount ?? 0);
    const companionChanged =
      this.saveState.equippedPetId !== next.equippedPetId ||
      this.saveState.equippedMountId !== next.equippedMountId ||
      Boolean(this.saveState.isMounted) !== Boolean(next.isMounted);

    this.saveState = next;
    if (customChanged) {
      this.rebuildPlayerMesh();
    } else if (companionChanged) {
      this.rebuildPetAndMount();
    }
    if (tierScaled) {
      this.rebuildBots();
      this.rebuildAiAllies();
    }
  }

  public setJoystick(x: number, y: number): void {
    this.joystickVec.set(x, y);
  }

  public startAutoPath(targetMap: MapId, x = 0, z = 0, label = ''): void {
    this.autoPathTarget = { mapId: targetMap, x, z, label };
    this.moveTarget = null;
    this.targetNpcId = null;
    this.targetMonsterUid = null;
    this.callbacks.onChat({
      sender: 'Navigator',
      text: `🧭 กำลังนำทางไปยัง ${label || MAPS[targetMap].thaiName}...`,
      type: 'system',
    });
  }

  public clearAutoPath(): void {
    this.autoPathTarget = null;
  }

  public moveToWorldPoint(x: number, z: number): void {
    const b = MAPS[this.saveState.mapId].bounds - 1;
    const cx = THREE.MathUtils.clamp(x, -b, b);
    const cz = THREE.MathUtils.clamp(z, -b, b);
    this.moveTarget = new THREE.Vector3(cx, 0, cz);
    this.autoPathTarget = null;
    this.targetMonsterUid = null;
    this.targetNpcId = null;
    this.vfx.spawnClickRing(cx, cz);
  }

  public setAutoBattleMode(mode: AutoBattleMode): void {
    this.saveState.settings.autoBattleMode = mode;
    if (mode === 'stay') {
      this.autoAnchorPos.copy(this.playerPos);
    }
  }

  public toggleMount(): void {
    const mountId = this.saveState.equippedMountId || 'none';
    if (mountId === 'none') {
      this.callbacks.onChat({
        sender: 'Mount',
        text: 'ยังไม่ได้เลือกสัตว์ขี่ กรุณาซื้อหรือติดตั้งสัตว์ขี่ในเมนู Pets & Mounts',
        type: 'system',
      });
      return;
    }
    this.saveState.isMounted = !this.saveState.isMounted;
    this.rebuildPetAndMount();
    this.callbacks.onSaveRequest();
  }

  public rebuildPlayerMesh(): void {
    if (this.playerChar) {
      this.entitiesGroup.remove(this.playerChar.root);
      disposeObject3D(this.playerChar.root);
    }
    this.mountMesh = null;
    this.currentMountVisual = 'none';

    const weapon = this.saveState.inventory.find(
      (i) => i.id === this.saveState.equippedWeaponId
    );
    const custom: CharacterCustomization = {
      ...this.saveState.customization,
      headgear: this.saveState.equippedHeadgearId,
      wings: this.saveState.equippedWingId ?? 'none',
    };
    this.playerChar = buildCharacterMesh(
      custom,
      weapon?.refine ?? 0,
      Boolean(weapon?.isGoldenBoss),
      this.saveState.jobTier ?? 1,
      this.saveState.rebirthCount ?? 0,
      Boolean(this.saveState.isCastleLord)
    );
    this.playerChar.root.position.copy(this.playerPos);
    this.playerChar.root.rotation.y = this.playerYaw;
    this.entitiesGroup.add(this.playerChar.root);
    this.rebuildPetAndMount();
  }

  private rebuildPetAndMount(): void {
    const petId: PetId = this.saveState.equippedPetId ?? 'none';
    if (petId !== this.currentPetId) {
      if (this.petMesh) {
        this.scene.remove(this.petMesh);
        disposeObject3D(this.petMesh);
        this.petMesh = null;
      }
      this.currentPetId = petId;
      if (petId !== 'none') {
        this.petMesh = buildPetMesh(petId);
        this.petPos.set(this.playerPos.x - 1.4, 0, this.playerPos.z + 1.2);
        this.petMesh.position.copy(this.petPos);
        this.scene.add(this.petMesh);
      }
    }

    const desiredMount =
      this.saveState.isMounted &&
      this.saveState.equippedMountId &&
      this.saveState.equippedMountId !== 'none'
        ? this.saveState.equippedMountId
        : 'none';
    if (desiredMount !== this.currentMountVisual) {
      if (this.mountMesh && this.playerChar) {
        this.playerChar.root.remove(this.mountMesh);
        disposeObject3D(this.mountMesh);
        this.mountMesh = null;
      }
      this.currentMountVisual = desiredMount;
      if (desiredMount !== 'none' && this.playerChar) {
        this.mountMesh = buildMountMesh(desiredMount as MountId);
        this.playerChar.root.add(this.mountMesh);
      }
    }
  }

  public loadMap(mapId: MapId, spawnX = 0, spawnZ = 0): void {
    const mapDef = MAPS[mapId];
    this.saveState.mapId = mapId;
    soundEngine.setCombatMode(!mapDef.isTown);
    this.woeActive = false;
    this.woeCastleConquered = false;
    this.woeGateWarnCd = 0;
    if (mapDef.isTown) {
      this.cleanseDebuffs(true);
    }

    // Clear previous map & entities
    this.vfx.clearAll();
    while (this.mapGroup.children.length > 0) {
      const c = this.mapGroup.children[0];
      this.mapGroup.remove(c);
      disposeObject3D(c);
    }
    this.monsters.forEach((m) => {
      this.entitiesGroup.remove(m.mesh);
      disposeObject3D(m.mesh);
    });
    this.loots.forEach((l) => {
      this.entitiesGroup.remove(l.mesh);
      disposeObject3D(l.mesh);
    });
    this.npcs.forEach((n) => {
      this.entitiesGroup.remove(n.mesh);
      disposeObject3D(n.mesh);
    });
    this.bots.forEach((b) => {
      this.entitiesGroup.remove(b.char.root);
      disposeObject3D(b.char.root);
    });
    this.monsters = [];
    this.pendingBossSkills = [];
    this.loots = [];
    this.npcs = [];
    this.bots = [];
    this.portals = [];
    this.obstacles = [];
    this.animatableProps = [];
    this.windmillSails = [];
    this.ambientParticles = null;
    this.nightLights = [];
    this.targetMonsterUid = null;
    this.targetNpcId = null;
    this.moveTarget = null;
    this.portalCooldown = 1.6;

    const aniso = this.renderer.capabilities.getMaxAnisotropy();
    const groundTex = createGroundTexture(mapDef.groundTheme, aniso);
    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.88,
      metalness: 0.04,
    });
    // Extended ground (180x180) so outdoor horizons fade naturally into fog
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.mapGroup.add(ground);

    const b = mapDef.bounds;

    if (mapId === 'prontera') {
      // Central Fountain
      const fountain = buildPronteraFountain();
      this.mapGroup.add(fountain);
      this.obstacles.push({ x: 0, z: 0, radius: 4.5 });

      // Cross cobblestone avenues (y = 0.02 to prevent Z-fighting)
      const roadMat = new THREE.MeshStandardMaterial({
        color: '#827968',
        roughness: 0.88,
      });
      const roadNS = new THREE.Mesh(new THREE.PlaneGeometry(7.5, b * 1.85), roadMat);
      roadNS.rotation.x = -Math.PI / 2;
      roadNS.position.y = 0.02;
      roadNS.receiveShadow = true;
      const roadEW = new THREE.Mesh(new THREE.PlaneGeometry(b * 1.85, 7.5), roadMat);
      roadEW.rotation.x = -Math.PI / 2;
      roadEW.position.y = 0.02;
      roadEW.receiveShadow = true;
      this.mapGroup.add(roadNS, roadEW);

      // Medieval houses around plaza
      const houses = [
        { x: -16, z: -15, ry: 0.35, color: '#b91c1c' },
        { x: 16, z: -15, ry: -0.35, color: '#1d4ed8' },
        { x: -17, z: 14, ry: Math.PI - 0.35, color: '#047857' },
        { x: 17, z: 14, ry: Math.PI + 0.35, color: '#b45309' },
      ];
      houses.forEach((h) => {
        const house = buildMedievalHouse(aniso, h.color);
        house.position.set(h.x, 0, h.z);
        house.rotation.y = h.ry;
        this.mapGroup.add(house);
        this.obstacles.push({ x: h.x, z: h.z, radius: 3.6 });
      });

      // Decorative Lantern Posts & Flower Bushes around Plaza
      const lanternCoords: [number, number][] = [
        [-5.4, -5.4],
        [5.4, -5.4],
        [-5.4, 5.4],
        [5.4, 5.4],
        [-13, 4.4],
        [13, -4.4],
      ];
      lanternCoords.forEach(([lx, lz], idx) => {
        const lamp = buildLanternPost();
        lamp.position.set(lx, 0, lz);
        lamp.rotation.y = lx < 0 ? 0 : Math.PI;
        this.mapGroup.add(lamp);
        this.obstacles.push({ x: lx, z: lz, radius: 0.45 });
        if (idx < 2) {
          const pt = new THREE.PointLight('#fbbf24', 5, 16);
          pt.position.set(lx, 2.7, lz);
          this.mapGroup.add(pt);
          this.nightLights.push(pt);
        }
      });

      const bushCols = ['#f472b6', '#facc15', '#fb7185', '#a78bfa'];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.35;
        const bush = buildFlowerBush(bushCols[i % bushCols.length], 1.15);
        bush.position.set(Math.cos(a) * 6.4, 0, Math.sin(a) * 6.4);
        this.mapGroup.add(bush);
      }

      // Sakura & green trees
      for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * Math.PI * 2;
        if (Math.abs(Math.cos(angle)) < 0.25 || Math.abs(Math.sin(angle)) < 0.25) continue;
        const tx = Math.cos(angle) * (b - 4);
        const tz = Math.sin(angle) * (b - 4);
        const tree = buildFantasyTree(1.1 + (i % 3) * 0.2, i % 2 === 0);
        tree.position.set(tx, 0, tz);
        this.mapGroup.add(tree);
        this.obstacles.push({ x: tx, z: tz, radius: 1.1 });
      }
      this.spawnPerimeterDistantHorizon(b, aniso, true);
      this.spawnAmbientParticles('#fef08a', 70, b);
    } else if (mapId === 'prontera_field') {
      // Textured stone-and-cobblestone dirt pathway leading across the field & bridge
      const pathTex = createDirtPathTexture(aniso);
      const pathMat = new THREE.MeshStandardMaterial({ map: pathTex, roughness: 0.9 });
      const pathMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, b * 1.82), pathMat);
      pathMesh.rotation.x = -Math.PI / 2;
      pathMesh.position.set(0, 0.015, 0);
      pathMesh.receiveShadow = true;
      this.mapGroup.add(pathMesh);

      // Rustic Wooden Fences bordering the pathway & bridge approaches
      const fencePlacements: [number, number, number][] = [
        [-3.3, -12, Math.PI / 2],
        [3.3, -12, Math.PI / 2],
        [-3.3, -21, Math.PI / 2],
        [3.3, -21, Math.PI / 2],
        [-3.3, 15, Math.PI / 2],
        [3.3, 15, Math.PI / 2],
        [-9, -2.5, 0],
        [9, 10.5, 0],
      ];
      fencePlacements.forEach(([fx, fz, ry]) => {
        const fence = buildWoodenFence(aniso, 5.4);
        fence.position.set(fx, 0, fz);
        fence.rotation.y = ry;
        this.mapGroup.add(fence);
      });

      // Flowing river + Detailed Arched Bridge + Waterfall cliff
      this.waterTexture = createWaterTexture(aniso);
      const river = new THREE.Mesh(
        new THREE.PlaneGeometry(160, 8.2),
        new THREE.MeshStandardMaterial({
          map: this.waterTexture,
          roughness: 0.14,
          metalness: 0.12,
          transparent: true,
          opacity: 0.88,
        })
      );
      river.rotation.x = -Math.PI / 2;
      river.position.set(0, 0.03, 4);
      this.mapGroup.add(river);

      // Detailed Wooden Arched Bridge over river at (0, 0, 4)
      const bridge = buildArchedBridge(aniso);
      bridge.position.set(0, 0, 4);
      this.mapGroup.add(bridge);

      // Lantern posts flanking the bridge entrance
      for (const [lx, lz, ry] of [
        [-3.7, -1.3, 0],
        [3.7, 9.3, Math.PI],
      ] as const) {
        const lamp = buildLanternPost();
        lamp.position.set(lx, 0, lz);
        lamp.rotation.y = ry;
        this.mapGroup.add(lamp);
        this.obstacles.push({ x: lx, z: lz, radius: 0.45 });
        const pt = new THREE.PointLight('#fbbf24', 6, 15);
        pt.position.set(lx, 2.7, lz);
        this.mapGroup.add(pt);
        this.nightLights.push(pt);
      }

      // Waterfall Cliff on West side + splash foam ring
      const rockMat = new THREE.MeshStandardMaterial({
        color: '#64748b',
        roughness: 0.9,
        flatShading: true,
      });
      const cliff = new THREE.Mesh(new THREE.DodecahedronGeometry(6.5, 1), rockMat);
      cliff.position.set(-b + 1, 3.2, 4);
      cliff.scale.set(1.2, 1.4, 1.8);
      cliff.castShadow = true;
      this.mapGroup.add(cliff);
      const waterfall = new THREE.Mesh(
        new THREE.PlaneGeometry(3.6, 7.8),
        new THREE.MeshBasicMaterial({ map: this.waterTexture, transparent: true, opacity: 0.86 })
      );
      waterfall.position.set(-b + 7.2, 3.6, 4);
      waterfall.rotation.y = Math.PI / 2;
      this.mapGroup.add(waterfall);

      const splash = new THREE.Mesh(
        new THREE.RingGeometry(1.1, 2.7, 24),
        new THREE.MeshBasicMaterial({
          color: '#e0f2fe',
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
        })
      );
      splash.rotation.x = -Math.PI / 2;
      splash.position.set(-b + 7.5, 0.05, 4);
      this.mapGroup.add(splash);

      // Ancient Stone Arch Ruins
      const ruins: [number, number, number][] = [
        [-18, -16, 0.45],
        [19, 18, -0.5],
      ];
      ruins.forEach(([rx, rz, ry]) => {
        const ruin = buildStoneArchRuin();
        ruin.position.set(rx, 0, rz);
        ruin.rotation.y = ry;
        this.mapGroup.add(ruin);
        this.obstacles.push({
          x: rx + Math.cos(ry) * -2.2,
          z: rz - Math.sin(ry) * -2.2,
          radius: 0.75,
        });
        this.obstacles.push({
          x: rx + Math.cos(ry) * 2.2,
          z: rz - Math.sin(ry) * 2.2,
          radius: 0.75,
        });
      });

      // Riverbank & Meadow Rock Clusters
      const rockCoords: [number, number, number][] = [
        [-26, 0.4, 1.3],
        [-14, 7.8, 1.0],
        [13, 0.3, 1.15],
        [24, 7.6, 1.4],
        [-22, 19, 1.25],
        [22, -19, 1.1],
      ];
      rockCoords.forEach(([rx, rz, sc], idx) => {
        const rock = buildRockCluster(sc);
        rock.position.set(rx, 0, rz);
        rock.rotation.y = idx * 1.1;
        this.mapGroup.add(rock);
        this.obstacles.push({ x: rx, z: rz, radius: 1.05 * sc });
      });

      // Interior Shade Trees & Flower Bushes
      const fieldTrees: [number, number, number, boolean][] = [
        [-24, -22, 1.35, true],
        [24, -22, 1.25, false],
        [-26, 21, 1.3, false],
        [25, 22, 1.4, true],
        [14, -12, 1.1, false],
        [-14, 15, 1.15, true],
      ];
      fieldTrees.forEach(([tx, tz, sc, blossom]) => {
        const tree = buildFantasyTree(sc, blossom);
        tree.position.set(tx, 0, tz);
        this.mapGroup.add(tree);
        this.obstacles.push({ x: tx, z: tz, radius: 1.0 * sc });
      });

      const flowerSpots: [number, number, string][] = [
        [-7, -7, '#f472b6'],
        [9, -8, '#facc15'],
        [-11, 10, '#fb7185'],
        [10, 12, '#a78bfa'],
        [-20, -6, '#facc15'],
        [20, -6, '#f472b6'],
        [6, 19, '#fb7185'],
        [-7, -19, '#38bdf8'],
      ];
      flowerSpots.forEach(([fx, fz, col], idx) => {
        const bush = buildFlowerBush(col, 0.95 + (idx % 3) * 0.15);
        bush.position.set(fx, 0, fz);
        this.mapGroup.add(bush);
      });

      // Perimeter trees, distant windmills/towers/hills, 3D Instanced Grass + Wildflowers & Pollen
      this.spawnPerimeterTrees(b, 42, false);
      this.spawnPerimeterDistantHorizon(b, aniso, true);
      this.spawnGrassInstanced(b - 3, 320, 4);
      this.spawnWildflowersInstanced(b - 3, 150, 4);
      this.spawnAmbientParticles('#fef08a', 90, b);
    } else if (mapId === 'payon_forest') {
      // Instanced Bamboo Forest
      const bambooCount = 88;
      const stalkGeo = new THREE.CylinderGeometry(0.14, 0.18, 7.5, 7);
      const stalkMat = new THREE.MeshStandardMaterial({ color: '#65a30d', roughness: 0.55 });
      const bambooInst = new THREE.InstancedMesh(stalkGeo, stalkMat, bambooCount);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < bambooCount; i++) {
        const angle = (i / bambooCount) * Math.PI * 2 + (i % 5) * 0.1;
        const r = b - 2 + (i % 4) * 2.5;
        const bx = Math.cos(angle) * r;
        const bz = Math.sin(angle) * r;
        dummy.position.set(bx, 3.75, bz);
        dummy.scale.setScalar(0.85 + (i % 3) * 0.2);
        dummy.rotation.z = ((i % 5) - 2) * 0.03;
        dummy.updateMatrix();
        bambooInst.setMatrixAt(i, dummy.matrix);
        if (i < 30) {
          this.obstacles.push({ x: bx, z: bz, radius: 0.5 });
        }
      }
      bambooInst.computeBoundingSphere();
      this.mapGroup.add(bambooInst);

      // Payon Shrine Pavilion + Stone Ruin + Lanterns + Rocks
      const shrine = buildMedievalHouse(aniso, '#047857');
      shrine.position.set(-14, 0, -14);
      this.mapGroup.add(shrine);
      this.obstacles.push({ x: -14, z: -14, radius: 3.4 });

      const ruin = buildStoneArchRuin();
      ruin.position.set(16, 0, 16);
      ruin.rotation.y = -0.6;
      this.mapGroup.add(ruin);
      this.obstacles.push({ x: 14.2, z: 14.8, radius: 0.75 });
      this.obstacles.push({ x: 17.8, z: 17.2, radius: 0.75 });

      for (const [lx, lz] of [
        [-8, -10],
        [8, 10],
        [-12, 12],
      ] as const) {
        const lamp = buildLanternPost();
        lamp.position.set(lx, 0, lz);
        this.mapGroup.add(lamp);
        this.obstacles.push({ x: lx, z: lz, radius: 0.45 });
      }
      for (const [rx, rz] of [
        [15, -13],
        [-18, 9],
        [6, -20],
      ] as const) {
        const rock = buildRockCluster(1.2);
        rock.position.set(rx, 0, rz);
        this.mapGroup.add(rock);
        this.obstacles.push({ x: rx, z: rz, radius: 1.2 });
      }
      for (const [fx, fz, col] of [
        [8, -7, '#fb923c'],
        [-8, 7, '#facc15'],
        [12, 5, '#f472b6'],
      ] as const) {
        const bush = buildFlowerBush(col, 1.1);
        bush.position.set(fx, 0, fz);
        this.mapGroup.add(bush);
      }

      this.spawnGrassInstanced(b - 3, 220);
      this.spawnAmbientParticles('#bef264', 90, b);
    } else if (mapId === 'glast_heim') {
      // Cursed Abbey of Glast Heim (Lv.65-85)
      const stoneMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
      const cursedMat = new THREE.MeshStandardMaterial({
        color: '#a855f7',
        emissive: '#7e22ce',
        emissiveIntensity: 1.2,
      });
      const roadMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.88 });
      const roadNS = new THREE.Mesh(new THREE.PlaneGeometry(7.5, b * 1.8), roadMat);
      roadNS.rotation.x = -Math.PI / 2;
      roadNS.position.y = 0.02;
      this.mapGroup.add(roadNS);

      for (const [ax, az] of [
        [-14, -14],
        [14, -14],
        [-14, 14],
        [14, 14],
        [-22, 0],
        [22, 0],
      ] as const) {
        const ruin = buildStoneArchRuin();
        ruin.position.set(ax, 0, az);
        ruin.rotation.y = ax < 0 ? 0.4 : -0.4;
        this.mapGroup.add(ruin);
        this.obstacles.push({ x: ax, z: az, radius: 1.5 });

        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), cursedMat);
        crystal.position.set(ax, 1.35, az + 2.1);
        crystal.scale.set(0.75, 1.8, 0.75);
        this.mapGroup.add(crystal);
      }
      for (const [lx, lz] of [
        [-5, -10],
        [5, -10],
        [-5, 10],
        [5, 10],
      ] as const) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 4.2, 8), stoneMat);
        pillar.position.set(lx, 2.1, lz);
        this.mapGroup.add(pillar);
        const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), cursedMat);
        flame.position.set(lx, 4.45, lz);
        this.mapGroup.add(flame);
      }
      this.spawnAmbientParticles('#a855f7', 100, b);
    } else if (mapId === 'bio_lab') {
      // Somatology Bio Lab Lv.85-100: Cryo-Pods & Steel Columns
      const steelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.78 });
      const gridFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(b * 1.85, b * 1.85),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.55, metalness: 0.35 })
      );
      gridFloor.rotation.x = -Math.PI / 2;
      gridFloor.position.y = 0.015;
      this.mapGroup.add(gridFloor);

      const glassMat = new THREE.MeshPhysicalMaterial({
        color: '#22d3ee',
        emissive: '#0891b2',
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.55,
        roughness: 0.1,
      });
      const coreMat = new THREE.MeshStandardMaterial({
        color: '#34d399',
        emissive: '#10b981',
        emissiveIntensity: 1.1,
      });
      for (const [tx, tz] of [
        [-13, -13],
        [13, -13],
        [-13, 13],
        [13, 13],
        [-22, 0],
        [22, 0],
        [0, -22],
      ] as const) {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.6, 12), steelMat);
        base.position.set(tx, 0.3, tz);
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 4.4, 14), glassMat);
        tube.position.set(tx, 2.8, tz);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.5, 12), steelMat);
        cap.position.set(tx, 5.2, tz);
        const specimen = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), coreMat);
        specimen.position.set(tx, 2.8, tz);
        this.mapGroup.add(base, tube, cap, specimen);
        this.obstacles.push({ x: tx, z: tz, radius: 1.75 });
      }
      this.spawnAmbientParticles('#22d3ee', 110, b);
    } else if (mapId === 'dimensional_rift') {
      // Dimensional Rift Lv.100-120: Obsidian Void Pillars & Crimson Rift Crystals
      const voidStoneMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.72, metalness: 0.45 });
      const riftCrystalMat = new THREE.MeshStandardMaterial({
        color: '#f43f5e',
        emissive: '#be123c',
        emissiveIntensity: 1.25,
      });
      const portalCircle = new THREE.Mesh(
        new THREE.RingGeometry(6.5, 8.2, 48),
        new THREE.MeshBasicMaterial({ color: '#be123c', side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
      );
      portalCircle.rotation.x = -Math.PI / 2;
      portalCircle.position.y = 0.03;
      this.mapGroup.add(portalCircle);

      for (const [rx, rz] of [
        [-15, -15],
        [15, -15],
        [-15, 15],
        [15, 15],
        [-24, 0],
        [24, 0],
        [0, -24],
      ] as const) {
        const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.15, 6.2, 6), voidStoneMat);
        obelisk.position.set(rx, 3.1, rz);
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), riftCrystalMat);
        shard.position.set(rx, 6.75, rz);
        this.mapGroup.add(obelisk, shard);
        this.obstacles.push({ x: rx, z: rz, radius: 1.35 });
      }
      this.spawnAmbientParticles('#fb7185', 130, b);
    } else if (mapId === 'guild_war') {
      // War of Emperium — Long 3v50 Grand Castle Siege Corridor (150m Avenue)
      const stoneWallMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.8, flatShading: true });
      const goldTrimMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.3, metalness: 0.82 });
      const bannerMat = new THREE.MeshStandardMaterial({
        color: '#991b1b',
        emissive: '#7f1d1d',
        emissiveIntensity: 0.25,
        roughness: 0.6,
      });
      const roadCarpet = new THREE.Mesh(
        new THREE.PlaneGeometry(10.5, 144),
        new THREE.MeshStandardMaterial({ color: '#6b1414', roughness: 0.85 })
      );
      roadCarpet.rotation.x = -Math.PI / 2;
      roadCarpet.position.set(0, 0.02, 2);
      roadCarpet.receiveShadow = true;
      this.mapGroup.add(roadCarpet);

      // Castle Throne Platform around Emperium (0, -58)
      const throneDais = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.6, 0.45, 8), stoneWallMat);
      throneDais.position.set(0, 0.22, -58);
      throneDais.receiveShadow = true;
      this.mapGroup.add(throneDais);

      // Side Castle Walls & Battlement Towers along 144m corridor
      for (const sx of [-22, 22]) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(2.8, 5.8, 144), stoneWallMat);
        wall.position.set(sx, 2.9, 2);
        wall.receiveShadow = true;
        this.mapGroup.add(wall);
        for (let tz = -62; tz <= 64; tz += 21) {
          const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.7, 8.2, 8), stoneWallMat);
          tower.position.set(sx, 4.1, tz);
          const roof = new THREE.Mesh(new THREE.ConeGeometry(3.0, 2.8, 8), bannerMat);
          roof.position.set(sx, 9.5, tz);
          this.mapGroup.add(tower, roof);
          this.obstacles.push({ x: sx, z: tz, radius: 2.8 });
        }
      }
      // North Citadel Backdrop Wall behind Emperium
      const northWall = new THREE.Mesh(new THREE.BoxGeometry(46, 7.6, 3.2), stoneWallMat);
      northWall.position.set(0, 3.8, -70);
      this.mapGroup.add(northWall);

      // Guild Siege Braziers & Banners lining the Long Siege Avenue
      for (const bz of [56, 35, 14, -9, -31, -52]) {
        for (const bx of [-7.5, 7.5]) {
          const brazier = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.8, 8), goldTrimMat);
          brazier.position.set(bx, 0.9, bz);
          const fire = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.46, 0),
            new THREE.MeshStandardMaterial({ color: '#f97316', emissive: '#ef4444', emissiveIntensity: 1.4 })
          );
          fire.position.set(bx, 2.15, bz);
          const banner = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.6, 0.1), bannerMat);
          banner.position.set(bx + (bx < 0 ? -1.4 : 1.4), 2.4, bz);
          this.mapGroup.add(brazier, fire, banner);
          this.obstacles.push({ x: bx, z: bz, radius: 0.75 });
        }
      }
      this.spawnAmbientParticles('#fbbf24', 120, b);
    } else {
      // Underground Dungeon & Instances: Stone Pillars + Glowing Crystals + Torches
      const pillarMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 });
      const torchMat = new THREE.MeshStandardMaterial({
        color: '#f97316',
        emissive: '#f59e0b',
        emissiveIntensity: 1.5,
      });
      const crystalMat = new THREE.MeshStandardMaterial({
        color: '#a855f7',
        emissive: '#7e22ce',
        emissiveIntensity: 0.9,
        roughness: 0.2,
      });
      const coords = [
        [-12, -12],
        [12, -12],
        [-12, 12],
        [12, 12],
        [-20, 0],
        [20, 0],
      ];
      coords.forEach(([px, pz], idx) => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 7.2, 8), pillarMat);
        pillar.position.set(px, 3.6, pz);
        pillar.castShadow = true;
        this.mapGroup.add(pillar);
        this.obstacles.push({ x: px, z: pz, radius: 1.4 });

        const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), torchMat);
        flame.position.set(px, 3.2, pz + 1.35);
        this.mapGroup.add(flame);

        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), crystalMat);
        crystal.position.set(px + (idx % 2 === 0 ? 1.6 : -1.6), 0.9, pz - 1.1);
        crystal.scale.set(0.7, 1.9, 0.7);
        this.mapGroup.add(crystal);

        if (idx < 2) {
          const pt = new THREE.PointLight('#fb923c', 8, 18);
          pt.position.set(px, 3.4, pz + 1.6);
          this.mapGroup.add(pt);
          this.nightLights.push(pt);
        }
      });
      this.spawnAmbientParticles('#c084fc', 80, b);
    }

    // Volumetric Fluffy White Clouds in outdoor maps
    if (mapDef.groundTheme !== 'dungeon') {
      const cloudMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.88,
        transparent: true,
        opacity: 0.9,
      });
      for (let i = 0; i < 10; i++) {
        const cg = new THREE.Group();
        const puffs = [
          [0, 0.6, 0, 2.7, 1.5, 0.85, 1.2],
          [-2.0, 0.1, 0.3, 2.0, 1.3, 0.72, 1.1],
          [2.0, 0.15, -0.2, 2.1, 1.3, 0.72, 1.1],
          [0.4, 0.25, 1.1, 1.8, 1.2, 0.7, 1.0],
        ];
        for (const [px, py, pz, r, sx, sy, sz] of puffs) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), cloudMat);
          puff.position.set(px, py, pz);
          puff.scale.set(sx, sy, sz);
          cg.add(puff);
        }
        cg.position.set((i - 5) * 17, 29 + (i % 3) * 3.5, -42 + (i % 4) * 22);
        this.mapGroup.add(cg);
        this.animatableProps.push(cg);
      }
    }

    // Portals
    mapDef.portals.forEach((p) => {
      const portalMesh = buildWarpPortal('#38bdf8');
      portalMesh.position.set(p.x, 0, p.z);
      this.mapGroup.add(portalMesh);
      this.portals.push({ ...p, mesh: portalMesh });
    });

    // NPCs
    NPCS.filter((n) => n.mapId === mapId).forEach((n) => {
      const char = buildCharacterMesh({
        name: n.name,
        job: n.role === 'dungeon' ? 'priest' : n.role === 'refiner' ? 'swordsman' : 'mage',
        hairStyle: 'long',
        hairColor: n.hairColor,
        outfitColor: n.shirtColor,
        skinTone: '#fde2cf',
        headgear: n.headgear,
      });
      char.root.position.set(n.x, 0, n.z);
      char.root.userData.npcId = n.id;
      this.entitiesGroup.add(char.root);

      const activeNpc: ActiveNpc = { id: n.id, role: n.role, mesh: char.root, x: n.x, z: n.z };
      if (n.role === 'quest') {
        const marker = buildNpcMarker('quest_avail');
        marker.position.y = 2.45;
        char.root.add(marker);
        activeNpc.markerMesh = marker;
      }
      this.npcs.push(activeNpc);
      this.obstacles.push({ x: n.x, z: n.z, radius: 0.7 });
    });

    // Monsters, Endless Tower, Guild War Siege, or Dungeon Instance Waves
    this.towerClearedFlag = false;
    if (mapId === 'guild_war') {
      this.instanceWave = 0;
      this.woeActive = true;
      this.woeTimerSec = 480;
      this.woeDefendersDefeated = 0;
      this.woeCastleConquered = false;
      this.setupGuildWarSiege();
    } else if (mapId === 'endless_tower') {
      this.instanceWave = 0;
      this.spawnEndlessTowerFloor(this.saveState.towerFloor || 1);
    } else if (mapDef.isInstance) {
      this.instanceWave = 1;
      this.instanceMaxWaves = 3;
      this.spawnInstanceWave(mapId, 1);
    } else {
      this.instanceWave = 0;
      mapDef.monsterSpawns.forEach((sp) => {
        for (let i = 0; i < sp.count; i++) {
          this.spawnMonster(sp.templateId, b - 6);
        }
      });
      if (mapId === 'dimensional_rift') {
        const valk = this.spawnMonster('valkyrie_randgris', 18);
        valk.homeX = -18;
        valk.homeZ = -18;
        valk.mesh.position.set(-18, 0, -18);
      }
    }

    // Player spawn
    this.playerPos.set(spawnX, 0, spawnZ);
    this.autoAnchorPos.copy(this.playerPos);
    this.playerChar.root.position.copy(this.playerPos);
    this.camLookAt.copy(this.playerPos);
    if (this.petMesh) {
      this.petPos.set(spawnX - 1.4, 0, spawnZ + 1.2);
      this.petMesh.position.copy(this.petPos);
    }
    if (
      this.autoPathTarget &&
      this.autoPathTarget.mapId === mapId &&
      Math.hypot(this.autoPathTarget.x, this.autoPathTarget.z) < 0.5
    ) {
      this.autoPathTarget = null;
    }

    this.rebuildBots();
    this.rebuildAiAllies();
    this.updateNpcQuestMarkers();
    this.callbacks.onChat({
      sender: 'System',
      text: `เดินทางมาถึง ${mapDef.thaiName} (${mapDef.levelRange})`,
      type: 'system',
    });
    this.hudSyncAccum = 1;
  }

  private spawnPerimeterTrees(bounds: number, count: number, blossom: boolean): void {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = bounds + 1.5 + (i % 3) * 2.5;
      const tx = Math.cos(a) * r;
      const tz = Math.sin(a) * r;
      const tree = buildFantasyTree(1.1 + (i % 4) * 0.22, blossom);
      tree.position.set(tx, 0, tz);
      this.mapGroup.add(tree);
    }
  }

  private spawnGrassInstanced(bounds: number, count: number, riverZ?: number): void {
    const bladeGeo = new THREE.ConeGeometry(0.11, 0.56, 3);
    bladeGeo.translate(0, 0.28, 0);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: '#4ade80',
      roughness: 0.78,
      flatShading: true,
    });
    const inst = new THREE.InstancedMesh(bladeGeo, bladeMat, count * 2);
    inst.receiveShadow = true;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const greens = ['#4ade80', '#22c55e', '#84cc16', '#65a30d'];
    let idx = 0;
    for (let i = 0; i < count; i++) {
      let gx = (Math.random() - 0.5) * bounds * 1.9;
      let gz = (Math.random() - 0.5) * bounds * 1.9;
      if (riverZ !== undefined && Math.abs(gz - riverZ) < 5.0) {
        gz += gz >= riverZ ? 6.2 : -6.2;
      }
      if (Math.abs(gx) < 3.6) gx += gx >= 0 ? 4.2 : -4.2;

      for (let k = 0; k < 2; k++) {
        dummy.position.set(gx + (k === 1 ? 0.18 : 0), 0, gz + (k === 1 ? -0.14 : 0));
        dummy.rotation.set((Math.random() - 0.5) * 0.25, Math.random() * Math.PI, (Math.random() - 0.5) * 0.25);
        dummy.scale.setScalar(0.75 + Math.random() * 0.65);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
        col.set(greens[(i + k) % greens.length]);
        inst.setColorAt(idx, col);
        idx++;
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    this.mapGroup.add(inst);
  }

  private spawnWildflowersInstanced(bounds: number, count: number, riverZ?: number): void {
    const petalGeo = new THREE.OctahedronGeometry(0.16, 0);
    petalGeo.scale(1.1, 0.48, 1.1);
    petalGeo.translate(0, 0.34, 0);
    const petalMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.45,
      emissive: '#ffffff',
      emissiveIntensity: 0.14,
    });
    const inst = new THREE.InstancedMesh(petalGeo, petalMat, count);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const palette = ['#f472b6', '#fde047', '#ffffff', '#7dd3fc', '#fb7185', '#c084fc'];
    for (let i = 0; i < count; i++) {
      let fx = (Math.random() - 0.5) * bounds * 1.86;
      let fz = (Math.random() - 0.5) * bounds * 1.86;
      if (riverZ !== undefined && Math.abs(fz - riverZ) < 5.2) {
        fz += fz >= riverZ ? 6.4 : -6.4;
      }
      if (Math.abs(fx) < 3.9) fx += fx >= 0 ? 4.4 : -4.4;
      dummy.position.set(fx, 0, fz);
      dummy.rotation.y = Math.random() * Math.PI * 2;
      dummy.scale.setScalar(0.8 + Math.random() * 0.55);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      col.set(palette[i % palette.length]);
      inst.setColorAt(i, col);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    this.mapGroup.add(inst);
  }

  private spawnPerimeterDistantHorizon(bounds: number, aniso: number, includeWindmills = true): void {
    // Rolling atmospheric green hills framing the far horizon
    const hillCols = ['#52a648', '#428f3d', '#60b654', '#3b8238'];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.18;
      const dist = bounds + 26 + (i % 3) * 10;
      const hill = buildDistantHill(hillCols[i % hillCols.length], 16 + (i % 4) * 4, 6.5 + (i % 3) * 2.5);
      hill.position.set(Math.cos(a) * dist, -0.4, Math.sin(a) * dist);
      hill.rotation.y = a + Math.PI / 2;
      this.mapGroup.add(hill);
    }

    // Stylized medieval windmills & village spires rising on the sunlit horizon
    if (includeWindmills) {
      const windmillSpecs: [number, number, number][] = [
        [-bounds - 12, -bounds - 8, 0.55],
        [bounds + 14, -bounds - 10, -0.65],
        [-bounds - 16, bounds + 10, 1.15],
      ];
      windmillSpecs.forEach(([wx, wz, ry]) => {
        const mill = buildWindmill(aniso);
        mill.position.set(wx, 0, wz);
        mill.rotation.y = ry;
        this.mapGroup.add(mill);
        if (mill.userData.windmillSails) {
          this.windmillSails.push(mill.userData.windmillSails as THREE.Object3D);
        }
      });

      const towerSpecs: [number, number, string][] = [
        [0, -bounds - 16, '#1d4ed8'],
        [bounds + 13, bounds + 9, '#b91c1c'],
        [-bounds - 14, 2, '#047857'],
      ];
      towerSpecs.forEach(([tx, tz, roofCol], idx) => {
        const tower = buildVillageTower(aniso, roofCol);
        tower.position.set(tx, 0, tz);
        tower.rotation.y = idx * 0.7;
        this.mapGroup.add(tower);
      });
    }
  }

  private spawnAmbientParticles(colorHex: string, count: number, bounds: number): void {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * bounds * 1.8;
      positions[i * 3 + 1] = 0.5 + Math.random() * 5.2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * bounds * 1.8;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: colorHex,
      size: 0.22,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pts = new THREE.Points(geo, mat);
    this.ambientParticles = pts;
    this.mapGroup.add(pts);
  }

  private spawnInstanceWave(mapId: MapId, wave: number): void {
    const waveMap: Record<string, string[]> = {
      instance_poring: ['poring', 'lunatic', 'fabre'],
      instance_payon: ['spore', 'elder_willow', 'wolf'],
      instance_abyss: ['skeleton', 'whisper', 'abysmal_knight'],
    };
    const list = waveMap[mapId] || ['poring'];
    if (wave < 3) {
      const mobCount = 5 + wave * 2;
      for (let i = 0; i < mobCount; i++) {
        this.spawnMonster(list[i % list.length], 18);
      }
      this.callbacks.onChat({
        sender: 'Dungeon',
        text: `เวฟที่ ${wave}/3 เริ่มต้นขึ้น! กำจัดมอนสเตอร์ให้หมด!`,
        type: 'mvp',
      });
    } else {
      // Wave 3: Stage Boss + guards
      const bossId = MAPS[mapId].mvpBossId || 'king_poring';
      this.spawnMonster(bossId, 8);
      for (let i = 0; i < 3; i++) {
        this.spawnMonster(list[i % list.length], 15);
      }
      soundEngine.playMvpSpawn();
      this.callbacks.onChat({
        sender: 'Dungeon',
        text: `เวฟสุดท้าย! บอส ${MONSTERS[bossId].name} ปรากฏตัวแล้ว!`,
        type: 'mvp',
      });
    }
  }

  private spawnEndlessTowerFloor(floor: number): void {
    const f = Math.max(1, Math.min(100, floor));
    this.towerClearedFlag = false;
    const isBossFloor = f % 5 === 0;
    const pool =
      f <= 15
        ? ['poring', 'lunatic', 'fabre']
        : f <= 35
          ? ['spore', 'elder_willow', 'wolf']
          : f <= 55
            ? ['skeleton', 'whisper', 'abysmal_knight']
            : f <= 75
              ? ['raydric', 'evil_druid', 'khalitzburg']
              : f <= 90
                ? ['sniper_cecil', 'high_wiz_kathryne', 'biolab_assassin']
                : ['morroc_incarnation', 'valkyrie_guard', 'biolab_assassin'];

    const hpMul = 1 + (f - 1) * 0.22;
    const atkMul = 1 + (f - 1) * 0.11;
    const rewardMul = 1 + (f - 1) * 0.16;

    const applyTowerScale = (mob: ActiveMonster) => {
      mob.lv = Math.max(mob.lv, 10 + f * 2);
      mob.maxHp = Math.round(mob.maxHp * (mob.isMvp ? 0.65 + f * 0.08 : hpMul));
      mob.hp = mob.maxHp;
      mob.atk = Math.round(mob.atk * atkMul);
      mob.exp = Math.round(mob.exp * rewardMul);
      mob.jobExp = Math.round(mob.jobExp * rewardMul);
      mob.zenyMin = Math.round(mob.zenyMin * rewardMul);
      mob.zenyMax = Math.round(mob.zenyMax * rewardMul);
    };

    if (isBossFloor) {
      const bossId =
        f === 100
          ? 'satan_morroc'
          : f >= 90 && f % 5 === 0
            ? 'valkyrie_randgris'
            : f >= 75 && f % 10 === 0
              ? 'lord_knight_seyren'
              : f >= 60 && f % 10 === 0
                ? 'dark_lord'
                : f % 15 === 0
                  ? 'baphomet'
                  : f % 10 === 0
                    ? 'eddga'
                    : 'king_poring';
      const boss = this.spawnMonster(bossId, 8);
      applyTowerScale(boss);
      for (let i = 0; i < 3; i++) {
        const g = this.spawnMonster(pool[i % pool.length], 14);
        applyTowerScale(g);
      }
      soundEngine.playMvpSpawn();
      this.callbacks.onChat({
        sender: 'Endless Tower',
        text: `🔥 หอคอยชั้นที่ ${f}/100 (ชั้นบอส MVP!) ${MONSTERS[bossId].name} ปรากฏตัวแล้ว!`,
        type: 'mvp',
      });
    } else {
      const count = 5 + Math.min(4, Math.floor(f / 20));
      for (let i = 0; i < count; i++) {
        const mob = this.spawnMonster(pool[i % pool.length], 16);
        applyTowerScale(mob);
      }
      this.callbacks.onChat({
        sender: 'Endless Tower',
        text: `🏰 หอคอยชั้นที่ ${f}/100 เริ่มต้นขึ้น! กำจัดศัตรูให้หมดเพื่อขึ้นชั้นถัดไป`,
        type: 'system',
      });
    }
  }

  public nextTowerFloor(): void {
    if (this.saveState.mapId !== 'endless_tower') return;
    this.monsters.forEach((m) => {
      this.entitiesGroup.remove(m.mesh);
      disposeObject3D(m.mesh);
    });
    this.monsters = [];
    this.pendingBossSkills = [];
    this.targetMonsterUid = null;

    const nextFloor = Math.min(100, (this.saveState.towerFloor || 1) + 1);
    this.saveState.towerFloor = nextFloor;
    this.saveState.bestTowerFloor = Math.max(this.saveState.bestTowerFloor || 1, nextFloor);
    const d = this.getDerived();
    this.saveState.hp = Math.min(d.maxHp, this.saveState.hp + Math.round(d.maxHp * 0.35));
    this.saveState.sp = Math.min(d.maxSp, this.saveState.sp + Math.round(d.maxSp * 0.35));
    this.spawnEndlessTowerFloor(nextFloor);
    this.callbacks.onSaveRequest();
  }

  private getMvpScale(tpl: { lv: number; isMvp: boolean }) {
    if (!tpl.isMvp) return { hpScale: 1, rewardScale: 1 };
    const effLv = Math.max(tpl.lv, this.saveState.baseLv);
    const lvExcess = Math.max(0, effLv - 15);
    const hpScale =
      1 +
      Math.max(0, this.saveState.baseLv - 1) * 0.58 +
      Math.pow(lvExcess / 30, 2.0) * 18 +
      (this.saveState.rebirthCount ?? 0) * 5.0;
    const rewardScale = 1 + Math.max(0, this.saveState.baseLv - 1) * 0.14;
    return { hpScale, rewardScale };
  }

  private spawnMonster(templateId: string, range: number): ActiveMonster {
    const tpl = MONSTERS[templateId];
    const angle = Math.random() * Math.PI * 2;
    const dist = 6 + Math.random() * Math.max(6, range - 6);
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;

    const mesh = buildMonsterMesh(templateId, tpl.scale);
    mesh.position.set(x, 0, z);
    const uid = `m_${templateId}_${Math.random().toString(36).slice(2, 8)}`;
    mesh.userData.monsterUid = uid;
    this.entitiesGroup.add(mesh);

    const { hpScale, rewardScale } = this.getMvpScale(tpl);
    const scaledMaxHp = Math.round(tpl.maxHp * hpScale);

    const mob: ActiveMonster = {
      uid,
      templateId,
      name: tpl.name,
      lv: tpl.isMvp ? Math.max(tpl.lv, this.saveState.baseLv + 5) : tpl.lv,
      element: tpl.element,
      hp: scaledMaxHp,
      maxHp: scaledMaxHp,
      atk: tpl.isMvp ? Math.round(tpl.atk * (1 + Math.max(0, this.saveState.baseLv - 20) * 0.03)) : tpl.atk,
      exp: Math.round(tpl.exp * rewardScale),
      jobExp: Math.round(tpl.jobExp * rewardScale),
      zenyMin: Math.round(tpl.zenyMin * rewardScale),
      zenyMax: Math.round(tpl.zenyMax * rewardScale),
      speed: tpl.speed,
      isMvp: tpl.isMvp,
      aggressive: tpl.aggressive,
      mesh,
      homeX: x,
      homeZ: z,
      attackCd: 0,
      hitFlash: 0,
      damageContributors: {},
      dead: false,
      respawnTimer: 0,
      skillCd: 4.5,
      fightTime: 0,
      phase: 1,
    };
    this.monsters.push(mob);
    return mob;
  }

  public enterGuildWar(): void {
    this.loadMap('guild_war', 0, 68);
  }

  private setupGuildWarSiege(): void {
    // 5 Sequential Barricade Gates down the 150m Castle Corridor
    const gateZs = [46, 24, 2, -20, -40];
    gateZs.forEach((gz) => {
      this.spawnWoeStructure('woe_barricade', 0, gz);
    });
    // Central Emperium Crystal on North Throne Dais
    this.spawnWoeStructure('emperium', 0, -58);

    // 50 Enemy Guild Defenders (5 battalions x 10 elites guarding each tier + Emperium)
    const defenderJobs: JobClass[] = [
      'swordsman', 'swordsman', 'archer', 'archer',
      'mage', 'mage', 'priest', 'priest', 'monk', 'assassin',
    ];
    const jobTitles: Record<JobClass, string> = {
      swordsman: 'LordKnight',
      archer: 'Sniper',
      mage: 'HighWiz',
      priest: 'ArchBishop',
      monk: 'Shura',
      assassin: 'GuillotineX',
    };
    const tierZs = [51, 29, 7, -15, -48];
    let defNum = 1;
    tierZs.forEach((tz, tIdx) => {
      for (let slot = 0; slot < 10; slot++) {
        const dJob = defenderJobs[slot];
        const rowOffset = slot < 5 ? 0 : -4.5;
        const colIdx = slot % 5;
        const dx = (colIdx - 2) * 3.8 + (tIdx % 2 === 0 ? 0.5 : -0.5);
        const dz = tz + rowOffset;
        this.spawnWoeDefender(dJob, `Def ${jobTitles[dJob]} #${defNum++}`, dx, dz);
      }
    });

    soundEngine.playMvpSpawn();
    this.callbacks.onChat({
      sender: 'War of Emperium',
      text: '⚔️ ศึก 3 vs 50 เริ่มขึ้นแล้ว! ปาร์ตี้ 3 คนบุกทลายป้อม 5 ด่าน ฝ่ากองทัพกิลด์ป้องกัน 50 คนเพื่อตีหิน Emperium ภายใน 8 นาที!',
      type: 'mvp',
    });
  }

  private spawnWoeStructure(templateId: 'woe_barricade' | 'emperium', x: number, z: number): ActiveMonster {
    const tpl = MONSTERS[templateId];
    const mesh = buildMonsterMesh(templateId, tpl.scale);
    mesh.position.set(x, 0, z);
    const uid = `woe_${templateId}_${Math.random().toString(36).slice(2, 7)}`;
    mesh.userData.monsterUid = uid;
    this.entitiesGroup.add(mesh);

    const lvScale = 1 + Math.max(0, this.saveState.baseLv - 45) * 0.018;
    const scaledMaxHp = Math.round(tpl.maxHp * lvScale);
    const mob: ActiveMonster = {
      uid,
      templateId,
      name: tpl.name,
      lv: Math.max(tpl.lv, this.saveState.baseLv),
      element: tpl.element,
      hp: scaledMaxHp,
      maxHp: scaledMaxHp,
      atk: tpl.atk,
      exp: tpl.exp,
      jobExp: tpl.jobExp,
      zenyMin: tpl.zenyMin,
      zenyMax: tpl.zenyMax,
      speed: 0,
      isMvp: false,
      aggressive: false,
      mesh,
      homeX: x,
      homeZ: z,
      attackCd: 0,
      hitFlash: 0,
      damageContributors: {},
      dead: false,
      respawnTimer: 0,
      skillCd: 99,
      fightTime: 0,
      phase: 1,
    };
    this.monsters.push(mob);
    return mob;
  }

  private spawnWoeDefender(job: JobClass, name: string, x: number, z: number): ActiveMonster {
    const pTier = this.getBotProgressionTier();
    const defTier: JobTier = pTier.tier >= 2 ? 3 : 2;
    const char = buildCharacterMesh(
      {
        name,
        job,
        hairStyle: job === 'swordsman' ? 'spiky' : job === 'archer' ? 'twintail' : 'long',
        hairColor: job === 'swordsman' ? '#ef4444' : job === 'mage' ? '#a855f7' : '#fde047',
        outfitColor: '#7f1d1d',
        skinTone: '#fde2cf',
        headgear: job === 'swordsman' ? 'crown' : job === 'priest' ? 'angel_halo' : 'devil_horns',
        wings: defTier === 3 ? 'devil_wings' : 'none',
        jobTier: defTier,
      },
      14,
      true,
      defTier,
      1,
      false,
      '#ef4444'
    );
    // Disable shadows on 50 defenders to preserve 60fps performance
    char.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).castShadow = false;
      }
    });
    char.root.position.set(x, 0, z);
    char.root.userData.headHeight = 2.45;
    const uid = `woe_def_${job}_${Math.random().toString(36).slice(2, 6)}`;
    char.root.userData.monsterUid = uid;
    this.entitiesGroup.add(char.root);

    const lv = Math.max(85, this.saveState.baseLv + 8);
    const maxHp = Math.round(45000 + lv * 1900);
    const mob: ActiveMonster = {
      uid,
      templateId: 'khalitzburg',
      name,
      lv,
      element:
        job === 'mage'
          ? 'fire'
          : job === 'priest'
            ? 'holy'
            : job === 'assassin'
              ? 'dark'
              : job === 'monk'
                ? 'earth'
                : 'neutral',
      hp: maxHp,
      maxHp,
      atk: Math.round(340 + lv * 16),
      exp: 1100 + lv * 26,
      jobExp: 620 + lv * 16,
      zenyMin: 1100,
      zenyMax: 2200,
      speed: 6.1,
      isMvp: false,
      aggressive: true,
      mesh: char.root,
      homeX: x,
      homeZ: z,
      attackCd: 0.4 + Math.random() * 0.5,
      hitFlash: 0,
      damageContributors: {},
      dead: false,
      respawnTimer: 28,
      skillCd: 2.0 + Math.random() * 2.5,
      fightTime: 0,
      phase: 1,
      isWoeDefender: true,
      defenderJob: job,
      defenderChar: char,
      defenderSkillCd: 1.8 + Math.random() * 2.2,
    };
    this.monsters.push(mob);
    return mob;
  }

  private getBotProgressionTier(): { tier: JobTier; rebirth: number; refine: number; golden: boolean } {
    const lv = this.saveState.baseLv;
    const pTier = this.saveState.jobTier ?? 1;
    const pRebirth = this.saveState.rebirthCount ?? 0;
    const tier: JobTier = lv >= 60 || pTier === 3 || pRebirth > 0 ? 3 : lv >= 30 || pTier >= 2 ? 2 : 1;
    const rebirth = tier === 3 ? Math.max(1, pRebirth) : 0;
    const refine = tier === 3 ? 15 : tier === 2 ? 10 : Math.min(9, Math.floor(lv / 4));
    return { tier, rebirth, refine, golden: tier >= 2 };
  }

  public summonMvpBossNow(): void {
    const mapDef = MAPS[this.saveState.mapId];
    if (mapDef.isTown || this.saveState.mapId === 'guild_war') {
      // Warp to Prontera Field where MVP is active
      this.loadMap('prontera_field', 0, -20);
    }
    const curDef = MAPS[this.saveState.mapId];
    const bossId = curDef.mvpBossId || 'king_poring';
    const existing = this.monsters.find((m) => m.isMvp && !m.dead);
    if (!existing) {
      this.spawnMonster(bossId, 12);
      soundEngine.playMvpSpawn();
      this.callbacks.onChat({
        sender: 'MVP Alert',
        text: `บอส MVP ${MONSTERS[bossId].name} ถือกำเนิดขึ้นแล้วใน ${curDef.thaiName}! เหล่านักผจญภัยกำลังวิ่งเข้าปะทะ!`,
        type: 'mvp',
      });
    }
    this.saveState.mvpTimerSec = 300;
  }

  private rebuildBots(): void {
    this.bots.forEach((b) => {
      this.entitiesGroup.remove(b.char.root);
      disposeObject3D(b.char.root);
    });
    this.bots = [];
    const isWoe = this.saveState.mapId === 'guild_war';
    // In Guild War 3v50, only the Player + 2 AI Party Allies fight the 50 enemy defenders!
    const count = isWoe ? 0 : Math.max(0, Math.min(15, this.saveState.settings.botCount));
    const jobs: JobClass[] = ['swordsman', 'archer', 'mage', 'priest', 'monk', 'assassin'];
    const hairs = ['#f4c842', '#dc2626', '#2563eb', '#f472b6', '#e2e8f0', '#10b981'];
    const outfits = ['#1d4ed8', '#b91c1c', '#047857', '#6d28d9', '#b45309'];
    const headgears: HeadgearId[] = ['crown', 'angel_halo', 'devil_horns', 'cat_ears', 'ribbon', 'poring_hat'];
    const wingsPool: WingId[] = ['valkyrie_wings', 'angel_wings', 'flame_wings', 'devil_wings'];
    const names = [
      'KnightZero', 'AcolyteMia', 'WizKael', 'PoringLover', 'SoraTH',
      'BaphoHunter', 'ValkyrieIce', 'KafraFan', 'CritMaster', 'HealerLuna',
      'PronteraBoy', 'PayonFox', 'MidgardAce', 'ShuraFist', 'ShadowCross',
    ];
    const bounds = MAPS[this.saveState.mapId].bounds - 6;
    const prog = this.getBotProgressionTier();

    for (let i = 0; i < count; i++) {
      const job = jobs[i % jobs.length];
      const wing: WingId =
        prog.tier === 3
          ? wingsPool[i % wingsPool.length]
          : prog.tier === 2 && i % 2 === 0
            ? wingsPool[i % wingsPool.length]
            : 'none';
      const char = buildCharacterMesh(
        {
          name: isWoe ? `Vanguard ${names[i % names.length]}` : names[i % names.length],
          job,
          hairStyle: i % 2 === 0 ? 'spiky' : 'twintail',
          hairColor: hairs[i % hairs.length],
          outfitColor: outfits[i % outfits.length],
          skinTone: '#fde2cf',
          headgear: headgears[i % headgears.length],
          wings: wing,
          jobTier: prog.tier,
        },
        prog.refine,
        prog.golden,
        prog.tier,
        prog.rebirth,
        false,
        isWoe ? '#22d3ee' : undefined
      );
      const bx = isWoe ? (i % 2 === 0 ? -5.5 : 5.5) + (Math.random() - 0.5) * 3 : (Math.random() - 0.5) * bounds * 1.4;
      const bz = isWoe ? 21 + Math.random() * 5 : (Math.random() - 0.5) * bounds * 1.4;
      char.root.position.set(bx, 0, bz);
      this.entitiesGroup.add(char.root);
      this.bots.push({
        id: `bot_${i}`,
        name: isWoe ? `Vanguard ${names[i % names.length]}` : names[i % names.length],
        job,
        char,
        targetX: (Math.random() - 0.5) * bounds * 1.2,
        targetZ: (Math.random() - 0.5) * bounds * 1.2,
        waitTimer: Math.random() * 2,
        attackCd: Math.random(),
        skillCd: 2 + Math.random() * 2.5,
        emoticonTimer: 2 + Math.random() * 6,
      });
    }
  }

  public setAiPartyEnabled(enabled: boolean): void {
    this.aiPartyEnabled = enabled;
    this.rebuildAiAllies();
  }

  public isAiPartyEnabled(): boolean {
    return this.aiPartyEnabled;
  }

  public switchJobClass(newJob: JobClass): SaveState | null {
    if (this.saveState.customization.job === newJob) return null;
    const starterByJob: Record<JobClass, string> = {
      swordsman: 'bastard_sword',
      archer: 'hunter_bow',
      mage: 'arc_wand',
      priest: 'holy_rod',
      monk: 'iron_knuckles',
      assassin: 'jur_katar',
    };

    let nextInv = [...this.saveState.inventory];
    let nextEquipped = this.saveState.equippedWeaponId;
    const curWep = nextEquipped ? ITEM_CATALOG[nextEquipped] : undefined;
    if (curWep && curWep.jobRestrict && curWep.jobRestrict !== newJob) {
      // Find compatible weapon in inventory or grant starter weapon
      const compatible = nextInv
        .filter(
          (i) => i.category === 'weapon' && (!i.jobRestrict || i.jobRestrict === newJob)
        )
        .sort((a, b) => (b.atkBonus || 0) + (b.matkBonus || 0) - ((a.atkBonus || 0) + (a.matkBonus || 0)))[0];
      if (compatible) {
        nextEquipped = compatible.id;
      } else {
        const starterTpl = ITEM_CATALOG[starterByJob[newJob]];
        if (starterTpl) {
          nextInv.push({ ...starterTpl, quantity: 1 });
          nextEquipped = starterTpl.id;
        }
      }
    } else if (!nextEquipped) {
      const starterTpl = ITEM_CATALOG[starterByJob[newJob]];
      if (starterTpl) {
        const hasIt = nextInv.some((i) => i.id === starterTpl.id);
        if (!hasIt) nextInv.push({ ...starterTpl, quantity: 1 });
        nextEquipped = starterTpl.id;
      }
    }

    const nextSkillLevels: Record<string, number> = { ...(this.saveState.skillLevels || {}) };
    SKILLS_BY_JOB[newJob].forEach((sk) => {
      if (nextSkillLevels[sk.id] === undefined) nextSkillLevels[sk.id] = 1;
    });

    this.saveState = {
      ...this.saveState,
      customization: { ...this.saveState.customization, job: newJob },
      inventory: nextInv,
      equippedWeaponId: nextEquipped,
      skillLevels: nextSkillLevels,
    };
    this.rebuildPlayerMesh();
    this.rebuildAiAllies();
    soundEngine.playLevelUp();
    this.callbacks.onChat({
      sender: 'Job Master',
      text: `✨ สลับสายอาชีพเป็น "${JOB_INFO[newJob].thaiName}" เรียบร้อย! (คงเลเวล ของ และสเตตัสครบ 100%)`,
      type: 'mvp',
    });
    this.callbacks.onSaveRequest();
    return this.saveState;
  }

  private rebuildAiAllies(): void {
    this.aiAllies.forEach((a) => {
      this.entitiesGroup.remove(a.char.root);
      disposeObject3D(a.char.root);
    });
    this.aiAllies = [];
    const isWoe = this.saveState.mapId === 'guild_war';
    if (!this.aiPartyEnabled && !isWoe) return;

    const allJobs: JobClass[] = ['swordsman', 'archer', 'mage', 'priest', 'monk', 'assassin'];
    const partnerJobs = allJobs.filter((j) => j !== this.saveState.customization.job).slice(0, 2);
    const namesByJob: Record<JobClass, string> = {
      swordsman: 'Sir Leon (AI)',
      archer: 'Sylph (AI)',
      mage: 'Aria (AI)',
      priest: 'Sister Elly (AI)',
      monk: 'Master Jin (AI)',
      assassin: 'Kage (AI)',
    };
    const outfits: Record<JobClass, string> = {
      swordsman: '#b91c1c',
      archer: '#047857',
      mage: '#1d4ed8',
      priest: '#b45309',
      monk: '#c2410c',
      assassin: '#581c87',
    };
    const headgears: Record<JobClass, HeadgearId> = {
      swordsman: 'crown',
      archer: 'cat_ears',
      mage: 'ribbon',
      priest: 'angel_halo',
      monk: 'devil_horns',
      assassin: 'devil_horns',
    };
    const wingsByJob: Record<JobClass, WingId> = {
      swordsman: 'flame_wings',
      archer: 'valkyrie_wings',
      mage: 'devil_wings',
      priest: 'angel_wings',
      monk: 'flame_wings',
      assassin: 'devil_wings',
    };
    const prog = this.getBotProgressionTier();

    partnerJobs.forEach((job, idx) => {
      const char = buildCharacterMesh(
        {
          name: namesByJob[job],
          job,
          hairStyle: job === 'swordsman' || job === 'monk' ? 'spiky' : job === 'archer' ? 'twintail' : 'long',
          hairColor:
            job === 'swordsman'
              ? '#dc2626'
              : job === 'archer'
                ? '#10b981'
                : job === 'mage'
                  ? '#2563eb'
                  : job === 'monk'
                    ? '#f97316'
                    : job === 'assassin'
                      ? '#a855f7'
                      : '#f4c842',
          outfitColor: outfits[job],
          skinTone: '#fde2cf',
          headgear: headgears[job],
          wings: prog.tier >= 2 ? wingsByJob[job] : 'none',
          jobTier: prog.tier,
        },
        prog.refine,
        prog.golden,
        prog.tier,
        prog.rebirth,
        false,
        isWoe ? '#22d3ee' : undefined
      );
      char.root.position.set(this.playerPos.x + (idx === 0 ? -2.2 : 2.2), 0, this.playerPos.z + 2);
      this.entitiesGroup.add(char.root);
      const maxHp = isWoe ? 8500 + this.saveState.baseLv * 520 : 1800 + this.saveState.baseLv * 220;
      const maxSp = 360 + this.saveState.baseLv * 25;
      this.aiAllies.push({
        id: `ally_${job}`,
        name: namesByJob[job],
        job,
        lv: this.saveState.baseLv,
        hp: maxHp,
        maxHp,
        sp: maxSp,
        maxSp,
        char,
        attackCd: 0,
        skillCd: 2.2 + idx * 1.1,
      });
    });
  }

  public joinP2PRoom(code: string | null): void {
    if (this.broadcastChannel) {
      this.broadcastChannel.close();
      this.broadcastChannel = null;
    }
    this.remotePeers.forEach((p) => {
      this.entitiesGroup.remove(p.char.root);
      disposeObject3D(p.char.root);
    });
    this.remotePeers.clear();
    this.roomCode = code;
    if (!code) return;

    this.broadcastChannel = new BroadcastChannel(`ro_midgard_room_${code}`);
    this.broadcastChannel.onmessage = (ev) => {
      const data = ev.data;
      if (!data || data.peerId === this.peerId) return;
      if (data.type === 'sync') {
        let peer = this.remotePeers.get(data.peerId);
        if (!peer) {
          const char = buildCharacterMesh(data.custom, 2);
          this.entitiesGroup.add(char.root);
          peer = {
            id: data.peerId,
            name: data.custom.name,
            job: data.custom.job,
            lv: data.lv,
            hp: data.hp,
            maxHp: data.maxHp,
            sp: data.sp,
            maxSp: data.maxSp,
            mapId: data.mapId,
            char,
            targetX: data.x,
            targetZ: data.z,
            lastSeen: performance.now(),
          };
          this.remotePeers.set(data.peerId, peer);
          this.callbacks.onChat({
            sender: 'Party',
            text: `${data.custom.name} เข้าร่วมปาร์ตี้ห้อง ${code} แล้ว!`,
            type: 'party',
          });
        }
        peer.lv = data.lv;
        peer.hp = data.hp;
        peer.maxHp = data.maxHp;
        peer.sp = data.sp;
        peer.maxSp = data.maxSp;
        peer.mapId = data.mapId;
        peer.targetX = data.x;
        peer.targetZ = data.z;
        peer.char.root.visible = data.mapId === this.saveState.mapId;
        peer.lastSeen = performance.now();
      }
    };
  }

  public updateNpcQuestMarkers(): void {
    const q = this.saveState.quests;
    this.npcs.forEach((npc) => {
      if (!npc.markerMesh) return;
      // Check if any quest for this NPC is completed or available
      let hasTurnIn = false;
      let hasAvail = false;
      Object.values(q).forEach((qp: QuestProgress) => {
        if (npc.id === 'npc_commander' && qp.questId !== 'q_slay_mvp') {
          if (qp.status === 'completed') hasTurnIn = true;
          if (qp.status === 'available') hasAvail = true;
        }
        if (npc.id === 'npc_field_scout' && qp.questId === 'q_slay_mvp') {
          if (qp.status === 'completed') hasTurnIn = true;
          if (qp.status === 'available') hasAvail = true;
        }
      });
      npc.markerMesh.visible = hasTurnIn || hasAvail;
      if (hasTurnIn || hasAvail) {
        const parent = npc.mesh;
        parent.remove(npc.markerMesh);
        disposeObject3D(npc.markerMesh);
        const nextMarker = buildNpcMarker(hasTurnIn ? 'quest_turnin' : 'quest_avail');
        nextMarker.position.y = 2.45;
        parent.add(nextMarker);
        npc.markerMesh = nextMarker;
      }
    });
  }

  public cleanseDebuffs(silent = false): boolean {
    let hadAny = false;
    (Object.keys(this.playerDebuffs) as DebuffType[]).forEach((k) => {
      if (this.playerDebuffs[k] > 0) {
        hadAny = true;
        this.playerDebuffs[k] = 0;
      }
    });
    if (hadAny && !silent) {
      this.vfx.spawnBlessingAura(this.playerPos, 0.8);
      this.emitFloatingNumber(this.playerPos, 0, false, true, 'CLEANSED!');
    }
    return hadAny;
  }

  private applyDebuff(type: DebuffType, duration: number): void {
    const prev = this.playerDebuffs[type] ?? 0;
    this.playerDebuffs[type] = Math.max(prev, duration);
    if (prev <= 0.1) {
      const meta = DEBUFF_META[type];
      this.emitFloatingNumber(this.playerPos, 0, false, true, `${meta.label.toUpperCase()}!`, false, 2.5);
      this.callbacks.onChat({
        sender: 'Debuff',
        text: `⚠️ ติดสถานะ "${meta.label}" (${meta.desc}) เป็นเวลา ${duration.toFixed(0)} วินาที! (ใช้ยา Yggdrasil หรือสกิลลบล้างได้)`,
        type: 'system',
      });
    }
  }

  private getDerived() {
    const activeBuffsMap: Record<string, boolean> = {};
    (Object.keys(this.activeBuffTimers) as SkillBuffType[]).forEach((b) => {
      if (this.activeBuffTimers[b] > 0) activeBuffsMap[b] = true;
    });
    if (this.blessingTimer > 0) activeBuffsMap.blessing = true;

    const activeDebuffsMap: Record<string, boolean> = {};
    (Object.keys(this.playerDebuffs) as DebuffType[]).forEach((d) => {
      if (this.playerDebuffs[d] > 0) activeDebuffsMap[d] = true;
    });

    return computeDerivedStats(
      this.saveState.customization.job,
      this.saveState.baseLv,
      this.saveState.stats,
      this.saveState.inventory,
      this.saveState.equippedWeaponId,
      this.saveState.equippedHeadgearId,
      this.blessingTimer > 0 || (this.activeBuffTimers.blessing ?? 0) > 0,
      this.saveState.equippedCardIds || [],
      {
        jobTier: this.saveState.jobTier ?? 1,
        rebirthCount: this.saveState.rebirthCount ?? 0,
        equippedArmorId: this.saveState.equippedArmorId ?? 'cotton_shirt',
        equippedWingId: this.saveState.equippedWingId ?? 'none',
        equippedPetId: this.saveState.equippedPetId ?? 'none',
        isMounted: Boolean(this.saveState.isMounted),
        inCombat: this.inCombatTimer > 0,
        weaponCardSlots: this.saveState.weaponCardSlots || [],
        armorCardSlots: this.saveState.armorCardSlots || [],
        handbook: this.saveState.handbook,
        isCastleLord: Boolean(this.saveState.isCastleLord),
        activeBuffs: activeBuffsMap,
        activeDebuffs: activeDebuffsMap,
      }
    );
  }

  public triggerBasicAttack(): void {
    soundEngine.unlock();
    this.inCombatTimer = 5.0;
    const target = this.findAttackTarget(18);
    if (!target) {
      const job = this.saveState.customization.job;
      const imbue = this.saveState.activeArrowElement || 'neutral';
      const elCol = ELEMENT_INFO[imbue].color;
      const aimPos = new THREE.Vector3(
        this.playerPos.x + Math.sin(this.playerYaw) * 9,
        0,
        this.playerPos.z + Math.cos(this.playerYaw) * 9
      );
      if (job === 'archer') {
        this.swingAnimTimer = 0.16;
        this.vfx.spawnArrowProjectile(this.playerPos, aimPos, false, 1, elCol);
        soundEngine.playSlash();
      } else if (job === 'mage') {
        this.castAnimTimer = 0.25;
        this.vfx.spawnMageFireball(this.playerPos, aimPos, false);
        soundEngine.playFireMagic();
      } else if (job === 'priest') {
        this.castAnimTimer = 0.25;
        this.vfx.spawnHolyLight(aimPos);
        soundEngine.playHeal();
      } else if (job === 'monk' || job === 'assassin') {
        this.swingAnimTimer = 0.22;
        this.vfx.spawnSlashArc(
          this.playerPos,
          this.playerYaw,
          false,
          imbue !== 'neutral' ? elCol : job === 'monk' ? '#fb923c' : '#c084fc'
        );
        soundEngine.playSlash();
      } else {
        this.swingAnimTimer = 0.25;
        this.vfx.spawnSlashArc(this.playerPos, this.playerYaw, false, imbue !== 'neutral' ? elCol : '#fbbf24');
        soundEngine.playSlash();
      }
      return;
    }
    this.targetMonsterUid = target.uid;
  }

  public triggerDodge(): void {
    if (this.dodgeCooldown > 0) return;
    soundEngine.unlock();

    let mx = 0;
    let mz = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) mz -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) mz += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) mx -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) mx += 1;
    if (Math.abs(this.joystickVec.x) > 0.1 || Math.abs(this.joystickVec.y) > 0.1) {
      mx += this.joystickVec.x;
      mz += this.joystickVec.y;
    }

    if (Math.abs(mx) > 0.05 || Math.abs(mz) > 0.05) {
      const len = Math.hypot(mx, mz);
      const nx = mx / len;
      const nz = mz / len;
      const sinY = Math.sin(this.camYaw);
      const cosY = Math.cos(this.camYaw);
      this.dodgeDirX = nx * cosY + nz * sinY;
      this.dodgeDirZ = -nx * sinY + nz * cosY;
    } else {
      this.dodgeDirX = Math.sin(this.playerYaw);
      this.dodgeDirZ = Math.cos(this.playerYaw);
    }

    this.playerYaw = Math.atan2(this.dodgeDirX, this.dodgeDirZ);
    this.moveTarget = null;
    this.autoPathTarget = null;
    this.dodgeCooldown = 2.0;
    this.dodgeActiveTimer = 0.24;
    this.dodgeIFrameTimer = 0.55;
    this.vfx.spawnDodgeDashTrail(this.playerPos, this.playerYaw);
    soundEngine.playSlash();
  }

  public triggerSkill(hotkeyIndex: number): void {
    soundEngine.unlock();
    const skills = SKILLS_BY_JOB[this.saveState.customization.job];
    const skill = skills[hotkeyIndex - 1];
    if (!skill) return;

    const tier = this.saveState.jobTier ?? 1;
    if (skill.requiredTier && tier < skill.requiredTier) {
      this.callbacks.onChat({
        sender: 'Class',
        text: `สกิล ${skill.name} ต้องเปลี่ยนอาชีพขั้นที่ ${skill.requiredTier} ก่อนจึงจะใช้งานได้!`,
        type: 'system',
      });
      return;
    }

    if (this.playerDebuffs.silence > 0 && !skill.isHeal && !skill.isBuff && !skill.isCleanse) {
      this.emitFloatingNumber(this.playerPos, 0, false, true, 'SILENCED!', false, 2.3);
      this.callbacks.onChat({
        sender: 'Debuff',
        text: `🔇 ติดสถานะใบ้ (Silence) ไม่สามารถใช้สกิลโจมตี ${skill.name} ได้! ใช้ยา Yggdrasil หรือสกิลบัฟ/ฮีลเพื่อลบล้าง!`,
        type: 'system',
      });
      return;
    }

    const cd = this.skillCooldowns[skill.id] || 0;
    if (cd > 0) return;
    if (this.saveState.sp < skill.spCost) {
      this.callbacks.onChat({
        sender: 'System',
        text: `SP ไม่เพียงพอสำหรับสกิล ${skill.name}`,
        type: 'system',
      });
      return;
    }

    this.inCombatTimer = 5.0;
    const derived = this.getDerived();
    const skLevel = Math.min(10, Math.max(1, this.saveState.skillLevels?.[skill.id] ?? 1));
    const skillPowerMul = 1 + (skLevel - 1) * 0.16;
    this.saveState.sp -= skill.spCost;
    this.skillCooldowns[skill.id] = Math.max(0.5, skill.cooldown * (1 - derived.cooldownReduction));
    this.castAnimTimer = 0.35;

    if (skill.isCleanse) {
      this.cleanseDebuffs();
    }

    if (skill.buffType) {
      const dur = 20 + (skLevel - 1) * 2;
      this.activeBuffTimers[skill.buffType] = dur;
      if (skill.buffType === 'blessing') {
        this.blessingTimer = dur;
      }
      this.vfx.spawnBlessingAura(this.playerPos);
      this.aiAllies.forEach((ally) => this.vfx.spawnBlessingAura(ally.char.root.position, 0.5));
      if (skill.buffType === 'steel_body') {
        const healAmount = Math.round((derived.maxHp * 0.24 + derived.atk * 1.2) * skillPowerMul);
        this.saveState.hp = Math.min(derived.maxHp, this.saveState.hp + healAmount);
        this.vfx.spawnHealPillar(this.playerPos);
        this.emitFloatingNumber(this.playerPos, healAmount, false, true, `STEEL BODY Lv.${skLevel}`);
      } else {
        this.emitFloatingNumber(this.playerPos, 0, false, true, `${skill.name.toUpperCase()}!`);
      }
      soundEngine.playHeal();
      this.callbacks.onChat({
        sender: 'Skill',
        text: `✨ ใช้ ${skill.thaiName} Lv.${skLevel}! เสริมพลังและลบล้างดีบัพนาน ${dur} วินาที`,
        type: 'combat',
      });
      return;
    }

    if (skill.isHeal) {
      const healAmount = Math.round((derived.matk * skill.multiplier + 280) * skillPowerMul);
      this.saveState.hp = Math.min(derived.maxHp, this.saveState.hp + healAmount);
      if (skill.id === 'sanctuary') {
        this.vfx.spawnSanctuaryZone(this.playerPos, 5.2);
      } else {
        this.vfx.spawnHealPillar(this.playerPos);
      }
      this.emitFloatingNumber(this.playerPos, healAmount, false, true, `${skill.name.toUpperCase()} Lv.${skLevel}`);
      this.aiAllies.forEach((ally) => {
        ally.hp = Math.min(ally.maxHp, ally.hp + healAmount);
        this.vfx.spawnHealPillar(ally.char.root.position, 0.5);
      });
      soundEngine.playHeal();
      return;
    }

    const target = this.findAttackTarget(skill.range + 4);
    const center = target
      ? target.mesh.position.clone()
      : this.playerPos
          .clone()
          .add(new THREE.Vector3(Math.sin(this.playerYaw) * 3, 0, Math.cos(this.playerYaw) * 3));

    if (target) {
      this.targetMonsterUid = target.uid;
      this.playerYaw = Math.atan2(
        target.mesh.position.x - this.playerPos.x,
        target.mesh.position.z - this.playerPos.z
      );
    }

    const job = this.saveState.customization.job;
    const isMagic =
      job === 'mage' ||
      (job === 'priest' && skill.id !== 'asura_strike') ||
      skill.id === 'soul_destroyer';
    const imbue = this.saveState.activeArrowElement || 'neutral';
    const effectiveElement: ElementType =
      imbue !== 'neutral' && (!isMagic || skill.element === 'neutral')
        ? imbue
        : skill.element;
    const arrowCol = ELEMENT_INFO[effectiveElement].color;

    // Spawn Skill Visuals, Animations, Camera Shake & Punchy Audio
    if (skill.id === 'bash' || skill.id === 'frost_blade') {
      this.startPlayerAnim('slash', 0.34);
      this.vfx.spawnSlashArc(this.playerPos, this.playerYaw, true, skill.id === 'frost_blade' ? '#38bdf8' : '#f97316');
      if (skill.id === 'frost_blade') {
        this.vfx.spawnStormGust(center, skill.aoeRadius);
        soundEngine.playHeavySkill('ice');
      } else {
        soundEngine.playCrit();
      }
      this.camShake = Math.max(this.camShake, 0.18);
    } else if (skill.id === 'magnum_break') {
      this.startPlayerAnim('spin', 0.44);
      this.vfx.spawnMagnumBreak(this.playerPos);
      this.vfx.spawnWeaponTrailRing(this.playerPos, this.playerYaw, '#f97316', 3.4);
      center.copy(this.playerPos);
      soundEngine.playHeavySkill('fire');
      this.camShake = Math.max(this.camShake, 0.3);
    } else if (skill.id === 'sonic_blow') {
      this.startPlayerAnim('spin', 0.48);
      this.vfx.spawnWeaponTrailRing(this.playerPos, this.playerYaw, '#fbbf24', 2.6);
      for (let h = 0; h < 3; h++) {
        setTimeout(() => {
          if (!this.disposed) this.vfx.spawnSlashArc(this.playerPos, this.playerYaw + (h - 1) * 0.4, true);
        }, h * 80);
      }
      soundEngine.playHeavySkill('phys');
      this.camShake = Math.max(this.camShake, 0.24);
    } else if (skill.id === 'bowling_bash') {
      this.startPlayerAnim('spin', 0.46);
      this.vfx.spawnWeaponTrailRing(this.playerPos, this.playerYaw, '#fb7185', 3.2);
      this.vfx.spawnMagnumBreak(center);
      this.vfx.spawnSlashArc(this.playerPos, this.playerYaw, true, '#fb7185');
      soundEngine.playHeavySkill('phys');
      this.camShake = Math.max(this.camShake, 0.32);
    } else if (skill.id === 'spiral_pierce') {
      this.startPlayerAnim('leap_slam', 0.54);
      this.vfx.spawnWeaponTrailRing(this.playerPos, this.playerYaw, '#fde047', 2.8);
      this.vfx.spawnAsuraImpact(center, '#fde047');
      for (let h = 0; h < 3; h++) {
        setTimeout(() => {
          if (!this.disposed) this.vfx.spawnSlashArc(this.playerPos, this.playerYaw + (h - 1) * 0.35, true, '#fde047');
        }, h * 75);
      }
      soundEngine.playAsuraSmash();
      this.camShake = Math.max(this.camShake, 0.38);
    } else if (skill.id === 'double_strafe') {
      this.startPlayerAnim('rapid_shot', 0.34);
      this.vfx.spawnArrowProjectile(this.playerPos, center, true, 1, arrowCol);
      soundEngine.playBowShot(true);
      setTimeout(() => {
        if (!this.disposed) {
          this.vfx.spawnArrowProjectile(this.playerPos, center, true, 1, arrowCol);
          soundEngine.playBowShot(true);
        }
      }, 95);
      this.camShake = Math.max(this.camShake, 0.12);
    } else if (skill.id === 'arrow_shower') {
      this.startPlayerAnim('bow', 0.38);
      this.vfx.spawnArrowShower(center, skill.aoeRadius);
      soundEngine.playBowShot(true);
      soundEngine.playHeavySkill('phys');
      this.camShake = Math.max(this.camShake, 0.2);
    } else if (skill.id === 'arrow_storm') {
      this.startPlayerAnim('rapid_shot', 0.52);
      this.vfx.spawnArrowShower(center, skill.aoeRadius);
      soundEngine.playHeavySkill('lightning');
      for (let h = 0; h < 4; h++) {
        setTimeout(() => {
          if (!this.disposed) {
            this.vfx.spawnArrowProjectile(this.playerPos, center, true, 1, arrowCol);
            soundEngine.playBowShot(true);
          }
        }, h * 85);
      }
      this.camShake = Math.max(this.camShake, 0.26);
    } else if (skill.id === 'blitz_beat') {
      this.startPlayerAnim('bow', 0.38);
      this.vfx.spawnLightningStorm(center, skill.aoeRadius, '#4ade80');
      soundEngine.playHeavySkill('lightning');
      this.camShake = Math.max(this.camShake, 0.22);
    } else if (skill.id === 'claymore_trap') {
      this.startPlayerAnim('bow', 0.38);
      this.vfx.spawnEarthSpikes(center, skill.aoeRadius, '#ca8a04');
      this.vfx.spawnMagnumBreak(center);
      soundEngine.playHeavySkill('fire');
      this.camShake = Math.max(this.camShake, 0.28);
    } else if (skill.id === 'sharp_shooting') {
      this.startPlayerAnim('leap_slam', 0.44);
      this.vfx.spawnArrowProjectile(this.playerPos, center, true, 1, '#fef08a');
      this.vfx.spawnAsuraImpact(center, '#fef08a');
      soundEngine.playBowShot(true);
      soundEngine.playHeavySkill('phys');
      this.camShake = Math.max(this.camShake, 0.34);
    } else if (skill.id === 'fire_bolt') {
      this.startPlayerAnim('cast', 0.38);
      this.vfx.spawnMageFireball(this.playerPos, center, true);
      soundEngine.playFireMagic();
      this.camShake = Math.max(this.camShake, 0.16);
    } else if (skill.id === 'storm_gust') {
      this.startPlayerAnim('cast', 0.48);
      this.vfx.spawnStormGust(center, skill.aoeRadius);
      soundEngine.playHeavySkill('ice');
      this.camShake = Math.max(this.camShake, 0.26);
    } else if (skill.id === 'meteor_storm') {
      this.startPlayerAnim('leap_slam', 0.56);
      this.vfx.spawnMeteorStorm(center, skill.aoeRadius);
      soundEngine.playHeavySkill('fire');
      this.camShake = Math.max(this.camShake, 0.36);
    } else if (skill.id === 'lord_vermilion') {
      this.startPlayerAnim('leap_slam', 0.54);
      this.vfx.spawnLightningStorm(center, skill.aoeRadius, '#a3e635');
      soundEngine.playHeavySkill('lightning');
      this.camShake = Math.max(this.camShake, 0.34);
    } else if (skill.id === 'heavens_drive') {
      this.startPlayerAnim('cast', 0.46);
      this.vfx.spawnEarthSpikes(center, skill.aoeRadius, '#ca8a04');
      soundEngine.playHeavySkill('phys');
      this.camShake = Math.max(this.camShake, 0.28);
    } else if (skill.id === 'gravity_field') {
      this.startPlayerAnim('leap_slam', 0.56);
      this.vfx.spawnGravityField(center, skill.aoeRadius, '#e879f9');
      soundEngine.playHeavySkill('dark');
      this.camShake = Math.max(this.camShake, 0.36);
    } else if (skill.id === 'holy_light') {
      this.startPlayerAnim('cast', 0.36);
      this.vfx.spawnHolyLight(center);
      soundEngine.playHeavySkill('holy');
    } else if (skill.id === 'magnus_exorcismus' || skill.id === 'judex') {
      this.startPlayerAnim('leap_slam', 0.52);
      this.vfx.spawnLightningStorm(center, skill.aoeRadius, '#fde047');
      this.vfx.spawnHolyLight(center);
      if (skill.id === 'judex') this.vfx.spawnAsuraImpact(center, '#fde047');
      soundEngine.playHeavySkill('holy');
      this.camShake = Math.max(this.camShake, 0.3);
    } else if (skill.id === 'triple_attack' || skill.id === 'palm_strike' || skill.id === 'chain_crush' || skill.id === 'occult_impaction') {
      this.startPlayerAnim(skill.id === 'chain_crush' ? 'spin' : 'slash', 0.42);
      this.vfx.spawnWeaponTrailRing(this.playerPos, this.playerYaw, arrowCol, 2.8);
      if (skill.id === 'palm_strike') {
        this.vfx.spawnMagnumBreak(center);
      } else if (skill.id === 'occult_impaction') {
        this.vfx.spawnEarthSpikes(center, 2.8, '#ca8a04');
      } else {
        this.vfx.spawnHitBurst(center, true, arrowCol);
      }
      soundEngine.playHeavySkill('phys');
      this.camShake = Math.max(this.camShake, 0.26);
    } else if (skill.id === 'finger_offensive') {
      this.startPlayerAnim('rapid_shot', 0.46);
      for (let h = 0; h < 3; h++) {
        setTimeout(() => {
          if (!this.disposed) {
            this.vfx.spawnArrowProjectile(this.playerPos, center, true, 1.15, '#38bdf8');
            soundEngine.playHeavySkill('lightning');
          }
        }, h * 85);
      }
      this.camShake = Math.max(this.camShake, 0.22);
    } else if (skill.id === 'asura_strike') {
      this.startPlayerAnim('asura', 0.62);
      this.vfx.spawnAsuraImpact(center, '#f59e0b');
      soundEngine.playAsuraSmash();
      this.camShake = Math.max(this.camShake, 0.58);
    } else if (skill.id === 'double_fang' || skill.id === 'cross_impact') {
      this.startPlayerAnim(skill.id === 'cross_impact' ? 'leap_slam' : 'slash', 0.44);
      this.vfx.spawnSlashArc(this.playerPos, this.playerYaw, true, skill.color);
      this.vfx.spawnWeaponTrailRing(this.playerPos, this.playerYaw, skill.color, 2.6);
      if (skill.id === 'cross_impact') {
        this.vfx.spawnAsuraImpact(center, '#c084fc');
        soundEngine.playAsuraSmash();
      } else {
        soundEngine.playCrit();
      }
      this.camShake = Math.max(this.camShake, skill.id === 'cross_impact' ? 0.42 : 0.2);
    } else if (skill.id === 'venom_splasher' || skill.id === 'meteor_assault') {
      this.startPlayerAnim('spin', 0.48);
      this.vfx.spawnPoisonNova(center, skill.aoeRadius, skill.color);
      if (skill.id === 'meteor_assault') this.vfx.spawnMagnumBreak(center);
      soundEngine.playHeavySkill('dark');
      this.camShake = Math.max(this.camShake, 0.3);
    } else if (skill.id === 'grimtooth') {
      this.startPlayerAnim('cast', 0.42);
      this.vfx.spawnEarthSpikes(center, skill.aoeRadius, '#ca8a04');
      soundEngine.playHeavySkill('phys');
      this.camShake = Math.max(this.camShake, 0.25);
    } else if (skill.id === 'soul_destroyer') {
      this.startPlayerAnim('rapid_shot', 0.46);
      this.vfx.spawnArrowProjectile(this.playerPos, center, true, 1.3, '#38bdf8');
      this.vfx.spawnGravityField(center, 2.8, '#38bdf8');
      soundEngine.playHeavySkill('ice');
      this.camShake = Math.max(this.camShake, 0.3);
    }

    // Apply Skill Damage (Single or AoE)
    const victims =
      skill.aoeRadius > 0
        ? this.monsters.filter(
            (m) => !m.dead && m.mesh.position.distanceTo(center) <= skill.aoeRadius + 0.8
          )
        : target
          ? [target]
          : [];

    victims.forEach((m, vIdx) => {
      for (let h = 0; h < skill.hits; h++) {
        const delay = h * 95;
        setTimeout(() => {
          if (this.disposed || m.dead) return;
          const baseStat =
            skill.id === 'asura_strike' || skill.id === 'soul_destroyer'
              ? derived.atk + derived.matk * 0.8
              : isMagic
                ? derived.matk
                : derived.atk;
          const forceCrit =
            job === 'swordsman' ||
            job === 'assassin' ||
            skill.id === 'sharp_shooting' ||
            skill.id === 'asura_strike' ||
            skill.id === 'occult_impaction' ||
            skill.id === 'cross_impact' ||
            Math.random() * 100 < derived.critRate;
          let dmg = Math.round(
            baseStat * skill.multiplier * skillPowerMul * (0.92 + Math.random() * 0.16)
          );
          if (forceCrit) {
            const critMult = 1.75 * (1 + derived.critDamageBonus);
            dmg = Math.round(dmg * critMult);
          }
          const { mult: elMult, isAdvantage } = getElementMultiplier(effectiveElement, m.element);
          dmg = Math.round(dmg * elMult);
          if (m.isMvp && derived.bossDamageBonus > 0) {
            dmg = Math.round(dmg * (1 + derived.bossDamageBonus));
          }
          if (derived.spOnHit > 0) {
            this.saveState.sp = Math.min(derived.maxSp, this.saveState.sp + derived.spOnHit);
          }
          if (vIdx < 2) {
            soundEngine.playHitImpact(forceCrit, isMagic);
          }
          this.vfx.spawnHitBurst(m.mesh.position, forceCrit, arrowCol);
          this.applyLifesteal(derived, forceCrit ? 1.25 : 0.9);
          this.damageMonster(
            m,
            dmg,
            forceCrit,
            this.saveState.customization.name,
            `${skill.name} Lv.${skLevel}`,
            isMagic,
            isAdvantage
          );
        }, delay);
      }
    });
  }

  private startPlayerAnim(action: CharAnimAction, duration: number): void {
    this.playerAnimAction = action;
    this.playerAnimDuration = duration;
    this.playerAnimTimer = duration;
  }

  private applyLifesteal(derived: ReturnType<typeof computeDerivedStats>, mult = 1): void {
    const heal = Math.max(6, Math.round(derived.lifestealPerHit * mult));
    const prevHp = this.saveState.hp;
    this.saveState.hp = Math.min(derived.maxHp, this.saveState.hp + heal);
    const gained = Math.round(this.saveState.hp - prevHp);
    const now = performance.now();
    if (gained > 0 && now - this.lastLifestealPop > 750) {
      this.lastLifestealPop = now;
      this.emitFloatingNumber(this.playerPos, gained, false, true);
    }
  }

  private findAttackTarget(maxRange: number): ActiveMonster | null {
    const hasGates =
      this.saveState.mapId === 'guild_war' &&
      this.monsters.some((m) => m.templateId === 'woe_barricade' && !m.dead);

    if (this.targetMonsterUid) {
      const cur = this.monsters.find((m) => m.uid === this.targetMonsterUid && !m.dead);
      if (cur && cur.mesh.position.distanceTo(this.playerPos) <= maxRange + 8) {
        return cur;
      }
    }
    let best: ActiveMonster | null = null;
    let bestD = maxRange;
    for (const m of this.monsters) {
      if (m.dead) continue;
      if (hasGates && m.templateId === 'emperium') continue;
      const d = m.mesh.position.distanceTo(this.playerPos);
      if (d < bestD) {
        bestD = d;
        best = m;
      }
    }
    return best;
  }

  private findBotOrAllyTarget(pos: THREE.Vector3, maxRange: number): ActiveMonster | null {
    const isWoe = this.saveState.mapId === 'guild_war';
    const hasGates = isWoe && this.monsters.some((m) => m.templateId === 'woe_barricade' && !m.dead);
    let best: ActiveMonster | null = null;
    let bestScore = maxRange;
    for (const m of this.monsters) {
      if (m.dead) continue;
      if (hasGates && m.templateId === 'emperium') continue;
      const d = m.mesh.position.distanceTo(pos);
      const priorityBias = isWoe && m.templateId === 'woe_barricade' ? -4 : isWoe && m.templateId === 'emperium' ? -3 : 0;
      if (d < maxRange && d + priorityBias < bestScore) {
        bestScore = d + priorityBias;
        best = m;
      }
    }
    return best;
  }

  private emitFloatingNumber(
    worldPos: THREE.Vector3,
    amount: number,
    isCrit: boolean,
    isHeal: boolean,
    skillLabel?: string,
    isElementAdv = false,
    yOffset = 2.15
  ): void {
    _proj.set(worldPos.x, worldPos.y + yOffset, worldPos.z);
    _proj.project(this.camera);
    if (_proj.z > 1) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const sx = ((_proj.x + 1) / 2) * rect.width;
    const sy = ((-_proj.y + 1) / 2) * rect.height;
    this.hitComboCounter = (this.hitComboCounter + 1) % 4;
    const lanes = [-26, 26, -13, 13, 0];
    const laneX = lanes[this.damageSideIdx % lanes.length];
    this.damageSideIdx = (this.damageSideIdx + 1) % lanes.length;

    const finalX = Math.max(48, Math.min(rect.width - 48, sx + laneX + (Math.random() - 0.5) * 6));
    const finalY = Math.max(48, sy - this.hitComboCounter * 16);

    this.callbacks.onFloatingDamage({
      id: this.nextDamageId++,
      x: finalX,
      y: finalY,
      amount,
      isCrit,
      isHeal,
      isElementAdv,
      skillLabel,
      offsetIndex: this.hitComboCounter,
    });
  }

  private damageMonster(
    m: ActiveMonster,
    dmg: number,
    isCrit: boolean,
    attackerName: string,
    skillLabel?: string,
    isMagicHit = false,
    isElementAdv = false
  ): void {
    if (m.dead) return;
    const derived = this.getDerived();
    const isPlayerHit = attackerName === this.saveState.customization.name;
    let finalDmg = dmg;
    if (m.templateId === 'emperium') {
      const gatesAlive = this.monsters.some((g) => g.templateId === 'woe_barricade' && !g.dead);
      if (gatesAlive) {
        finalDmg = Math.max(10, Math.round(dmg * 0.05));
        if (isPlayerHit && this.woeGateWarnCd <= 0) {
          this.woeGateWarnCd = 3.2;
          this.callbacks.onChat({
            sender: 'War of Emperium',
            text: '🛡️ หิน Emperium ถูกเกราะอาคมป้องกัน! จงทำลายป้อมปราการ (Gate Barricade) ทั้ง 5 ด่านก่อน!',
            type: 'system',
          });
        }
      }
    } else if (m.isMvp) {
      const baseArmorMul = m.phase === 2 ? 0.28 : 0.42;
      const armorMul =
        isPlayerHit && isMagicHit && derived.magicPen > 0
          ? baseArmorMul + (1 - baseArmorMul) * derived.magicPen * 0.65
          : baseArmorMul;
      finalDmg = Math.max(25, Math.round(dmg * armorMul));
      // Attenuate random world adventurers so they never insta-melt MVP bosses
      const isAllyOrPlayer = isPlayerHit || this.aiAllies.some((a) => a.name === attackerName);
      if (!isAllyOrPlayer) {
        finalDmg = Math.round(finalDmg * 0.38);
      }
      // Per-hit durability soft cap so bosses give a genuine multi-second fight
      const isUltHit = Boolean(skillLabel && /Asura|Spiral|Sharp|Cross|Meteor|Gravity|Judex/i.test(skillLabel));
      const perHitCapPct = isUltHit ? 0.022 : m.phase === 2 ? 0.0085 : 0.012;
      const perHitCap = Math.max(220, Math.round(m.maxHp * perHitCapPct));
      finalDmg = Math.min(finalDmg, perHitCap);
    } else if (isPlayerHit && isMagicHit && derived.magicPen > 0) {
      finalDmg = Math.round(dmg * (1 + derived.magicPen * 0.28));
    }
    m.hp = Math.max(0, m.hp - finalDmg);
    m.hitFlash = 0.16;
    m.damageContributors[attackerName] = (m.damageContributors[attackerName] || 0) + finalDmg;

    const headHeight = (m.mesh.userData.headHeight as number | undefined) ?? (m.isMvp ? 4.4 : 2.35);
    this.emitFloatingNumber(m.mesh.position, finalDmg, isCrit, false, skillLabel, isElementAdv, headHeight + 0.45);

    if (m.hp <= 0) {
      this.handleMonsterDeath(m);
    }
  }

  private rollMvpRankReward(rank: number): { itemId?: string; zeny: number; name: string; isGoldenBoss: boolean } {
    // 1% - 2% rare jackpot chance for Golden Boss Weapons / MVP Cards / Crown in Top 1-5 Reward Box
    const rareChance = rank === 1 ? 0.02 : rank <= 3 ? 0.015 : 0.01;
    const isRareHit = Math.random() < rareChance;

    const rareRank1Pool = [
      'golden_excalibur',
      'golden_windbow',
      'golden_staff',
      'golden_scepter',
      'golden_asura_fists',
      'golden_katar',
      'baphomet_card',
      'eddga_card',
      'poring_card',
      'abysmal_card',
      'crown_item',
    ];
    const rareRank25Pool = [
      'golden_excalibur',
      'golden_windbow',
      'golden_staff',
      'golden_scepter',
      'golden_asura_fists',
      'golden_katar',
      'eddga_card',
      'poring_card',
      'executioner_blade',
      'rudra_bow',
      'lich_bone_wand',
      'combo_claws',
      'infiltrator_katar',
      'devil_horns_item',
      'poring_hat_item',
    ];
    const standardPool =
      rank === 1
        ? ['oridecon', 'elunium', 'yggdrasil_berry']
        : rank <= 3
          ? ['oridecon', 'elunium', 'yggdrasil_berry', 'blue_potion']
          : ['orange_potion', 'blue_potion', 'yggdrasil_berry', 'oridecon'];

    const pool = isRareHit ? (rank === 1 ? rareRank1Pool : rareRank25Pool) : standardPool;
    const itemId = pool[Math.floor(Math.random() * pool.length)];
    const tpl = ITEM_CATALOG[itemId];
    const zenyBase = rank === 1 ? 3200 : rank <= 3 ? 1800 : 950;
    const zeny = zenyBase + Math.round(Math.random() * (rank === 1 ? 1500 : 850));
    return {
      itemId,
      zeny,
      name: tpl ? tpl.thaiName : `${zeny} Zeny`,
      isGoldenBoss: Boolean(tpl?.isGoldenBoss),
    };
  }

  private handleMonsterDeath(m: ActiveMonster): void {
    m.dead = true;
    m.mesh.visible = false;
    m.respawnTimer = m.isWoeDefender ? 14 : m.isMvp ? 300 : 7;
    if (this.targetMonsterUid === m.uid) {
      this.targetMonsterUid = null;
    }

    if (m.isWoeDefender) {
      this.woeDefendersDefeated++;
      this.saveState.guildWarCoins = (this.saveState.guildWarCoins ?? 0) + 3;
      this.vfx.spawnHitBurst(m.mesh.position, true, '#ef4444');
      this.callbacks.onChat({
        sender: 'War of Emperium',
        text: `⚔️ สังหาร ${m.name} สำเร็จ! (+3 เหรียญกิลด์วอร์)`,
        type: 'combat',
      });
    }

    if (m.templateId === 'woe_barricade') {
      this.vfx.spawnMvpExplosion(m.mesh.position);
      soundEngine.playMvpSpawn();
      this.callbacks.onChat({
        sender: 'War of Emperium',
        text: '💥 ป้อมปราการกิลด์ถูกทำลายแล้ว! บุกทะลวงเข้าไปตีหิน Emperium ได้เลย!',
        type: 'mvp',
      });
    }

    const partyBonus = 1 + this.aiAllies.length * 0.12;
    this.grantExp(Math.round(m.exp * partyBonus), Math.round(m.jobExp * partyBonus));
    this.callbacks.onQuestProgress('kill_monster', m.templateId);
    this.callbacks.onTrackMonsterKill?.(m.templateId, m.isMvp);

    // Instant Auto-Loot: Zeny + Drops go straight to player inventory without walking!
    const zenyDrop = Math.round(m.zenyMin + Math.random() * (m.zenyMax - m.zenyMin));
    if (zenyDrop > 0) {
      this.saveState.zeny += zenyDrop;
      this.callbacks.onLootItem('', zenyDrop);
      this.vfx.spawnInstantLootSparkle(m.mesh.position, this.playerPos, 'common');
    }

    const tpl = MONSTERS[m.templateId];
    const isTower = this.saveState.mapId === 'endless_tower';
    const towerBonusMul = isTower ? 1.55 : 1.0;
    let gotAnyLoot = zenyDrop > 0;
    tpl.drops.forEach((d) => {
      const droppedTpl = ITEM_CATALOG[d.itemId];
      const isBossRareDrop =
        m.isMvp &&
        Boolean(
          droppedTpl &&
            (droppedTpl.isGoldenBoss ||
              droppedTpl.category === 'card' ||
              droppedTpl.rarity === 'mvp' ||
              droppedTpl.category === 'headgear')
        );
      // MVP rare items roll once at 1-2% (with slight tower cap so rates remain truly rare)
      const effectiveChance = isBossRareDrop
        ? Math.min(0.025, d.chance * (isTower ? 1.25 : 1.0))
        : d.chance * towerBonusMul;

      if (Math.random() <= effectiveChance) {
        gotAnyLoot = true;
        this.callbacks.onLootItem(d.itemId, 0);
        if (droppedTpl?.category === 'card') {
          this.vfx.spawnCardDropGlow(m.mesh.position, droppedTpl.rarity === 'mvp');
          this.callbacks.onChat({
            sender: 'CARD DROP!',
            text: `🃏 ดรอปการ์ดแรร์: ${droppedTpl.thaiName} เข้ากระเป๋าทันที!`,
            type: 'mvp',
          });
        } else {
          this.vfx.spawnInstantLootSparkle(
            m.mesh.position,
            this.playerPos,
            droppedTpl?.rarity ?? 'common'
          );
        }
      }
    });

    // Bonus Tower Oridecon / Elunium drop
    if (isTower && Math.random() < 0.35) {
      const oreId = Math.random() < 0.5 ? 'oridecon' : 'elunium';
      this.callbacks.onLootItem(oreId, 0);
      this.vfx.spawnInstantLootSparkle(m.mesh.position, this.playerPos, 'rare');
      gotAnyLoot = true;
    }

    if (gotAnyLoot) {
      soundEngine.playLoot();
    }
    if (this.saveState.settings.autoSellJunk) {
      this.callbacks.onAutoSellJunk?.();
    }

    if (m.templateId === 'emperium' && this.saveState.mapId === 'guild_war') {
      this.handleGuildWarVictory(m.mesh.position);
      this.callbacks.onSaveRequest();
      return;
    }

    if (m.isMvp) {
      this.callbacks.onQuestProgress('kill_mvp', 'any_mvp');
      this.slowMoTimer = 1.65;
      this.vfx.spawnMvpExplosion(m.mesh.position);
      soundEngine.playMvpVictory();

      const sorted = Object.entries(m.damageContributors).sort((a, b) => b[1] - a[1]);
      const totalDamage = Math.max(
        1,
        sorted.reduce((sum, [, d]) => sum + d, 0)
      );
      const topName = sorted[0]?.[0] || this.saveState.customization.name;
      const playerName = this.saveState.customization.name;

      let playerRank: number | null = null;
      let playerRewardText: string | null = null;

      const rankings: MvpRankEntry[] = sorted.slice(0, 5).map(([name, damage], idx) => {
        const rank = idx + 1;
        const rolled = this.rollMvpRankReward(rank);
        const isPlayer = name === playerName;
        if (isPlayer) {
          playerRank = rank;
          playerRewardText = `${rolled.name} + ${rolled.zeny.toLocaleString()} Zeny`;
          this.saveState.zeny += rolled.zeny;
          this.callbacks.onLootItem('', rolled.zeny);
          if (rolled.itemId) {
            this.callbacks.onLootItem(rolled.itemId, 0);
            const rTpl = ITEM_CATALOG[rolled.itemId];
            if (rTpl?.category === 'card') {
              this.vfx.spawnCardDropGlow(m.mesh.position, true);
            } else {
              this.vfx.spawnInstantLootSparkle(m.mesh.position, this.playerPos, 'mvp');
            }
          }
        }
        return {
          rank,
          name,
          damage,
          damagePct: (damage / totalDamage) * 100,
          isPlayer,
          rewardName: rolled.name,
          rewardZeny: rolled.zeny,
          rewardItemId: rolled.itemId,
          isGoldenBoss: rolled.isGoldenBoss,
        };
      });

      this.callbacks.onMvpBanner(topName, m.name);
      this.callbacks.onMvpResult({
        bossName: m.name,
        mvpWinnerName: topName,
        totalDamage,
        rankings,
        playerRank,
        playerRewardText,
      });
      this.callbacks.onChat({
        sender: 'MVP',
        text: `🏆 ${topName} เป็น MVP ผู้ทำดาเมจสูงสุดในการปราบ ${m.name}! ไอเทมทั้งหมดเข้ากระเป๋าทันที!`,
        type: 'mvp',
      });
    }

    this.callbacks.onSaveRequest();

    // Check Endless Tower or Dungeon Instance progression
    const mapDef = MAPS[this.saveState.mapId];
    if (this.saveState.mapId === 'endless_tower') {
      const anyAlive = this.monsters.some((mob) => !mob.dead);
      if (!anyAlive && !this.towerClearedFlag) {
        this.towerClearedFlag = true;
        const f = this.saveState.towerFloor || 1;
        this.saveState.bestTowerFloor = Math.max(this.saveState.bestTowerFloor || 1, f);
        this.callbacks.onTowerFloorCleared?.(f);
        this.callbacks.onChat({
          sender: 'Endless Tower',
          text: `🎉 เคลียร์หอคอยชั้นที่ ${f}/100 สำเร็จแล้ว! กดปุ่ม "ขึ้นชั้นถัดไป" ด้านบนเพื่อไต่หอคอยต่อ`,
          type: 'mvp',
        });
      }
    } else if (mapDef.isInstance && this.saveState.mapId !== 'guild_war') {
      const anyAlive = this.monsters.some((mob) => !mob.dead);
      if (!anyAlive) {
        if (this.instanceWave < this.instanceMaxWaves) {
          this.instanceWave++;
          setTimeout(() => {
            if (!this.disposed && MAPS[this.saveState.mapId].isInstance && this.saveState.mapId !== 'endless_tower' && this.saveState.mapId !== 'guild_war') {
              this.spawnInstanceWave(this.saveState.mapId, this.instanceWave);
            }
          }, 1500);
        } else {
          this.callbacks.onChat({
            sender: 'Dungeon',
            text: '🎉 พิชิตดันเจี้ยนพิเศษสำเร็จ! ของรางวัลถูกเก็บเข้ากระเป๋าเรียบร้อยแล้ว',
            type: 'mvp',
          });
        }
      }
    }
  }

  private handleGuildWarVictory(emperiumPos: THREE.Vector3): void {
    this.woeActive = false;
    this.woeCastleConquered = true;
    this.slowMoTimer = 1.8;
    this.vfx.spawnMvpExplosion(emperiumPos);
    soundEngine.playMvpVictory();

    // Silence remaining defending bots
    this.monsters.forEach((other) => {
      if (other.isWoeDefender && !other.dead) {
        other.dead = true;
        other.mesh.visible = false;
      }
    });

    const firstCapture = !this.saveState.isCastleLord;
    this.saveState.isCastleLord = true;
    this.saveState.guildWarWins = (this.saveState.guildWarWins ?? 0) + 1;

    const timeUsedSec = Math.max(1, Math.round(480 - this.woeTimerSec));
    const coinsEarned = 110 + Math.min(90, this.woeDefendersDefeated * 2) + (firstCapture ? 45 : 0);
    const zenyEarned = 55000 + this.saveState.baseLv * 650;

    this.saveState.guildWarCoins = (this.saveState.guildWarCoins ?? 0) + coinsEarned;
    this.saveState.zeny += zenyEarned;
    this.callbacks.onLootItem('', zenyEarned);

    const bonusItemIds: string[] = [
      'oridecon',
      'oridecon',
      'oridecon',
      'elunium',
      'elunium',
      'elunium',
      'yggdrasil_berry',
      'yggdrasil_berry',
    ];
    const rarePool = [
      'valkyrie_card',
      'morroc_card',
      'seyren_card',
      'dark_lord_card',
      'plate_armor',
      'valkyrie_armor',
      'morroc_mantle',
      'tyrfing_mythic',
      'dragon_wing_bow',
      'chronos_staff',
      'mjolnir_hammer',
      'valkyrie_wings_item',
      'golden_excalibur',
      'golden_windbow',
      'golden_staff',
      'golden_scepter',
    ];
    if (Math.random() < 0.3) {
      bonusItemIds.push(rarePool[Math.floor(Math.random() * rarePool.length)]);
    }
    bonusItemIds.forEach((itemId) => this.callbacks.onLootItem(itemId, 0));

    const bonusItems = bonusItemIds.map((itemId) => {
      const tpl = ITEM_CATALOG[itemId];
      return {
        itemId,
        thaiName: tpl ? tpl.thaiName : itemId,
        rarity: tpl ? tpl.rarity : ('common' as const),
      };
    });

    this.rebuildPlayerMesh();
    this.callbacks.onMvpBanner(this.saveState.customization.name, 'Emperium Castle');
    this.callbacks.onChat({
      sender: 'War of Emperium',
      text: `👑 ชัยชนะ 3 vs 50! ${this.saveState.customization.name} ตีหิน Emperium แตกสำเร็จ ได้รับฉายา [เจ้าปราสาท] และหีบสมบัติกิลด์วอร์!`,
      type: 'mvp',
    });
    this.callbacks.onGuildWarResult?.({
      won: true,
      timeUsedSec,
      defendersDefeated: this.woeDefendersDefeated,
      coinsEarned,
      zenyEarned,
      bonusItems,
      firstCapture,
    });
    this.callbacks.onSaveRequest();
  }

  private handleGuildWarDefeat(): void {
    this.woeActive = false;
    const coinsEarned = 20 + Math.min(35, this.woeDefendersDefeated);
    const zenyEarned = 9000;
    this.saveState.guildWarCoins = (this.saveState.guildWarCoins ?? 0) + coinsEarned;
    this.saveState.zeny += zenyEarned;
    this.callbacks.onLootItem('', zenyEarned);
    this.callbacks.onLootItem('oridecon', 0);
    const oriTpl = ITEM_CATALOG.oridecon;
    this.callbacks.onChat({
      sender: 'War of Emperium',
      text: '⏱️ หมดเวลา 8 นาที! การบุกชิงปราสาทสิ้นสุดลง ได้รับเหรียญปลอบใจจากการร่วมรบ',
      type: 'system',
    });
    this.callbacks.onGuildWarResult?.({
      won: false,
      timeUsedSec: 480,
      defendersDefeated: this.woeDefendersDefeated,
      coinsEarned,
      zenyEarned,
      bonusItems: [
        {
          itemId: 'oridecon',
          thaiName: oriTpl ? oriTpl.thaiName : 'Oridecon',
          rarity: oriTpl ? oriTpl.rarity : 'uncommon',
        },
      ],
      firstCapture: false,
    });
    this.callbacks.onSaveRequest();
  }

  private spawnLoot(x: number, z: number, itemId?: string, zenyAmount?: number): void {
    const item = itemId ? ITEM_CATALOG[itemId] : undefined;
    const rarity = item ? item.rarity : 'common';
    const mesh = buildLootDropMesh(rarity);
    mesh.position.set(x, 0, z);
    this.entitiesGroup.add(mesh);

    this.loots.push({
      uid: `loot_${Math.random().toString(36).slice(2, 8)}`,
      itemId,
      zenyAmount,
      name: item ? item.name : `${zenyAmount} Zeny`,
      mesh,
      x,
      z,
      age: 0,
    });
  }

  private grantExp(expGain: number, jobGain: number): void {
    this.saveState.exp += expGain;
    this.saveState.jobExp += jobGain;

    let leveledUp = false;
    while (this.saveState.exp >= this.saveState.maxExp) {
      this.saveState.exp -= this.saveState.maxExp;
      this.saveState.baseLv++;
      this.saveState.statPoints += 5;
      this.saveState.maxExp = calcMaxExp(this.saveState.baseLv, this.saveState.rebirthCount ?? 0);
      leveledUp = true;
    }
    let jobLeveledUp = false;
    const maxJobCap = (this.saveState.jobTier ?? 1) === 3 ? 40 : 30;
    while (this.saveState.jobExp >= this.saveState.maxJobExp && this.saveState.jobLv < maxJobCap) {
      this.saveState.jobExp -= this.saveState.maxJobExp;
      this.saveState.jobLv++;
      this.saveState.skillPoints = (this.saveState.skillPoints ?? 0) + 2;
      this.saveState.maxJobExp = calcMaxJobExp(this.saveState.jobLv, this.saveState.jobTier ?? 1);
      jobLeveledUp = true;
    }
    if (this.saveState.jobLv >= maxJobCap) {
      this.saveState.jobExp = Math.min(this.saveState.jobExp, this.saveState.maxJobExp);
    }

    if (jobLeveledUp) {
      this.callbacks.onChat({
        sender: 'Job Up',
        text: `⚡ Job Level Up! เลื่อนเป็น Job Lv.${this.saveState.jobLv} (+2 Skill Points อัพความแรงสกิล)`,
        type: 'mvp',
      });
    }

    if (leveledUp) {
      const d = this.getDerived();
      this.saveState.hp = d.maxHp;
      this.saveState.sp = d.maxSp;
      this.vfx.spawnLevelUpEffect(this.playerPos);
      soundEngine.playLevelUp();
      this.aiAllies.forEach((a) => {
        a.lv = this.saveState.baseLv;
        a.maxHp = 950 + a.lv * 110;
        a.hp = a.maxHp;
      });
      this.callbacks.onChat({
        sender: 'Level Up',
        text: `✨ Base Level Up! คุณเลื่อนเป็น Lv.${this.saveState.baseLv} (+5 Stat Points)`,
        type: 'mvp',
      });
    }
  }

  private moveWithCollision(pos: THREE.Vector3, dx: number, dz: number, bounds: number): void {
    pos.x = THREE.MathUtils.clamp(pos.x + dx, -bounds, bounds);
    pos.z = THREE.MathUtils.clamp(pos.z + dz, -bounds, bounds);
    for (const obs of this.obstacles) {
      const ox = pos.x - obs.x;
      const oz = pos.z - obs.z;
      const distSq = ox * ox + oz * oz;
      const minR = obs.radius + 0.55;
      if (distSq < minR * minR && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const push = minR - dist;
        pos.x += (ox / dist) * push;
        pos.z += (oz / dist) * push;
      }
    }
  }

  private animateCharacterLimbs(
    char: ArticulatedCharacter,
    isMoving: boolean,
    time: number,
    swinging: boolean,
    casting: boolean,
    rideOffset = 0,
    animAction: CharAnimAction = 'none',
    animProgress = 0,
    job: JobClass = 'swordsman'
  ): void {
    const p = THREE.MathUtils.clamp(animProgress, 0, 1);

    if (animAction !== 'none' && animProgress > 0) {
      if (animAction === 'slash' || animAction === 'slash_alt') {
        const dir = animAction === 'slash_alt' ? -1 : 1;
        const swingCurve = p < 0.24 ? -p / 0.24 : Math.sin(((p - 0.24) / 0.76) * Math.PI * 0.85);
        char.bodyPivot.rotation.y = THREE.MathUtils.lerp(-0.55 * dir, 0.78 * dir, p);
        char.bodyPivot.rotation.x = Math.sin(p * Math.PI) * 0.28;
        char.bodyPivot.rotation.z = -0.14 * dir * Math.sin(p * Math.PI);
        char.rightArm.rotation.x = -2.35 + swingCurve * 2.55;
        char.rightArm.rotation.z = dir * (-0.55 + p * 1.15);
        char.leftArm.rotation.x = 0.55 * Math.sin(p * Math.PI);
        char.leftArm.rotation.z = 0.25;
        char.leftLeg.rotation.x = 0.38 * Math.sin(p * Math.PI);
        char.rightLeg.rotation.x = -0.38 * Math.sin(p * Math.PI);
        char.bodyPivot.position.y = rideOffset + Math.sin(p * Math.PI) * 0.14;
        return;
      }

      if (animAction === 'bow' || animAction === 'rapid_shot') {
        const drawPulse =
          animAction === 'rapid_shot'
            ? Math.sin(p * Math.PI * 4) * 0.45
            : p < 0.4
              ? p / 0.4
              : 1 - (p - 0.4) / 0.6;
        char.bodyPivot.rotation.y = 0.52;
        char.bodyPivot.rotation.x = -0.12 * drawPulse;
        char.bodyPivot.rotation.z = 0;
        char.leftArm.rotation.x = -1.55;
        char.leftArm.rotation.z = 0.22;
        char.rightArm.rotation.x = -1.62 - drawPulse * 0.45;
        char.rightArm.rotation.z = -0.25 - drawPulse * 0.35;
        char.leftLeg.rotation.x = 0.24;
        char.rightLeg.rotation.x = -0.24;
        char.bodyPivot.position.y =
          rideOffset + (animAction === 'rapid_shot' ? Math.abs(Math.sin(p * Math.PI * 2)) * 0.16 : Math.sin(p * Math.PI) * 0.1);
        return;
      }

      if (animAction === 'cast') {
        const release = p > 0.52 ? (p - 0.52) / 0.48 : 0;
        char.bodyPivot.rotation.y = Math.sin(p * Math.PI * 2) * 0.22;
        char.bodyPivot.rotation.x = release > 0 ? Math.sin(release * Math.PI) * 0.26 : -0.16 * Math.sin((p / 0.52) * Math.PI);
        char.bodyPivot.rotation.z = 0;
        char.rightArm.rotation.x = -2.45 + release * 1.45;
        char.rightArm.rotation.z = -0.2 + Math.sin(p * Math.PI * 3) * 0.22;
        char.leftArm.rotation.x = -2.1 + release * 1.1;
        char.leftArm.rotation.z = 0.2;
        char.bodyPivot.position.y = rideOffset + Math.sin(p * Math.PI) * 0.22;
        return;
      }

      if (animAction === 'spin') {
        char.bodyPivot.rotation.y = p * Math.PI * 4;
        char.bodyPivot.rotation.x = 0.22 * Math.sin(p * Math.PI);
        char.bodyPivot.rotation.z = 0;
        char.rightArm.rotation.x = -1.25;
        char.rightArm.rotation.z = -1.35;
        char.leftArm.rotation.x = -0.8;
        char.leftArm.rotation.z = 1.15;
        char.leftLeg.rotation.x = 0.35;
        char.rightLeg.rotation.x = -0.35;
        char.bodyPivot.position.y = rideOffset + Math.sin(p * Math.PI) * 0.72;
        return;
      }

      if (animAction === 'leap_slam' || animAction === 'asura') {
        const isAsura = animAction === 'asura';
        const slamPhase = p < 0.48 ? 0 : (p - 0.48) / 0.52;
        char.bodyPivot.rotation.y = isAsura ? Math.sin(p * Math.PI) * 0.45 : 0;
        char.bodyPivot.rotation.x = p < 0.48 ? -0.24 : THREE.MathUtils.lerp(-0.24, 0.48, Math.sin(slamPhase * Math.PI * 0.5));
        char.bodyPivot.rotation.z = 0;
        if (p < 0.48) {
          char.rightArm.rotation.x = -2.85;
          char.leftArm.rotation.x = -2.65;
          char.rightArm.rotation.z = -0.18;
          char.leftArm.rotation.z = 0.18;
        } else {
          char.rightArm.rotation.x = THREE.MathUtils.lerp(-2.85, 0.45, slamPhase);
          char.leftArm.rotation.x = THREE.MathUtils.lerp(-2.65, 0.35, slamPhase);
          char.rightArm.rotation.z = 0;
          char.leftArm.rotation.z = 0;
        }
        char.leftLeg.rotation.x = p < 0.48 ? 0.55 : -0.35;
        char.rightLeg.rotation.x = p < 0.48 ? -0.45 : 0.45;
        char.bodyPivot.position.y = rideOffset + Math.sin(p * Math.PI) * (isAsura ? 1.45 : 1.05);
        return;
      }
    }

    char.bodyPivot.rotation.y = THREE.MathUtils.lerp(char.bodyPivot.rotation.y, 0, 0.28);
    char.bodyPivot.rotation.x = THREE.MathUtils.lerp(char.bodyPivot.rotation.x, 0, 0.28);
    char.bodyPivot.rotation.z = THREE.MathUtils.lerp(char.bodyPivot.rotation.z, 0, 0.28);
    char.rightArm.rotation.z = THREE.MathUtils.lerp(char.rightArm.rotation.z, 0, 0.25);
    char.leftArm.rotation.z = THREE.MathUtils.lerp(char.leftArm.rotation.z, 0, 0.25);

    if (swinging) {
      if (job === 'archer') {
        char.bodyPivot.rotation.y = 0.42;
        char.leftArm.rotation.x = -1.5;
        char.rightArm.rotation.x = -1.55 + Math.sin(time * 26) * 0.35;
      } else if (job === 'mage' || job === 'priest') {
        char.rightArm.rotation.x = -2.2 + Math.sin(time * 18) * 0.4;
        char.leftArm.rotation.x = -1.9;
      } else if (job === 'monk' || job === 'assassin') {
        char.bodyPivot.rotation.y = Math.sin(time * 28) * 0.55;
        char.bodyPivot.rotation.x = 0.2;
        char.rightArm.rotation.x = -1.95 + Math.sin(time * 32) * 1.1;
        char.leftArm.rotation.x = -1.95 - Math.sin(time * 32) * 1.1;
      } else {
        char.bodyPivot.rotation.y = Math.sin(time * 24) * 0.45;
        char.bodyPivot.rotation.x = 0.16;
        char.rightArm.rotation.x = -2.1 + Math.sin(time * 28) * 1.15;
        char.leftArm.rotation.x = 0.35;
      }
    } else if (casting) {
      char.rightArm.rotation.x = -2.4 + Math.sin(time * 16) * 0.22;
      char.leftArm.rotation.x = -2.2;
      char.bodyPivot.position.y = rideOffset + 0.12 + Math.sin(time * 10) * 0.05;
    } else if (isMoving && rideOffset === 0) {
      const stride = Math.sin(time * 12) * 0.68;
      char.leftLeg.rotation.x = stride;
      char.rightLeg.rotation.x = -stride;
      char.leftArm.rotation.x = -stride * 0.7;
      char.rightArm.rotation.x = stride * 0.7;
      char.bodyPivot.position.y = Math.abs(Math.sin(time * 12)) * 0.08;
    } else if (isMoving && rideOffset > 0) {
      char.leftLeg.rotation.x = 0.35;
      char.rightLeg.rotation.x = 0.35;
      char.leftArm.rotation.x = -0.35;
      char.rightArm.rotation.x = -0.35;
      char.bodyPivot.position.y = rideOffset + Math.abs(Math.sin(time * 14)) * 0.1;
    } else {
      char.leftLeg.rotation.x = THREE.MathUtils.lerp(char.leftLeg.rotation.x, rideOffset > 0 ? 0.3 : 0, 0.2);
      char.rightLeg.rotation.x = THREE.MathUtils.lerp(char.rightLeg.rotation.x, rideOffset > 0 ? 0.3 : 0, 0.2);
      char.leftArm.rotation.x = THREE.MathUtils.lerp(char.leftArm.rotation.x, 0, 0.2);
      char.rightArm.rotation.x = THREE.MathUtils.lerp(char.rightArm.rotation.x, 0, 0.2);
      char.bodyPivot.position.y = rideOffset + Math.sin(time * 3) * 0.03;
    }
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }
      this.keys[e.code] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        this.triggerBasicAttack();
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        e.preventDefault();
        this.triggerDodge();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      this.keys[e.code] = false;
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onPointerDown = (e: PointerEvent) => {
      soundEngine.unlock();
      if (e.button === 2) {
        this.isRightDragging = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        return;
      }
      if (e.button !== 0) return;

      const rect = dom.getBoundingClientRect();
      _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(_rayMouse, this.camera);

      // Check Monsters & NPCs
      const hitObjects: THREE.Object3D[] = [];
      this.monsters.forEach((m) => !m.dead && hitObjects.push(m.mesh));
      this.npcs.forEach((n) => hitObjects.push(n.mesh));

      const hits = this.raycaster.intersectObjects(hitObjects, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData.monsterUid && !obj.userData.npcId) {
          obj = obj.parent;
        }
        if (obj?.userData.monsterUid) {
          this.targetMonsterUid = obj.userData.monsterUid;
          this.targetNpcId = null;
          this.moveTarget = null;
          return;
        }
        if (obj?.userData.npcId) {
          this.targetNpcId = obj.userData.npcId;
          this.targetMonsterUid = null;
          this.moveTarget = null;
          return;
        }
      }

      // Ground click to move
      const intersect = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(_groundPlane, intersect)) {
        const b = MAPS[this.saveState.mapId].bounds;
        intersect.x = THREE.MathUtils.clamp(intersect.x, -b, b);
        intersect.z = THREE.MathUtils.clamp(intersect.z, -b, b);
        this.moveTarget = intersect;
        this.targetMonsterUid = null;
        this.targetNpcId = null;
        this.vfx.spawnClickRing(intersect.x, intersect.z);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!this.isRightDragging) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.camYaw -= dx * 0.007;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.005, 0.35, 1.28);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 2) this.isRightDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.012, 8.5, 30);
    };

    const onResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.composer?.setSize(w, h);
      this.bloomPass?.resolution.set(w, h);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);
    dom.addEventListener('contextmenu', onContextMenu);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('webglcontextlost', onContextLost);

    this.unbindEvents = () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      dom.removeEventListener('contextmenu', onContextMenu);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('webglcontextlost', onContextLost);
    };
  }

  private unbindEvents: () => void = () => {};

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const rawDt = Math.min(0.08, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;

    let timeScale = 1;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
      timeScale = 0.25;
    }
    const dt = rawDt * timeScale;

    this.stepSimulation(dt, rawDt, elapsed);
    this.vfx.update(rawDt);

    if (this.composer && !this.isSoftwareGl && this.saveState.settings.quality !== 'low') {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private stepSimulation(dt: number, rawDt: number, elapsed: number): void {
    const mapDef = MAPS[this.saveState.mapId];
    const derived = this.getDerived();

    // 1. Day/Night Cycle & Sky Dome / Sun / Stars
    const mode = this.saveState.settings.timeMode;
    if (mode === 'auto') {
      this.timeCycle = (this.timeCycle + rawDt * 0.008) % 1;
    } else if (mode === 'day') {
      this.timeCycle = 0.35;
    } else if (mode === 'sunset') {
      this.timeCycle = 0.68;
    } else {
      this.timeCycle = 0.92;
    }

    const sunAngle = this.timeCycle * Math.PI * 2;
    const dayFactor = THREE.MathUtils.clamp(Math.sin(sunAngle) * 0.8 + 0.5, 0, 1);
    const isDungeon = mapDef.groundTheme === 'dungeon';
    _skyDayCol.set(mapDef.skyDay);
    _skyNightCol.set(mapDef.skyNight);
    _curSkyCol.copy(_skyNightCol).lerp(_skyDayCol, dayFactor);
    if (!isDungeon && dayFactor > 0.2 && dayFactor < 0.55) {
      _curSkyCol.lerp(_skySunsetCol, 0.32);
    }
    this.scene.background = _curSkyCol;
    this.skyDome.position.copy(this.playerPos);
    this.starField.position.copy(this.playerPos);
    this.skyUniforms.uHorizonColor.value.copy(_curSkyCol);
    this.skyUniforms.uTopColor.value
      .copy(_curSkyCol)
      .multiplyScalar(isDungeon ? 0.55 : 0.65)
      .lerp(new THREE.Color(isDungeon ? '#090d16' : '#1d4ed8'), isDungeon ? 0.6 : 0.35 * dayFactor);
    this.skyUniforms.uSunDir.value
      .set(Math.cos(sunAngle) * 0.6, 0.35 + dayFactor * 0.65, 0.45)
      .normalize();
    this.skyUniforms.uNightFactor.value = 1 - dayFactor;
    this.sunDisc.visible = !isDungeon;
    if (!isDungeon) {
      this.sunDisc.position
        .copy(this.playerPos)
        .addScaledVector(this.skyUniforms.uSunDir.value, 145);
      (this.sunDisc.material as THREE.MeshBasicMaterial).color.set(
        dayFactor < 0.28 ? '#e2e8f0' : dayFactor < 0.55 ? '#fb923c' : '#fef08a'
      );
    }
    (this.starField.material as THREE.PointsMaterial).opacity = isDungeon
      ? 0
      : THREE.MathUtils.clamp((0.45 - dayFactor) * 2.2, 0, 0.88);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(_curSkyCol);
      this.scene.fog.density =
        this.saveState.settings.quality === 'low'
          ? 0.015
          : isDungeon
            ? 0.02
            : 0.0075;
    }
    this.sunLight.intensity = isDungeon ? 0.62 : 0.42 + dayFactor * 0.92;
    this.sunLight.position.set(
      this.playerPos.x + Math.cos(sunAngle) * 32,
      18 + dayFactor * 28,
      this.playerPos.z + 24
    );
    this.sunLight.target.position.copy(this.playerPos);
    this.hemiLight.intensity = isDungeon ? 0.46 : 0.38 + dayFactor * 0.34;
    this.rimLight.intensity = isDungeon ? 0.32 : 0.28 + (1 - dayFactor) * 0.2;
    this.nightLights.forEach((l) => {
      const basePt = isDungeon ? 6.5 : Math.max(0.4, (1 - dayFactor * 0.85) * 4.5);
      l.intensity = basePt + Math.sin(elapsed * 8) * 0.65;
    });

    // Water & Cloud Animation
    if (this.waterTexture) {
      this.waterTexture.offset.x += dt * 0.16;
      this.waterTexture.offset.y += dt * 0.05;
    }
    this.animatableProps.forEach((c, idx) => {
      c.position.x += dt * (0.6 + (idx % 3) * 0.2);
      if (c.position.x > 88) c.position.x = -88;
    });
    this.windmillSails.forEach((sails, idx) => {
      sails.rotation.z -= dt * (0.55 + (idx % 2) * 0.12);
    });
    if (this.ambientParticles) {
      this.ambientParticles.rotation.y += dt * 0.03;
      this.ambientParticles.position.y = Math.sin(elapsed * 0.9) * 0.25;
    }

    // 2. Cooldowns & Buffs & Passive Regen & Auto-Heal HP/SP
    Object.keys(this.skillCooldowns).forEach((k) => {
      if (this.skillCooldowns[k] > 0) {
        this.skillCooldowns[k] = Math.max(0, this.skillCooldowns[k] - rawDt);
      }
    });
    if (this.blessingTimer > 0) this.blessingTimer = Math.max(0, this.blessingTimer - rawDt);
    (Object.keys(this.activeBuffTimers) as SkillBuffType[]).forEach((b) => {
      if (this.activeBuffTimers[b] > 0) {
        this.activeBuffTimers[b] = Math.max(0, this.activeBuffTimers[b] - rawDt);
      }
    });
    (Object.keys(this.playerDebuffs) as DebuffType[]).forEach((d) => {
      if (this.playerDebuffs[d] > 0) {
        this.playerDebuffs[d] = Math.max(0, this.playerDebuffs[d] - rawDt);
      }
    });
    if (this.playerDebuffs.bleed > 0) {
      const bleedDmg = derived.maxHp * 0.022 * rawDt;
      this.saveState.hp = Math.max(1, this.saveState.hp - bleedDmg);
      this.bleedTickAccum += rawDt;
      if (this.bleedTickAccum >= 1.0) {
        this.bleedTickAccum = 0;
        this.emitFloatingNumber(this.playerPos, Math.max(1, Math.round(derived.maxHp * 0.022)), false, false, 'BLEED');
      }
    } else {
      this.bleedTickAccum = 0;
    }
    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.swingAnimTimer > 0) this.swingAnimTimer = Math.max(0, this.swingAnimTimer - rawDt);
    if (this.castAnimTimer > 0) this.castAnimTimer = Math.max(0, this.castAnimTimer - rawDt);
    if (this.playerAnimTimer > 0) {
      this.playerAnimTimer = Math.max(0, this.playerAnimTimer - rawDt);
      if (this.playerAnimTimer <= 0) this.playerAnimAction = 'none';
    }
    if (this.camShake > 0) this.camShake = Math.max(0, this.camShake - rawDt * 2.6);
    if (this.portalCooldown > 0) this.portalCooldown = Math.max(0, this.portalCooldown - rawDt);
    if (this.dodgeCooldown > 0) this.dodgeCooldown = Math.max(0, this.dodgeCooldown - rawDt);
    if (this.dodgeActiveTimer > 0) this.dodgeActiveTimer = Math.max(0, this.dodgeActiveTimer - rawDt);
    if (this.dodgeIFrameTimer > 0) this.dodgeIFrameTimer = Math.max(0, this.dodgeIFrameTimer - rawDt);
    if (this.autoSkillStagger > 0) this.autoSkillStagger = Math.max(0, this.autoSkillStagger - rawDt);
    if (this.autoHealHpCd > 0) this.autoHealHpCd = Math.max(0, this.autoHealHpCd - rawDt);
    if (this.autoHealSpCd > 0) this.autoHealSpCd = Math.max(0, this.autoHealSpCd - rawDt);
    if (this.inCombatTimer > 0) this.inCombatTimer = Math.max(0, this.inCombatTimer - rawDt);
    if (this.woeGateWarnCd > 0) this.woeGateWarnCd = Math.max(0, this.woeGateWarnCd - rawDt);

    // 2b. War of Emperium 5-Minute Siege Timer
    if (this.saveState.mapId === 'guild_war' && this.woeActive) {
      this.woeTimerSec = Math.max(0, this.woeTimerSec - rawDt);
      if (this.woeTimerSec <= 0) {
        this.handleGuildWarDefeat();
      }
    }

    this.saveState.hp = Math.min(derived.maxHp, this.saveState.hp + dt * (mapDef.isTown ? 35 : 8));
    this.saveState.sp = Math.min(derived.maxSp, this.saveState.sp + dt * (mapDef.isTown ? 14 : 4.5));

    // Auto-Heal HP Potion
    if (this.saveState.settings.autoHealHp && this.autoHealHpCd <= 0) {
      const hpThresh = derived.maxHp * ((this.saveState.settings.autoHealHpPct ?? 65) / 100);
      if (this.saveState.hp < hpThresh) {
        const hpCandidates = ['orange_potion', 'red_potion', 'apple', 'yggdrasil_berry'];
        const pot = hpCandidates
          .map((id) => this.saveState.inventory.find((i) => i.id === id && i.quantity > 0))
          .find(Boolean);
        if (pot) {
          this.autoHealHpCd = 1.6;
          const prevHp = this.saveState.hp;
          const nextHp = pot.healHp ? Math.min(derived.maxHp, this.saveState.hp + pot.healHp) : this.saveState.hp;
          const nextSp = pot.healSp ? Math.min(derived.maxSp, this.saveState.sp + pot.healSp) : this.saveState.sp;
          this.saveState.hp = nextHp;
          this.saveState.sp = nextSp;
          this.saveState.inventory = this.saveState.inventory
            .map((i) => (i.id === pot.id ? { ...i, quantity: i.quantity - 1 } : i))
            .filter((i) => i.quantity > 0);
          const healed = Math.max(1, Math.round(nextHp - prevHp));
          this.vfx.spawnHealPillar(this.playerPos);
          this.emitFloatingNumber(this.playerPos, healed, false, true, 'AUTO HP');
          soundEngine.playHeal();
          this.callbacks.onSaveRequest();
        }
      }
    }

    // Auto-Heal SP Potion
    if (this.saveState.settings.autoHealSp && this.autoHealSpCd <= 0) {
      const spThresh = derived.maxSp * ((this.saveState.settings.autoHealSpPct ?? 35) / 100);
      if (this.saveState.sp < spThresh) {
        const spCandidates = ['blue_potion', 'yggdrasil_berry'];
        const pot = spCandidates
          .map((id) => this.saveState.inventory.find((i) => i.id === id && i.quantity > 0))
          .find(Boolean);
        if (pot) {
          this.autoHealSpCd = 2.0;
          const prevSp = this.saveState.sp;
          const nextHp = pot.healHp ? Math.min(derived.maxHp, this.saveState.hp + pot.healHp) : this.saveState.hp;
          const nextSp = pot.healSp ? Math.min(derived.maxSp, this.saveState.sp + pot.healSp) : this.saveState.sp;
          this.saveState.hp = nextHp;
          this.saveState.sp = nextSp;
          this.saveState.inventory = this.saveState.inventory
            .map((i) => (i.id === pot.id ? { ...i, quantity: i.quantity - 1 } : i))
            .filter((i) => i.quantity > 0);
          const restored = Math.max(1, Math.round(nextSp - prevSp));
          this.vfx.spawnBlessingAura(this.playerPos);
          this.emitFloatingNumber(this.playerPos, restored, false, true, 'AUTO SP');
          soundEngine.playHeal();
          this.callbacks.onSaveRequest();
        }
      }
    }

    // 3. MVP 5-Minute Countdown
    this.saveState.mvpTimerSec = Math.max(0, this.saveState.mvpTimerSec - rawDt);
    if (this.saveState.mvpTimerSec <= 0) {
      this.saveState.mvpTimerSec = 300;
      const targetMapId: MapId = mapDef.isTown ? 'prontera_field' : this.saveState.mapId;
      if (targetMapId === this.saveState.mapId && mapDef.mvpBossId && this.saveState.mapId !== 'guild_war') {
        const alreadyAlive = this.monsters.some((m) => m.isMvp && !m.dead);
        if (!alreadyAlive) {
          this.spawnMonster(mapDef.mvpBossId, 12);
          soundEngine.playMvpSpawn();
          this.callbacks.onChat({
            sender: 'MVP Alert',
            text: `🔥 บอส MVP ${MONSTERS[mapDef.mvpBossId].name} เกิดขึ้นแล้ว! นักผจญภัยทั้งหมดกำลังวิ่งไปรุมตี!`,
            type: 'mvp',
          });
        }
      } else {
        this.callbacks.onChat({
          sender: 'MVP Alert',
          text: '🔥 บอส MVP ประจำ Midgard เกิดแล้วในสนามรบ! ออกล่าได้ทันที!',
          type: 'mvp',
        });
      }
    }

    // 4. Player Movement (WASD / Arrows / Thai Keyboard via event.code / Joystick / Point & Click / Auto-Battle)
    let moveX = 0;
    let moveZ = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) moveZ -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) moveZ += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveX -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) moveX += 1;
    if (Math.abs(this.joystickVec.x) > 0.1 || Math.abs(this.joystickVec.y) > 0.1) {
      moveX += this.joystickVec.x;
      moveZ += this.joystickVec.y;
    }

    let isMoving = false;
    const autoMode = this.saveState.settings.autoBattleMode || 'roam';
    if (this.dodgeActiveTimer > 0) {
      this.moveWithCollision(
        this.playerPos,
        this.dodgeDirX * 24 * rawDt,
        this.dodgeDirZ * 24 * rawDt,
        mapDef.bounds
      );
      isMoving = true;
    } else if (Math.abs(moveX) > 0.05 || Math.abs(moveZ) > 0.05) {
      // Camera-relative movement cancels auto-path
      this.moveTarget = null;
      this.targetNpcId = null;
      this.autoPathTarget = null;
      const len = Math.hypot(moveX, moveZ);
      const nx = moveX / len;
      const nz = moveZ / len;
      const sinY = Math.sin(this.camYaw);
      const cosY = Math.cos(this.camYaw);
      const wx = nx * cosY + nz * sinY;
      const wz = -nx * sinY + nz * cosY;
      this.moveWithCollision(this.playerPos, wx * derived.moveSpeed * dt, wz * derived.moveSpeed * dt, mapDef.bounds);
      this.playerYaw = Math.atan2(wx, wz);
      isMoving = true;
    } else if (this.autoPathTarget) {
      if (this.autoPathTarget.mapId !== this.saveState.mapId) {
        const directPortal = this.portals.find((p) => p.targetMap === this.autoPathTarget!.mapId);
        const townPortal = this.portals.find((p) => p.targetMap === 'prontera') || this.portals[0];
        const chosenPortal = directPortal || townPortal;
        if (chosenPortal) {
          const dx = chosenPortal.x - this.playerPos.x;
          const dz = chosenPortal.z - this.playerPos.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.8) {
            this.moveWithCollision(
              this.playerPos,
              (dx / dist) * derived.moveSpeed * dt,
              (dz / dist) * derived.moveSpeed * dt,
              mapDef.bounds
            );
            this.playerYaw = Math.atan2(dx, dz);
            isMoving = true;
          }
        } else {
          // Instance maps without return portals: teleport directly
          const targetMapId = this.autoPathTarget.mapId;
          this.loadMap(targetMapId, 0, targetMapId === 'prontera' ? 8 : 0);
          return;
        }
      } else {
        const dx = this.autoPathTarget.x - this.playerPos.x;
        const dz = this.autoPathTarget.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= 2.1) {
          this.autoPathTarget = null;
        } else {
          this.moveWithCollision(
            this.playerPos,
            (dx / dist) * derived.moveSpeed * dt,
            (dz / dist) * derived.moveSpeed * dt,
            mapDef.bounds
          );
          this.playerYaw = Math.atan2(dx, dz);
          isMoving = true;
        }
      }
    } else if (this.targetNpcId) {
      const npc = this.npcs.find((n) => n.id === this.targetNpcId);
      if (npc) {
        const dx = npc.x - this.playerPos.x;
        const dz = npc.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= 2.6) {
          const openId = npc.id;
          this.targetNpcId = null;
          this.callbacks.onOpenNpc(openId);
        } else {
          this.moveWithCollision(
            this.playerPos,
            (dx / dist) * derived.moveSpeed * dt,
            (dz / dist) * derived.moveSpeed * dt,
            mapDef.bounds
          );
          this.playerYaw = Math.atan2(dx, dz);
          isMoving = true;
        }
      }
    } else if (this.targetMonsterUid || this.saveState.settings.autoBattle) {
      let target = this.monsters.find((m) => m.uid === this.targetMonsterUid && !m.dead);
      if (target && this.saveState.settings.autoBattle && autoMode === 'stay') {
        if (Math.hypot(target.mesh.position.x - this.autoAnchorPos.x, target.mesh.position.z - this.autoAnchorPos.z) > 14.5) {
          target = undefined;
          this.targetMonsterUid = null;
        }
      }
      if (!target && this.saveState.settings.autoBattle) {
        if (autoMode === 'stay') {
          let best: ActiveMonster | null = null;
          let bestD = 13.5;
          for (const m of this.monsters) {
            if (m.dead) continue;
            const dAnchor = Math.hypot(m.mesh.position.x - this.autoAnchorPos.x, m.mesh.position.z - this.autoAnchorPos.z);
            if (dAnchor <= 13.5 && dAnchor < bestD) {
              bestD = dAnchor;
              best = m;
            }
          }
          target = best || undefined;
        } else {
          target = this.findAttackTarget(52) || undefined;
        }
        if (target) this.targetMonsterUid = target.uid;
      }

      if (target) {
        this.inCombatTimer = 4.5;
        const dx = target.mesh.position.x - this.playerPos.x;
        const dz = target.mesh.position.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        const job = this.saveState.customization.job;
        const atkRange =
          job === 'archer'
            ? 16.0
            : job === 'mage'
              ? 15.0
              : job === 'priest'
                ? 12.0
                : job === 'monk'
                  ? 2.9
                  : job === 'assassin'
                    ? 2.8
                    : 2.6;
        this.playerYaw = Math.atan2(dx, dz);

        if (dist > atkRange) {
          this.moveWithCollision(
            this.playerPos,
            (dx / dist) * derived.moveSpeed * dt,
            (dz / dist) * derived.moveSpeed * dt,
            mapDef.bounds
          );
          isMoving = true;
        } else if (this.attackCooldown <= 0) {
          // Perform Auto-Attack!
          this.attackCooldown = 1 / derived.attackSpeed;
          const isMagicJob = job === 'mage' || job === 'priest';
          if (job === 'swordsman' || job === 'monk' || job === 'assassin') {
            this.swingComboStep = (this.swingComboStep + 1) % 2;
            const swingDur = Math.min(0.24, Math.max(0.14, this.attackCooldown * 0.78));
            this.swingAnimTimer = swingDur;
            this.startPlayerAnim(this.swingComboStep === 0 ? 'slash' : 'slash_alt', swingDur);
          } else if (job === 'archer') {
            const bowDur = Math.min(0.22, Math.max(0.14, this.attackCooldown * 0.78));
            this.swingAnimTimer = bowDur;
            this.startPlayerAnim('bow', bowDur);
          } else {
            this.castAnimTimer = 0.26;
            this.startPlayerAnim('cast', 0.26);
          }

          const baseStat = isMagicJob ? derived.matk : derived.atk;
          const isCrit = Math.random() * 100 < derived.critRate;
          let dmg = Math.round(baseStat * (0.95 + Math.random() * 0.2));
          if (isCrit) {
            dmg = Math.round(dmg * (1.9 * (1 + derived.critDamageBonus)));
            this.camShake = Math.max(this.camShake, 0.13);
            if (job === 'archer') {
              soundEngine.playBowShot(true);
            } else {
              soundEngine.playCrit();
            }
          } else if (job === 'archer') {
            soundEngine.playBowShot(false);
          } else if (job === 'mage') {
            soundEngine.playFireMagic();
          } else if (job === 'priest') {
            soundEngine.playHeal();
          } else {
            soundEngine.playSlash();
          }

          const imbue = this.saveState.activeArrowElement || 'neutral';
          const atkElement: ElementType =
            imbue !== 'neutral'
              ? imbue
              : job === 'mage'
                ? 'fire'
                : job === 'priest'
                  ? 'holy'
                  : 'neutral';
          const { mult: elMult, isAdvantage } = getElementMultiplier(atkElement, target.element);
          dmg = Math.round(dmg * elMult);
          if (target.isMvp && derived.bossDamageBonus > 0) {
            dmg = Math.round(dmg * (1 + derived.bossDamageBonus));
          }
          if (derived.spOnHit > 0) {
            this.saveState.sp = Math.min(derived.maxSp, this.saveState.sp + derived.spOnHit);
          }

          const elCol = ELEMENT_INFO[atkElement].color;
          if (job === 'swordsman' || job === 'monk' || job === 'assassin') {
            const arcCol =
              imbue !== 'neutral'
                ? elCol
                : job === 'monk'
                  ? '#fb923c'
                  : job === 'assassin'
                    ? '#c084fc'
                    : '#fbbf24';
            this.vfx.spawnSlashArc(this.playerPos, this.playerYaw, isCrit, arcCol);
            this.vfx.spawnHitBurst(target.mesh.position, isCrit, arcCol);
            soundEngine.playHitImpact(isCrit, false);
          } else if (job === 'archer') {
            this.vfx.spawnArrowProjectile(this.playerPos, target.mesh.position, isCrit, 1, elCol);
            const hitPos = target.mesh.position.clone();
            setTimeout(() => {
              if (!this.disposed) {
                this.vfx.spawnHitBurst(hitPos, isCrit, elCol);
                soundEngine.playHitImpact(isCrit, false);
              }
            }, 110);
          } else if (job === 'mage') {
            this.vfx.spawnMageFireball(this.playerPos, target.mesh.position, false);
            const hitPos = target.mesh.position.clone();
            setTimeout(() => {
              if (!this.disposed) {
                this.vfx.spawnHitBurst(hitPos, isCrit, imbue !== 'neutral' ? elCol : '#f97316');
                soundEngine.playHitImpact(isCrit, true);
              }
            }, 130);
          } else {
            this.vfx.spawnHolyLight(target.mesh.position);
            this.vfx.spawnHitBurst(target.mesh.position, isCrit, imbue !== 'neutral' ? elCol : '#fde047');
            soundEngine.playHitImpact(isCrit, true);
          }

          this.applyLifesteal(derived, isCrit ? 1.35 : 1.0);
          this.damageMonster(
            target,
            dmg,
            isCrit,
            this.saveState.customization.name,
            isCrit ? 'CRITICAL!' : undefined,
            isMagicJob,
            isAdvantage
          );

          // Mage Fireball splashes nearby enemies!
          if (job === 'mage') {
            this.monsters.forEach((other) => {
              if (
                !other.dead &&
                other.uid !== target.uid &&
                other.mesh.position.distanceTo(target.mesh.position) <= 2.5
              ) {
                const { mult: splashElMult, isAdvantage: splashAdv } = getElementMultiplier(atkElement, other.element);
                this.damageMonster(
                  other,
                  Math.round(dmg * 0.55 * splashElMult),
                  false,
                  this.saveState.customization.name,
                  'FIREBALL',
                  true,
                  splashAdv
                );
              }
            });
          }

          // Auto-Battle smart skill rotation (uses all unlocked 1–7 skills including cleanse & buffs!)
          if (this.saveState.settings.autoBattle && this.autoSkillStagger <= 0) {
            const jobSkills = SKILLS_BY_JOB[job];
            const tier = this.saveState.jobTier ?? 1;
            const hasDebuff = (Object.values(this.playerDebuffs) as number[]).some((v) => v > 0);
            const isSilenced = this.playerDebuffs.silence > 0;
            const healSkill = jobSkills.find((s) => s.isHeal && !s.buffType && (!s.requiredTier || tier >= s.requiredTier));
            const buffSkill = jobSkills.find((s) => s.buffType && (!s.requiredTier || tier >= s.requiredTier));

            if (
              healSkill &&
              (this.saveState.hp < derived.maxHp * 0.72 || (hasDebuff && healSkill.isCleanse)) &&
              (this.skillCooldowns[healSkill.id] || 0) <= 0 &&
              this.saveState.sp >= healSkill.spCost
            ) {
              this.triggerSkill(healSkill.hotkey);
              this.autoSkillStagger = 0.45;
            } else if (
              buffSkill &&
              buffSkill.buffType &&
              ((this.activeBuffTimers[buffSkill.buffType] ?? 0) <= 2 || (hasDebuff && buffSkill.isCleanse)) &&
              (this.skillCooldowns[buffSkill.id] || 0) <= 0 &&
              this.saveState.sp >= buffSkill.spCost
            ) {
              this.triggerSkill(buffSkill.hotkey);
              this.autoSkillStagger = 0.45;
            } else if (!isSilenced) {
              for (const hotkey of [5, 4, 6, 3, 2, 1, 7]) {
                const sk = jobSkills[hotkey - 1];
                if (
                  sk &&
                  !sk.isBuff &&
                  !sk.isHeal &&
                  (!sk.requiredTier || tier >= sk.requiredTier) &&
                  (this.skillCooldowns[sk.id] || 0) <= 0 &&
                  this.saveState.sp >= sk.spCost
                ) {
                  this.triggerSkill(hotkey);
                  this.autoSkillStagger = 0.42;
                  break;
                }
              }
            }
          }
        }
      } else if (this.saveState.settings.autoBattle && autoMode === 'stay') {
        const dx = this.autoAnchorPos.x - this.playerPos.x;
        const dz = this.autoAnchorPos.z - this.playerPos.z;
        const dA = Math.hypot(dx, dz);
        if (dA > 2.0) {
          this.moveWithCollision(
            this.playerPos,
            (dx / dA) * derived.moveSpeed * dt,
            (dz / dA) * derived.moveSpeed * dt,
            mapDef.bounds
          );
          this.playerYaw = Math.atan2(dx, dz);
          isMoving = true;
        }
      }
    } else if (this.moveTarget) {
      const dx = this.moveTarget.x - this.playerPos.x;
      const dz = this.moveTarget.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.35) {
        this.moveTarget = null;
      } else {
        this.moveWithCollision(
          this.playerPos,
          (dx / dist) * derived.moveSpeed * dt,
          (dz / dist) * derived.moveSpeed * dt,
          mapDef.bounds
        );
        this.playerYaw = Math.atan2(dx, dz);
        isMoving = true;
      }
    }

    const rideOffset = this.mountMesh ? 0.56 : 0;
    const animProgress =
      this.playerAnimTimer > 0 && this.playerAnimDuration > 0
        ? 1 - this.playerAnimTimer / this.playerAnimDuration
        : 0;
    this.playerChar.root.position.copy(this.playerPos);
    this.playerChar.root.rotation.y = this.playerYaw;
    this.animateCharacterLimbs(
      this.playerChar,
      isMoving,
      elapsed,
      this.swingAnimTimer > 0,
      this.castAnimTimer > 0,
      rideOffset,
      this.playerAnimAction,
      animProgress,
      this.saveState.customization.job
    );
    if (this.mountMesh) {
      this.mountMesh.position.y = isMoving ? Math.abs(Math.sin(elapsed * 14)) * 0.1 : Math.sin(elapsed * 3) * 0.02;
    }

    // Pet companion follow AI
    if (this.petMesh) {
      const targetPetX = this.playerPos.x - Math.sin(this.playerYaw) * 1.1 - Math.cos(this.playerYaw) * 1.15;
      const targetPetZ = this.playerPos.z - Math.cos(this.playerYaw) * 1.1 + Math.sin(this.playerYaw) * 1.15;
      this.petPos.x = THREE.MathUtils.damp(this.petPos.x, targetPetX, 5.5, rawDt);
      this.petPos.z = THREE.MathUtils.damp(this.petPos.z, targetPetZ, 5.5, rawDt);
      this.petMesh.position.set(this.petPos.x, Math.abs(Math.sin(elapsed * 5)) * 0.14, this.petPos.z);
      this.petMesh.rotation.y = this.playerYaw;
    }

    // 3D Quest / Navigation Arrow under player's feet
    this.updateNavArrow(elapsed);

    // 5. Portals Check
    for (const p of this.portals) {
      if (p.mesh.userData.ring) {
        (p.mesh.userData.ring as THREE.Mesh).rotation.z += dt * 1.4;
      }
      if (this.portalCooldown <= 0) {
        const d = Math.hypot(this.playerPos.x - p.x, this.playerPos.z - p.z);
        if (d < 2.6) {
          this.loadMap(p.targetMap, p.spawnX, p.spawnZ);
          return;
        }
      }
    }

    // 6. Monsters AI, Telegraphed Boss Skills, WoE Defenders & Respawn
    for (const m of this.monsters) {
      if (m.dead) {
        const canRespawn =
          (!mapDef.isInstance && !m.isWoeDefender) ||
          (this.saveState.mapId === 'guild_war' && this.woeActive && !this.woeCastleConquered && m.isWoeDefender);
        if (canRespawn) {
          m.respawnTimer -= rawDt;
          if (m.respawnTimer <= 0) {
            if (m.isWoeDefender) {
              m.dead = false;
              m.hp = m.maxHp;
              m.damageContributors = {};
              m.defenderSkillCd = 2.5;
              m.mesh.position.set(m.homeX, 0, m.homeZ);
              m.mesh.visible = true;
              this.vfx.spawnBlessingAura(m.mesh.position, 0.7);
            } else {
              const tpl = MONSTERS[m.templateId];
              const { hpScale, rewardScale } = this.getMvpScale(tpl);
              const scaledMaxHp = Math.round(tpl.maxHp * hpScale);
              m.dead = false;
              m.lv = tpl.isMvp ? Math.max(tpl.lv, this.saveState.baseLv + 5) : tpl.lv;
              m.hp = scaledMaxHp;
              m.maxHp = scaledMaxHp;
              m.atk = tpl.isMvp ? Math.round(tpl.atk * (1 + Math.max(0, this.saveState.baseLv - 20) * 0.03)) : tpl.atk;
              m.exp = Math.round(tpl.exp * rewardScale);
              m.jobExp = Math.round(tpl.jobExp * rewardScale);
              m.zenyMin = Math.round(tpl.zenyMin * rewardScale);
              m.zenyMax = Math.round(tpl.zenyMax * rewardScale);
              m.damageContributors = {};
              m.skillCd = 4.5;
              m.fightTime = 0;
              m.phase = 1;
              m.mesh.position.set(m.homeX, 0, m.homeZ);
              m.mesh.visible = true;
            }
          }
        }
        continue;
      }

      if (m.hitFlash > 0) {
        m.hitFlash = Math.max(0, m.hitFlash - rawDt);
        const flinch = m.hitFlash / 0.16;
        const scaleBump = m.templateId === 'woe_barricade' || m.templateId === 'emperium' ? 0.04 : 0.16;
        m.mesh.scale.set(1 + flinch * scaleBump, 1 - flinch * (scaleBump * 0.65), 1 + flinch * scaleBump);
      } else {
        m.mesh.scale.setScalar(1);
      }
      if (m.attackCd > 0) m.attackCd -= dt;

      // Guild War Fortress Barricades & Emperium are stationary structures
      if (m.templateId === 'woe_barricade' || m.templateId === 'emperium') {
        if (m.templateId === 'emperium') {
          m.mesh.rotation.y += rawDt * 0.45;
        }
        continue;
      }

      // Guild War Elite Defender AI (Deadlier stats, High-Class bursts, & Priest heals!)
      if (m.isWoeDefender && m.defenderChar && m.defenderJob) {
        const dJob = m.defenderJob;
        m.defenderSkillCd = Math.max(0, (m.defenderSkillCd ?? 3) - dt);
        let defMoving = false;
        let defSwinging = false;
        let defCasting = false;

        const dToPlayer = m.mesh.position.distanceTo(this.playerPos);

        if (dJob === 'priest' && m.defenderSkillCd <= 0 && dToPlayer < 45) {
          const injuredAlly = this.monsters.find(
            (other) => other.isWoeDefender && !other.dead && other.hp < other.maxHp * 0.82 && other.mesh.position.distanceTo(m.mesh.position) < 22
          );
          const emp = this.monsters.find((other) => other.templateId === 'emperium' && !other.dead && other.hp < other.maxHp);
          if (injuredAlly || emp) {
            m.defenderSkillCd = 4.5;
            defCasting = true;
            if (injuredAlly) {
              const healVal = Math.round(injuredAlly.maxHp * 0.16);
              injuredAlly.hp = Math.min(injuredAlly.maxHp, injuredAlly.hp + healVal);
              this.vfx.spawnHealPillar(injuredAlly.mesh.position, 0.75);
              this.emitFloatingNumber(injuredAlly.mesh.position, healVal, false, true, 'DEF HEAL', false, 2.5);
            } else if (emp) {
              const healVal = 5200;
              emp.hp = Math.min(emp.maxHp, emp.hp + healVal);
              this.vfx.spawnHealPillar(emp.mesh.position, 0.75);
            }
          }
        }

        if (dToPlayer < 32) {
          const dx = this.playerPos.x - m.mesh.position.x;
          const dz = this.playerPos.z - m.mesh.position.z;
          m.mesh.rotation.y = Math.atan2(dx, dz);
          const reach =
            dJob === 'swordsman' || dJob === 'monk' || dJob === 'assassin'
              ? 2.7
              : dJob === 'archer'
                ? 14.0
                : 11.5;
          if (dToPlayer > reach) {
            this.moveWithCollision(m.mesh.position, (dx / dToPlayer) * m.speed * dt, (dz / dToPlayer) * m.speed * dt, mapDef.bounds);
            defMoving = true;
          } else if (m.defenderSkillCd <= 0 && dJob !== 'priest') {
            m.defenderSkillCd = 3.4 + Math.random() * 1.1;
            defCasting = true;
            if (dJob === 'swordsman' || dJob === 'monk' || dJob === 'assassin') {
              this.vfx.spawnWeaponTrailRing(m.mesh.position, m.mesh.rotation.y, '#ef4444', 3.0, 0.75);
            } else if (dJob === 'archer') {
              this.vfx.spawnArrowProjectile(m.mesh.position, this.playerPos, true, 0.8, '#ef4444');
            } else {
              this.vfx.spawnLightningStorm(this.playerPos, 3.8, '#ef4444', 0.7);
            }
            if (this.dodgeIFrameTimer > 0) {
              this.emitFloatingNumber(this.playerPos, 0, true, true, 'EVADED!');
            } else {
              const rawDmg = Math.max(220, m.atk * 1.95 - derived.def * 0.42);
              const skillDmg = Math.max(120, Math.round(rawDmg * (1 - derived.dmgReducePct)));
              this.saveState.hp = Math.max(0, this.saveState.hp - skillDmg);
              const skillTag =
                dJob === 'swordsman'
                  ? 'BOWLING BASH!'
                  : dJob === 'archer'
                    ? 'SHARP SHOT!'
                    : dJob === 'monk'
                      ? 'ASURA FIST!'
                      : dJob === 'assassin'
                        ? 'CROSS IMPACT!'
                        : 'LORD VERMILION!';
              this.emitFloatingNumber(this.playerPos, skillDmg, true, false, skillTag);
              if (Math.random() < 0.28) {
                const debPool: DebuffType[] = ['armor_break', 'slow', 'bleed'];
                this.applyDebuff(debPool[Math.floor(Math.random() * debPool.length)], 5.5);
              }
              if (this.saveState.hp <= 0) {
                this.handlePlayerDefeat(derived);
                return;
              }
            }
          } else if (m.attackCd <= 0) {
            m.attackCd = dJob === 'archer' || dJob === 'assassin' ? 0.82 : 1.18;
            defSwinging = true;
            if (dJob === 'swordsman' || dJob === 'monk' || dJob === 'assassin') {
              this.vfx.spawnSlashArc(m.mesh.position, m.mesh.rotation.y, false, '#ef4444', 0.65);
            } else if (dJob === 'archer') {
              this.vfx.spawnArrowProjectile(m.mesh.position, this.playerPos, false, 0.65, '#f87171');
            } else if (dJob === 'mage') {
              this.vfx.spawnMageFireball(m.mesh.position, this.playerPos, false, 0.65);
            } else {
              this.vfx.spawnHolyLight(this.playerPos, 0.65);
            }
            if (this.dodgeIFrameTimer > 0) {
              this.emitFloatingNumber(this.playerPos, 0, false, true, 'EVADE!');
            } else {
              const rawDmg = Math.max(95, m.atk * 1.15 - derived.def * 0.38 + Math.random() * 45);
              const dmg = Math.max(45, Math.round(rawDmg * (1 - derived.dmgReducePct)));
              this.saveState.hp = Math.max(0, this.saveState.hp - dmg);
              this.emitFloatingNumber(this.playerPos, dmg, false, false);
              if (this.saveState.hp <= 0) {
                this.handlePlayerDefeat(derived);
                return;
              }
            }
          }
        }
        if (dToPlayer < 38) {
          this.animateCharacterLimbs(m.defenderChar, defMoving, elapsed, defSwinging, defCasting, 0, 'none', 0, dJob);
        }
        continue;
      }

      const distToPlayer = m.mesh.position.distanceTo(this.playerPos);
      const engaged =
        Object.keys(m.damageContributors).length > 0 || (m.aggressive && distToPlayer < 11);

      if (m.isMvp) {
        // MVP Boss NEVER focuses/locks onto our player character: targets AI allies/bots instead!
        let decoyTarget: THREE.Vector3 | null = null;
        let bestDecoyDist = 60;
        for (const ally of this.aiAllies) {
          const d = ally.char.root.position.distanceTo(m.mesh.position);
          if (d < bestDecoyDist) {
            bestDecoyDist = d;
            decoyTarget = ally.char.root.position;
          }
        }
        for (const bot of this.bots) {
          const d = bot.char.root.position.distanceTo(m.mesh.position);
          if (d < bestDecoyDist) {
            bestDecoyDist = d;
            decoyTarget = bot.char.root.position;
          }
        }

        if (engaged || decoyTarget) {
          m.fightTime += rawDt;
          if (m.phase === 1 && m.hp <= m.maxHp * 0.5) {
            m.phase = 2;
            this.vfx.spawnMagnumBreak(m.mesh.position);
            soundEngine.playMvpSpawn();
            this.callbacks.onChat({
              sender: 'MVP Alert',
              text: `⚠️ ${m.name} เข้าสู่ Phase 2 (Enrage)! สกิลบอสถี่และรุนแรงขึ้น รีบหลบวงแดง!`,
              type: 'mvp',
            });
          }

          m.skillCd -= rawDt;
          if (m.skillCd <= 0 && (distToPlayer < 32 || decoyTarget)) {
            m.skillCd = m.phase === 2 ? 4.8 : 6.4;
            const skillAnchor = decoyTarget ?? m.mesh.position;
            this.castBossTelegraphSkill(m, skillAnchor);
          }

          if (decoyTarget) {
            const dx = decoyTarget.x - m.mesh.position.x;
            const dz = decoyTarget.z - m.mesh.position.z;
            m.mesh.rotation.y = Math.atan2(dx, dz);
            if (bestDecoyDist > 3.4) {
              m.mesh.position.x += (dx / bestDecoyDist) * m.speed * dt;
              m.mesh.position.z += (dz / bestDecoyDist) * m.speed * dt;
            } else if (m.attackCd <= 0) {
              m.attackCd = 1.45;
              this.vfx.spawnSlashArc(m.mesh.position, m.mesh.rotation.y, false, '#ef4444');
              if (distToPlayer < 4.5 && this.dodgeIFrameTimer <= 0 && Math.random() < 0.35) {
                const shockPool: DebuffType[] = ['bleed', 'curse', 'slow'];
                this.applyDebuff(shockPool[Math.floor(Math.random() * shockPool.length)], 6);
              }
            }
          } else {
            // Patrol arena anchor instead of chasing the player
            const wanderX = m.homeX + Math.cos(elapsed * 0.45) * 4.5;
            const wanderZ = m.homeZ + Math.sin(elapsed * 0.45) * 4.5;
            const dx = wanderX - m.mesh.position.x;
            const dz = wanderZ - m.mesh.position.z;
            const wd = Math.hypot(dx, dz);
            if (wd > 0.5) {
              m.mesh.rotation.y = Math.atan2(dx, dz);
              m.mesh.position.x += (dx / wd) * m.speed * 0.6 * dt;
              m.mesh.position.z += (dz / wd) * m.speed * 0.6 * dt;
            }
          }
        }
      } else if (engaged && distToPlayer < 22) {
        const dx = this.playerPos.x - m.mesh.position.x;
        const dz = this.playerPos.z - m.mesh.position.z;
        m.mesh.rotation.y = Math.atan2(dx, dz);
        const reach = 2.1;
        if (distToPlayer > reach) {
          m.mesh.position.x += (dx / distToPlayer) * m.speed * dt;
          m.mesh.position.z += (dz / distToPlayer) * m.speed * dt;
        } else if (m.attackCd <= 0) {
          m.attackCd = 1.8;
          if (this.dodgeIFrameTimer > 0) {
            this.emitFloatingNumber(this.playerPos, 0, false, true, 'EVADE!');
          } else {
            const rawMobDmg = Math.max(16, m.atk - derived.def * 0.4 + Math.random() * 16);
            const dmg = Math.max(10, Math.round(rawMobDmg * (1 - derived.dmgReducePct)));
            this.saveState.hp = Math.max(0, this.saveState.hp - dmg);
            this.emitFloatingNumber(this.playerPos, dmg, false, false);
            if (m.lv >= 25 && Math.random() < 0.2) {
              const mobDebs: DebuffType[] = ['bleed', 'slow', 'curse'];
              this.applyDebuff(mobDebs[Math.floor(Math.random() * mobDebs.length)], 5);
            }
            if (this.saveState.hp <= 0) {
              this.handlePlayerDefeat(derived);
              return;
            }
          }
        }
      } else {
        // Gentle idle bounce/wander
        m.mesh.position.y =
          m.templateId === 'poring' || m.templateId === 'king_poring'
            ? Math.abs(Math.sin(elapsed * 4 + m.homeX)) * 0.25
            : 0;
      }

      // Volumetric bouncy jelly squash-and-stretch physics for Poring & King Poring
      if ((m.templateId === 'poring' || m.templateId === 'king_poring') && m.mesh.children[1]) {
        const modelNode = m.mesh.children[1];
        const baseScale = MONSTERS[m.templateId]?.scale || 1;
        const jPhase = elapsed * 5.2 + m.homeX;
        const jWave = Math.sin(jPhase);
        const sy = 1 + jWave * 0.095;
        const sxz = 1 / Math.sqrt(sy);
        modelNode.scale.set(baseScale * sxz, baseScale * sy, baseScale * sxz);
      }
    }

    // 6b. Update Pending Boss Telegraphed Skills
    for (let i = this.pendingBossSkills.length - 1; i >= 0; i--) {
      const sk = this.pendingBossSkills[i];
      sk.elapsed += rawDt;
      if (sk.elapsed >= sk.duration) {
        if (sk.shape === 'circle') {
          this.vfx.spawnBossDetonation(sk.x, sk.z, sk.radius, sk.color);
        } else {
          for (const d of [4, 9, 14]) {
            this.vfx.spawnBossDetonation(
              sk.x + Math.sin(sk.yaw) * d,
              sk.z + Math.cos(sk.yaw) * d,
              sk.width * 0.68,
              sk.color
            );
          }
        }
        soundEngine.playHeavySkill('fire');
        this.camShake = Math.max(this.camShake, 0.35);

        let hitPlayer = false;
        if (sk.shape === 'circle') {
          const dist = Math.hypot(this.playerPos.x - sk.x, this.playerPos.z - sk.z);
          hitPlayer = dist <= sk.radius + 0.35;
        } else {
          const dx = this.playerPos.x - sk.x;
          const dz = this.playerPos.z - sk.z;
          const sinY = Math.sin(sk.yaw);
          const cosY = Math.cos(sk.yaw);
          const forward = dx * sinY + dz * cosY;
          const side = dx * cosY - dz * sinY;
          hitPlayer =
            forward >= -0.4 &&
            forward <= sk.length + 0.4 &&
            Math.abs(side) <= sk.width * 0.5 + 0.35;
        }

        if (hitPlayer) {
          if (this.dodgeIFrameTimer > 0) {
            this.emitFloatingNumber(this.playerPos, 0, true, true, 'EVADED!');
            soundEngine.playHeal();
          } else {
            const heavyDmg = Math.max(120, Math.round(derived.maxHp * sk.damageRatio * (1 - derived.dmgReducePct * 0.65)));
            this.saveState.hp = Math.max(0, this.saveState.hp - heavyDmg);
            this.emitFloatingNumber(this.playerPos, heavyDmg, true, false, sk.skillName);
            if (sk.skillName.includes('Meteor')) {
              this.applyDebuff('bleed', 6);
              this.applyDebuff('curse', 6);
            } else if (sk.skillName.includes('Shadow')) {
              this.applyDebuff('slow', 6);
              this.applyDebuff('armor_break', 6);
            } else {
              this.applyDebuff('silence', 5);
              this.applyDebuff('armor_break', 6);
            }
            if (this.saveState.hp <= 0) {
              this.pendingBossSkills.splice(i, 1);
              this.handlePlayerDefeat(derived);
              return;
            }
          }
        }
        this.pendingBossSkills.splice(i, 1);
      }
    }

    // 7. Loot Pickups (Auto-pickup within 2.6m, or Pet Magnet within 16m!)
    const hasPet = Boolean(this.saveState.equippedPetId && this.saveState.equippedPetId !== 'none');
    for (let i = this.loots.length - 1; i >= 0; i--) {
      const loot = this.loots[i];
      loot.age += dt;
      loot.mesh.rotation.y += dt * 2.2;
      loot.mesh.position.y = Math.sin(elapsed * 4 + i) * 0.12;
      const d = Math.hypot(this.playerPos.x - loot.x, this.playerPos.z - loot.z);
      if (hasPet && d < 16 && d >= 2.6) {
        const pull = 12 * rawDt;
        loot.x += ((this.playerPos.x - loot.x) / d) * pull;
        loot.z += ((this.playerPos.z - loot.z) / d) * pull;
        loot.mesh.position.x = loot.x;
        loot.mesh.position.z = loot.z;
      }
      if (d < 2.6 || loot.age > 45) {
        if (d < 2.6) {
          soundEngine.playLoot();
          if (loot.zenyAmount) {
            this.saveState.zeny += loot.zenyAmount;
            this.callbacks.onLootItem('', loot.zenyAmount);
          } else if (loot.itemId) {
            this.callbacks.onLootItem(loot.itemId, 0);
          }
        }
        this.entitiesGroup.remove(loot.mesh);
        disposeObject3D(loot.mesh);
        this.loots.splice(i, 1);
      }
    }

    // 8. End-Game Scaled AI Adventurers & Guild War Vanguard Bots
    const activeMvp = this.monsters.find((m) => m.isMvp && !m.dead);
    const isWoeMap = this.saveState.mapId === 'guild_war';
    const botPowerBase = Math.max(240, Math.round(Math.max(derived.atk, derived.matk) * 0.42));
    this.bots.forEach((bot, idx) => {
      if (bot.attackCd > 0) bot.attackCd -= dt;
      if (bot.skillCd > 0) bot.skillCd -= dt;
      bot.emoticonTimer -= rawDt;
      if (bot.emoticonTimer <= 0) {
        bot.emoticonTimer = 5 + Math.random() * 8;
      }

      const bPos = bot.char.root.position;
      let moving = false;
      let swinging = false;
      const botTarget = isWoeMap ? this.findBotOrAllyTarget(bPos, 56) : activeMvp;

      if (botTarget) {
        const dx = botTarget.mesh.position.x - bPos.x;
        const dz = botTarget.mesh.position.z - bPos.z;
        const dist = Math.hypot(dx, dz);
        bot.char.root.rotation.y = Math.atan2(dx, dz);
        const stopDist =
          bot.job === 'swordsman' || bot.job === 'monk' || bot.job === 'assassin'
            ? 2.8
            : bot.job === 'archer'
              ? 11.5
              : 8.5;
        if (dist > stopDist) {
          this.moveWithCollision(bPos, (dx / dist) * 6.8 * dt, (dz / dist) * 6.8 * dt, mapDef.bounds);
          moving = true;
        } else if (bot.skillCd <= 0) {
          bot.skillCd = 4.8 + Math.random() * 1.5;
          swinging = true;
          const skDmg = Math.round(botPowerBase * 1.65);
          if (bot.job === 'swordsman') {
            this.vfx.spawnWeaponTrailRing(bPos, bot.char.root.rotation.y, '#38bdf8', 2.6, 0.5);
          } else if (bot.job === 'monk') {
            this.vfx.spawnAsuraImpact(botTarget.mesh.position, '#fb923c', 0.5);
          } else if (bot.job === 'assassin') {
            this.vfx.spawnPoisonNova(botTarget.mesh.position, 2.8, '#c084fc');
          } else if (bot.job === 'archer') {
            this.vfx.spawnArrowShower(botTarget.mesh.position, 3.2, 0.5, '#34d399');
          } else if (bot.job === 'mage') {
            this.vfx.spawnLightningStorm(botTarget.mesh.position, 3.5, '#a3e635', 0.5);
          } else {
            this.vfx.spawnHolyLight(botTarget.mesh.position, 0.5);
          }
          this.damageMonster(botTarget, skDmg, true, bot.name);
        } else if (bot.attackCd <= 0) {
          bot.attackCd = bot.job === 'archer' || bot.job === 'assassin' ? 0.58 + Math.random() * 0.25 : 0.95 + Math.random() * 0.35;
          swinging = true;
          const botDmg = Math.round(botPowerBase * (0.85 + Math.random() * 0.3));
          if (bot.job === 'swordsman' || bot.job === 'monk' || bot.job === 'assassin') {
            this.vfx.spawnSlashArc(
              bPos,
              bot.char.root.rotation.y,
              true,
              bot.job === 'monk' ? '#fb923c' : bot.job === 'assassin' ? '#c084fc' : '#fde047',
              0.5
            );
          } else if (bot.job === 'archer') {
            this.vfx.spawnArrowProjectile(bPos, botTarget.mesh.position, false, 0.5, '#4ade80');
          } else if (bot.job === 'mage') {
            this.vfx.spawnMageFireball(bPos, botTarget.mesh.position, false, 0.5);
          } else {
            this.vfx.spawnHolyLight(botTarget.mesh.position, 0.5);
          }
          this.damageMonster(botTarget, botDmg, false, bot.name);
        }
      } else {
        const dx = bot.targetX - bPos.x;
        const dz = bot.targetZ - bPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.8) {
          bot.waitTimer -= dt;
          if (bot.waitTimer <= 0) {
            const b = mapDef.bounds - 6;
            bot.targetX = (Math.random() - 0.5) * b * 1.4;
            bot.targetZ = (Math.random() - 0.5) * b * 1.4;
            bot.waitTimer = 1.5 + Math.random() * 3;
          }
        } else {
          this.moveWithCollision(bPos, (dx / dist) * 4.4 * dt, (dz / dist) * 4.4 * dt, mapDef.bounds);
          bot.char.root.rotation.y = Math.atan2(dx, dz);
          moving = true;
        }
      }
      this.animateCharacterLimbs(bot.char, moving, elapsed + idx, swinging, false, 0, 'none', 0, bot.job);
    });

    // 9. End-Game Party AI Companions (80-100% Player Power + Active Class 2 & Rebirth Tier 3 Skills!)
    const playerPower = Math.max(derived.atk, derived.matk);
    this.aiAllies.forEach((ally, idx) => {
      if (ally.attackCd > 0) ally.attackCd -= dt;
      if (ally.skillCd > 0) ally.skillCd -= dt;
      const aPos = ally.char.root.position;
      let moving = false;
      let swinging = false;
      let casting = false;

      if (ally.job === 'priest' && ally.skillCd <= 0 && this.saveState.hp < derived.maxHp * 0.8) {
        ally.skillCd = 4.2;
        casting = true;
        const healAmt = Math.round(derived.matk * 1.65 + 450 + this.saveState.baseLv * 55);
        this.saveState.hp = Math.min(derived.maxHp, this.saveState.hp + healAmt);
        this.vfx.spawnHealPillar(this.playerPos, 0.55);
        this.vfx.spawnBlessingAura(this.playerPos, 0.55);
        this.emitFloatingNumber(this.playerPos, healAmt, false, true, 'HIGH HEAL');
        this.aiAllies.forEach((other) => {
          other.hp = Math.min(other.maxHp, other.hp + healAmt);
        });
        soundEngine.playHeal();
      }

      const nearestMob = this.findBotOrAllyTarget(aPos, isWoeMap ? 48 : 24);
      if (nearestMob && !mapDef.isTown) {
        const dx = nearestMob.mesh.position.x - aPos.x;
        const dz = nearestMob.mesh.position.z - aPos.z;
        const dist = Math.hypot(dx, dz);
        ally.char.root.rotation.y = Math.atan2(dx, dz);
        const reach =
          ally.job === 'swordsman' || ally.job === 'monk' || ally.job === 'assassin'
            ? 2.6
            : ally.job === 'archer'
              ? 12.5
              : 10.0;
        if (dist > reach) {
          this.moveWithCollision(aPos, (dx / dist) * 7.2 * dt, (dz / dist) * 7.2 * dt, mapDef.bounds);
          moving = true;
        } else if (ally.skillCd <= 0) {
          ally.skillCd = ally.job === 'archer' || ally.job === 'assassin' ? 3.8 : 4.2;
          casting = true;
          const skillCenter = nearestMob.mesh.position.clone();
          const aoeHits = this.monsters.filter(
            (m) => !m.dead && m.mesh.position.distanceTo(skillCenter) <= 4.2
          );
          const skillRaw = Math.round(
            playerPower * (0.95 + Math.random() * 0.1) * 2.15 * (1 + derived.critDamageBonus * 0.65)
          );
          let skillTag = 'SPIRAL PIERCE!';
          if (ally.job === 'swordsman') {
            skillTag = 'SPIRAL PIERCE!';
            this.vfx.spawnWeaponTrailRing(aPos, ally.char.root.rotation.y, '#fde047', 3.0, 0.55);
            this.vfx.spawnAsuraImpact(skillCenter, '#fde047', 0.55);
          } else if (ally.job === 'monk') {
            skillTag = 'ASURA FIST!';
            this.vfx.spawnAsuraImpact(skillCenter, '#fb923c', 0.6);
          } else if (ally.job === 'assassin') {
            skillTag = 'CROSS IMPACT!';
            this.vfx.spawnPoisonNova(skillCenter, 3.6, '#c084fc');
          } else if (ally.job === 'archer') {
            skillTag = 'SHARP SHOOT!';
            this.vfx.spawnArrowShower(skillCenter, 3.8, 0.55, '#4ade80');
            this.vfx.spawnArrowProjectile(aPos, skillCenter, true, 0.55, '#fef08a');
          } else if (ally.job === 'mage') {
            skillTag = 'LORD VERMILION!';
            this.vfx.spawnLightningStorm(skillCenter, 4.4, '#a3e635', 0.55);
          } else {
            skillTag = 'MAGNUS EXORCISM!';
            this.vfx.spawnLightningStorm(skillCenter, 4.0, '#fde047', 0.55);
            this.vfx.spawnHolyLight(skillCenter, 0.55);
          }
          (aoeHits.length > 0 ? aoeHits.slice(0, 5) : [nearestMob]).forEach((victim, vIdx) => {
            this.damageMonster(
              victim,
              skillRaw,
              true,
              ally.name,
              vIdx === 0 ? skillTag : undefined,
              ally.job === 'mage' || ally.job === 'priest'
            );
          });
        } else if (ally.attackCd <= 0) {
          ally.attackCd =
            ally.job === 'archer' || ally.job === 'assassin'
              ? 0.48
              : ally.job === 'swordsman' || ally.job === 'monk'
                ? 0.72
                : 1.15;
          swinging = true;
          const isCrit =
            ally.job === 'swordsman' ||
            ally.job === 'assassin' ||
            Math.random() * 100 < Math.max(25, derived.critRate);
          const baseAllyHit = playerPower * (0.82 + Math.random() * 0.16);
          const allyDmg = Math.round(
            isCrit ? baseAllyHit * 1.75 * (1 + derived.critDamageBonus * 0.8) : baseAllyHit
          );
          if (ally.job === 'swordsman' || ally.job === 'monk' || ally.job === 'assassin') {
            this.vfx.spawnSlashArc(
              aPos,
              ally.char.root.rotation.y,
              isCrit,
              ally.job === 'monk' ? '#fb923c' : ally.job === 'assassin' ? '#c084fc' : '#fde047',
              0.55
            );
          } else if (ally.job === 'archer') {
            this.vfx.spawnArrowProjectile(aPos, nearestMob.mesh.position, isCrit, 0.55, '#4ade80');
          } else if (ally.job === 'mage') {
            this.vfx.spawnMageFireball(aPos, nearestMob.mesh.position, false, 0.55);
          } else {
            this.vfx.spawnHolyLight(nearestMob.mesh.position, 0.55);
          }
          this.damageMonster(
            nearestMob,
            allyDmg,
            isCrit,
            ally.name,
            isCrit ? 'ALLY CRIT!' : undefined,
            ally.job === 'mage' || ally.job === 'priest'
          );
        }
      } else {
        const fx = this.playerPos.x + (idx === 0 ? -2.4 : 2.4);
        const fz = this.playerPos.z + 2.2;
        const dx = fx - aPos.x;
        const dz = fz - aPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.7) {
          this.moveWithCollision(aPos, (dx / dist) * 6.8 * dt, (dz / dist) * 6.8 * dt, mapDef.bounds);
          ally.char.root.rotation.y = Math.atan2(dx, dz);
          moving = true;
        }
      }
      this.animateCharacterLimbs(ally.char, moving, elapsed + idx * 1.3, swinging, casting, 0, 'none', 0, ally.job);
    });

    // 10. P2P Remote Peers Interpolation
    this.peerSyncAccum += rawDt;
    if (this.broadcastChannel && this.peerSyncAccum >= 0.12) {
      this.peerSyncAccum = 0;
      this.broadcastChannel.postMessage({
        type: 'sync',
        peerId: this.peerId,
        custom: this.saveState.customization,
        lv: this.saveState.baseLv,
        hp: Math.round(this.saveState.hp),
        maxHp: derived.maxHp,
        sp: Math.round(this.saveState.sp),
        maxSp: derived.maxSp,
        mapId: this.saveState.mapId,
        x: this.playerPos.x,
        z: this.playerPos.z,
      });
    }
    this.remotePeers.forEach((peer, pid) => {
      if (performance.now() - peer.lastSeen > 8000) {
        this.entitiesGroup.remove(peer.char.root);
        disposeObject3D(peer.char.root);
        this.remotePeers.delete(pid);
        return;
      }
      peer.char.root.position.x = THREE.MathUtils.damp(peer.char.root.position.x, peer.targetX, 8, rawDt);
      peer.char.root.position.z = THREE.MathUtils.damp(peer.char.root.position.z, peer.targetZ, 8, rawDt);
    });

    // 11. Smooth Camera Follow
    this.camLookAt.x = THREE.MathUtils.damp(this.camLookAt.x, this.playerPos.x, 9, rawDt);
    this.camLookAt.y = THREE.MathUtils.damp(this.camLookAt.y, 1.15, 9, rawDt);
    this.camLookAt.z = THREE.MathUtils.damp(this.camLookAt.z, this.playerPos.z, 9, rawDt);

    const horiz = Math.cos(this.camPitch) * this.camDist;
    const vert = Math.sin(this.camPitch) * this.camDist;
    const shakeMag = this.camShake * 0.42;
    const shakeX = shakeMag > 0.002 ? (Math.random() - 0.5) * shakeMag : 0;
    const shakeY = shakeMag > 0.002 ? (Math.random() - 0.5) * shakeMag : 0;
    const shakeZ = shakeMag > 0.002 ? (Math.random() - 0.5) * shakeMag : 0;
    this.camera.position.set(
      this.camLookAt.x + Math.sin(this.camYaw) * horiz + shakeX,
      this.camLookAt.y + vert + shakeY,
      this.camLookAt.z + Math.cos(this.camYaw) * horiz + shakeZ
    );
    _v1.set(this.camLookAt.x + shakeX * 0.5, this.camLookAt.y + shakeY * 0.5, this.camLookAt.z + shakeZ * 0.5);
    this.camera.lookAt(_v1);

    // 12. Periodic HUD & Auto-Save Sync (15 Hz HUD, 4s Save)
    this.hudSyncAccum += rawDt;
    if (this.hudSyncAccum >= 0.065) {
      this.hudSyncAccum = 0;
      this.emitHudSnapshot(derived, elapsed);
    }

    this.saveAccum += rawDt;
    if (this.saveAccum >= 4.0) {
      this.saveAccum = 0;
      this.callbacks.onSaveRequest();
    }
  }

  private updateNavArrow(elapsed: number): void {
    let tx: number | null = null;
    let tz: number | null = null;

    if (this.autoPathTarget) {
      if (this.autoPathTarget.mapId !== this.saveState.mapId) {
        const directPortal = this.portals.find((p) => p.targetMap === this.autoPathTarget!.mapId);
        const chosen = directPortal || this.portals.find((p) => p.targetMap === 'prontera') || this.portals[0];
        if (chosen) {
          tx = chosen.x;
          tz = chosen.z;
        }
      } else {
        tx = this.autoPathTarget.x;
        tz = this.autoPathTarget.z;
      }
    } else {
      const completedQ = QUESTS.find((qd) => this.saveState.quests[qd.id]?.status === 'completed');
      const activeQ = QUESTS.find((qd) => this.saveState.quests[qd.id]?.status === 'active');
      const qDef = completedQ || activeQ;
      if (qDef) {
        if (completedQ) {
          const npc = this.npcs.find((n) => n.id === qDef.npcId);
          if (npc) {
            tx = npc.x;
            tz = npc.z;
          } else {
            const p = this.portals.find((pt) => pt.targetMap === 'prontera') || this.portals[0];
            if (p) {
              tx = p.x;
              tz = p.z;
            }
          }
        } else if (qDef.targetMapId && qDef.targetMapId !== this.saveState.mapId) {
          const p =
            this.portals.find((pt) => pt.targetMap === qDef.targetMapId) ||
            this.portals.find((pt) => pt.targetMap === 'prontera') ||
            this.portals[0];
          if (p) {
            tx = p.x;
            tz = p.z;
          }
        } else {
          const matchMob = this.monsters.find(
            (m) =>
              !m.dead &&
              (m.templateId === qDef.targetId || (qDef.targetType === 'kill_mvp' && m.isMvp))
          );
          if (matchMob) {
            tx = matchMob.mesh.position.x;
            tz = matchMob.mesh.position.z;
          }
        }
      } else {
        const boss = this.monsters.find((m) => m.isMvp && !m.dead);
        if (boss) {
          tx = boss.mesh.position.x;
          tz = boss.mesh.position.z;
        }
      }
    }

    if (tx !== null && tz !== null) {
      const dist = Math.hypot(tx - this.playerPos.x, tz - this.playerPos.z);
      if (dist > 2.2) {
        this.navArrowMesh.visible = true;
        this.navArrowMesh.position.set(this.playerPos.x, 0.08, this.playerPos.z);
        this.navArrowMesh.rotation.y = Math.atan2(tx - this.playerPos.x, tz - this.playerPos.z);
        const pulse = 1 + Math.sin(elapsed * 6) * 0.08;
        this.navArrowMesh.scale.setScalar(pulse);
        return;
      }
    }
    this.navArrowMesh.visible = false;
  }

  private emitHudSnapshot(derived: ReturnType<typeof computeDerivedStats>, elapsed: number): void {
    const mapDef = MAPS[this.saveState.mapId];
    const b = mapDef.bounds;
    const rect = this.renderer.domElement.getBoundingClientRect();

    const toScreen = (wx: number, wy: number, wz: number) => {
      _v1.set(wx, wy, wz).project(this.camera);
      if (_v1.z > 1) return null;
      return {
        x: ((_v1.x + 1) / 2) * rect.width,
        y: ((-_v1.y + 1) / 2) * rect.height,
      };
    };

    const blips: MinimapBlip[] = [
      { x: this.playerPos.x / b, z: this.playerPos.z / b, type: 'player' },
    ];
    this.portals.forEach((p) =>
      blips.push({
        x: p.x / b,
        z: p.z / b,
        type: 'portal',
        label: p.label,
        worldX: p.x,
        worldZ: p.z,
        targetMap: p.targetMap,
      })
    );
    this.npcs.forEach((n) => blips.push({ x: n.x / b, z: n.z / b, type: 'npc', worldX: n.x, worldZ: n.z }));
    this.aiAllies.forEach((a) =>
      blips.push({ x: a.char.root.position.x / b, z: a.char.root.position.z / b, type: 'ally' })
    );

    const monsterBars: HudSnapshot['monsterBars'] = [];
    let mvpAliveName: string | null = null;
    this.monsters.forEach((m) => {
      if (m.dead) return;
      if (m.isMvp) mvpAliveName = m.name;
      blips.push({
        x: m.mesh.position.x / b,
        z: m.mesh.position.z / b,
        type: m.isMvp ? 'mvp' : 'monster',
      });
      const dist = m.mesh.position.distanceTo(this.playerPos);
      if (dist < 24 || m.isMvp) {
        const barH = (m.mesh.userData.headHeight as number | undefined) ?? (m.isMvp ? 3.8 : 2.1);
        const sc = toScreen(m.mesh.position.x, barH, m.mesh.position.z);
        if (sc) {
          monsterBars.push({
            uid: m.uid,
            name: m.name,
            element: m.element,
            hpPct: (m.hp / m.maxHp) * 100,
            isMvp: m.isMvp,
            x: sc.x,
            y: sc.y,
          });
        }
      }
    });

    const npcLabels: HudSnapshot['npcLabels'] = [];
    this.npcs.forEach((n) => {
      const npcDef = NPCS.find((nd) => nd.id === n.id);
      if (!npcDef) return;
      const sc = toScreen(n.x, 2.35, n.z);
      if (sc) {
        npcLabels.push({ id: n.id, name: npcDef.name, title: npcDef.title, x: sc.x, y: sc.y });
      }
    });

    const emotes = ['/gg', '^^', '/lv', 'ลุย!', '/!', 'Heal pls'];
    const botEmoticons: HudSnapshot['botEmoticons'] = [];
    this.bots.slice(0, 6).forEach((bot, idx) => {
      if (Math.sin(elapsed * 0.7 + idx * 2) > 0.55) {
        const sc = toScreen(bot.char.root.position.x, 2.35, bot.char.root.position.z);
        if (sc) {
          botEmoticons.push({
            id: bot.id,
            text: activeEmoteText(this.monsters.some((m) => m.isMvp && !m.dead), emotes, idx),
            x: sc.x,
            y: sc.y,
          });
        }
      }
    });

    const targetMob = this.monsters.find((m) => m.uid === this.targetMonsterUid && !m.dead);
    const pScreen = toScreen(this.playerPos.x, 2.35, this.playerPos.z) || { x: rect.width / 2, y: rect.height / 2 - 80 };

    const partyMembers: PartyMemberState[] = [
      {
        id: 'player',
        name: this.saveState.customization.name,
        job: this.saveState.customization.job,
        lv: this.saveState.baseLv,
        hp: Math.round(this.saveState.hp),
        maxHp: derived.maxHp,
        sp: Math.round(this.saveState.sp),
        maxSp: derived.maxSp,
        isPlayer: true,
        mapId: this.saveState.mapId,
      },
      ...this.aiAllies.map((a) => ({
        id: a.id,
        name: a.name,
        job: a.job,
        lv: a.lv,
        hp: Math.round(a.hp),
        maxHp: a.maxHp,
        sp: Math.round(a.sp),
        maxSp: a.maxSp,
        isPlayer: false,
        isAiAlly: true,
        mapId: this.saveState.mapId,
      })),
      ...Array.from(this.remotePeers.values())
        .slice(0, 2)
        .map((r) => ({
          id: r.id,
          name: r.name,
          job: r.job,
          lv: r.lv,
          hp: r.hp,
          maxHp: r.maxHp,
          sp: r.sp,
          maxSp: r.maxSp,
          isPlayer: false,
          isRemote: true,
          mapId: r.mapId,
        })),
    ].slice(0, 3);

    const timeLabel =
      this.timeCycle < 0.55 ? 'กลางวัน (Day)' : this.timeCycle < 0.78 ? 'ยามเย็น (Sunset)' : 'กลางคืน (Night)';

    const activeBoss = this.monsters.find((m) => m.isMvp && !m.dead);
    const activeSkill = this.pendingBossSkills[0];
    const bossAlert = activeSkill
      ? {
          bossName: activeSkill.bossName,
          skillName: activeSkill.skillName,
          progress: Math.min(1, activeSkill.elapsed / activeSkill.duration),
          remainingSec: Math.max(0, activeSkill.duration - activeSkill.elapsed),
        }
      : null;

    const mvpBossHud = activeBoss
      ? {
          name: activeBoss.name,
          lv: activeBoss.lv,
          element: activeBoss.element,
          hp: activeBoss.hp,
          maxHp: activeBoss.maxHp,
          phase: activeBoss.phase,
          fightTimeSec: Math.floor(activeBoss.fightTime),
        }
      : null;

    const empMob = this.saveState.mapId === 'guild_war'
      ? this.monsters.find((m) => m.templateId === 'emperium')
      : undefined;
    const guildWarHud =
      this.saveState.mapId === 'guild_war'
        ? {
            active: this.woeActive,
            timeRemainingSec: Math.ceil(this.woeTimerSec),
            gatesRemaining: this.monsters.filter((m) => m.templateId === 'woe_barricade' && !m.dead).length,
            totalGates: 5,
            emperiumHp: empMob ? empMob.hp : 0,
            emperiumMaxHp: empMob ? empMob.maxHp : 420000,
            defendersAlive: this.monsters.filter((m) => m.isWoeDefender && !m.dead).length,
            defendersDefeated: this.woeDefendersDefeated,
            castleConquered: this.woeCastleConquered,
          }
        : null;

    this.callbacks.onHudSync({
      hp: Math.round(this.saveState.hp),
      maxHp: derived.maxHp,
      sp: Math.round(this.saveState.sp),
      maxSp: derived.maxSp,
      exp: this.saveState.exp,
      maxExp: this.saveState.maxExp,
      jobExp: this.saveState.jobExp,
      maxJobExp: this.saveState.maxJobExp,
      baseLv: this.saveState.baseLv,
      jobLv: this.saveState.jobLv,
      zeny: this.saveState.zeny,
      statPoints: this.saveState.statPoints,
      skillPoints: this.saveState.skillPoints ?? 0,
      lifestealPerHit: derived.lifestealPerHit,
      mapId: this.saveState.mapId,
      mvpTimerSec: Math.ceil(this.saveState.mvpTimerSec),
      mvpAliveName,
      targetInfo: targetMob
        ? {
            name: targetMob.name,
            lv: targetMob.lv,
            element: targetMob.element,
            hp: targetMob.hp,
            maxHp: targetMob.maxHp,
            isMvp: targetMob.isMvp,
          }
        : null,
      skillCooldowns: { ...this.skillCooldowns },
      blessingTimer: Math.max(this.blessingTimer, this.activeBuffTimers.blessing ?? 0),
      activeBuffs: (Object.keys(this.activeBuffTimers) as SkillBuffType[])
        .filter((b) => this.activeBuffTimers[b] > 0)
        .map((b) => {
          const sk = SKILLS_BY_JOB[this.saveState.customization.job].find((s) => s.buffType === b);
          return {
            id: b,
            label: sk ? sk.name : b.toUpperCase(),
            remainingSec: this.activeBuffTimers[b],
            color: sk?.color || '#fbbf24',
          };
        }),
      debuffs: (Object.keys(this.playerDebuffs) as DebuffType[])
        .filter((d) => this.playerDebuffs[d] > 0)
        .map((d) => ({
          id: d,
          label: DEBUFF_META[d].label,
          desc: DEBUFF_META[d].desc,
          color: DEBUFF_META[d].color,
          remainingSec: this.playerDebuffs[d],
        })),
      timeOfDayLabel: timeLabel,
      instanceWave: this.instanceWave,
      instanceMaxWaves: this.instanceMaxWaves,
      towerFloor: this.saveState.mapId === 'endless_tower' ? this.saveState.towerFloor || 1 : undefined,
      towerCleared: this.saveState.mapId === 'endless_tower' ? this.towerClearedFlag : undefined,
      navLabel: this.autoPathTarget?.label || null,
      isMounted: Boolean(this.saveState.isMounted && this.saveState.equippedMountId !== 'none'),
      inCombat: this.inCombatTimer > 0,
      partyMembers,
      minimapBlips: blips,
      botEmoticons,
      npcLabels,
      monsterBars,
      playerOverlayPos: pScreen,
      dodgeCooldown: this.dodgeCooldown,
      bossAlert,
      mvpBossHud,
      guildWar: guildWarHud,
    });
  }

  private castBossTelegraphSkill(boss: ActiveMonster, targetPos: THREE.Vector3): void {
    const roll = Math.random();
    const isPhase2 = boss.phase === 2;
    const damageRatio = isPhase2 ? 0.42 : 0.34;
    const bx = boss.mesh.position.x;
    const bz = boss.mesh.position.z;
    const tx = targetPos.x + (Math.random() - 0.5) * 3.5;
    const tz = targetPos.z + (Math.random() - 0.5) * 3.5;

    if (roll < 0.36) {
      // 1. Hellfire Meteor Circle around boss's target area (not locked onto player)
      const radius = isPhase2 ? 6.6 : 5.6;
      const duration = isPhase2 ? 1.9 : 2.25;
      this.vfx.spawnBossCircleTelegraph(tx, tz, radius, duration);
      this.pendingBossSkills.push({
        id: `bs_${Date.now()}_${Math.random()}`,
        bossUid: boss.uid,
        bossName: boss.name,
        skillName: 'Hellfire Meteor (อุกกาบาตเพลิง)',
        shape: 'circle',
        x: tx,
        z: tz,
        radius,
        yaw: 0,
        width: 0,
        length: 0,
        elapsed: 0,
        duration,
        damageRatio,
        color: '#ef4444',
      });
    } else if (roll < 0.7) {
      // 2. Shadow Charge Line Telegraph aimed toward boss's current target
      const yaw = Math.atan2(tx - bx, tz - bz);
      const width = 3.8;
      const length = 17;
      const duration = isPhase2 ? 1.65 : 1.95;
      this.vfx.spawnBossLineTelegraph(bx, bz, yaw, width, length, duration);
      this.pendingBossSkills.push({
        id: `bs_${Date.now()}_${Math.random()}`,
        bossUid: boss.uid,
        bossName: boss.name,
        skillName: 'Shadow Charge (พุ่งทะลวงสายฟ้า)',
        shape: 'line',
        x: bx,
        z: bz,
        radius: 0,
        yaw,
        width,
        length,
        elapsed: 0,
        duration,
        damageRatio,
        color: '#f97316',
      });
    } else {
      // 3. Abyssal Triple Eruption
      const duration = isPhase2 ? 2.1 : 2.4;
      const offsets: [number, number][] = [
        [0, 0],
        [5.4, -3.2],
        [-5.4, 3.2],
      ];
      offsets.forEach(([ox, oz]) => {
        const cx = tx + ox;
        const cz = tz + oz;
        this.vfx.spawnBossCircleTelegraph(cx, cz, 4.2, duration);
        this.pendingBossSkills.push({
          id: `bs_${Date.now()}_${Math.random()}`,
          bossUid: boss.uid,
          bossName: boss.name,
          skillName: 'Abyssal Eruption (วงเวทพสุธากัมปนาท)',
          shape: 'circle',
          x: cx,
          z: cz,
          radius: 4.2,
          yaw: 0,
          width: 0,
          length: 0,
          elapsed: 0,
          duration,
          damageRatio: damageRatio * 0.9,
          color: '#dc2626',
        });
      });
    }
    soundEngine.playIceMagic();
  }

  private handlePlayerDefeat(derived: ReturnType<typeof computeDerivedStats>): void {
    this.saveState.hp = derived.maxHp;
    this.saveState.sp = derived.maxSp;
    this.cleanseDebuffs(true);
    if (this.saveState.mapId === 'guild_war' && this.woeActive) {
      this.playerPos.set(0, 0, 27);
      this.playerChar.root.position.copy(this.playerPos);
      this.moveTarget = null;
      this.targetMonsterUid = null;
      this.dodgeIFrameTimer = 2.0;
      this.vfx.spawnHealPillar(this.playerPos);
      this.callbacks.onChat({
        sender: 'War of Emperium',
        text: '💫 คุณถูกฝ่ายป้องกันตีถอยกลับไปตั้งหลักหน้าประตูเมืองปราสาท! (HP ฟื้นเต็ม 100% ลุยต่อได้เลย!)',
        type: 'system',
      });
      return;
    }
    this.callbacks.onChat({
      sender: 'System',
      text: 'คุณหมดสติในการต่อสู้! เทพธิดา Valkyrie พากลับมาฟื้นฟูที่เมือง Prontera',
      type: 'system',
    });
    this.loadMap('prontera', 0, 8);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindEvents();
    if (this.broadcastChannel) {
      this.broadcastChannel.close();
    }
    this.vfx.dispose();
    this.composer?.dispose();
    disposeObject3D(this.scene);
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

function activeEmoteText(mvpActive: boolean, emotes: string[], idx: number): string {
  if (mvpActive) return idx % 2 === 0 ? 'MVP!' : 'รุมตีบอส!';
  return emotes[idx % emotes.length];
}
