export type JobClass = 'swordsman' | 'archer' | 'mage' | 'priest';

export type JobTier = 1 | 2 | 3;

export type ElementType =
  | 'neutral'
  | 'fire'
  | 'water'
  | 'wind'
  | 'earth'
  | 'holy'
  | 'dark';

export type HairStyle = 'short' | 'spiky' | 'long' | 'twintail';

export type HeadgearId =
  | 'none'
  | 'poring_hat'
  | 'cat_ears'
  | 'crown'
  | 'ribbon'
  | 'angel_halo'
  | 'devil_horns';

export type WingId =
  | 'none'
  | 'angel_wings'
  | 'devil_wings'
  | 'valkyrie_wings'
  | 'flame_wings';

export type PetId = 'none' | 'poring_pet' | 'lunatic_pet' | 'wolf_pet' | 'bapho_jr_pet';

export type MountId = 'none' | 'peco_peco' | 'wolf_mount';

export type MapId =
  | 'prontera'
  | 'prontera_field'
  | 'payon_forest'
  | 'underground_dungeon'
  | 'instance_poring'
  | 'instance_payon'
  | 'instance_abyss'
  | 'endless_tower';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type TimeOfDayMode = 'auto' | 'day' | 'sunset' | 'night';

export type AutoBattleMode = 'roam' | 'stay';

export interface CharacterCustomization {
  name: string;
  job: JobClass;
  jobTier?: JobTier;
  hairStyle: HairStyle;
  hairColor: string;
  outfitColor: string;
  skinTone: string;
  headgear: HeadgearId;
  wings?: WingId;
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
  critDamageBonus: number;
  magicPen: number;
  lifestealPerHit: number;
  attackSpeed: number;
  moveSpeed: number;
  bossDamageBonus: number;
  cooldownReduction: number;
  spOnHit: number;
}

export interface SkillDef {
  id: string;
  name: string;
  thaiName: string;
  job: JobClass;
  requiredTier?: JobTier;
  element: ElementType;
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
  hotkey: number; // 1..5 (4 = Q, 5 = E)
}

export type ItemCategory = 'consumable' | 'weapon' | 'headgear' | 'wing' | 'card' | 'material';

export interface EnchantOption {
  id: string;
  label: string;
  atkBonus?: number;
  matkBonus?: number;
  hpBonus?: number;
  critBonus?: number;
  bossDmgBonus?: number;
  cdrBonus?: number;
}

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
  aspdBonus?: number;
  healHp?: number;
  healSp?: number;
  headgearId?: HeadgearId;
  wingId?: WingId;
  jobRestrict?: JobClass;
  critDamageBonus?: number;
  magicPenBonus?: number;
  bossDmgBonus?: number;
  cdrBonus?: number;
  spOnHit?: number;
  cardTarget?: 'weapon' | 'armor' | 'any';
  isGoldenBoss?: boolean;
  isJunk?: boolean;
  enchant?: EnchantOption;
}

export interface QuestDef {
  id: string;
  title: string;
  thaiTitle: string;
  npcId: string;
  description: string;
  targetType: 'kill_monster' | 'kill_mvp' | 'refine_item' | 'clear_tower';
  targetId: string;
  targetMapId?: MapId;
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

export interface DailyQuestDef {
  id: string;
  title: string;
  description: string;
  type: 'kill_any' | 'kill_mvp' | 'refine_or_enchant' | 'tower_floor';
  requiredCount: number;
  rewardTickets: number;
  rewardZeny: number;
  rewardExp: number;
}

export interface DailyQuestState {
  dateKey: string;
  progress: Record<string, number>;
  claimed: Record<string, boolean>;
}

export interface HandbookState {
  monstersKilled: Record<string, number>;
  itemsCollected: string[];
  cardsCollected: string[];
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
  isElementAdv?: boolean;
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
  worldX?: number;
  worldZ?: number;
  targetMap?: MapId;
}

export interface MvpRankEntry {
  rank: number;
  name: string;
  damage: number;
  damagePct: number;
  isPlayer: boolean;
  rewardName: string;
  rewardZeny: number;
  rewardItemId?: string;
  isGoldenBoss?: boolean;
}

export interface MvpResultSummary {
  bossName: string;
  mvpWinnerName: string;
  totalDamage: number;
  rankings: MvpRankEntry[];
  playerRank: number | null;
  playerRewardText: string | null;
}

export interface GameSettings {
  quality: GraphicsQuality;
  timeMode: TimeOfDayMode;
  botCount: number; // 0..15
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  showMobileControls: boolean;
  autoBattle: boolean;
  autoBattleMode: AutoBattleMode;
  autoHealHp: boolean;
  autoHealHpPct: number;
  autoHealSp: boolean;
  autoHealSpPct: number;
  autoSellJunk: boolean;
}

export interface SaveState {
  customization: CharacterCustomization;
  jobTier: JobTier;
  rebirthCount: number;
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
  skillPoints: number;
  skillLevels: Record<string, number>;
  stats: CoreStats;
  mapId: MapId;
  inventory: GameItem[];
  equippedWeaponId: string | null;
  equippedHeadgearId: HeadgearId;
  equippedWingId: WingId;
  equippedCardIds: string[]; // legacy mirror / quick overview
  weaponCardSlots: string[]; // up to 2 cards socketed in weapon
  armorCardSlots: string[]; // up to 2 cards socketed in armor
  activeArrowElement: ElementType;
  equippedPetId: PetId;
  unlockedPets: PetId[];
  equippedMountId: MountId;
  unlockedMounts: MountId[];
  isMounted: boolean;
  towerFloor: number;
  bestTowerFloor: number;
  gachaTickets: number;
  dailyQuests: DailyQuestState;
  handbook: HandbookState;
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
  role: 'quest' | 'merchant' | 'refiner' | 'dungeon' | 'kafra' | 'jobmaster';
  shirtColor: string;
  hairColor: string;
  headgear: HeadgearId;
  dialogue: string;
}

export interface MonsterTemplate {
  id: string;
  name: string;
  lv: number;
  element: ElementType;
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
  minRecLv?: number;
  maxRecLv?: number;
  description: string;
  bounds: number;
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
