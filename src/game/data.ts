import {
  CoreStats,
  DerivedStats,
  GameItem,
  HeadgearId,
  JobClass,
  MapDef,
  MapId,
  MonsterTemplate,
  NpcDef,
  QuestDef,
  SaveState,
  SkillDef,
} from './types';

export const JOB_INFO: Record<
  JobClass,
  {
    name: string;
    thaiName: string;
    role: string;
    summary: string;
    accent: string;
    baseStats: CoreStats;
    weaponName: string;
  }
> = {
  swordsman: {
    name: 'Swordsman',
    thaiName: 'นักดาบ (Swordsman)',
    role: 'Melee Crit Striker / Tank',
    summary:
      'นักรบระยะประชิดความเร็วสูง ฟันต่อเนื่องและติดคริติคอลถี่รัว ดาเมจคริติคอลยืนพื้นขั้นต่ำ 1,500+ พร้อมสกิล Bash, Magnum Break และ Sonic Blow',
    accent: '#ef4444',
    baseStats: { str: 14, agi: 12, vit: 12, int: 4, dex: 10, luk: 14 },
    weaponName: 'Bastard Sword',
  },
  mage: {
    name: 'Mage',
    thaiName: 'นักเวท (Mage)',
    role: 'Elemental AoE Nuker',
    summary:
      'จอมเวทผู้ควบคุมธาตุไฟและน้ำแข็ง โดดเด่นด้านสกิลเวทมนตร์วงกว้าง (AoE) ทำลายล้างมอนสเตอร์ทั้งฝูงด้วย Fire Bolt, Storm Gust และ Meteor Storm',
    accent: '#3b82f6',
    baseStats: { str: 4, agi: 8, vit: 7, int: 18, dex: 14, luk: 6 },
    weaponName: 'Arc Wand',
  },
  priest: {
    name: 'Support Priest',
    thaiName: 'พระสายซัพพอร์ต (Support Priest)',
    role: 'Healer / Party Buffer',
    summary:
      'นักบวชศักดิ์สิทธิ์ผู้ค้ำจุนปาร์ตี้ สามารถฮีลฟื้นฟู HP หมู่ บัฟเพิ่มพลังทั้งทีมด้วย Blessing และโจมตีป้องกันตัวด้วยเวทแสง Holy Light',
    accent: '#f59e0b',
    baseStats: { str: 6, agi: 7, vit: 12, int: 16, dex: 12, luk: 8 },
    weaponName: 'Holy Cross Rod',
  },
};

export const HAIR_COLORS = [
  { label: 'ทองสว่าง', hex: '#f4c842' },
  { label: 'แดงเพลิง', hex: '#dc2626' },
  { label: 'น้ำเงินราตรี', hex: '#2563eb' },
  { label: 'เงินสว่าง', hex: '#e2e8f0' },
  { label: 'ชมพูซากุระ', hex: '#f472b6' },
  { label: 'เขียวมรกต', hex: '#10b981' },
  { label: 'น้ำตาลเข้ม', hex: '#6b3e26' },
];

export const OUTFIT_COLORS = [
  { label: 'Royal Blue', hex: '#1d4ed8' },
  { label: 'Crimson Guard', hex: '#b91c1c' },
  { label: 'Emerald Leaf', hex: '#047857' },
  { label: 'Mystic Violet', hex: '#6d28d9' },
  { label: 'Paladin Gold', hex: '#b45309' },
  { label: 'Obsidian Night', hex: '#1e293b' },
];

export const SKIN_TONES = [
  { label: 'Porcelain', hex: '#fde2cf' },
  { label: 'Warm Peach', hex: '#f5c7a3' },
  { label: 'Sun Tan', hex: '#dca377' },
  { label: 'Bronze', hex: '#a8704c' },
];

export const HEADGEARS: { id: HeadgearId; name: string; bonusText: string }[] = [
  { id: 'none', name: 'ไม่ใส่หมวก (None)', bonusText: 'ไม่มีโบนัส' },
  { id: 'poring_hat', name: 'Poring Hat', bonusText: '+120 HP · +4% Crit' },
  { id: 'cat_ears', name: 'หูแมว (Kitty Band)', bonusText: '+10% Attack Speed' },
  { id: 'crown', name: 'มงกุฎ (Golden Crown)', bonusText: '+45 ATK/MATK' },
  { id: 'ribbon', name: 'ริบบิ้น (Silk Ribbon)', bonusText: '+80 SP · +15 DEF' },
  { id: 'angel_halo', name: 'วงแหวนนางฟ้า (Angel Halo)', bonusText: '+60 MATK · +100 HP' },
  { id: 'devil_horns', name: 'เขาปีศาจ (Evil Wings)', bonusText: '+8% Crit · +50 ATK' },
];

export const SKILLS_BY_JOB: Record<JobClass, SkillDef[]> = {
  swordsman: [
    {
      id: 'bash',
      name: 'Bash',
      thaiName: 'Bash (ฟันทะลวง)',
      job: 'swordsman',
      spCost: 8,
      cooldown: 2.2,
      range: 3.4,
      aoeRadius: 0,
      multiplier: 2.1,
      hits: 1,
      description: 'ฟันดาบอย่างรุนแรงใส่เป้าหมายเดี่ยว การันตีคริติคอลแรงทะลุเกราะ',
      color: '#f97316',
      hotkey: 1,
    },
    {
      id: 'magnum_break',
      name: 'Magnum Break',
      thaiName: 'Magnum Break (ระเบิดเปลวเพลิง)',
      job: 'swordsman',
      spCost: 16,
      cooldown: 5.0,
      range: 3.2,
      aoeRadius: 5.5,
      multiplier: 1.85,
      hits: 1,
      description: 'ระเบิดคลื่นไฟรอบตัวสร้างความเสียหายหมู่และเพิ่มพลังโจมตีธาตุไฟชั่วคราว',
      color: '#ef4444',
      hotkey: 2,
    },
    {
      id: 'sonic_blow',
      name: 'Sonic Blow',
      thaiName: 'Sonic Blow (คมดาบความเร็วแสง)',
      job: 'swordsman',
      spCost: 24,
      cooldown: 6.5,
      range: 3.6,
      aoeRadius: 2.2,
      multiplier: 1.15,
      hits: 5,
      description: 'พุ่งฟันต่อเนื่อง 5 ครั้งรัวๆ ติดคริติคอลชุดใหญ่ขั้นต่ำ 1,500+ ทุกฮิต',
      color: '#fbbf24',
      hotkey: 3,
    },
  ],
  mage: [
    {
      id: 'fire_bolt',
      name: 'Fire Bolt',
      thaiName: 'Fire Bolt (ศรเพลิง)',
      job: 'mage',
      spCost: 10,
      cooldown: 2.0,
      range: 13.0,
      aoeRadius: 2.5,
      multiplier: 1.05,
      hits: 3,
      description: 'เรียกลูกศรไฟ 3 ลูกพุ่งถล่มเป้าหมายจากระยะไกล',
      color: '#f97316',
      hotkey: 1,
    },
    {
      id: 'storm_gust',
      name: 'Storm Gust',
      thaiName: 'Storm Gust (พายุหิมะ)',
      job: 'mage',
      spCost: 22,
      cooldown: 5.5,
      range: 13.0,
      aoeRadius: 6.5,
      multiplier: 1.3,
      hits: 3,
      description: 'กางวงเวทน้ำแข็งวงกว้างสร้างพายุหิมะซัดมอนสเตอร์ทั้งกลุ่ม 3 ระลอก',
      color: '#38bdf8',
      hotkey: 2,
    },
    {
      id: 'meteor_storm',
      name: 'Meteor Storm',
      thaiName: 'Meteor Storm (ฝนดาวตก)',
      job: 'mage',
      spCost: 30,
      cooldown: 7.5,
      range: 14.0,
      aoeRadius: 7.5,
      multiplier: 1.65,
      hits: 4,
      description: 'อัญเชิญอุกกาบาตยักษ์ 4 ลูกถล่มพื้นที่วงเวทแดง สร้างความเสียหายมหาศาล',
      color: '#ef4444',
      hotkey: 3,
    },
  ],
  priest: [
    {
      id: 'heal',
      name: 'Heal',
      thaiName: 'Heal (ฟื้นฟูหมู่)',
      job: 'priest',
      spCost: 14,
      cooldown: 3.0,
      range: 12.0,
      aoeRadius: 12.0,
      multiplier: 2.5,
      hits: 1,
      isHeal: true,
      description: 'เสาแสงสีเขียวมรกตฟื้นฟู HP ให้ตนเองและสมาชิกปาร์ตี้ทุกคนทันที',
      color: '#22c55e',
      hotkey: 1,
    },
    {
      id: 'blessing',
      name: 'Blessing',
      thaiName: 'Blessing (พรศักดิ์สิทธิ์)',
      job: 'priest',
      spCost: 18,
      cooldown: 8.0,
      range: 12.0,
      aoeRadius: 12.0,
      multiplier: 1,
      hits: 1,
      isBuff: true,
      description: 'มอบบัฟศักดิ์สิทธิ์เพิ่มพลังโจมตี +30% และความเร็วให้ทั้งปาร์ตี้ 20 วินาที',
      color: '#facc15',
      hotkey: 2,
    },
    {
      id: 'holy_light',
      name: 'Holy Light',
      thaiName: 'Holy Light (ลำแสงพิพากษา)',
      job: 'priest',
      spCost: 16,
      cooldown: 3.6,
      range: 12.0,
      aoeRadius: 5.0,
      multiplier: 2.6,
      hits: 2,
      description: 'เรียกไม้กางเขนแสงพิพากษาลงทัณฑ์ศัตรูรอบเป้าหมายด้วยพลังศักดิ์สิทธิ์',
      color: '#fef08a',
      hotkey: 3,
    },
  ],
};

export const ITEM_CATALOG: Record<string, Omit<GameItem, 'quantity'>> = {
  red_potion: {
    id: 'red_potion',
    name: 'Red Potion',
    thaiName: 'Red Potion (ยาฟื้น HP)',
    category: 'consumable',
    rarity: 'common',
    description: 'ฟื้นฟู HP ทันที +450 หน่วย',
    icon: 'potion_red',
    price: 50,
    healHp: 450,
  },
  orange_potion: {
    id: 'orange_potion',
    name: 'Orange Potion',
    thaiName: 'Orange Potion (ยาฟื้น HP กลาง)',
    category: 'consumable',
    rarity: 'uncommon',
    description: 'ฟื้นฟู HP ทันที +1,100 หน่วย',
    icon: 'potion_orange',
    price: 180,
    healHp: 1100,
  },
  blue_potion: {
    id: 'blue_potion',
    name: 'Blue Potion',
    thaiName: 'Blue Potion (ยาฟื้น SP)',
    category: 'consumable',
    rarity: 'uncommon',
    description: 'ฟื้นฟู SP ทันที +120 หน่วย',
    icon: 'potion_blue',
    price: 220,
    healSp: 120,
  },
  apple: {
    id: 'apple',
    name: 'Apple',
    thaiName: 'Apple (แอปเปิ้ลสด)',
    category: 'consumable',
    rarity: 'common',
    description: 'ผลไม้กรอบหวาน ฟื้นฟู HP +180 หน่วย',
    icon: 'apple',
    price: 20,
    healHp: 180,
  },
  yggdrasil_berry: {
    id: 'yggdrasil_berry',
    name: 'Yggdrasil Berry',
    thaiName: 'Yggdrasil Berry (ผลอิกดราซิล)',
    category: 'consumable',
    rarity: 'mvp',
    description: 'ผลไม้วิเศษจากต้นไม้โลก ฟื้นฟู HP และ SP เต็ม 100%',
    icon: 'berry',
    price: 2500,
    healHp: 99999,
    healSp: 9999,
  },
  jellopy: {
    id: 'jellopy',
    name: 'Jellopy',
    thaiName: 'Jellopy (เจลโลปี้)',
    category: 'material',
    rarity: 'common',
    description: 'อัญมณีใสจาก Poring ขายให้ร้านค้าได้ราคาดี',
    icon: 'jellopy',
    price: 35,
  },
  wolf_claw: {
    id: 'wolf_claw',
    name: 'Wolf Claw',
    thaiName: 'Wolf Claw (กรงเล็บหมาป่า)',
    category: 'material',
    rarity: 'uncommon',
    description: 'กรงเล็บแหลมคมจากหมาป่าป่า Payon',
    icon: 'claw',
    price: 140,
  },
  bastard_sword: {
    id: 'bastard_sword',
    name: 'Bastard Sword',
    thaiName: 'Bastard Sword (ดาบอัศวิน)',
    category: 'weapon',
    rarity: 'uncommon',
    description: 'ดาบสองมือสมดุลเยี่ยม สำหรับนักดาบ (+85 ATK, +10% Crit)',
    icon: 'sword',
    price: 1200,
    refine: 0,
    atkBonus: 85,
    critBonus: 10,
    jobRestrict: 'swordsman',
  },
  executioner_blade: {
    id: 'executioner_blade',
    name: 'Executioner Blade',
    thaiName: 'Executioner (ดาบราชันย์)',
    category: 'weapon',
    rarity: 'mvp',
    description: 'ดาบระดับตำนาน (+220 ATK, +25% Crit)',
    icon: 'sword_mvp',
    price: 8500,
    refine: 0,
    atkBonus: 220,
    critBonus: 25,
    jobRestrict: 'swordsman',
  },
  arc_wand: {
    id: 'arc_wand',
    name: 'Arc Wand',
    thaiName: 'Arc Wand (คทาเวทมนตร์)',
    category: 'weapon',
    rarity: 'uncommon',
    description: 'คทาคริสตัลเสริมพลังเวท (+95 MATK, +40 SP)',
    icon: 'staff',
    price: 1200,
    refine: 0,
    matkBonus: 95,
    spBonus: 40,
    jobRestrict: 'mage',
  },
  lich_bone_wand: {
    id: 'lich_bone_wand',
    name: 'Lich Bone Wand',
    thaiName: 'Lich Staff (คทามหาจอมเวท)',
    category: 'weapon',
    rarity: 'mvp',
    description: 'คทาลับแห่งจอมเวท (+240 MATK, +120 SP)',
    icon: 'staff_mvp',
    price: 8500,
    refine: 0,
    matkBonus: 240,
    spBonus: 120,
    jobRestrict: 'mage',
  },
  holy_rod: {
    id: 'holy_rod',
    name: 'Holy Cross Rod',
    thaiName: 'Holy Cross Rod (คทาศักดิ์สิทธิ์)',
    category: 'weapon',
    rarity: 'uncommon',
    description: 'คทานักบวชเพิ่มพลังฮีลและแสงศักดิ์สิทธิ์ (+85 MATK, +250 HP)',
    icon: 'rod',
    price: 1200,
    refine: 0,
    matkBonus: 85,
    hpBonus: 250,
    jobRestrict: 'priest',
  },
  poring_hat_item: {
    id: 'poring_hat_item',
    name: 'Poring Hat',
    thaiName: 'หมวก Poring Hat',
    category: 'headgear',
    rarity: 'rare',
    description: 'หมวก Poring สุดน่ารัก (+120 HP, +4% Crit)',
    icon: 'hat',
    price: 900,
    hpBonus: 120,
    critBonus: 4,
    headgearId: 'poring_hat',
  },
  crown_item: {
    id: 'crown_item',
    name: 'Golden Crown',
    thaiName: 'มงกุฎ Golden Crown',
    category: 'headgear',
    rarity: 'mvp',
    description: 'มงกุฎแห่งราชา (+45 ATK, +45 MATK)',
    icon: 'crown',
    price: 4500,
    atkBonus: 45,
    matkBonus: 45,
    headgearId: 'crown',
  },
  devil_horns_item: {
    id: 'devil_horns_item',
    name: 'Devil Horns',
    thaiName: 'เขาปีศาจ (Devil Horns)',
    category: 'headgear',
    rarity: 'rare',
    description: 'เขาปีศาจเพิ่มพลังคริติคอล (+50 ATK, +8% Crit)',
    icon: 'horns',
    price: 2200,
    atkBonus: 50,
    critBonus: 8,
    headgearId: 'devil_horns',
  },
  poring_card: {
    id: 'poring_card',
    name: 'King Poring Card',
    thaiName: 'การ์ด King Poring Card',
    category: 'card',
    rarity: 'mvp',
    description: 'Passive เมื่อมีในกระเป๋า: +300 MaxHP และ +5% Crit',
    icon: 'card',
    price: 5000,
    hpBonus: 300,
    critBonus: 5,
  },
  eddga_card: {
    id: 'eddga_card',
    name: 'Eddga MVP Card',
    thaiName: 'การ์ดบอส Eddga Card',
    category: 'card',
    rarity: 'mvp',
    description: 'Passive เมื่อมีในกระเป๋า: +80 ATK และ +15% Attack Speed',
    icon: 'card_mvp',
    price: 12000,
    atkBonus: 80,
  },
  baphomet_card: {
    id: 'baphomet_card',
    name: 'Baphomet MVP Card',
    thaiName: 'การ์ดบอส Baphomet Card',
    category: 'card',
    rarity: 'mvp',
    description: 'Passive เมื่อมีในกระเป๋า: +100 ATK/MATK และ +15% Crit',
    icon: 'card_mvp',
    price: 18000,
    atkBonus: 100,
    matkBonus: 100,
    critBonus: 15,
  },
};

export const MONSTERS: Record<string, MonsterTemplate> = {
  poring: {
    id: 'poring',
    name: 'Poring',
    lv: 3,
    maxHp: 620,
    atk: 18,
    exp: 55,
    jobExp: 35,
    zenyMin: 35,
    zenyMax: 75,
    speed: 2.2,
    scale: 1.0,
    isMvp: false,
    aggressive: false,
    drops: [
      { itemId: 'jellopy', chance: 0.7 },
      { itemId: 'apple', chance: 0.45 },
      { itemId: 'red_potion', chance: 0.35 },
      { itemId: 'poring_hat_item', chance: 0.05 },
    ],
  },
  lunatic: {
    id: 'lunatic',
    name: 'Lunatic',
    lv: 6,
    maxHp: 1050,
    atk: 26,
    exp: 85,
    jobExp: 55,
    zenyMin: 55,
    zenyMax: 110,
    speed: 3.1,
    scale: 1.0,
    isMvp: false,
    aggressive: false,
    drops: [
      { itemId: 'red_potion', chance: 0.45 },
      { itemId: 'apple', chance: 0.4 },
    ],
  },
  fabre: {
    id: 'fabre',
    name: 'Fabre',
    lv: 9,
    maxHp: 1450,
    atk: 34,
    exp: 120,
    jobExp: 75,
    zenyMin: 75,
    zenyMax: 150,
    speed: 2.4,
    scale: 1.05,
    isMvp: false,
    aggressive: false,
    drops: [
      { itemId: 'jellopy', chance: 0.5 },
      { itemId: 'orange_potion', chance: 0.25 },
    ],
  },
  spore: {
    id: 'spore',
    name: 'Spore',
    lv: 12,
    maxHp: 2400,
    atk: 48,
    exp: 210,
    jobExp: 130,
    zenyMin: 120,
    zenyMax: 240,
    speed: 2.6,
    scale: 1.1,
    isMvp: false,
    aggressive: false,
    drops: [
      { itemId: 'red_potion', chance: 0.5 },
      { itemId: 'blue_potion', chance: 0.25 },
    ],
  },
  elder_willow: {
    id: 'elder_willow',
    name: 'Elder Willow',
    lv: 16,
    maxHp: 3600,
    atk: 65,
    exp: 320,
    jobExp: 195,
    zenyMin: 180,
    zenyMax: 340,
    speed: 2.0,
    scale: 1.35,
    isMvp: false,
    aggressive: true,
    drops: [
      { itemId: 'orange_potion', chance: 0.4 },
      { itemId: 'blue_potion', chance: 0.35 },
      { itemId: 'arc_wand', chance: 0.08 },
    ],
  },
  wolf: {
    id: 'wolf',
    name: 'Savage Wolf',
    lv: 20,
    maxHp: 4600,
    atk: 82,
    exp: 440,
    jobExp: 260,
    zenyMin: 240,
    zenyMax: 420,
    speed: 4.1,
    scale: 1.15,
    isMvp: false,
    aggressive: true,
    drops: [
      { itemId: 'wolf_claw', chance: 0.65 },
      { itemId: 'orange_potion', chance: 0.45 },
      { itemId: 'bastard_sword', chance: 0.07 },
    ],
  },
  skeleton: {
    id: 'skeleton',
    name: 'Skeleton Soldier',
    lv: 24,
    maxHp: 6200,
    atk: 105,
    exp: 620,
    jobExp: 380,
    zenyMin: 350,
    zenyMax: 600,
    speed: 3.3,
    scale: 1.15,
    isMvp: false,
    aggressive: true,
    drops: [
      { itemId: 'orange_potion', chance: 0.5 },
      { itemId: 'blue_potion', chance: 0.4 },
      { itemId: 'bastard_sword', chance: 0.1 },
    ],
  },
  whisper: {
    id: 'whisper',
    name: 'Whisper',
    lv: 28,
    maxHp: 7400,
    atk: 122,
    exp: 780,
    jobExp: 460,
    zenyMin: 420,
    zenyMax: 780,
    speed: 3.7,
    scale: 1.2,
    isMvp: false,
    aggressive: true,
    drops: [
      { itemId: 'blue_potion', chance: 0.55 },
      { itemId: 'devil_horns_item', chance: 0.08 },
    ],
  },
  abysmal_knight: {
    id: 'abysmal_knight',
    name: 'Abysmal Knight',
    lv: 32,
    maxHp: 9800,
    atk: 148,
    exp: 1100,
    jobExp: 650,
    zenyMin: 600,
    zenyMax: 1100,
    speed: 3.5,
    scale: 1.4,
    isMvp: false,
    aggressive: true,
    drops: [
      { itemId: 'yggdrasil_berry', chance: 0.2 },
      { itemId: 'orange_potion', chance: 0.6 },
      { itemId: 'holy_rod', chance: 0.1 },
    ],
  },
  king_poring: {
    id: 'king_poring',
    name: 'King Poring (MVP)',
    lv: 15,
    maxHp: 2250000,
    atk: 165,
    exp: 8500,
    jobExp: 5200,
    zenyMin: 8500,
    zenyMax: 14000,
    speed: 3.1,
    scale: 2.45,
    isMvp: true,
    aggressive: true,
    drops: [
      { itemId: 'yggdrasil_berry', chance: 1.0 },
      { itemId: 'poring_card', chance: 0.75 },
      { itemId: 'crown_item', chance: 0.65 },
      { itemId: 'poring_hat_item', chance: 0.9 },
    ],
  },
  eddga: {
    id: 'eddga',
    name: 'Eddga (MVP)',
    lv: 25,
    maxHp: 2650000,
    atk: 235,
    exp: 14500,
    jobExp: 8800,
    zenyMin: 14000,
    zenyMax: 22000,
    speed: 3.9,
    scale: 2.5,
    isMvp: true,
    aggressive: true,
    drops: [
      { itemId: 'yggdrasil_berry', chance: 1.0 },
      { itemId: 'eddga_card', chance: 0.75 },
      { itemId: 'executioner_blade', chance: 0.55 },
      { itemId: 'crown_item', chance: 0.65 },
    ],
  },
  baphomet: {
    id: 'baphomet',
    name: 'Baphomet (MVP)',
    lv: 38,
    maxHp: 3600000,
    atk: 310,
    exp: 24000,
    jobExp: 14500,
    zenyMin: 22000,
    zenyMax: 35000,
    speed: 4.1,
    scale: 2.75,
    isMvp: true,
    aggressive: true,
    drops: [
      { itemId: 'yggdrasil_berry', chance: 1.0 },
      { itemId: 'baphomet_card', chance: 0.8 },
      { itemId: 'lich_bone_wand', chance: 0.6 },
      { itemId: 'executioner_blade', chance: 0.6 },
      { itemId: 'devil_horns_item', chance: 0.85 },
    ],
  },
};

export const MAPS: Record<MapId, MapDef> = {
  prontera: {
    id: 'prontera',
    name: 'Prontera Capital',
    thaiName: 'เมืองหลวง Prontera',
    levelRange: 'Safe Zone',
    description: 'ศูนย์กลางแห่งอาณาจักร Rune-Midgarts เต็มไปด้วยร้านค้า ช่างตีบวก น้ำพุศักดิ์สิทธิ์ และนักผจญภัย',
    bounds: 34,
    isTown: true,
    isInstance: false,
    skyDay: '#7cc4fa',
    skyNight: '#0f172a',
    groundTheme: 'cobble',
    portals: [
      {
        id: 'to_field',
        targetMap: 'prontera_field',
        label: 'ทุ่งหญ้า Prontera Field',
        x: 0,
        z: 27,
        spawnX: 0,
        spawnZ: -25,
      },
      {
        id: 'to_payon',
        targetMap: 'payon_forest',
        label: 'ป่า Payon Forest',
        x: 27,
        z: 0,
        spawnX: -25,
        spawnZ: 0,
      },
      {
        id: 'to_dungeon',
        targetMap: 'underground_dungeon',
        label: 'ดันเจี้ยนใต้ดิน',
        x: -27,
        z: 0,
        spawnX: 24,
        spawnZ: 0,
      },
    ],
    monsterSpawns: [],
  },
  prontera_field: {
    id: 'prontera_field',
    name: 'Prontera Field',
    thaiName: 'ทุ่งหญ้า Prontera Field',
    levelRange: 'Lv. 1–12',
    description: 'ทุ่งหญ้าเขียวขจี สะพานไม้ข้ามลำธาร และน้ำตกธรรมชาติ แหล่งเก็บเลเวลเริ่มต้น',
    bounds: 38,
    isTown: false,
    isInstance: false,
    skyDay: '#68bdf9',
    skyNight: '#0d1526',
    groundTheme: 'grass',
    portals: [
      {
        id: 'to_prontera',
        targetMap: 'prontera',
        label: 'กลับเมือง Prontera',
        x: 0,
        z: -31,
        spawnX: 0,
        spawnZ: 21,
      },
      {
        id: 'to_payon_from_field',
        targetMap: 'payon_forest',
        label: 'ป่า Payon Forest',
        x: 31,
        z: 8,
        spawnX: -26,
        spawnZ: 0,
      },
    ],
    monsterSpawns: [
      { templateId: 'poring', count: 7 },
      { templateId: 'lunatic', count: 5 },
      { templateId: 'fabre', count: 4 },
    ],
    mvpBossId: 'king_poring',
  },
  payon_forest: {
    id: 'payon_forest',
    name: 'Payon Forest',
    thaiName: 'ป่า Payon Forest',
    levelRange: 'Lv. 12–24',
    description: 'ป่าไผ่ลึกลับแสนสงบที่มีมอนสเตอร์ดุร้ายซุ่มซ่อน พร้อมบอสเสือโคร่ง Eddga',
    bounds: 38,
    isTown: false,
    isInstance: false,
    skyDay: '#81c7a5',
    skyNight: '#0b1918',
    groundTheme: 'bamboo',
    portals: [
      {
        id: 'payon_to_town',
        targetMap: 'prontera',
        label: 'กลับเมือง Prontera',
        x: -31,
        z: 0,
        spawnX: 21,
        spawnZ: 0,
      },
      {
        id: 'payon_to_dung',
        targetMap: 'underground_dungeon',
        label: 'ดันเจี้ยนใต้ดิน',
        x: 31,
        z: 0,
        spawnX: 24,
        spawnZ: 0,
      },
    ],
    monsterSpawns: [
      { templateId: 'spore', count: 6 },
      { templateId: 'elder_willow', count: 5 },
      { templateId: 'wolf', count: 5 },
    ],
    mvpBossId: 'eddga',
  },
  underground_dungeon: {
    id: 'underground_dungeon',
    name: 'Underground Dungeon',
    thaiName: 'ดันเจี้ยนใต้ดิน',
    levelRange: 'Lv. 24–40+',
    description: 'ถ้ำหินใต้ดินมืดมิดที่ส่องสว่างด้วยคบเพลิง ถิ่นของอัศวินปีศาจและจอมมาร Baphomet',
    bounds: 36,
    isTown: false,
    isInstance: false,
    skyDay: '#10121f',
    skyNight: '#090a12',
    groundTheme: 'dungeon',
    portals: [
      {
        id: 'dung_to_town',
        targetMap: 'prontera',
        label: 'กลับเมือง Prontera',
        x: 29,
        z: 0,
        spawnX: -21,
        spawnZ: 0,
      },
    ],
    monsterSpawns: [
      { templateId: 'skeleton', count: 6 },
      { templateId: 'whisper', count: 5 },
      { templateId: 'abysmal_knight', count: 4 },
    ],
    mvpBossId: 'baphomet',
  },
  instance_poring: {
    id: 'instance_poring',
    name: 'Poring Cave (Instance)',
    thaiName: 'ดันเจี้ยนพิเศษ: Poring Cave',
    levelRange: 'Easy · 3 Waves',
    description: 'ดันเจี้ยนลงเดี่ยวหรือปาร์ตี้ 3 เวฟ เพื่อปราบบอส King Poring',
    bounds: 28,
    isTown: false,
    isInstance: true,
    skyDay: '#1b2238',
    skyNight: '#121728',
    groundTheme: 'dungeon',
    portals: [],
    monsterSpawns: [],
    mvpBossId: 'king_poring',
  },
  instance_payon: {
    id: 'instance_payon',
    name: 'Payon Cave (Instance)',
    thaiName: 'ดันเจี้ยนพิเศษ: Payon Cave',
    levelRange: 'Normal · 3 Waves',
    description: 'ดันเจี้ยนโบราณ 3 เวฟ ท้าประลองพยัคฆ์ Eddga',
    bounds: 28,
    isTown: false,
    isInstance: true,
    skyDay: '#162421',
    skyNight: '#0e1715',
    groundTheme: 'bamboo',
    portals: [],
    monsterSpawns: [],
    mvpBossId: 'eddga',
  },
  instance_abyss: {
    id: 'instance_abyss',
    name: 'Abyss Dungeon (Instance)',
    thaiName: 'ดันเจี้ยนพิเศษ: Abyss Dungeon',
    levelRange: 'Hard · 3 Waves',
    description: 'ขุมนรกอเวจี 3 เวฟ ล่าสุดยอดจอมมาร Baphomet เพื่อไอเทมระดับ MVP',
    bounds: 28,
    isTown: false,
    isInstance: true,
    skyDay: '#180d16',
    skyNight: '#10080f',
    groundTheme: 'dungeon',
    portals: [],
    monsterSpawns: [],
    mvpBossId: 'baphomet',
  },
};

export const NPCS: NpcDef[] = [
  {
    id: 'npc_commander',
    name: 'Commander Julian',
    title: 'หัวหน้าหน่วยลาดตระเวน (Quest)',
    mapId: 'prontera',
    x: -7,
    z: 6,
    role: 'quest',
    shirtColor: '#1d4ed8',
    hairColor: '#f4c842',
    headgear: 'crown',
    dialogue:
      'ยินดีต้อนรับสู่เมืองหลวง Prontera นักผจญภัย! รับภารกิจกำจัดมอนสเตอร์และปกป้องอาณาจักร Midgard ได้ที่นี่เลย',
  },
  {
    id: 'npc_merchant',
    name: 'Kafra & Shop',
    title: 'ร้านขายยา & อาวุธ (Merchant)',
    mapId: 'prontera',
    x: 8,
    z: 6,
    role: 'merchant',
    shirtColor: '#be185d',
    hairColor: '#2563eb',
    headgear: 'ribbon',
    dialogue:
      'สวัสดีค่ะ! ต้องการซื้อ Red/Blue Potion อาวุธใหม่ หรือขายของดรอปจากมอนสเตอร์ไหมคะ?',
  },
  {
    id: 'npc_blacksmith',
    name: 'Master Whitesmith',
    title: 'ช่างตีบวกอาวุธ (Refiner)',
    mapId: 'prontera',
    x: 11,
    z: -7,
    role: 'refiner',
    shirtColor: '#9a3412',
    hairColor: '#6b3e26',
    headgear: 'devil_horns',
    dialogue:
      'ฮ่าฮ่า! อยากตีบวกอาวุธให้ส่องประกายและตีแรงขึ้นไหม? เอาอาวุธที่สวมใส่มาให้ข้าตีบวกได้เลย!',
  },
  {
    id: 'npc_gatekeeper',
    name: 'Valkyrie Herald',
    title: 'ผู้พิทักษ์ดันเจี้ยน (Dungeon)',
    mapId: 'prontera',
    x: -11,
    z: -7,
    role: 'dungeon',
    shirtColor: '#f8fafc',
    hairColor: '#e2e8f0',
    headgear: 'angel_halo',
    dialogue:
      'เหล่าผู้กล้า พร้อมเข้าสู่โหมดลงดันเจี้ยนพิเศษ 3 เวฟเพื่อล่าบอสและรับรางวัลใหญ่หรือยัง?',
  },
  {
    id: 'npc_field_scout',
    name: 'Scout Lina',
    title: 'หน่วยสอดแนม (Field Quest)',
    mapId: 'prontera_field',
    x: -6,
    z: -24,
    role: 'quest',
    shirtColor: '#047857',
    hairColor: '#f472b6',
    headgear: 'cat_ears',
    dialogue:
      'แถวนี้มีฝูง Poring และ Lunatic ชุกชุมมาก ระวังบอส King Poring ที่จะโผล่มาทุก 5 นาทีด้วยนะ!',
  },
];

export const QUESTS: QuestDef[] = [
  {
    id: 'q_poring_hunt',
    title: 'First Hunt: Poring Patrol',
    thaiTitle: 'ภารกิจแรก: กำจัด Poring 5 ตัว',
    npcId: 'npc_commander',
    description: 'ออกไปที่ทุ่งหญ้า Prontera Field (วาร์ปทิศใต้) แล้วกำจัด Poring จำนวน 5 ตัว',
    targetType: 'kill_monster',
    targetId: 'poring',
    requiredCount: 5,
    rewardExp: 450,
    rewardZeny: 800,
    rewardItemId: 'poring_hat_item',
  },
  {
    id: 'q_payon_wolves',
    title: 'Forest Threat: Payon Wolves',
    thaiTitle: 'ภัยป่า Payon: ล่า Savage Wolf 5 ตัว',
    npcId: 'npc_commander',
    description: 'เดินทางไปยังป่า Payon Forest (วาร์ปทิศตะวันออก) และกำจัด Savage Wolf 5 ตัว',
    targetType: 'kill_monster',
    targetId: 'wolf',
    requiredCount: 5,
    rewardExp: 1800,
    rewardZeny: 2400,
    rewardItemId: 'orange_potion',
  },
  {
    id: 'q_dungeon_purge',
    title: 'Cavern Purge: Undead Knights',
    thaiTitle: 'กวาดล้างดันเจี้ยน: Skeleton 5 ตัว',
    npcId: 'npc_commander',
    description: 'บุกเข้าสู่ดันเจี้ยนใต้ดิน (วาร์ปทิศตะวันตก) และปราบ Skeleton Soldier 5 ตัว',
    targetType: 'kill_monster',
    targetId: 'skeleton',
    requiredCount: 5,
    rewardExp: 3400,
    rewardZeny: 4500,
    rewardItemId: 'devil_horns_item',
  },
  {
    id: 'q_slay_mvp',
    title: 'Hero of Midgard: MVP Slayer',
    thaiTitle: 'ผู้พิชิต MVP: ปราบบอส MVP 1 ตัว',
    npcId: 'npc_field_scout',
    description: 'ร่วมล่าบอส MVP ประจำแผนที่หรือบอสในดันเจี้ยนพิเศษให้สำเร็จ 1 ครั้ง',
    targetType: 'kill_mvp',
    targetId: 'any_mvp',
    requiredCount: 1,
    rewardExp: 6500,
    rewardZeny: 10000,
    rewardItemId: 'yggdrasil_berry',
  },
];

export function computeDerivedStats(
  job: JobClass,
  baseLv: number,
  stats: CoreStats,
  inventory: GameItem[],
  equippedWeaponId: string | null,
  equippedHeadgearId: HeadgearId,
  blessingActive: boolean
): DerivedStats {
  const weapon = inventory.find((i) => i.id === equippedWeaponId);
  const refine = weapon?.refine ?? 0;
  const weaponAtk = (weapon?.atkBonus ?? 0) + refine * 18;
  const weaponMatk = (weapon?.matkBonus ?? 0) + refine * 18;

  // Card passive bonuses
  let cardHp = 0;
  let cardAtk = 0;
  let cardMatk = 0;
  let cardCrit = 0;
  for (const item of inventory) {
    if (item.category === 'card') {
      cardHp += item.hpBonus ?? 0;
      cardAtk += item.atkBonus ?? 0;
      cardMatk += item.matkBonus ?? 0;
      cardCrit += item.critBonus ?? 0;
    }
  }

  // Headgear bonuses
  let hgHp = 0;
  let hgSp = 0;
  let hgAtk = 0;
  let hgMatk = 0;
  let hgCrit = 0;
  let hgDef = 0;
  let hgAspd = 0;
  if (equippedHeadgearId === 'poring_hat') {
    hgHp = 120;
    hgCrit = 4;
  } else if (equippedHeadgearId === 'cat_ears') {
    hgAspd = 0.1;
  } else if (equippedHeadgearId === 'crown') {
    hgAtk = 45;
    hgMatk = 45;
  } else if (equippedHeadgearId === 'ribbon') {
    hgSp = 80;
    hgDef = 15;
  } else if (equippedHeadgearId === 'angel_halo') {
    hgMatk = 60;
    hgHp = 100;
  } else if (equippedHeadgearId === 'devil_horns') {
    hgAtk = 50;
    hgCrit = 8;
  }

  const blessMult = blessingActive ? 1.3 : 1.0;

  const jobHpBase = job === 'swordsman' ? 1100 : job === 'priest' ? 900 : 750;
  const maxHp = Math.round(
    jobHpBase + baseLv * 115 + stats.vit * 48 + (weapon?.hpBonus ?? 0) + cardHp + hgHp
  );
  const maxSp = Math.round(
    140 + baseLv * 14 + stats.int * 14 + (weapon?.spBonus ?? 0) + hgSp
  );

  const atk = Math.round(
    (70 + baseLv * 14 + stats.str * 11 + stats.dex * 3 + weaponAtk + cardAtk + hgAtk) *
      blessMult
  );
  const matk = Math.round(
    (75 + baseLv * 15 + stats.int * 13 + stats.dex * 4 + weaponMatk + cardMatk + hgMatk) *
      blessMult
  );
  const def = Math.round(15 + baseLv * 2 + stats.vit * 2.5 + hgDef);

  // Swordsman has high rapid crit rate & guaranteed 1,500+ crit floor!
  const baseCrit = job === 'swordsman' ? 42 : 12;
  const critRate = Math.min(
    92,
    baseCrit + stats.luk * 0.9 + (weapon?.critBonus ?? 0) + cardCrit + hgCrit
  );
  const critFloor = job === 'swordsman' ? 1500 + baseLv * 35 + refine * 85 : 0;

  const attackSpeed =
    (job === 'swordsman' ? 1.75 : 1.15) * (1 + stats.agi * 0.015 + hgAspd + (blessingActive ? 0.15 : 0));
  const moveSpeed = 7.4 + Math.min(3.0, stats.agi * 0.04) + (blessingActive ? 1.1 : 0);

  return {
    maxHp,
    maxSp,
    atk,
    matk,
    def,
    critRate,
    critFloor,
    attackSpeed,
    moveSpeed,
  };
}

export function createInitialSaveState(
  customization: SaveState['customization']
): SaveState {
  const jobInfo = JOB_INFO[customization.job];
  const starterWeaponId =
    customization.job === 'swordsman'
      ? 'bastard_sword'
      : customization.job === 'mage'
        ? 'arc_wand'
        : 'holy_rod';

  const starterItems: GameItem[] = [
    { ...ITEM_CATALOG[starterWeaponId], quantity: 1, refine: 1 },
    { ...ITEM_CATALOG.red_potion, quantity: 15 },
    { ...ITEM_CATALOG.blue_potion, quantity: 10 },
    { ...ITEM_CATALOG.apple, quantity: 5 },
  ];

  const derived = computeDerivedStats(
    customization.job,
    1,
    jobInfo.baseStats,
    starterItems,
    starterWeaponId,
    customization.headgear,
    false
  );

  return {
    customization,
    baseLv: 1,
    jobLv: 1,
    exp: 0,
    maxExp: 180,
    jobExp: 0,
    maxJobExp: 120,
    zeny: 1200,
    hp: derived.maxHp,
    sp: derived.maxSp,
    statPoints: 6,
    stats: { ...jobInfo.baseStats },
    mapId: 'prontera',
    inventory: starterItems,
    equippedWeaponId: starterWeaponId,
    equippedHeadgearId: customization.headgear,
    quests: {
      q_poring_hunt: { questId: 'q_poring_hunt', status: 'available', progress: 0 },
      q_payon_wolves: { questId: 'q_payon_wolves', status: 'available', progress: 0 },
      q_dungeon_purge: { questId: 'q_dungeon_purge', status: 'available', progress: 0 },
      q_slay_mvp: { questId: 'q_slay_mvp', status: 'available', progress: 0 },
    },
    mvpTimerSec: 300,
    settings: {
      quality: 'high',
      timeMode: 'auto',
      botCount: 12,
      bgmEnabled: true,
      sfxEnabled: true,
      showMobileControls: false,
      autoBattle: false,
    },
  };
}

export const SAVE_STORAGE_KEY = 'ro_chronicles_midgard_save_v1';
