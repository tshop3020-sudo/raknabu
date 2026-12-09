import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  computeDerivedStats,
  ITEM_CATALOG,
  MAPS,
  MONSTERS,
  NPCS,
  SKILLS_BY_JOB,
} from './data';
import { soundEngine } from './audio';
import {
  ArticulatedCharacter,
  buildArchedBridge,
  buildCharacterMesh,
  buildFantasyTree,
  buildFlowerBush,
  buildLanternPost,
  buildLootDropMesh,
  buildMedievalHouse,
  buildMonsterMesh,
  buildNpcMarker,
  buildPronteraFountain,
  buildRockCluster,
  buildStoneArchRuin,
  buildWarpPortal,
} from './models';
import { createGroundTexture, createWaterTexture } from './textures';
import {
  CharacterCustomization,
  ChatMessage,
  CoreStats,
  FloatingDamage,
  GameItem,
  GameSettings,
  HeadgearId,
  JobClass,
  MapId,
  MinimapBlip,
  PartyMemberState,
  QuestProgress,
  SaveState,
} from './types';
import { disposeObject3D, VfxManager } from './vfx';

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
  onChat: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  onOpenNpc: (npcId: string) => void;
  onLootItem: (itemId: string, zeny: number) => void;
  onQuestProgress: (type: 'kill_monster' | 'kill_mvp', targetId: string) => void;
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
  mapId: MapId;
  mvpTimerSec: number;
  mvpAliveName: string | null;
  targetInfo: {
    name: string;
    lv: number;
    hp: number;
    maxHp: number;
    isMvp: boolean;
  } | null;
  skillCooldowns: Record<string, number>;
  blessingTimer: number;
  timeOfDayLabel: string;
  instanceWave: number;
  instanceMaxWaves: number;
  partyMembers: PartyMemberState[];
  minimapBlips: MinimapBlip[];
  botEmoticons: { id: string; text: string; x: number; y: number }[];
  npcLabels: { id: string; name: string; title: string; x: number; y: number }[];
  monsterBars: {
    uid: string;
    name: string;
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
    hp: number;
    maxHp: number;
    phase: number;
    fightTimeSec: number;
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
  private vfx: VfxManager;
  private raycaster = new THREE.Raycaster();
  private clock = new THREE.Clock();

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  private mapGroup = new THREE.Group();
  private entitiesGroup = new THREE.Group();
  private waterTexture: THREE.CanvasTexture | null = null;
  private animatableProps: THREE.Object3D[] = [];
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
  private slowMoTimer = 0;
  private timeCycle = 0.35; // 0..1 day-night
  private instanceWave = 0;
  private instanceMaxWaves = 3;
  private hudSyncAccum = 0;
  private saveAccum = 0;
  private nextDamageId = 1;
  private portalCooldown = 0;
  private aiPartyEnabled = false;
  private roomCode: string | null = null;
  private broadcastChannel: BroadcastChannel | null = null;
  private peerId = `p_${Math.random().toString(36).slice(2, 9)}`;
  private peerSyncAccum = 0;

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
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#7cc4fa', 0.011);
    this.scene.add(this.mapGroup, this.entitiesGroup);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.5,
      220
    );

    // Balanced 3-Point Lighting Rig (<= 1 shadow caster)
    this.hemiLight = new THREE.HemisphereLight('#bae6fd', '#3f6212', 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff5db', 1.45);
    this.sunLight.position.set(28, 42, 24);
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 110;
    const d = 38;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight('#93c5fd', 0.45);
    this.rimLight.position.set(-24, 18, -28);
    this.scene.add(this.rimLight);

    this.vfx = new VfxManager(this.scene);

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
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, maxDpr));

    const shadowsOn = !this.isSoftwareGl && quality !== 'low';
    this.renderer.shadowMap.enabled = shadowsOn;
    this.renderer.shadowMap.type =
      quality === 'high' ? THREE.PCFSoftShadowMap : THREE.BasicShadowMap;
    this.sunLight.castShadow = shadowsOn;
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
    const customChanged =
      JSON.stringify(this.saveState.customization) !== JSON.stringify(next.customization) ||
      this.saveState.equippedHeadgearId !== next.equippedHeadgearId ||
      this.saveState.equippedWeaponId !== next.equippedWeaponId;
    this.saveState = next;
    if (customChanged) {
      this.rebuildPlayerMesh();
    }
  }

  public setJoystick(x: number, y: number): void {
    this.joystickVec.set(x, y);
  }

  public rebuildPlayerMesh(): void {
    if (this.playerChar) {
      this.entitiesGroup.remove(this.playerChar.root);
      disposeObject3D(this.playerChar.root);
    }
    const weapon = this.saveState.inventory.find(
      (i) => i.id === this.saveState.equippedWeaponId
    );
    const custom: CharacterCustomization = {
      ...this.saveState.customization,
      headgear: this.saveState.equippedHeadgearId,
    };
    this.playerChar = buildCharacterMesh(custom, weapon?.refine ?? 0);
    this.playerChar.root.position.copy(this.playerPos);
    this.playerChar.root.rotation.y = this.playerYaw;
    this.entitiesGroup.add(this.playerChar.root);
  }

  public loadMap(mapId: MapId, spawnX = 0, spawnZ = 0): void {
    const mapDef = MAPS[mapId];
    this.saveState.mapId = mapId;
    soundEngine.setCombatMode(!mapDef.isTown);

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
        color: '#b6ae9b',
        roughness: 0.82,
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
      this.spawnAmbientParticles('#fef08a', 70, b);
    } else if (mapId === 'prontera_field') {
      // Dirt pathway leading across the field & bridge
      const pathMat = new THREE.MeshStandardMaterial({ color: '#c4b18e', roughness: 0.94 });
      const pathMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.2, b * 1.78), pathMat);
      pathMesh.rotation.x = -Math.PI / 2;
      pathMesh.position.set(0, 0.015, 0);
      pathMesh.receiveShadow = true;
      this.mapGroup.add(pathMesh);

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

      // Perimeter trees, 3D Instanced Grass Tufts & Floating Pollen
      this.spawnPerimeterTrees(b, 38, false);
      this.spawnGrassInstanced(b - 3, 280, 4);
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

    // Floating Clouds in outdoor maps
    if (mapDef.groundTheme !== 'dungeon') {
      const cloudMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.9,
        transparent: true,
        opacity: 0.85,
      });
      for (let i = 0; i < 8; i++) {
        const cg = new THREE.Group();
        for (let k = 0; k < 3; k++) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(2.2 - k * 0.4, 10, 8), cloudMat);
          puff.position.set((k - 1) * 1.8, k === 1 ? 0.5 : 0, 0);
          puff.scale.set(1.4, 0.7, 1.1);
          cg.add(puff);
        }
        cg.position.set((i - 4) * 18, 28 + (i % 3) * 3, -35 + (i % 4) * 20);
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

    // Monsters or Dungeon Instance Waves
    if (mapDef.isInstance) {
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
    }

    // Player spawn
    this.playerPos.set(spawnX, 0, spawnZ);
    this.playerChar.root.position.copy(this.playerPos);
    this.camLookAt.copy(this.playerPos);

    this.rebuildBots();
    this.rebuildAiAllies();
    this.updateNpcQuestMarkers();
    this.callbacks.onChat({
      sender: 'System',
      text: `เดินทางมาถึง ${mapDef.thaiName} (${mapDef.levelRange})`,
      type: 'system',
    });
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

    const mob: ActiveMonster = {
      uid,
      templateId,
      name: tpl.name,
      lv: tpl.lv,
      hp: tpl.maxHp,
      maxHp: tpl.maxHp,
      atk: tpl.atk,
      exp: tpl.exp,
      jobExp: tpl.jobExp,
      zenyMin: tpl.zenyMin,
      zenyMax: tpl.zenyMax,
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

  public summonMvpBossNow(): void {
    const mapDef = MAPS[this.saveState.mapId];
    if (mapDef.isTown) {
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
    const count = Math.max(0, Math.min(15, this.saveState.settings.botCount));
    const jobs: JobClass[] = ['swordsman', 'mage', 'priest'];
    const hairs = ['#f4c842', '#dc2626', '#2563eb', '#f472b6', '#e2e8f0', '#10b981'];
    const outfits = ['#1d4ed8', '#b91c1c', '#047857', '#6d28d9', '#b45309'];
    const headgears: HeadgearId[] = ['poring_hat', 'cat_ears', 'ribbon', 'crown', 'angel_halo', 'none'];
    const names = [
      'KnightZero', 'AcolyteMia', 'WizKael', 'PoringLover', 'SoraTH',
      'BaphoHunter', 'ValkyrieIce', 'KafraFan', 'CritMaster', 'HealerLuna',
      'PronteraBoy', 'PayonFox', 'MidgardAce', 'NovaMage', 'RuneBlade',
    ];
    const bounds = MAPS[this.saveState.mapId].bounds - 6;

    for (let i = 0; i < count; i++) {
      const job = jobs[i % jobs.length];
      const char = buildCharacterMesh({
        name: names[i % names.length],
        job,
        hairStyle: i % 2 === 0 ? 'spiky' : 'twintail',
        hairColor: hairs[i % hairs.length],
        outfitColor: outfits[i % outfits.length],
        skinTone: '#fde2cf',
        headgear: headgears[i % headgears.length],
      });
      const bx = (Math.random() - 0.5) * bounds * 1.4;
      const bz = (Math.random() - 0.5) * bounds * 1.4;
      char.root.position.set(bx, 0, bz);
      this.entitiesGroup.add(char.root);
      this.bots.push({
        id: `bot_${i}`,
        name: names[i % names.length],
        job,
        char,
        targetX: (Math.random() - 0.5) * bounds * 1.2,
        targetZ: (Math.random() - 0.5) * bounds * 1.2,
        waitTimer: Math.random() * 2,
        attackCd: Math.random(),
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

  private rebuildAiAllies(): void {
    this.aiAllies.forEach((a) => {
      this.entitiesGroup.remove(a.char.root);
      disposeObject3D(a.char.root);
    });
    this.aiAllies = [];
    if (!this.aiPartyEnabled) return;

    const allJobs: JobClass[] = ['swordsman', 'mage', 'priest'];
    const partnerJobs = allJobs.filter((j) => j !== this.saveState.customization.job);
    const namesByJob: Record<JobClass, string> = {
      swordsman: 'Sir Leon (AI)',
      mage: 'Aria (AI)',
      priest: 'Sister Elly (AI)',
    };
    const outfits: Record<JobClass, string> = {
      swordsman: '#b91c1c',
      mage: '#1d4ed8',
      priest: '#b45309',
    };
    const headgears: Record<JobClass, HeadgearId> = {
      swordsman: 'devil_horns',
      mage: 'ribbon',
      priest: 'angel_halo',
    };

    partnerJobs.forEach((job, idx) => {
      const char = buildCharacterMesh({
        name: namesByJob[job],
        job,
        hairStyle: job === 'swordsman' ? 'spiky' : 'long',
        hairColor: job === 'swordsman' ? '#dc2626' : job === 'mage' ? '#2563eb' : '#f4c842',
        outfitColor: outfits[job],
        skinTone: '#fde2cf',
        headgear: headgears[job],
      });
      char.root.position.set(this.playerPos.x + (idx === 0 ? -2.2 : 2.2), 0, this.playerPos.z - 2);
      this.entitiesGroup.add(char.root);
      const maxHp = 950 + this.saveState.baseLv * 110;
      const maxSp = 220 + this.saveState.baseLv * 15;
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
        skillCd: 2,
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

  private getDerived() {
    return computeDerivedStats(
      this.saveState.customization.job,
      this.saveState.baseLv,
      this.saveState.stats,
      this.saveState.inventory,
      this.saveState.equippedWeaponId,
      this.saveState.equippedHeadgearId,
      this.blessingTimer > 0
    );
  }

  public triggerBasicAttack(): void {
    soundEngine.unlock();
    const target = this.findAttackTarget(14);
    if (!target) {
      // Swing in place for responsiveness
      this.swingAnimTimer = 0.25;
      this.vfx.spawnSlashArc(this.playerPos, this.playerYaw, false);
      soundEngine.playSlash();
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

    const derived = this.getDerived();
    this.saveState.sp -= skill.spCost;
    this.skillCooldowns[skill.id] = skill.cooldown;
    this.castAnimTimer = 0.35;

    if (skill.isHeal) {
      const healAmount = Math.round(derived.matk * skill.multiplier + 250);
      this.saveState.hp = Math.min(derived.maxHp, this.saveState.hp + healAmount);
      this.vfx.spawnHealPillar(this.playerPos);
      this.emitFloatingNumber(this.playerPos, healAmount, false, true, 'HEAL!');
      this.aiAllies.forEach((ally) => {
        ally.hp = Math.min(ally.maxHp, ally.hp + healAmount);
        this.vfx.spawnHealPillar(ally.char.root.position);
      });
      soundEngine.playHeal();
      return;
    }

    if (skill.isBuff) {
      this.blessingTimer = 20;
      this.vfx.spawnBlessingAura(this.playerPos);
      this.aiAllies.forEach((ally) => this.vfx.spawnBlessingAura(ally.char.root.position));
      soundEngine.playHeal();
      this.callbacks.onChat({
        sender: 'Skill',
        text: 'ใช้ Blessing! พลังโจมตีและความเร็วเพิ่มขึ้น 20 วินาที',
        type: 'combat',
      });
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

    // Spawn Skill Visuals
    if (skill.id === 'bash') {
      this.vfx.spawnSlashArc(this.playerPos, this.playerYaw, true, '#f97316');
      soundEngine.playCrit();
    } else if (skill.id === 'magnum_break') {
      this.vfx.spawnMagnumBreak(this.playerPos);
      center.copy(this.playerPos);
      soundEngine.playFireMagic();
    } else if (skill.id === 'sonic_blow') {
      for (let h = 0; h < 3; h++) {
        setTimeout(() => {
          if (!this.disposed) this.vfx.spawnSlashArc(this.playerPos, this.playerYaw + (h - 1) * 0.4, true);
        }, h * 80);
      }
      soundEngine.playCrit();
    } else if (skill.id === 'fire_bolt') {
      this.vfx.spawnFireBolt(center);
      soundEngine.playFireMagic();
    } else if (skill.id === 'storm_gust') {
      this.vfx.spawnStormGust(center, skill.aoeRadius);
      soundEngine.playIceMagic();
    } else if (skill.id === 'meteor_storm') {
      this.vfx.spawnMeteorStorm(center, skill.aoeRadius);
      soundEngine.playFireMagic();
    } else if (skill.id === 'holy_light') {
      this.vfx.spawnHolyLight(center);
      soundEngine.playHeal();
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

    victims.forEach((m) => {
      for (let h = 0; h < skill.hits; h++) {
        const delay = h * 110;
        setTimeout(() => {
          if (this.disposed || m.dead) return;
          const isMagic = this.saveState.customization.job !== 'swordsman';
          const baseStat = isMagic ? derived.matk : derived.atk;
          const forceCrit =
            this.saveState.customization.job === 'swordsman' || Math.random() * 100 < derived.critRate;
          let dmg = Math.round(baseStat * skill.multiplier * (0.92 + Math.random() * 0.16));
          if (forceCrit) {
            dmg = Math.round(dmg * 1.75);
            if (derived.critFloor > 0) {
              dmg = Math.max(derived.critFloor, dmg);
            }
          }
          this.damageMonster(m, dmg, forceCrit, this.saveState.customization.name, skill.name);
        }, delay);
      }
    });
  }

  private findAttackTarget(maxRange: number): ActiveMonster | null {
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
      const d = m.mesh.position.distanceTo(this.playerPos);
      if (d < bestD) {
        bestD = d;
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
    skillLabel?: string
  ): void {
    _proj.set(worldPos.x, worldPos.y + 1.9, worldPos.z);
    _proj.project(this.camera);
    if (_proj.z > 1) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const sx = ((_proj.x + 1) / 2) * rect.width;
    const sy = ((-_proj.y + 1) / 2) * rect.height;
    this.hitComboCounter = (this.hitComboCounter + 1) % 4;
    this.callbacks.onFloatingDamage({
      id: this.nextDamageId++,
      x: sx + (Math.random() - 0.5) * 28,
      y: sy - this.hitComboCounter * 16,
      amount,
      isCrit,
      isHeal,
      skillLabel,
      offsetIndex: this.hitComboCounter,
    });
  }

  private damageMonster(
    m: ActiveMonster,
    dmg: number,
    isCrit: boolean,
    attackerName: string,
    skillLabel?: string
  ): void {
    if (m.dead) return;
    let finalDmg = dmg;
    if (m.isMvp) {
      const isPlayerCritFloor =
        attackerName === this.saveState.customization.name &&
        isCrit &&
        this.saveState.customization.job === 'swordsman';
      const armorMul = m.phase === 2 ? 0.66 : 0.78;
      finalDmg = Math.max(25, Math.round(dmg * armorMul));
      if (isPlayerCritFloor) {
        finalDmg = Math.max(1500, finalDmg);
      }
    }
    m.hp = Math.max(0, m.hp - finalDmg);
    m.hitFlash = 0.14;
    m.damageContributors[attackerName] = (m.damageContributors[attackerName] || 0) + finalDmg;

    this.emitFloatingNumber(m.mesh.position, finalDmg, isCrit, false, skillLabel);

    if (m.hp <= 0) {
      this.handleMonsterDeath(m);
    }
  }

  private handleMonsterDeath(m: ActiveMonster): void {
    m.dead = true;
    m.mesh.visible = false;
    m.respawnTimer = m.isMvp ? 300 : 7;
    if (this.targetMonsterUid === m.uid) {
      this.targetMonsterUid = null;
    }

    // EXP & Job EXP (shared boost when in party)
    const partyBonus = 1 + this.aiAllies.length * 0.12;
    this.grantExp(Math.round(m.exp * partyBonus), Math.round(m.jobExp * partyBonus));
    this.callbacks.onQuestProgress('kill_monster', m.templateId);

    if (m.isMvp) {
      this.callbacks.onQuestProgress('kill_mvp', 'any_mvp');
      this.slowMoTimer = 1.65;
      this.vfx.spawnMvpExplosion(m.mesh.position);
      soundEngine.playMvpVictory();

      // Determine top damage contributor for MVP banner
      let topName = this.saveState.customization.name;
      let topDmg = -1;
      for (const [name, total] of Object.entries(m.damageContributors)) {
        if (total > topDmg) {
          topDmg = total;
          topName = name;
        }
      }
      this.callbacks.onMvpBanner(topName, m.name);
      this.callbacks.onChat({
        sender: 'MVP',
        text: `🏆 ${topName} เป็น MVP ผู้ทำดาเมจสูงสุดในการปราบ ${m.name}! ไอเทมตกเต็มพื้น!`,
        type: 'mvp',
      });
    }

    // Drop Zeny + Loot items onto the ground
    const zenyDrop = Math.round(m.zenyMin + Math.random() * (m.zenyMax - m.zenyMin));
    this.spawnLoot(m.mesh.position.x, m.mesh.position.z, undefined, zenyDrop);

    const tpl = MONSTERS[m.templateId];
    const dropRolls = m.isMvp ? 3 : 1;
    for (let r = 0; r < dropRolls; r++) {
      tpl.drops.forEach((d) => {
        if (Math.random() <= d.chance) {
          const ox = (Math.random() - 0.5) * (m.isMvp ? 4.5 : 1.6);
          const oz = (Math.random() - 0.5) * (m.isMvp ? 4.5 : 1.6);
          this.spawnLoot(m.mesh.position.x + ox, m.mesh.position.z + oz, d.itemId);
        }
      });
    }

    // Check Dungeon Instance Wave progression
    const mapDef = MAPS[this.saveState.mapId];
    if (mapDef.isInstance) {
      const anyAlive = this.monsters.some((mob) => !mob.dead);
      if (!anyAlive) {
        if (this.instanceWave < this.instanceMaxWaves) {
          this.instanceWave++;
          setTimeout(() => {
            if (!this.disposed && MAPS[this.saveState.mapId].isInstance) {
              this.spawnInstanceWave(this.saveState.mapId, this.instanceWave);
            }
          }, 1500);
        } else {
          this.callbacks.onChat({
            sender: 'Dungeon',
            text: '🎉 พิชิตดันเจี้ยนพิเศษสำเร็จ! เก็บไอเทมแล้วสามารถกดวาร์ปกลับเมืองได้',
            type: 'mvp',
          });
        }
      }
    }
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
      this.saveState.maxExp = Math.round(this.saveState.maxExp * 1.35 + 80);
      leveledUp = true;
    }
    while (this.saveState.jobExp >= this.saveState.maxJobExp) {
      this.saveState.jobExp -= this.saveState.maxJobExp;
      this.saveState.jobLv++;
      this.saveState.maxJobExp = Math.round(this.saveState.maxJobExp * 1.3 + 50);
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
    casting: boolean
  ): void {
    if (swinging) {
      char.rightArm.rotation.x = -2.1 + Math.sin(time * 28) * 1.1;
      char.leftArm.rotation.x = 0.3;
    } else if (casting) {
      char.rightArm.rotation.x = -2.4;
      char.leftArm.rotation.x = -2.4;
    } else if (isMoving) {
      const stride = Math.sin(time * 12) * 0.68;
      char.leftLeg.rotation.x = stride;
      char.rightLeg.rotation.x = -stride;
      char.leftArm.rotation.x = -stride * 0.7;
      char.rightArm.rotation.x = stride * 0.7;
      char.bodyPivot.position.y = Math.abs(Math.sin(time * 12)) * 0.08;
    } else {
      char.leftLeg.rotation.x = THREE.MathUtils.lerp(char.leftLeg.rotation.x, 0, 0.2);
      char.rightLeg.rotation.x = THREE.MathUtils.lerp(char.rightLeg.rotation.x, 0, 0.2);
      char.leftArm.rotation.x = THREE.MathUtils.lerp(char.leftArm.rotation.x, 0, 0.2);
      char.rightArm.rotation.x = THREE.MathUtils.lerp(char.rightArm.rotation.x, 0, 0.2);
      char.bodyPivot.position.y = Math.sin(time * 3) * 0.03;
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

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private stepSimulation(dt: number, rawDt: number, elapsed: number): void {
    const mapDef = MAPS[this.saveState.mapId];
    const derived = this.getDerived();

    // 1. Day/Night Cycle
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
    _skyDayCol.set(mapDef.skyDay);
    _skyNightCol.set(mapDef.skyNight);
    _curSkyCol.copy(_skyNightCol).lerp(_skyDayCol, dayFactor);
    if (dayFactor > 0.2 && dayFactor < 0.55) {
      _curSkyCol.lerp(_skySunsetCol, 0.32);
    }
    this.scene.background = _curSkyCol;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(_curSkyCol);
      this.scene.fog.density =
        this.saveState.settings.quality === 'low'
          ? 0.017
          : mapDef.groundTheme === 'dungeon'
            ? 0.022
            : 0.009;
    }
    this.sunLight.intensity = mapDef.groundTheme === 'dungeon' ? 0.55 : 0.45 + dayFactor * 1.25;
    this.sunLight.position.set(
      this.playerPos.x + Math.cos(sunAngle) * 32,
      18 + dayFactor * 28,
      this.playerPos.z + 24
    );
    this.sunLight.target.position.copy(this.playerPos);
    this.hemiLight.intensity = mapDef.groundTheme === 'dungeon' ? 0.42 : 0.38 + dayFactor * 0.45;
    this.nightLights.forEach((l) => {
      l.intensity = 7 + Math.sin(elapsed * 8) * 1.5;
    });

    // Water & Cloud Animation
    if (this.waterTexture) {
      this.waterTexture.offset.x += dt * 0.16;
      this.waterTexture.offset.y += dt * 0.05;
    }
    this.animatableProps.forEach((c, idx) => {
      c.position.x += dt * (0.6 + (idx % 3) * 0.2);
      if (c.position.x > 85) c.position.x = -85;
    });
    if (this.ambientParticles) {
      this.ambientParticles.rotation.y += dt * 0.03;
      this.ambientParticles.position.y = Math.sin(elapsed * 0.9) * 0.25;
    }

    // 2. Cooldowns & Buffs & Passive Regen
    Object.keys(this.skillCooldowns).forEach((k) => {
      if (this.skillCooldowns[k] > 0) {
        this.skillCooldowns[k] = Math.max(0, this.skillCooldowns[k] - rawDt);
      }
    });
    if (this.blessingTimer > 0) this.blessingTimer = Math.max(0, this.blessingTimer - rawDt);
    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.swingAnimTimer > 0) this.swingAnimTimer = Math.max(0, this.swingAnimTimer - rawDt);
    if (this.castAnimTimer > 0) this.castAnimTimer = Math.max(0, this.castAnimTimer - rawDt);
    if (this.portalCooldown > 0) this.portalCooldown = Math.max(0, this.portalCooldown - rawDt);
    if (this.dodgeCooldown > 0) this.dodgeCooldown = Math.max(0, this.dodgeCooldown - rawDt);
    if (this.dodgeActiveTimer > 0) this.dodgeActiveTimer = Math.max(0, this.dodgeActiveTimer - rawDt);
    if (this.dodgeIFrameTimer > 0) this.dodgeIFrameTimer = Math.max(0, this.dodgeIFrameTimer - rawDt);

    this.saveState.hp = Math.min(derived.maxHp, this.saveState.hp + dt * (mapDef.isTown ? 35 : 8));
    this.saveState.sp = Math.min(derived.maxSp, this.saveState.sp + dt * (mapDef.isTown ? 14 : 4.5));

    // 3. MVP 5-Minute Countdown
    this.saveState.mvpTimerSec = Math.max(0, this.saveState.mvpTimerSec - rawDt);
    if (this.saveState.mvpTimerSec <= 0) {
      this.saveState.mvpTimerSec = 300;
      const targetMapId: MapId = mapDef.isTown ? 'prontera_field' : this.saveState.mapId;
      if (targetMapId === this.saveState.mapId && mapDef.mvpBossId) {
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
    if (this.dodgeActiveTimer > 0) {
      this.moveWithCollision(
        this.playerPos,
        this.dodgeDirX * 24 * rawDt,
        this.dodgeDirZ * 24 * rawDt,
        mapDef.bounds
      );
      isMoving = true;
    } else if (Math.abs(moveX) > 0.05 || Math.abs(moveZ) > 0.05) {
      // Camera-relative movement
      this.moveTarget = null;
      this.targetNpcId = null;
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
      if (!target && this.saveState.settings.autoBattle) {
        target = this.findAttackTarget(40) || undefined;
        if (target) this.targetMonsterUid = target.uid;
      }
      if (target) {
        const dx = target.mesh.position.x - this.playerPos.x;
        const dz = target.mesh.position.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        const atkRange = this.saveState.customization.job === 'swordsman' ? 2.6 : 9.5;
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
          this.swingAnimTimer = 0.25;
          const isSwordsman = this.saveState.customization.job === 'swordsman';
          const baseStat = isSwordsman ? derived.atk : derived.matk;
          const isCrit = Math.random() * 100 < derived.critRate;
          let dmg = Math.round(baseStat * (0.95 + Math.random() * 0.2));
          if (isCrit) {
            dmg = Math.round(dmg * 1.9);
            if (derived.critFloor > 0) {
              dmg = Math.max(derived.critFloor, dmg);
            }
            soundEngine.playCrit();
          } else {
            soundEngine.playSlash();
          }

          if (isSwordsman) {
            this.vfx.spawnSlashArc(this.playerPos, this.playerYaw, isCrit);
          } else {
            this.vfx.spawnFireBolt(target.mesh.position);
          }

          this.damageMonster(
            target,
            dmg,
            isCrit,
            this.saveState.customization.name,
            isCrit ? 'CRITICAL!' : undefined
          );

          // Auto-Battle smart skill usage
          if (this.saveState.settings.autoBattle) {
            if (this.saveState.customization.job === 'priest' && this.saveState.hp < derived.maxHp * 0.65) {
              this.triggerSkill(1);
            } else if ((this.skillCooldowns[SKILLS_BY_JOB[this.saveState.customization.job][0].id] || 0) <= 0) {
              this.triggerSkill(1);
            }
          }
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

    this.playerChar.root.position.copy(this.playerPos);
    this.playerChar.root.rotation.y = this.playerYaw;
    this.animateCharacterLimbs(
      this.playerChar,
      isMoving,
      elapsed,
      this.swingAnimTimer > 0,
      this.castAnimTimer > 0
    );

    // 5. Portals Check
    for (const p of this.portals) {
      if (p.mesh.userData.ring) {
        (p.mesh.userData.ring as THREE.Mesh).rotation.z += dt * 1.4;
      }
      if (this.portalCooldown <= 0) {
        const d = Math.hypot(this.playerPos.x - p.x, this.playerPos.z - p.z);
        if (d < 2.2) {
          this.loadMap(p.targetMap, p.spawnX, p.spawnZ);
          return;
        }
      }
    }

    // 6. Monsters AI, Telegraphed Boss Skills & Respawn
    for (const m of this.monsters) {
      if (m.dead) {
        if (!mapDef.isInstance) {
          m.respawnTimer -= rawDt;
          if (m.respawnTimer <= 0) {
            const tpl = MONSTERS[m.templateId];
            m.dead = false;
            m.hp = tpl.maxHp;
            m.damageContributors = {};
            m.skillCd = 4.5;
            m.fightTime = 0;
            m.phase = 1;
            m.mesh.position.set(m.homeX, 0, m.homeZ);
            m.mesh.visible = true;
          }
        }
        continue;
      }

      if (m.hitFlash > 0) {
        m.hitFlash = Math.max(0, m.hitFlash - rawDt);
        m.mesh.scale.setScalar(1 + m.hitFlash * 0.7);
      } else {
        m.mesh.scale.setScalar(1);
      }
      if (m.attackCd > 0) m.attackCd -= dt;

      const distToPlayer = m.mesh.position.distanceTo(this.playerPos);
      const engaged =
        Object.keys(m.damageContributors).length > 0 || (m.aggressive && distToPlayer < 11);

      if (m.isMvp && engaged) {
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
        if (m.skillCd <= 0 && distToPlayer < 26) {
          m.skillCd = m.phase === 2 ? 4.8 : 6.4;
          this.castBossTelegraphSkill(m);
        }
      }

      if (engaged && distToPlayer < 22) {
        const dx = this.playerPos.x - m.mesh.position.x;
        const dz = this.playerPos.z - m.mesh.position.z;
        m.mesh.rotation.y = Math.atan2(dx, dz);
        const reach = m.isMvp ? 3.2 : 2.1;
        if (distToPlayer > reach) {
          m.mesh.position.x += (dx / distToPlayer) * m.speed * dt;
          m.mesh.position.z += (dz / distToPlayer) * m.speed * dt;
        } else if (m.attackCd <= 0) {
          m.attackCd = m.isMvp ? 1.45 : 1.8;
          if (this.dodgeIFrameTimer > 0) {
            this.emitFloatingNumber(this.playerPos, 0, false, true, 'EVADE!');
          } else {
            const dmg = Math.max(12, Math.round(m.atk - derived.def * 0.45 + Math.random() * 14));
            this.saveState.hp = Math.max(0, this.saveState.hp - dmg);
            this.emitFloatingNumber(this.playerPos, dmg, false, false);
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
        soundEngine.playFireMagic();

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
            const heavyDmg = Math.max(160, Math.round(derived.maxHp * sk.damageRatio));
            this.saveState.hp = Math.max(0, this.saveState.hp - heavyDmg);
            this.emitFloatingNumber(this.playerPos, heavyDmg, true, false, sk.skillName);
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

    // 7. Loot Pickups (Auto-pickup when player walks within 2.5m)
    for (let i = this.loots.length - 1; i >= 0; i--) {
      const loot = this.loots[i];
      loot.age += dt;
      loot.mesh.rotation.y += dt * 2.2;
      loot.mesh.position.y = Math.sin(elapsed * 4 + i) * 0.12;
      const d = Math.hypot(this.playerPos.x - loot.x, this.playerPos.z - loot.z);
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

    // 8. AI Adventurers (10–15 Bots): Walk town, emote, and RUSH to MVP Boss when spawned!
    const activeMvp = this.monsters.find((m) => m.isMvp && !m.dead);
    this.bots.forEach((bot, idx) => {
      if (bot.attackCd > 0) bot.attackCd -= dt;
      bot.emoticonTimer -= rawDt;
      if (bot.emoticonTimer <= 0) {
        bot.emoticonTimer = 5 + Math.random() * 8;
      }

      const bPos = bot.char.root.position;
      let moving = false;
      let swinging = false;

      if (activeMvp) {
        // Rush MVP Boss!
        const dx = activeMvp.mesh.position.x - bPos.x;
        const dz = activeMvp.mesh.position.z - bPos.z;
        const dist = Math.hypot(dx, dz);
        bot.char.root.rotation.y = Math.atan2(dx, dz);
        const stopDist = bot.job === 'swordsman' ? 2.8 : 7.5;
        if (dist > stopDist) {
          this.moveWithCollision(bPos, (dx / dist) * 6.5 * dt, (dz / dist) * 6.5 * dt, mapDef.bounds);
          moving = true;
        } else if (bot.attackCd <= 0) {
          bot.attackCd = 1.2 + Math.random() * 0.6;
          swinging = true;
          const botDmg = 45 + Math.round(Math.random() * 40);
          if (bot.job === 'swordsman') {
            this.vfx.spawnSlashArc(bPos, bot.char.root.rotation.y, true);
          } else if (bot.job === 'mage') {
            this.vfx.spawnFireBolt(activeMvp.mesh.position);
          } else {
            this.vfx.spawnHolyLight(activeMvp.mesh.position);
          }
          this.damageMonster(activeMvp, botDmg, false, bot.name);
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
          this.moveWithCollision(bPos, (dx / dist) * 4.2 * dt, (dz / dist) * 4.2 * dt, mapDef.bounds);
          bot.char.root.rotation.y = Math.atan2(dx, dz);
          moving = true;
        }
      }
      this.animateCharacterLimbs(bot.char, moving, elapsed + idx, swinging, false);
    });

    // 9. 3-Player Party AI Companions
    this.aiAllies.forEach((ally, idx) => {
      if (ally.attackCd > 0) ally.attackCd -= dt;
      if (ally.skillCd > 0) ally.skillCd -= dt;
      const aPos = ally.char.root.position;
      let moving = false;
      let swinging = false;

      // Priest AI prioritizes healing player
      if (ally.job === 'priest' && ally.skillCd <= 0 && this.saveState.hp < derived.maxHp * 0.8) {
        ally.skillCd = 4.5;
        const healAmt = 360 + this.saveState.baseLv * 45;
        this.saveState.hp = Math.min(derived.maxHp, this.saveState.hp + healAmt);
        this.vfx.spawnHealPillar(this.playerPos);
        this.emitFloatingNumber(this.playerPos, healAmt, false, true, 'PARTY HEAL');
        soundEngine.playHeal();
      }

      const nearestMob = this.findAttackTarget(14);
      if (nearestMob && !mapDef.isTown) {
        const dx = nearestMob.mesh.position.x - aPos.x;
        const dz = nearestMob.mesh.position.z - aPos.z;
        const dist = Math.hypot(dx, dz);
        ally.char.root.rotation.y = Math.atan2(dx, dz);
        const reach = ally.job === 'swordsman' ? 2.5 : 7.5;
        if (dist > reach) {
          this.moveWithCollision(aPos, (dx / dist) * 6.8 * dt, (dz / dist) * 6.8 * dt, mapDef.bounds);
          moving = true;
        } else if (ally.attackCd <= 0) {
          ally.attackCd = ally.job === 'swordsman' ? 0.85 : 1.4;
          swinging = true;
          const rawAllyDmg =
            ally.job === 'swordsman'
              ? Math.max(1500, 1500 + this.saveState.baseLv * 25)
              : 420 + this.saveState.baseLv * 40;
          const allyDmg = nearestMob.isMvp ? Math.round(rawAllyDmg * 0.55) : rawAllyDmg;
          if (ally.job === 'swordsman') {
            this.vfx.spawnSlashArc(aPos, ally.char.root.rotation.y, true);
          } else if (ally.job === 'mage') {
            this.vfx.spawnStormGust(nearestMob.mesh.position, 4.5);
          } else {
            this.vfx.spawnHolyLight(nearestMob.mesh.position);
          }
          this.damageMonster(
            nearestMob,
            allyDmg,
            ally.job === 'swordsman',
            ally.name,
            ally.job === 'swordsman' ? 'ALLY CRIT!' : undefined
          );
        }
      } else {
        // Follow player formation
        const fx = this.playerPos.x + (idx === 0 ? -2.4 : 2.4);
        const fz = this.playerPos.z + 2.2;
        const dx = fx - aPos.x;
        const dz = fz - aPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.7) {
          this.moveWithCollision(aPos, (dx / dist) * 6.6 * dt, (dz / dist) * 6.6 * dt, mapDef.bounds);
          ally.char.root.rotation.y = Math.atan2(dx, dz);
          moving = true;
        }
      }
      this.animateCharacterLimbs(ally.char, moving, elapsed + idx * 1.3, swinging, false);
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
    this.camera.position.set(
      this.camLookAt.x + Math.sin(this.camYaw) * horiz,
      this.camLookAt.y + vert,
      this.camLookAt.z + Math.cos(this.camYaw) * horiz
    );
    this.camera.lookAt(this.camLookAt);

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
    this.portals.forEach((p) => blips.push({ x: p.x / b, z: p.z / b, type: 'portal', label: p.label }));
    this.npcs.forEach((n) => blips.push({ x: n.x / b, z: n.z / b, type: 'npc' }));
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
      if (dist < 22 || m.isMvp) {
        const sc = toScreen(m.mesh.position.x, m.isMvp ? 3.8 : 2.1, m.mesh.position.z);
        if (sc) {
          monsterBars.push({
            uid: m.uid,
            name: m.name,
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
          hp: activeBoss.hp,
          maxHp: activeBoss.maxHp,
          phase: activeBoss.phase,
          fightTimeSec: Math.floor(activeBoss.fightTime),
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
      mapId: this.saveState.mapId,
      mvpTimerSec: Math.ceil(this.saveState.mvpTimerSec),
      mvpAliveName,
      targetInfo: targetMob
        ? {
            name: targetMob.name,
            lv: targetMob.lv,
            hp: targetMob.hp,
            maxHp: targetMob.maxHp,
            isMvp: targetMob.isMvp,
          }
        : null,
      skillCooldowns: { ...this.skillCooldowns },
      blessingTimer: this.blessingTimer,
      timeOfDayLabel: timeLabel,
      instanceWave: this.instanceWave,
      instanceMaxWaves: this.instanceMaxWaves,
      partyMembers,
      minimapBlips: blips,
      botEmoticons,
      npcLabels,
      monsterBars,
      playerOverlayPos: pScreen,
      dodgeCooldown: this.dodgeCooldown,
      bossAlert,
      mvpBossHud,
    });
  }

  private castBossTelegraphSkill(boss: ActiveMonster): void {
    const roll = Math.random();
    const isPhase2 = boss.phase === 2;
    const damageRatio = isPhase2 ? 0.42 : 0.34;
    const bx = boss.mesh.position.x;
    const bz = boss.mesh.position.z;
    const px = this.playerPos.x;
    const pz = this.playerPos.z;

    if (roll < 0.36) {
      // 1. Hellfire Meteor Circle on Player
      const radius = isPhase2 ? 6.6 : 5.6;
      const duration = isPhase2 ? 1.9 : 2.25;
      this.vfx.spawnBossCircleTelegraph(px, pz, radius, duration);
      this.pendingBossSkills.push({
        id: `bs_${Date.now()}_${Math.random()}`,
        bossUid: boss.uid,
        bossName: boss.name,
        skillName: 'Hellfire Meteor (อุกกาบาตเพลิง)',
        shape: 'circle',
        x: px,
        z: pz,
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
      // 2. Shadow Charge Line Telegraph aimed at player
      const yaw = Math.atan2(px - bx, pz - bz);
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
        const cx = px + ox;
        const cz = pz + oz;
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
