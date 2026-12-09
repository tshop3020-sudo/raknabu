export type JobClass = 'swordsman' | 'mage' | 'priest';

export type HairStyle = 'short' | 'spiky' | 'long' | 'twintail';

export type HeadgearId =
  | 'none'
  | 'poring_hat'
  | 'cat_ears'
  | 'crown'
  | 'ribbon'
  | 'angel_halo'
  | 'devil_horns';

export type MapId =
  | 'prontera'
  | 'prontera_field'
  | 'payon_forest'
  | 'underground_dungeon'
  | 'instance_poring'
  | 'instance_payon'
  | 'instance_abyss';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type TimeOfDayMode = 'auto' | 'day' | 'sunset' | 'night';

export interface CharacterCustomization {
  name: string;
  job: JobClass;
  hairStyle: HairStyle;
  hairColor: string;
  outfitColor: string;
  skinTone: string;
  headgear: HeadgearId;
}

export interface CoreStats {
  str: number;
  agi: number;
  vit: number;
  int: number;
  dex: number;
  luk: number;
}

export interface DerivedStats {
  maxHp: number;
  maxSp: number;
  atk: number;
  matk: number;
  def: number;
  critRate: number;
  critFloor: number;
  attackSpeed: number;
  moveSpeed: number;
}

export interface SkillDef {
  id: string;
  name: string;
  thaiName: string;
  job: JobClass;
  spCost: number;
  cooldown: number; // seconds
  range: number;
  aoeRadius: number;
  multiplier: number;
  hits: number;
  isHeal?: boolean;
  isBuff?: boolean;
  description: string;
  color: string;
  hotkey: number; // 1..3
}

export type ItemCategory = 'consumable' | 'weapon' | 'headgear' | 'card' | 'material';

export interface GameItem {
  id: string;
  name: string;
  thaiName: string;
  category: ItemCategory;
  rarity: 'common' | 'uncommon' | 'rare' | 'mvp';
  description: string;
  icon: string;
  quantity: number;
  price: number;
  refine?: number;
  atkBonus?: number;
  matkBonus?: number;
  hpBonus?: number;
  spBonus?: number;
  critBonus?: number;
  healHp?: number;
  healSp?: number;
  headgearId?: HeadgearId;
  jobRestrict?: JobClass;
}

export interface QuestDef {
  id: string;
  title: string;
  thaiTitle: string;
  npcId: string;
  description: string;
  targetType: 'kill_monster' | 'kill_mvp' | 'refine_item';
  targetId: string; // monster template id or 'any_mvp' or 'any_refine'
  requiredCount: number;
  rewardExp: number;
  rewardZeny: number;
  rewardItemId?: string;
}

export interface QuestProgress {
  questId: string;
  status: 'available' | 'active' | 'completed' | 'turned_in';
  progress: number;
}

export interface PartyMemberState {
  id: string;
  name: string;
  job: JobClass;
  lv: number;
  hp: number;
  maxHp: number;
  sp: number;
  maxSp: number;
  isPlayer: boolean;
  isRemote?: boolean;
  isAiAlly?: boolean;
  mapId: MapId;
  x?: number;
  z?: number;
}

export interface FloatingDamage {
  id: number;
  x: number;
  y: number;
  amount: number;
  isCrit: boolean;
  isHeal: boolean;
  skillLabel?: string;
  offsetIndex?: number;
}

export interface ChatMessage {
  id: number;
  sender: string;
  text: string;
  type: 'system' | 'combat' | 'loot' | 'mvp' | 'party' | 'npc';
  timestamp: string;
}

export interface MinimapBlip {
  x: number; // normalized -1..1
  z: number; // normalized -1..1
  type: 'player' | 'monster' | 'mvp' | 'npc' | 'portal' | 'ally';
  label?: string;
}

export interface GameSettings {
  quality: GraphicsQuality;
  timeMode: TimeOfDayMode;
  botCount: number; // 0..15
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  showMobileControls: boolean;
  autoBattle: boolean;
}

export interface SaveState {
  customization: CharacterCustomization;
  baseLv: number;
  jobLv: number;
  exp: number;
  maxExp: number;
  jobExp: number;
  maxJobExp: number;
  zeny: number;
  hp: number;
  sp: number;
  statPoints: number;
  stats: CoreStats;
  mapId: MapId;
  inventory: GameItem[];
  equippedWeaponId: string | null;
  equippedHeadgearId: HeadgearId;
  quests: Record<string, QuestProgress>;
  mvpTimerSec: number;
  settings: GameSettings;
}

export interface NpcDef {
  id: string;
  name: string;
  title: string;
  mapId: MapId;
  x: number;
  z: number;
  role: 'quest' | 'merchant' | 'refiner' | 'dungeon' | 'kafra';
  shirtColor: string;
  hairColor: string;
  headgear: HeadgearId;
  dialogue: string;
}

export interface MonsterTemplate {
  id: string;
  name: string;
  lv: number;
  maxHp: number;
  atk: number;
  exp: number;
  jobExp: number;
  zenyMin: number;
  zenyMax: number;
  speed: number;
  scale: number;
  isMvp: boolean;
  aggressive: boolean;
  drops: { itemId: string; chance: number }[];
}

export interface MapDef {
  id: MapId;
  name: string;
  thaiName: string;
  levelRange: string;
  description: string;
  bounds: number; // half-size of playable arena
  isTown: boolean;
  isInstance: boolean;
  skyDay: string;
  skyNight: string;
  groundTheme: 'cobble' | 'grass' | 'bamboo' | 'dungeon';
  portals: {
    id: string;
    targetMap: MapId;
    label: string;
    x: number;
    z: number;
    spawnX: number;
    spawnZ: number;
  }[];
  monsterSpawns: { templateId: string; count: number }[];
  mvpBossId?: string;
}
