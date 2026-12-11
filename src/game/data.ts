import {
  CoreStats,
  DailyQuestDef,
  DerivedStats,
  ElementType,
  EnchantOption,
  GameItem,
  HandbookState,
  HeadgearId,
  JobClass,
  JobTier,
  MapDef,
  MapId,
  MonsterTemplate,
  MountId,
  NpcDef,
  PetId,
  QuestDef,
  SaveState,
  SkillDef,
  WingId,
} from './types';

export const JOB_INFO: Record<
  JobClass,
  {
    name: string;
    thaiName: string;
    tier2Name: string;
    tier2ThaiName: string;
    tier3Name: string;
    tier3ThaiName: string;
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
    tier2Name: 'Knight',
    tier2ThaiName: 'อัศวิน (Knight)',
    tier3Name: 'Lord Knight',
    tier3ThaiName: 'จอมอัศวิน (Lord Knight)',
    role: 'Melee Crit Striker / Tank',
    summary:
      'นักรบระยะประชิดความเร็วสูง ฟันต่อเนื่องและติดคริติคอลถี่รัว ดาเมจพุ่งแรงไร้ขีดจำกัดตามค่า ATK ด้วยสกิล Bash, Bowling Bash และ Spiral Pierce',
    accent: '#ef4444',
    baseStats: { str: 14, agi: 12, vit: 12, int: 4, dex: 10, luk: 14 },
    weaponName: 'Bastard Sword',
  },
  archer: {
    name: 'Archer',
    thaiName: 'นักธนู (Archer)',
    tier2Name: 'Hunter',
    tier2ThaiName: 'พรานธนู (Hunter)',
    tier3Name: 'Sniper',
    tier3ThaiName: 'สไนเปอร์ (Sniper)',
    role: 'Long-Range Rapid DPS',
    summary:
      'นักแม่นธนูระยะไกลที่ยิงลูกธนูรัวเร็วมาก (High ASPD) สลับลูกธนูธาตุชนะทางศัตรูได้ทุกตัว พร้อมสกิล Blitz Beat และ Sharp Shooting',
    accent: '#10b981',
    baseStats: { str: 6, agi: 18, vit: 8, int: 6, dex: 18, luk: 12 },
    weaponName: 'Hunter Bow',
  },
  mage: {
    name: 'Mage',
    thaiName: 'นักเวท (Mage)',
    tier2Name: 'Wizard',
    tier2ThaiName: 'จอมเวท (Wizard)',
    tier3Name: 'High Wizard',
    tier3ThaiName: 'มหาจอมเวท (High Wizard)',
    role: 'Fireball & Elemental Nuker',
    summary:
      'จอมเวทระยะไกลผู้ขว้างลูกไฟและร่ายเวทมนตร์หลายธาตุวงกว้าง (AoE) ถล่มมอนสเตอร์ทั้งฝูงด้วย Storm Gust, Lord of Vermilion และ Gravity Field',
    accent: '#3b82f6',
    baseStats: { str: 4, agi: 8, vit: 7, int: 18, dex: 14, luk: 6 },
    weaponName: 'Arc Wand',
  },
  priest: {
    name: 'Support Priest',
    thaiName: 'พระซัพพอร์ต (Priest)',
    tier2Name: 'High Priest',
    tier2ThaiName: 'มหาสังฆราช (High Priest)',
    tier3Name: 'Arch Bishop',
    tier3ThaiName: 'มหาสังฆราชสูงสุด (Arch Bishop)',
    role: 'Healer / Holy Striker',
    summary:
      'นักบวชศักดิ์สิทธิ์ผู้ค้ำจุนปาร์ตี้ ฮีลหมู่ บัฟ Blessing/Kyrie และพัฒนาเป็น Arch Bishop ใช้ Judex พิพากษาแสงถล่มบอส MVP',
    accent: '#f59e0b',
    baseStats: { str: 6, agi: 7, vit: 12, int: 16, dex: 12, luk: 8 },
    weaponName: 'Holy Cross Rod',
  },
  monk: {
    name: 'Monk',
    thaiName: 'นักพรตหมัดเหล็ก (Monk)',
    tier2Name: 'Champion',
    tier2ThaiName: 'แชมเปี้ยน (Champion)',
    tier3Name: 'Shura',
    tier3ThaiName: 'ชูร่าจอมราชันย์ (Shura)',
    role: 'Combo Brawler / Burst',
    summary:
      'ยอดนักสู้หมัดต่อเนื่องและพลังปราณ ใช้สนับมือคู่ซัดคอมโบ Triple Attack, Finger Offensive และท่าไม้ตายหมัดอสุรา Asura Strike ปิดฉากบอส!',
    accent: '#fbbf24',
    baseStats: { str: 15, agi: 14, vit: 11, int: 8, dex: 11, luk: 11 },
    weaponName: 'Iron Knuckles',
  },
  assassin: {
    name: 'Assassin',
    thaiName: 'นักฆ่าเงา (Assassin)',
    tier2Name: 'Assassin Cross',
    tier2ThaiName: 'แอสซาซินครอส (Assassin Cross)',
    tier3Name: 'Guillotine Cross',
    tier3ThaiName: 'กิโยตินครอส (Guillotine Cross)',
    role: 'Dual Katar Crit Slayer',
    summary:
      'มือสังหารเงาผู้ใช้อาวุธคาตาร์คู่โจมตีความเร็วสูงสุด คริติคอลรัวด้วยบัฟ Enchant Deadly Poison และท่าปลิดชีพ Cross Impact!',
    accent: '#a855f7',
    baseStats: { str: 14, agi: 18, vit: 8, int: 4, dex: 12, luk: 16 },
    weaponName: 'Jur Katar',
  },
};

export function getJobDisplayTitle(job: JobClass, tier: JobTier): string {
  const info = JOB_INFO[job];
  if (tier === 3) return info.tier3ThaiName;
  if (tier === 2) return info.tier2ThaiName;
  return info.thaiName;
}

export function getSkillKeyLabel(hotkey: number): string {
  if (hotkey === 4) return 'Q';
  if (hotkey === 5) return 'E';
  if (hotkey === 6) return 'R';
  if (hotkey === 7) return 'F';
  return String(hotkey);
}

export const ELEMENT_INFO: Record<
  ElementType,
  { name: string; thaiName: string; shortLabel: string; color: string; bg: string }
> = {
  neutral: { name: 'Neutral', thaiName: 'ไร้ธาตุ', shortLabel: 'กลาง', color: '#cbd5e1', bg: '#334155' },
  fire: { name: 'Fire', thaiName: 'ไฟ', shortLabel: 'ไฟ', color: '#fb923c', bg: '#7c2d12' },
  water: { name: 'Water', thaiName: 'น้ำ', shortLabel: 'น้ำ', color: '#38bdf8', bg: '#0c4a6e' },
  wind: { name: 'Wind', thaiName: 'ลม', shortLabel: 'ลม', color: '#4ade80', bg: '#14532d' },
  earth: { name: 'Earth', thaiName: 'ดิน', shortLabel: 'ดิน', color: '#d97706', bg: '#451a03' },
  holy: { name: 'Holy', thaiName: 'ศักดิ์สิทธิ์', shortLabel: 'แสง', color: '#fef08a', bg: '#713f12' },
  dark: { name: 'Dark', thaiName: 'ความมืด', shortLabel: 'มืด', color: '#c084fc', bg: '#3b0764' },
};

export const ELEMENT_ORDER: ElementType[] = ['neutral', 'fire', 'water', 'wind', 'earth', 'holy', 'dark'];

export const ELEMENT_COUNTER: Record<ElementType, ElementType> = {
  neutral: 'neutral',
  fire: 'water',
  water: 'wind',
  wind: 'earth',
  earth: 'fire',
  holy: 'dark',
  dark: 'holy',
};

export const DEBUFF_META: Record<
  'curse' | 'armor_break' | 'bleed' | 'slow' | 'silence',
  { label: string; desc: string; color: string }
> = {
  curse: { label: 'คำสาป (Curse)', desc: 'ลด ATK & MATK -30%', color: '#c084fc' },
  armor_break: { label: 'เกราะแตก (Break)', desc: 'ลด DEF -45% & ลดเกราะ -22%', color: '#fb923c' },
  bleed: { label: 'เลือดไหล (Bleed)', desc: 'เสียเลือด 2.2%/วิ & ดูดเลือดลดครึ่ง', color: '#f43f5e' },
  slow: { label: 'เชื่องช้า (Slow)', desc: 'ลดความเร็วเดิน -40% & ตีช้าลง -30%', color: '#38bdf8' },
  silence: { label: 'ใบ้สกิล (Silence)', desc: 'ห้ามใช้สกิลโจมตี (ใช้ฮีล/บัฟ/ยาแก้ได้)', color: '#facc15' },
};

export function getElementMultiplier(
  atkEl: ElementType,
  defEl: ElementType
): { mult: number; isAdvantage: boolean } {
  if (atkEl === 'fire' && defEl === 'earth') return { mult: 2.5, isAdvantage: true }; // +150%
  if (atkEl === 'earth' && defEl === 'wind') return { mult: 2.5, isAdvantage: true };
  if (atkEl === 'wind' && defEl === 'water') return { mult: 2.5, isAdvantage: true };
  if (atkEl === 'water' && defEl === 'fire') return { mult: 2.5, isAdvantage: true };
  if (atkEl === 'holy' && defEl === 'dark') return { mult: 2.5, isAdvantage: true };
  if (atkEl === 'dark' && defEl === 'holy') return { mult: 2.5, isAdvantage: true };
  if (atkEl === defEl && atkEl !== 'neutral') return { mult: 0.8, isAdvantage: false };
  return { mult: 1.0, isAdvantage: false };
}

export function calcMaxExp(lv: number, rebirthCount = 0): number {
  const rebScale = 1 + rebirthCount * 0.25;
  return Math.round((140 * Math.pow(lv, 1.52) + lv * 105) * rebScale);
}

export function calcMaxJobExp(jobLv: number, tier: JobTier = 1): number {
  const tierScale = tier === 3 ? 1.45 : tier === 2 ? 1.2 : 1.0;
  return Math.round((95 * Math.pow(jobLv, 1.44) + jobLv * 65) * tierScale);
}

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

export const WINGS: {
  id: WingId;
  name: string;
  bonusText: string;
  atkBonus: number;
  matkBonus: number;
  hpBonus: number;
  critBonus: number;
  speedBonus: number;
}[] = [
  { id: 'none', name: 'ไม่ใส่ปีก', bonusText: 'ไม่มีโบนัส', atkBonus: 0, matkBonus: 0, hpBonus: 0, critBonus: 0, speedBonus: 0 },
  { id: 'angel_wings', name: 'Angel Wings (ปีกนางฟ้า)', bonusText: '+120 ATK/MATK · +800 HP', atkBonus: 120, matkBonus: 120, hpBonus: 800, critBonus: 4, speedBonus: 0.6 },
  { id: 'devil_wings', name: 'Devil Wings (ปีกปีศาจ)', bonusText: '+180 ATK · +12% Crit', atkBonus: 180, matkBonus: 80, hpBonus: 400, critBonus: 12, speedBonus: 0.7 },
  { id: 'valkyrie_wings', name: 'Valkyrie Wings (ปีกวัลคีเรีย)', bonusText: '+220 ATK/MATK · +1,500 HP · +10% Crit', atkBonus: 220, matkBonus: 220, hpBonus: 1500, critBonus: 10, speedBonus: 1.0 },
  { id: 'flame_wings', name: 'Phoenix Flame Wings (ปีกเพลิงอมตะ)', bonusText: '+260 ATK/MATK · +1,200 HP · +15% Crit', atkBonus: 260, matkBonus: 260, hpBonus: 1200, critBonus: 15, speedBonus: 1.1 },
];

export const PETS: {
  id: PetId;
  name: string;
  thaiName: string;
  price: number;
  description: string;
  bonusText: string;
  atkBonus: number;
  matkBonus: number;
  hpBonus: number;
  critBonus: number;
}[] = [
  { id: 'none', name: 'No Pet', thaiName: 'ไม่พาสัตว์เลี้ยง', price: 0, description: '', bonusText: '', atkBonus: 0, matkBonus: 0, hpBonus: 0, critBonus: 0 },
  {
    id: 'poring_pet',
    name: 'Poring Pet',
    thaiName: 'Poring น้อย (สัตว์เลี้ยง)',
    price: 3500,
    description: 'เดินตามช่วยเก็บไอเทมอัตโนมัติ +500 Max HP และ +40 ATK/MATK',
    bonusText: '+500 HP · +40 ATK/MATK',
    atkBonus: 40,
    matkBonus: 40,
    hpBonus: 500,
    critBonus: 2,
  },
  {
    id: 'lunatic_pet',
    name: 'Lunatic Pet',
    thaiName: 'Lunatic ขนฟู (สัตว์เลี้ยง)',
    price: 7500,
    description: 'กระต่ายนำโชคช่วยเก็บของ +8% Crit และ +85 ATK/MATK',
    bonusText: '+85 ATK/MATK · +8% Crit',
    atkBonus: 85,
    matkBonus: 85,
    hpBonus: 400,
    critBonus: 8,
  },
  {
    id: 'wolf_pet',
    name: 'Baby Wolf Pet',
    thaiName: 'ลูกหมาป่า Savageling',
    price: 14000,
    description: 'หมาป่าน้อยดุดันช่วยเก็บของ +160 ATK, +1,000 HP, +10% Crit',
    bonusText: '+160 ATK · +1,000 HP · +10% Crit',
    atkBonus: 160,
    matkBonus: 90,
    hpBonus: 1000,
    critBonus: 10,
  },
  {
    id: 'bapho_jr_pet',
    name: 'Baphomet Jr.',
    thaiName: 'Baphomet Jr. (สัตว์เลี้ยงระดับตำนาน)',
    price: 28000,
    description: 'จอมมารน้อยช่วยเก็บไอเทม +260 ATK/MATK, +1,600 HP, +14% Crit',
    bonusText: '+260 ATK/MATK · +1,600 HP · +14% Crit',
    atkBonus: 260,
    matkBonus: 260,
    hpBonus: 1600,
    critBonus: 14,
  },
];

export const MOUNTS: {
  id: MountId;
  name: string;
  thaiName: string;
  price: number;
  description: string;
}[] = [
  { id: 'none', name: 'On Foot', thaiName: 'เดินเท้า', price: 0, description: 'เดินเท้าปกติ' },
  {
    id: 'peco_peco',
    name: 'Peco Peco',
    thaiName: 'นกยักษ์ Peco Peco',
    price: 5000,
    description: 'สัตว์ขี่คู่ใจแห่ง Rune-Midgarts กดขี่แล้ววิ่งเร็วขึ้น +40% นอกการต่อสู้',
  },
  {
    id: 'wolf_mount',
    name: 'Battle Wolf',
    thaiName: 'หมาป่าศึก (Battle Wolf)',
    price: 12000,
    description: 'หมาป่าศึกสายฟ้า กดขี่แล้ววิ่งเร็วขึ้น +40% นอกการต่อสู้ พร้อมรูปลักษณ์สุดเท่',
  },
];

export const SKILLS_BY_JOB: Record<JobClass, SkillDef[]> = {
  swordsman: [
    {
      id: 'bash',
      name: 'Bash',
      thaiName: 'Bash (ฟันทะลวง)',
      job: 'swordsman',
      requiredTier: 1,
      element: 'neutral',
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
      thaiName: 'Magnum Break (ระเบิดเพลิง)',
      job: 'swordsman',
      requiredTier: 1,
      element: 'fire',
      spCost: 16,
      cooldown: 5.0,
      range: 3.2,
      aoeRadius: 5.5,
      multiplier: 1.85,
      hits: 1,
      description: 'ระเบิดคลื่นธาตุไฟรอบตัว ชนะทางธาตุดินแรงขึ้น +150%',
      color: '#ef4444',
      hotkey: 2,
    },
    {
      id: 'sonic_blow',
      name: 'Sonic Blow',
      thaiName: 'Sonic Blow (คมดาบความเร็วแสง)',
      job: 'swordsman',
      requiredTier: 1,
      element: 'wind',
      spCost: 24,
      cooldown: 6.5,
      range: 3.6,
      aoeRadius: 2.5,
      multiplier: 1.15,
      hits: 5,
      description: 'พุ่งฟันธาตุลมต่อเนื่อง 5 ครั้งรัวๆ ชนะทางธาตุน้ำแรงขึ้น +150%',
      color: '#fbbf24',
      hotkey: 3,
    },
    {
      id: 'bowling_bash',
      name: 'Bowling Bash',
      thaiName: 'Bowling Bash (คลาส 2: คลื่นดาบพายุ)',
      job: 'swordsman',
      requiredTier: 2,
      element: 'fire',
      spCost: 30,
      cooldown: 7.0,
      range: 4.5,
      aoeRadius: 6.2,
      multiplier: 2.25,
      hits: 2,
      description: 'สกิล Knight: ฟาดคลื่นดาบเพลิงกระแทกศัตรูทั้งฝูง 2 ระลอกรุนแรง',
      color: '#fb7185',
      hotkey: 4,
    },
    {
      id: 'spiral_pierce',
      name: 'Spiral Pierce',
      thaiName: 'Spiral Pierce (จุติ: หอกสวรรค์ทะลวง)',
      job: 'swordsman',
      requiredTier: 3,
      element: 'holy',
      spCost: 42,
      cooldown: 9.0,
      range: 6.0,
      aoeRadius: 3.5,
      multiplier: 2.45,
      hits: 5,
      description: 'ท่าไม้ตาย Lord Knight: ควงดาบแสงศักดิ์สิทธิ์ทะลวง 5 ฮิต ชนะทางธาตุมืด +150%',
      color: '#fde047',
      hotkey: 5,
    },
    {
      id: 'frost_blade',
      name: 'Frost Blade',
      thaiName: 'Frost Blade (คมดาบเหมันต์)',
      job: 'swordsman',
      requiredTier: 1,
      element: 'water',
      spCost: 18,
      cooldown: 4.8,
      range: 4.0,
      aoeRadius: 4.8,
      multiplier: 1.65,
      hits: 3,
      description: 'ฟาดคลื่นดาบน้ำแข็งธาตุน้ำ 3 ระลอก ชนะทางธาตุไฟแรงขึ้น +150%',
      color: '#38bdf8',
      hotkey: 6,
    },
    {
      id: 'endure_aura',
      name: 'Endure & Berserk',
      thaiName: 'Endure (จิตแกร่ง + ล้างดีบัพ)',
      job: 'swordsman',
      requiredTier: 1,
      element: 'neutral',
      spCost: 22,
      cooldown: 11.0,
      range: 0,
      aoeRadius: 0,
      multiplier: 1,
      hits: 1,
      isBuff: true,
      isCleanse: true,
      buffType: 'endure',
      description: 'ปลุกจิตแกร่ง: +20% ATK, +35% DEF, ลดดาเมจ +18% และล้างดีบัพบอสทันที!',
      color: '#fbbf24',
      hotkey: 7,
    },
  ],
  archer: [
    {
      id: 'double_strafe',
      name: 'Double Strafe',
      thaiName: 'Double Strafe (ยิงธนูแฝด)',
      job: 'archer',
      requiredTier: 1,
      element: 'neutral',
      spCost: 8,
      cooldown: 1.6,
      range: 16.5,
      aoeRadius: 0,
      multiplier: 1.38,
      hits: 2,
      description: 'ยิงลูกธนูแฝดพุ่งความเร็วสูง 2 ดอกซ้อน (ใช้ธาตุที่เคลือบอยู่)',
      color: '#10b981',
      hotkey: 1,
    },
    {
      id: 'arrow_shower',
      name: 'Arrow Shower',
      thaiName: 'Arrow Shower (ฝนธนูสังหาร)',
      job: 'archer',
      requiredTier: 1,
      element: 'fire',
      spCost: 16,
      cooldown: 4.2,
      range: 16.5,
      aoeRadius: 6.0,
      multiplier: 1.3,
      hits: 3,
      description: 'ระดมยิงห่าฝนธนูเพลิงลงบนพื้นที่เป้าหมาย โจมตีศัตรูเป็นกลุ่ม 3 ระลอก',
      color: '#34d399',
      hotkey: 2,
    },
    {
      id: 'arrow_storm',
      name: 'Arrow Storm',
      thaiName: 'Arrow Storm (พายุธนูรัวเร็ว)',
      job: 'archer',
      requiredTier: 1,
      element: 'wind',
      spCost: 24,
      cooldown: 6.0,
      range: 17.0,
      aoeRadius: 6.5,
      multiplier: 1.22,
      hits: 6,
      description: 'ปลดปล่อยพายุลูกธนูรัว 6 ชุดถล่มเป้าหมายและศัตรูรอบข้าง',
      color: '#facc15',
      hotkey: 3,
    },
    {
      id: 'blitz_beat',
      name: 'Blitz Beat',
      thaiName: 'Blitz Beat (คลาส 2: พญาเหยี่ยวโจมตี)',
      job: 'archer',
      requiredTier: 2,
      element: 'wind',
      spCost: 28,
      cooldown: 6.5,
      range: 17.0,
      aoeRadius: 5.5,
      multiplier: 1.8,
      hits: 4,
      description: 'สกิล Hunter: เรียกพญาเหยี่ยวโฉบโจมตีเป้าหมายหมู่ 4 ครั้งรัวๆ',
      color: '#4ade80',
      hotkey: 4,
    },
    {
      id: 'sharp_shooting',
      name: 'Sharp Shooting',
      thaiName: 'Sharp Shooting (จุติ: ศรสังหารเจาะเกราะ)',
      job: 'archer',
      requiredTier: 3,
      element: 'holy',
      spCost: 40,
      cooldown: 8.5,
      range: 18.0,
      aoeRadius: 5.0,
      multiplier: 4.2,
      hits: 2,
      description: 'ท่าไม้ตาย Sniper: ยิงศรแสงเจาะทะลุแนวเส้นตรง การันตีคริติคอลมหาศาล',
      color: '#fef08a',
      hotkey: 5,
    },
    {
      id: 'claymore_trap',
      name: 'Earth Claymore Trap',
      thaiName: 'Claymore Trap (กับดักปฐพีระเบิด)',
      job: 'archer',
      requiredTier: 1,
      element: 'earth',
      spCost: 20,
      cooldown: 5.2,
      range: 15.0,
      aoeRadius: 5.8,
      multiplier: 1.7,
      hits: 3,
      description: 'ยิงกับดักระเบิดธาตุดินถล่มศัตรูเป็นกลุ่ม 3 ระลอก (ชนะธาตุลม +150%)',
      color: '#d97706',
      hotkey: 6,
    },
    {
      id: 'true_sight',
      name: 'True Sight',
      thaiName: 'True Sight (เนตรเหยี่ยว + ล้างดีบัพ)',
      job: 'archer',
      requiredTier: 1,
      element: 'neutral',
      spCost: 22,
      cooldown: 11.0,
      range: 0,
      aoeRadius: 0,
      multiplier: 1,
      hits: 1,
      isBuff: true,
      isCleanse: true,
      buffType: 'true_sight',
      description: 'เปิดเนตรเหยี่ยว: +20% ATK, +22% Crit, +35% Crit DMG และล้างดีบัพทันที!',
      color: '#34d399',
      hotkey: 7,
    },
  ],
  mage: [
    {
      id: 'fire_bolt',
      name: 'Fireball',
      thaiName: 'Fireball (ลูกไฟอัคคี)',
      job: 'mage',
      requiredTier: 1,
      element: 'fire',
      spCost: 10,
      cooldown: 1.7,
      range: 15.0,
      aoeRadius: 3.6,
      multiplier: 1.55,
      hits: 2,
      description: 'ยิงลูกบอลไฟธาตุไฟไประเบิดแผดเผาศัตรูรอบจุดปะทะ (ชนะธาตุดิน +150%)',
      color: '#f97316',
      hotkey: 1,
    },
    {
      id: 'storm_gust',
      name: 'Storm Gust',
      thaiName: 'Storm Gust (พายุหิมะ)',
      job: 'mage',
      requiredTier: 1,
      element: 'water',
      spCost: 22,
      cooldown: 5.5,
      range: 13.0,
      aoeRadius: 6.5,
      multiplier: 1.3,
      hits: 3,
      description: 'กางวงเวทน้ำแข็งธาตุน้ำซัดมอนสเตอร์ทั้งกลุ่ม 3 ระลอก (ชนะธาตุไฟ +150%)',
      color: '#38bdf8',
      hotkey: 2,
    },
    {
      id: 'meteor_storm',
      name: 'Meteor Storm',
      thaiName: 'Meteor Storm (ฝนดาวตก)',
      job: 'mage',
      requiredTier: 1,
      element: 'fire',
      spCost: 30,
      cooldown: 7.5,
      range: 14.0,
      aoeRadius: 7.5,
      multiplier: 1.65,
      hits: 4,
      description: 'อัญเชิญอุกกาบาตยักษ์ธาตุไฟ 4 ลูกถล่มพื้นที่วงเวทแดง',
      color: '#ef4444',
      hotkey: 3,
    },
    {
      id: 'lord_vermilion',
      name: 'Lord of Vermilion',
      thaiName: 'Lord of Vermilion (คลาส 2: อัสนีบาต)',
      job: 'mage',
      requiredTier: 2,
      element: 'wind',
      spCost: 36,
      cooldown: 7.2,
      range: 14.5,
      aoeRadius: 7.5,
      multiplier: 1.85,
      hits: 4,
      description: 'สกิล Wizard: เรียกพายุสายฟ้าธาตุลมฟาด 4 ระลอก (ชนะธาตุน้ำ +150%)',
      color: '#a3e635',
      hotkey: 4,
    },
    {
      id: 'gravity_field',
      name: 'Gravity Field',
      thaiName: 'Gravity Field (จุติ: หลุมดำแรงโน้มถ่วง)',
      job: 'mage',
      requiredTier: 3,
      element: 'holy',
      spCost: 48,
      cooldown: 9.5,
      range: 15.0,
      aoeRadius: 8.5,
      multiplier: 2.35,
      hits: 5,
      description: 'ท่าไม้ตาย High Wizard: บิดเบือนแรงโน้มถ่วงธาตุแสงถล่มศัตรูทั้งลาน 5 ฮิต',
      color: '#e879f9',
      hotkey: 5,
    },
    {
      id: 'heavens_drive',
      name: "Heaven's Drive",
      thaiName: "Heaven's Drive (หอกปฐพีผุด)",
      job: 'mage',
      requiredTier: 1,
      element: 'earth',
      spCost: 24,
      cooldown: 5.2,
      range: 14.0,
      aoeRadius: 6.2,
      multiplier: 1.65,
      hits: 3,
      description: 'เสกเสาหินแหลมธาตุดินพุ่งขึ้นแทงศัตรูทั้งกลุ่ม 3 ฮิต (ชนะธาตุลม +150%)',
      color: '#f59e0b',
      hotkey: 6,
    },
    {
      id: 'energy_coat',
      name: 'Energy Coat',
      thaiName: 'Energy Coat (เกราะเวท + ล้างดีบัพ)',
      job: 'mage',
      requiredTier: 1,
      element: 'neutral',
      spCost: 16,
      cooldown: 11.0,
      range: 0,
      aoeRadius: 0,
      multiplier: 1,
      hits: 1,
      isBuff: true,
      isCleanse: true,
      buffType: 'energy_coat',
      description: 'กางเกราะมานา: +30% MATK, ลดดาเมจ +22%, ฟื้น 20% SP และล้างดีบัพทันที!',
      color: '#60a5fa',
      hotkey: 7,
    },
  ],
  priest: [
    {
      id: 'heal',
      name: 'Heal',
      thaiName: 'Heal (ฟื้นฟูหมู่ + ล้างดีบัพ)',
      job: 'priest',
      requiredTier: 1,
      element: 'holy',
      spCost: 14,
      cooldown: 3.0,
      range: 12.0,
      aoeRadius: 12.0,
      multiplier: 2.6,
      hits: 1,
      isHeal: true,
      isCleanse: true,
      description: 'เสาแสงสีเขียวมรกตฟื้นฟู HP ให้ตนเองและปาร์ตี้พร้อมล้างดีบัพทันที',
      color: '#22c55e',
      hotkey: 1,
    },
    {
      id: 'blessing',
      name: 'Blessing',
      thaiName: 'Blessing (พรศักดิ์สิทธิ์)',
      job: 'priest',
      requiredTier: 1,
      element: 'holy',
      spCost: 18,
      cooldown: 8.0,
      range: 12.0,
      aoeRadius: 12.0,
      multiplier: 1,
      hits: 1,
      isBuff: true,
      isCleanse: true,
      buffType: 'blessing',
      description: 'มอบพรศักดิ์สิทธิ์เพิ่มพลังโจมตี +30%, ความเร็ว +15% และล้างดีบัพ 20 วินาที',
      color: '#facc15',
      hotkey: 2,
    },
    {
      id: 'holy_light',
      name: 'Holy Light',
      thaiName: 'Holy Light (ลำแสงพิพากษา)',
      job: 'priest',
      requiredTier: 1,
      element: 'holy',
      spCost: 16,
      cooldown: 3.4,
      range: 12.5,
      aoeRadius: 5.0,
      multiplier: 2.6,
      hits: 2,
      description: 'เรียกไม้กางเขนแสงพิพากษาธาตุศักดิ์สิทธิ์ (ชนะธาตุมืด +150%)',
      color: '#fef08a',
      hotkey: 3,
    },
    {
      id: 'magnus_exorcismus',
      name: 'Magnus Exorcismus',
      thaiName: 'Magnus Exorcismus (คลาส 2: วงเวทเทวทูต)',
      job: 'priest',
      requiredTier: 2,
      element: 'holy',
      spCost: 30,
      cooldown: 6.5,
      range: 13.0,
      aoeRadius: 7.2,
      multiplier: 2.0,
      hits: 4,
      description: 'สกิล High Priest: กางมหาคัมภีร์แสงชำระล้างศัตรูทั้งพื้นที่ 4 ระลอก',
      color: '#fde047',
      hotkey: 4,
    },
    {
      id: 'judex',
      name: 'Judex Exorcism',
      thaiName: 'Judex (จุติ: พิพากษาแสงสวรรค์)',
      job: 'priest',
      requiredTier: 3,
      element: 'holy',
      spCost: 44,
      cooldown: 8.5,
      range: 14.0,
      aoeRadius: 7.8,
      multiplier: 2.6,
      hits: 5,
      description: 'ท่าไม้ตาย Arch Bishop: เสกสายฟ้าแสงศักดิ์สิทธิ์ถล่มพื้นที่ 5 ฮิต!',
      color: '#f59e0b',
      hotkey: 5,
    },
    {
      id: 'sanctuary',
      name: 'Sanctuary',
      thaiName: 'Sanctuary (เขตแดนศักดิ์สิทธิ์)',
      job: 'priest',
      requiredTier: 1,
      element: 'holy',
      spCost: 24,
      cooldown: 6.0,
      range: 12.0,
      aoeRadius: 6.5,
      multiplier: 2.3,
      hits: 3,
      isHeal: true,
      isCleanse: true,
      description: 'กางวงเวทศักดิ์สิทธิ์: ฮีลทีม 40% + ล้างดีบัพ พร้อมแผดเผาศัตรูธาตุมืด!',
      color: '#4ade80',
      hotkey: 6,
    },
    {
      id: 'kyrie_eleison',
      name: 'Kyrie Eleison',
      thaiName: 'Kyrie Eleison (โล่เทวทูต + ล้างดีบัพ)',
      job: 'priest',
      requiredTier: 1,
      element: 'holy',
      spCost: 20,
      cooldown: 10.5,
      range: 0,
      aoeRadius: 0,
      multiplier: 1,
      hits: 1,
      isBuff: true,
      isCleanse: true,
      buffType: 'kyrie',
      description: 'โล่ศักดิ์สิทธิ์: ลดดาเมจ +28%, +25% MATK/ATK และล้างดีบัพทันที!',
      color: '#fde047',
      hotkey: 7,
    },
  ],
  monk: [
    {
      id: 'triple_attack',
      name: 'Triple Attack',
      thaiName: 'Triple Attack (สามหมัดพายุ)',
      job: 'monk',
      requiredTier: 1,
      element: 'neutral',
      spCost: 8,
      cooldown: 1.7,
      range: 3.3,
      aoeRadius: 0,
      multiplier: 1.15,
      hits: 3,
      description: 'ซัดสนับมือต่อเนื่อง 3 หมัดรวดในพริบตา (ใช้ธาตุที่เคลือบอยู่)',
      color: '#fbbf24',
      hotkey: 1,
    },
    {
      id: 'palm_strike',
      name: 'Palm Push Strike',
      thaiName: 'Palm Strike (ฝ่ามือปราณอัคคี)',
      job: 'monk',
      requiredTier: 1,
      element: 'fire',
      spCost: 16,
      cooldown: 4.5,
      range: 3.6,
      aoeRadius: 5.2,
      multiplier: 1.95,
      hits: 2,
      description: 'กระแทกฝ่ามือคลื่นความร้อนธาตุไฟใส่ศัตรูรอบทิศ 2 ฮิต (ชนะดิน +150%)',
      color: '#f97316',
      hotkey: 2,
    },
    {
      id: 'finger_offensive',
      name: 'Finger Offensive',
      thaiName: 'Finger Offensive (กระสุนปราณวายุ)',
      job: 'monk',
      requiredTier: 1,
      element: 'wind',
      spCost: 22,
      cooldown: 5.5,
      range: 13.0,
      aoeRadius: 3.4,
      multiplier: 1.18,
      hits: 5,
      description: 'ยิงลูกแก้วปราณธาตุลม 5 ลูกจากระยะไกลทะลวงเป้าหมาย (ชนะน้ำ +150%)',
      color: '#4ade80',
      hotkey: 3,
    },
    {
      id: 'chain_crush',
      name: 'Chain Crush Combo',
      thaiName: 'Chain Crush (คลาส 2: ทลายปฐพี)',
      job: 'monk',
      requiredTier: 2,
      element: 'earth',
      spCost: 30,
      cooldown: 6.8,
      range: 4.2,
      aoeRadius: 6.0,
      multiplier: 1.8,
      hits: 4,
      description: 'สกิล Champion: ทุบพื้นปล่อยคลื่นพลังปฐพี 4 ระลอกสะเทือนทั้งสนาม',
      color: '#d97706',
      hotkey: 4,
    },
    {
      id: 'asura_strike',
      name: 'Asura Strike',
      thaiName: 'Asura Strike (จุติ: หมัดราชันย์อสุรา)',
      job: 'monk',
      requiredTier: 3,
      element: 'holy',
      spCost: 48,
      cooldown: 9.0,
      range: 8.5,
      aoeRadius: 4.5,
      multiplier: 7.5,
      hits: 1,
      description: 'ท่าไม้ตาย Shura: รวบรวมพลังปราณและ SP ปล่อยหมัดอสุราปิดฉากบอสในหมัดเดียว!',
      color: '#f59e0b',
      hotkey: 5,
    },
    {
      id: 'occult_impaction',
      name: 'Occult Impaction',
      thaiName: 'Occult Impaction (หมัดทะลวงจิต)',
      job: 'monk',
      requiredTier: 1,
      element: 'earth',
      spCost: 20,
      cooldown: 4.8,
      range: 3.6,
      aoeRadius: 0,
      multiplier: 2.95,
      hits: 1,
      description: 'หมัดทะลวงเกราะภายใน การันตีคริติคอล 100% ยิ่งบอสเกราะหนายิ่งแรง!',
      color: '#fde047',
      hotkey: 6,
    },
    {
      id: 'steel_body',
      name: 'Steel Body',
      thaiName: 'Steel Body (กายาเหล็ก + ล้างดีบัพ)',
      job: 'monk',
      requiredTier: 1,
      element: 'neutral',
      spCost: 24,
      cooldown: 11.5,
      range: 0,
      aoeRadius: 0,
      multiplier: 1,
      hits: 1,
      isBuff: true,
      isHeal: true,
      isCleanse: true,
      buffType: 'steel_body',
      description: 'เคลือบกายาเหล็ก: ลดดาเมจ +32%, +25% ATK, ฟื้น 25% HP และล้างดีบัพทันที!',
      color: '#fbbf24',
      hotkey: 7,
    },
  ],
  assassin: [
    {
      id: 'double_fang',
      name: 'Sonic Double Fang',
      thaiName: 'Double Fang (เขี้ยวคู่ความเร็วแสง)',
      job: 'assassin',
      requiredTier: 1,
      element: 'neutral',
      spCost: 8,
      cooldown: 1.5,
      range: 3.3,
      aoeRadius: 0,
      multiplier: 0.95,
      hits: 4,
      description: 'ฟันคาตาร์คู่ต่อเนื่อง 4 ฮิตสุดไว (ใช้ธาตุที่เคลือบอยู่)',
      color: '#c084fc',
      hotkey: 1,
    },
    {
      id: 'venom_splasher',
      name: 'Venom Splasher',
      thaiName: 'Venom Splasher (พิษระเบิดเงามืด)',
      job: 'assassin',
      requiredTier: 1,
      element: 'dark',
      spCost: 18,
      cooldown: 4.6,
      range: 4.2,
      aoeRadius: 5.5,
      multiplier: 1.75,
      hits: 3,
      description: 'ปล่อยคลื่นพิษธาตุมืดระเบิดรอบตัว 3 ฮิต (ชนะทางธาตุแสง +150%)',
      color: '#a855f7',
      hotkey: 2,
    },
    {
      id: 'grimtooth',
      name: 'Grimtooth',
      thaiName: 'Grimtooth (เงาหนามสังหาร)',
      job: 'assassin',
      requiredTier: 1,
      element: 'earth',
      spCost: 20,
      cooldown: 5.0,
      range: 10.5,
      aoeRadius: 5.4,
      multiplier: 1.5,
      hits: 3,
      description: 'ส่งคมมีดใต้ดินธาตุดินพุ่งขึ้นเสียบศัตรูจากระยะไกลเป็นกลุ่ม 3 ฮิต',
      color: '#d97706',
      hotkey: 3,
    },
    {
      id: 'meteor_assault',
      name: 'Meteor Assault',
      thaiName: 'Meteor Assault (คลาส 2: พายุใบมีดเพลิง)',
      job: 'assassin',
      requiredTier: 2,
      element: 'fire',
      spCost: 28,
      cooldown: 6.2,
      range: 4.5,
      aoeRadius: 6.2,
      multiplier: 1.85,
      hits: 4,
      description: 'สกิล Assassin Cross: หมุนตัวสาดใบมีดเพลิงสังหารทั้งวง 4 ระลอก!',
      color: '#fb7185',
      hotkey: 4,
    },
    {
      id: 'cross_impact',
      name: 'Cross Impact',
      thaiName: 'Cross Impact (จุติ: กางเขนกิโยติน)',
      job: 'assassin',
      requiredTier: 3,
      element: 'dark',
      spCost: 42,
      cooldown: 8.2,
      range: 5.5,
      aoeRadius: 4.2,
      multiplier: 1.95,
      hits: 6,
      description: 'ท่าไม้ตาย Guillotine Cross: ฟันไขว้ 6 ฮิต การันตีคริติคอลรุนแรงทะลุเกราะ!',
      color: '#e879f9',
      hotkey: 5,
    },
    {
      id: 'soul_destroyer',
      name: 'Soul Destroyer',
      thaiName: 'Soul Destroyer (คลื่นดาบวิญญาณวารี)',
      job: 'assassin',
      requiredTier: 1,
      element: 'water',
      spCost: 22,
      cooldown: 5.2,
      range: 13.0,
      aoeRadius: 4.0,
      multiplier: 2.35,
      hits: 2,
      description: 'ซัดคลื่นดาบผสม ATK+MATK ธาตุน้ำจากระยะไกล 2 ฮิต (ชนะไฟ +150%)',
      color: '#38bdf8',
      hotkey: 6,
    },
    {
      id: 'enchant_poison',
      name: 'Enchant Deadly Poison',
      thaiName: 'EDP (เคลือบพิษมรณะ + ล้างดีบัพ)',
      job: 'assassin',
      requiredTier: 1,
      element: 'dark',
      spCost: 24,
      cooldown: 11.0,
      range: 0,
      aoeRadius: 0,
      multiplier: 1,
      hits: 1,
      isBuff: true,
      isCleanse: true,
      buffType: 'edp',
      description: 'ปลุกพิษมรณะ: +25% ATK, +50% Crit DMG, +20% Crit/ASPD และล้างดีบัพทันที!',
      color: '#c084fc',
      hotkey: 7,
    },
  ],
};

export const ENCHANT_POOL: EnchantOption[] = [
  { id: 'sharp', label: 'Sharp (+12% Crit, +90 ATK)', critBonus: 12, atkBonus: 90 },
  { id: 'arcane', label: 'Arcane (+140 MATK, -8% CD)', matkBonus: 140, cdrBonus: 0.08 },
  { id: 'fatal', label: 'Fatal Strike (+20% Boss DMG)', bossDmgBonus: 0.2, atkBonus: 65, matkBonus: 65 },
  { id: 'haste', label: 'Swift Haste (-15% Cooldown)', cdrBonus: 0.15, critBonus: 6 },
  { id: 'vital', label: 'Immortal Vital (+1,200 HP, +80 ATK)', hpBonus: 1200, atkBonus: 80 },
  { id: 'supreme', label: 'Midgard Legend (+180 ATK/MATK, +15% Boss DMG)', atkBonus: 180, matkBonus: 180, bossDmgBonus: 0.15 },
];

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
    description: 'ฟื้นฟู SP ทันที +140 หน่วย',
    icon: 'potion_blue',
    price: 220,
    healSp: 140,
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
    thaiName: 'Jellopy (เจลโลปี้ · ขยะขายร้าน)',
    category: 'material',
    rarity: 'common',
    description: 'ไอเทมขยะจากมอนสเตอร์ ขายให้ร้านค้าได้ราคาดี (รองรับขายอัตโนมัติ)',
    icon: 'jellopy',
    price: 50,
    isJunk: true,
  },
  wolf_claw: {
    id: 'wolf_claw',
    name: 'Wolf Claw',
    thaiName: 'Wolf Claw (กรงเล็บหมาป่า · ขยะขายร้าน)',
    category: 'material',
    rarity: 'uncommon',
    description: 'กรงเล็บจากป่า Payon ขายให้ร้านค้าได้ราคาสูง',
    icon: 'claw',
    price: 160,
    isJunk: true,
  },
  oridecon: {
    id: 'oridecon',
    name: 'Oridecon',
    thaiName: 'แร่ Oridecon (แร่ตีบวก/สุ่มออฟชั่น)',
    category: 'material',
    rarity: 'rare',
    description: 'แร่ศักดิ์สิทธิ์สำหรับตีบวกอาวุธระดับ +1 ถึง +15 และสุ่มออฟชั่นเสริม',
    icon: 'ore',
    price: 900,
  },
  elunium: {
    id: 'elunium',
    name: 'Elunium',
    thaiName: 'แร่ Elunium (แร่สุ่มออฟชั่นเกราะ)',
    category: 'material',
    rarity: 'rare',
    description: 'แร่เสริมแกร่งสำหรับสุ่มออฟชั่นหมวกและเกราะป้องกัน',
    icon: 'ore',
    price: 900,
  },
  bastard_sword: {
    id: 'bastard_sword',
    name: 'Bastard Sword',
    thaiName: 'Bastard Sword (ดาบอัศวิน)',
    category: 'weapon',
    rarity: 'uncommon',
    description: 'ดาบสองมือสมดุลเยี่ยม (+85 ATK, +10% Crit)',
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
  hunter_bow: {
    id: 'hunter_bow',
    name: 'Hunter Bow',
    thaiName: 'Hunter Bow (คันธนูนักล่า)',
    category: 'weapon',
    rarity: 'uncommon',
    description: 'คันธนูน้ำหนักเบา ยิงไวและแม่นยำ (+95 ATK, +12% Crit)',
    icon: 'bow',
    price: 1200,
    refine: 0,
    atkBonus: 95,
    critBonus: 12,
    jobRestrict: 'archer',
  },
  rudra_bow: {
    id: 'rudra_bow',
    name: 'Rudra Bow',
    thaiName: 'Rudra Bow (ธนูเทพอัสนี)',
    category: 'weapon',
    rarity: 'mvp',
    description: 'คันธนูระดับตำนาน (+235 ATK, +24% Crit)',
    icon: 'bow_mvp',
    price: 8500,
    refine: 0,
    atkBonus: 235,
    critBonus: 24,
    jobRestrict: 'archer',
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
  golden_excalibur: {
    id: 'golden_excalibur',
    name: 'Golden Excalibur',
    thaiName: 'ดาบทองคำบอส (Golden Excalibur)',
    category: 'weapon',
    rarity: 'mvp',
    description: 'อาวุธทองบอส: +280 ATK, +160 MATK, +20% Crit และ +50% Crit Damage',
    icon: 'sword_mvp',
    price: 16500,
    refine: 0,
    atkBonus: 280,
    matkBonus: 160,
    critBonus: 20,
    critDamageBonus: 0.5,
    isGoldenBoss: true,
    jobRestrict: 'swordsman',
  },
  golden_windbow: {
    id: 'golden_windbow',
    name: 'Golden Windforce',
    thaiName: 'ธนูทองคำบอส (Golden Windforce)',
    category: 'weapon',
    rarity: 'mvp',
    description: 'อาวุธทองบอส: +265 ATK, +150 MATK, +22% Crit และ +50% Crit Damage',
    icon: 'bow_mvp',
    price: 16500,
    refine: 0,
    atkBonus: 265,
    matkBonus: 150,
    critBonus: 22,
    critDamageBonus: 0.5,
    isGoldenBoss: true,
    jobRestrict: 'archer',
  },
  golden_staff: {
    id: 'golden_staff',
    name: 'Golden Sun Staff',
    thaiName: 'คทาทองคำบอส (Golden Sun Staff)',
    category: 'weapon',
    rarity: 'mvp',
    description: 'อาวุธทองบอส: +170 ATK, +295 MATK, +100 SP และเจาะเกราะเวท 50%',
    icon: 'staff_mvp',
    price: 16500,
    refine: 0,
    atkBonus: 170,
    matkBonus: 295,
    spBonus: 100,
    magicPenBonus: 0.5,
    isGoldenBoss: true,
    jobRestrict: 'mage',
  },
  golden_scepter: {
    id: 'golden_scepter',
    name: 'Golden Seraph Rod',
    thaiName: 'คทาทองคำนักบวช (Golden Seraph)',
    category: 'weapon',
    rarity: 'mvp',
    description: 'อาวุธทองบอส: +160 ATK, +275 MATK, +400 HP และเจาะเกราะเวท 50%',
    icon: 'rod',
    price: 16500,
    refine: 0,
    atkBonus: 160,
    matkBonus: 275,
    hpBonus: 400,
    magicPenBonus: 0.5,
    isGoldenBoss: true,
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
  angel_halo_item: {
    id: 'angel_halo_item',
    name: 'Angel Halo',
    thaiName: 'วงแหวนนางฟ้า (Angel Halo)',
    category: 'headgear',
    rarity: 'rare',
    description: 'วงแหวนศักดิ์สิทธิ์จากตู้สุ่ม (+60 MATK, +100 HP)',
    icon: 'halo',
    price: 3800,
    matkBonus: 60,
    hpBonus: 100,
    headgearId: 'angel_halo',
  },
  cat_ears_item: {
    id: 'cat_ears_item',
    name: 'Kitty Band',
    thaiName: 'หูแมวน่ารัก (Kitty Band)',
    category: 'headgear',
    rarity: 'rare',
    description: 'หูแมวเร่งความเร็วโจมตี (+10% ASPD)',
    icon: 'hat',
    price: 2800,
    aspdBonus: 0.1,
    headgearId: 'cat_ears',
  },
  angel_wings_item: {
    id: 'angel_wings_item',
    name: 'Angel Wings',
    thaiName: 'ปีกนางฟ้า (Angel Wings)',
    category: 'wing',
    rarity: 'rare',
    description: 'ปีกแฟชั่นหายาก: +120 ATK/MATK, +800 HP, +4% Crit',
    icon: 'wing',
    price: 9500,
    wingId: 'angel_wings',
  },
  devil_wings_item: {
    id: 'devil_wings_item',
    name: 'Devil Wings',
    thaiName: 'ปีกปีศาจ (Devil Wings)',
    category: 'wing',
    rarity: 'rare',
    description: 'ปีกแฟชั่นหายาก: +180 ATK, +80 MATK, +12% Crit',
    icon: 'wing',
    price: 11000,
    wingId: 'devil_wings',
  },
  valkyrie_wings_item: {
    id: 'valkyrie_wings_item',
    name: 'Valkyrie Wings',
    thaiName: 'ปีกวัลคีเรีย (Valkyrie Wings)',
    category: 'wing',
    rarity: 'mvp',
    description: 'ปีกเทพธิดาสุดแกร่ง: +220 ATK/MATK, +1,500 HP, +10% Crit',
    icon: 'wing',
    price: 18000,
    wingId: 'valkyrie_wings',
  },
  flame_wings_item: {
    id: 'flame_wings_item',
    name: 'Phoenix Flame Wings',
    thaiName: 'ปีกเพลิงอมตะ (Phoenix Wings)',
    category: 'wing',
    rarity: 'mvp',
    description: 'ปีกฟีนิกซ์ระดับตำนาน: +260 ATK/MATK, +1,200 HP, +15% Crit',
    icon: 'wing',
    price: 22000,
    wingId: 'flame_wings',
  },
  // Monster & MVP Cards (for Weapon & Armor Card Slots)
  lunatic_card: {
    id: 'lunatic_card',
    name: 'Lunatic Card',
    thaiName: 'การ์ด Lunatic Card',
    category: 'card',
    rarity: 'uncommon',
    description: 'เสียบช่องการ์ด: +45 ATK, +8% Crit และลดคูลดาวน์สกิล 8%',
    icon: 'card',
    price: 1500,
    atkBonus: 45,
    critBonus: 8,
    cdrBonus: 0.08,
    cardTarget: 'weapon',
  },
  spore_card: {
    id: 'spore_card',
    name: 'Spore Card',
    thaiName: 'การ์ด Spore Card',
    category: 'card',
    rarity: 'uncommon',
    description: 'เสียบช่องการ์ด: +55 MATK, +60 SP และฟื้นฟู +8 SP เมื่อโจมตี',
    icon: 'card',
    price: 1800,
    matkBonus: 55,
    spBonus: 60,
    spOnHit: 8,
    cardTarget: 'armor',
  },
  wolf_card: {
    id: 'wolf_card',
    name: 'Savage Wolf Card',
    thaiName: 'การ์ด Savage Wolf Card',
    category: 'card',
    rarity: 'rare',
    description: 'เสียบช่องการ์ด: +95 ATK, +10% ASPD, +6% Crit',
    icon: 'card',
    price: 3200,
    atkBonus: 95,
    aspdBonus: 0.1,
    critBonus: 6,
    cardTarget: 'weapon',
  },
  skeleton_card: {
    id: 'skeleton_card',
    name: 'Skeleton Soldier Card',
    thaiName: 'การ์ด Skeleton Card',
    category: 'card',
    rarity: 'rare',
    description: 'เสียบช่องการ์ด: +12% Crit, +20% Crit DMG และ +65 ATK',
    icon: 'card',
    price: 4200,
    atkBonus: 65,
    critBonus: 12,
    critDamageBonus: 0.2,
    cardTarget: 'weapon',
  },
  whisper_card: {
    id: 'whisper_card',
    name: 'Whisper Card',
    thaiName: 'การ์ด Whisper Card',
    category: 'card',
    rarity: 'rare',
    description: 'เสียบช่องการ์ด: +110 MATK, +15 SP เมื่อโจมตี, เจาะเวท 15%',
    icon: 'card',
    price: 4800,
    matkBonus: 110,
    spOnHit: 15,
    magicPenBonus: 0.15,
    cardTarget: 'armor',
  },
  abysmal_card: {
    id: 'abysmal_card',
    name: 'Abysmal Knight Card',
    thaiName: 'การ์ด Abysmal Knight Card',
    category: 'card',
    rarity: 'mvp',
    description: 'เสียบช่องการ์ดอาวุธ: ตีบอส MVP แรงขึ้น +30% และ +110 ATK/MATK',
    icon: 'card_mvp',
    price: 9500,
    atkBonus: 110,
    matkBonus: 110,
    bossDmgBonus: 0.3,
    cardTarget: 'weapon',
  },
  poring_card: {
    id: 'poring_card',
    name: 'King Poring Card',
    thaiName: 'การ์ด King Poring Card (MVP)',
    category: 'card',
    rarity: 'mvp',
    description: 'เสียบช่องการ์ด: +900 HP, +80 ATK/MATK, ฟื้นฟู +12 SP ต่อฮิต',
    icon: 'card_mvp',
    price: 8000,
    hpBonus: 900,
    atkBonus: 80,
    matkBonus: 80,
    critBonus: 10,
    spOnHit: 12,
    cardTarget: 'armor',
  },
  eddga_card: {
    id: 'eddga_card',
    name: 'Eddga MVP Card',
    thaiName: 'การ์ดบอส Eddga Card (MVP)',
    category: 'card',
    rarity: 'mvp',
    description: 'เสียบช่องการ์ด: +180 ATK, +20% ASPD, +25% Crit DMG, ลดคูลดาวน์สกิล 15%',
    icon: 'card_mvp',
    price: 15000,
    atkBonus: 180,
    aspdBonus: 0.2,
    critDamageBonus: 0.25,
    cdrBonus: 0.15,
    cardTarget: 'weapon',
  },
  baphomet_card: {
    id: 'baphomet_card',
    name: 'Baphomet MVP Card',
    thaiName: 'การ์ดบอส Baphomet Card (MVP)',
    category: 'card',
    rarity: 'mvp',
    description: 'เสียบช่องการ์ด: ตีบอสแรงขึ้น +30%, +240 ATK/MATK, ลด CD 20%, เจาะเวท 25%',
    icon: 'card_mvp',
    price: 22000,
    atkBonus: 240,
    matkBonus: 240,
    critBonus: 20,
    magicPenBonus: 0.25,
    bossDmgBonus: 0.3,
    cdrBonus: 0.2,
    cardTarget: 'weapon',
  },
  // High-Tier Lv.65-100 Cards (Glast Heim & Bio Lab)
  raydric_card: {
    id: 'raydric_card',
    name: 'Raydric Card',
    thaiName: 'การ์ดอัศวิน Raydric Card (Tier II)',
    category: 'card',
    rarity: 'rare',
    description: 'เสียบช่องเกราะ: +160 ATK/MATK, +1,400 HP, +12% Crit',
    icon: 'card',
    price: 14000,
    atkBonus: 160,
    matkBonus: 160,
    hpBonus: 1400,
    critBonus: 12,
    cardTarget: 'armor',
  },
  evil_druid_card: {
    id: 'evil_druid_card',
    name: 'Evil Druid Card',
    thaiName: 'การ์ดนักบวชมืด Evil Druid Card (Tier II)',
    category: 'card',
    rarity: 'rare',
    description: 'เสียบช่องเกราะ: +220 MATK, +22 SP ต่อฮิต, ลด CD 12%, เจาะเวท 20%',
    icon: 'card',
    price: 16000,
    matkBonus: 220,
    spBonus: 160,
    spOnHit: 22,
    cdrBonus: 0.12,
    magicPenBonus: 0.2,
    cardTarget: 'armor',
  },
  khalitzburg_card: {
    id: 'khalitzburg_card',
    name: 'Khalitzburg Card',
    thaiName: 'การ์ดอัศวินเกราะทอง Khalitzburg (Tier II)',
    category: 'card',
    rarity: 'rare',
    description: 'เสียบช่องอาวุธ: +210 ATK, +20% Boss DMG, +25% Crit DMG',
    icon: 'card',
    price: 17500,
    atkBonus: 210,
    critDamageBonus: 0.25,
    bossDmgBonus: 0.2,
    cardTarget: 'weapon',
  },
  dark_lord_card: {
    id: 'dark_lord_card',
    name: 'Dark Lord MVP Card',
    thaiName: 'การ์ดจอมมาร Dark Lord (MVP Lv.85)',
    category: 'card',
    rarity: 'mvp',
    description: 'เสียบช่องอาวุธ: +320 MATK, +240 ATK, เจาะเวท 35%, ลด CD 22%, +28% Boss DMG',
    icon: 'card_mvp',
    price: 38000,
    atkBonus: 240,
    matkBonus: 320,
    magicPenBonus: 0.35,
    cdrBonus: 0.22,
    bossDmgBonus: 0.28,
    cardTarget: 'weapon',
  },
  cecil_card: {
    id: 'cecil_card',
    name: 'Sniper Cecil Card',
    thaiName: 'การ์ดสไนเปอร์ Cecil Damon (Tier III)',
    category: 'card',
    rarity: 'mvp',
    description: 'เสียบช่องอาวุธ: +310 ATK, +25% ASPD, +22% Crit, +35% Crit DMG',
    icon: 'card_mvp',
    price: 42000,
    atkBonus: 310,
    aspdBonus: 0.25,
    critBonus: 22,
    critDamageBonus: 0.35,
    cardTarget: 'weapon',
  },
  seyren_card: {
    id: 'seyren_card',
    name: 'Lord Knight Seyren MVP Card',
    thaiName: 'การ์ดจักรพรรดิ Seyren Windsor (MVP Lv.100)',
    category: 'card',
    rarity: 'mvp',
    description: 'เสียบช่องอาวุธ: +360 ATK/MATK, +2,200 HP, +35% Boss DMG, +30% Crit DMG',
    icon: 'card_mvp',
    price: 55000,
    atkBonus: 360,
    matkBonus: 360,
    hpBonus: 2200,
    bossDmgBonus: 0.35,
    critDamageBonus: 0.3,
    cardTarget: 'weapon',
  },
  // Mythic Endgame Weapons (Lv.100-120)
  tyrfing_mythic: {
    id: 'tyrfing_mythic',
    name: 'Mythic Tyrfing',
    thaiName: 'ดาบต้องสาป Tyrfing (Mythic)',
    category: 'weapon',
    rarity: 'mvp',
    description: 'อาวุธระดับเทพ: +520 ATK, +240 MATK, +28% Crit และ +65% Crit DMG',
    icon: 'sword_mvp',
    price: 36000,
    refine: 0,
    atkBonus: 520,
    matkBonus: 240,
    critBonus: 28,
    critDamageBonus: 0.65,
    isGoldenBoss: true,
    jobRestrict: 'swordsman',
  },
  dragon_wing_bow: {
    id: 'dragon_wing_bow',
    name: 'Mythic Dragon Wing',
    thaiName: 'ธนูปีกมังกร Dragon Wing (Mythic)',
    category: 'weapon',
    rarity: 'mvp',
    description: 'อาวุธระดับเทพ: +500 ATK, +220 MATK, +30% Crit และ +65% Crit DMG',
    icon: 'bow_mvp',
    price: 36000,
    refine: 0,
    atkBonus: 500,
    matkBonus: 220,
    critBonus: 30,
    critDamageBonus: 0.65,
    isGoldenBoss: true,
    jobRestrict: 'archer',
  },
  chronos_staff: {
    id: 'chronos_staff',
    name: 'Staff of Chronos',
    thaiName: 'คทากาลเวลา Chronos (Mythic)',
    category: 'weapon',
    rarity: 'mvp',
    description: 'อาวุธระดับเทพ: +240 ATK, +560 MATK, +240 SP และเจาะเกราะเวท 65%',
    icon: 'staff_mvp',
    price: 36000,
    refine: 0,
    atkBonus: 240,
    matkBonus: 560,
    spBonus: 240,
    magicPenBonus: 0.65,
    isGoldenBoss: true,
    jobRestrict: 'mage',
  },
  mjolnir_hammer: {
    id: 'mjolnir_hammer',
    name: 'Mjolnir Lightbringer',
    thaiName: 'ค้อนเทพสายฟ้า Mjolnir (Mythic)',
    category: 'weapon',
    rarity: 'mvp',
    description: 'อาวุธระดับเทพ: +260 ATK, +530 MATK, +1,600 HP และเจาะเกราะเวท 65%',
    icon: 'rod',
    price: 36000,
    refine: 0,
    atkBonus: 260,
    matkBonus: 530,
    hpBonus: 1600,
    magicPenBonus: 0.65,
    isGoldenBoss: true,
    jobRestrict: 'priest',
  },
  // Monk Knuckles & Fists
  iron_knuckles: {
    id: 'iron_knuckles',
    name: 'Iron Knuckles',
    thaiName: 'Iron Knuckles (สนับมือเหล็ก)',
    category: 'weapon',
    rarity: 'uncommon',
    description: 'สนับมือคู่ฝึกหัดสำหรับ Monk (+90 ATK, +12% Crit)',
    icon: 'knuckles',
    price: 1200,
    refine: 0,
    atkBonus: 90,
    critBonus: 12,
    jobRestrict: 'monk',
  },
  combo_claws: {
    id: 'combo_claws',
    name: 'Berserk Fist Claws',
    thaiName: 'Combo Claws (สนับมือราชสีห์)',
    category: 'weapon',
    rarity: 'mvp',
    description: 'สนับมือปราณระดับสูง (+230 ATK, +24% Crit, +15% ASPD)',
    icon: 'knuckles_mvp',
    price: 8500,
    refine: 0,
    atkBonus: 230,
    critBonus: 24,
    aspdBonus: 0.15,
    jobRestrict: 'monk',
  },
  golden_asura_fists: {
    id: 'golden_asura_fists',
    name: 'Golden Asura Knuckles',
    thaiName: 'สนับมือทองคำบอส (Golden Asura)',
    category: 'weapon',
    rarity: 'mvp',
    description: 'อาวุธทองบอส: +285 ATK, +160 MATK, +22% Crit และ +50% Crit Damage',
    icon: 'knuckles_mvp',
    price: 16500,
    refine: 0,
    atkBonus: 285,
    matkBonus: 160,
    critBonus: 22,
    critDamageBonus: 0.5,
    isGoldenBoss: true,
    jobRestrict: 'monk',
  },
  dragon_claw_mythic: {
    id: 'dragon_claw_mythic',
    name: 'Mythic Dragon Claw',
    thaiName: 'กรงเล็บมังกรเทพ Dragon Claw (Mythic)',
    category: 'weapon',
    rarity: 'mvp',
    description: 'อาวุธระดับเทพ: +530 ATK, +260 MATK, +28% Crit และ +65% Crit DMG',
    icon: 'knuckles_mvp',
    price: 36000,
    refine: 0,
    atkBonus: 530,
    matkBonus: 260,
    critBonus: 28,
    critDamageBonus: 0.65,
    isGoldenBoss: true,
    jobRestrict: 'monk',
  },
  // Assassin Katars
  jur_katar: {
    id: 'jur_katar',
    name: 'Jur Katar',
    thaiName: 'Jur Katar (คาตาร์เหล็กคู่)',
    category: 'weapon',
    rarity: 'uncommon',
    description: 'คาตาร์คู่สมดุลสำหรับ Assassin (+88 ATK, +16% Crit)',
    icon: 'katar',
    price: 1200,
    refine: 0,
    atkBonus: 88,
    critBonus: 16,
    jobRestrict: 'assassin',
  },
  infiltrator_katar: {
    id: 'infiltrator_katar',
    name: 'Infiltrator Katar',
    thaiName: 'Infiltrator (คาตาร์สังหาร)',
    category: 'weapon',
    rarity: 'mvp',
    description: 'คาตาร์นักฆ่าระดับสูง (+225 ATK, +30% Crit, +18% ASPD)',
    icon: 'katar_mvp',
    price: 8500,
    refine: 0,
    atkBonus: 225,
    critBonus: 30,
    aspdBonus: 0.18,
    jobRestrict: 'assassin',
  },
  golden_katar: {
    id: 'golden_katar',
    name: 'Golden Chakram Katar',
    thaiName: 'คาตาร์ทองคำบอส (Golden Katar)',
    category: 'weapon',
    rarity: 'mvp',
    description: 'อาวุธทองบอส: +275 ATK, +160 MATK, +28% Crit และ +55% Crit Damage',
    icon: 'katar_mvp',
    price: 16500,
    refine: 0,
    atkBonus: 275,
    matkBonus: 160,
    critBonus: 28,
    critDamageBonus: 0.55,
    isGoldenBoss: true,
    jobRestrict: 'assassin',
  },
  guillotine_mythic: {
    id: 'guillotine_mythic',
    name: 'Mythic Guillotine Katar',
    thaiName: 'คาตาร์กิโยตินสังหารเทพ (Mythic)',
    category: 'weapon',
    rarity: 'mvp',
    description: 'อาวุธระดับเทพ: +515 ATK, +240 MATK, +35% Crit และ +70% Crit DMG',
    icon: 'katar_mvp',
    price: 36000,
    refine: 0,
    atkBonus: 515,
    matkBonus: 240,
    critBonus: 35,
    critDamageBonus: 0.7,
    isGoldenBoss: true,
    jobRestrict: 'assassin',
  },
  // Armor Sets (Equippable & Refinable +0..+15)
  cotton_shirt: {
    id: 'cotton_shirt',
    name: 'Cotton Tunic',
    thaiName: 'ชุดผ้าฝึกหัด (Cotton Tunic)',
    category: 'armor',
    rarity: 'common',
    description: 'ชุดเกราะเริ่มต้น (+180 HP, +20 DEF, ลดดาเมจ 4%)',
    icon: 'armor',
    price: 350,
    refine: 0,
    hpBonus: 180,
    defBonus: 20,
    dmgReducePct: 0.04,
  },
  chain_mail: {
    id: 'chain_mail',
    name: 'Chain Mail',
    thaiName: 'เกราะโซ่เหล็ก (Chain Mail)',
    category: 'armor',
    rarity: 'uncommon',
    description: 'ชุดเกราะระดับกลาง (+750 HP, +65 DEF, ลดดาเมจ 10%)',
    icon: 'armor',
    price: 3200,
    refine: 0,
    hpBonus: 750,
    defBonus: 65,
    dmgReducePct: 0.1,
  },
  plate_armor: {
    id: 'plate_armor',
    name: 'Full Plate Armor',
    thaiName: 'เกราะเหล็กอัศวิน (Full Plate)',
    category: 'armor',
    rarity: 'rare',
    description: 'เกราะหนักปราการเหล็ก (+1,800 HP, +135 DEF, ลดดาเมจ 16%)',
    icon: 'armor',
    price: 8500,
    refine: 0,
    hpBonus: 1800,
    defBonus: 135,
    dmgReducePct: 0.16,
  },
  valkyrie_armor: {
    id: 'valkyrie_armor',
    name: 'Valkyrie Armor',
    thaiName: 'เกราะเทพธิดา Valkyrie Armor',
    category: 'armor',
    rarity: 'mvp',
    description: 'เกราะศักดิ์สิทธิ์ (+3,800 HP, +220 DEF, +140 ATK/MATK, ลดดาเมจ 23%)',
    icon: 'armor_mvp',
    price: 22000,
    refine: 0,
    hpBonus: 3800,
    defBonus: 220,
    atkBonus: 140,
    matkBonus: 140,
    dmgReducePct: 0.23,
  },
  morroc_mantle: {
    id: 'morroc_mantle',
    name: 'Diabolus Morroc Mantle',
    thaiName: 'เกราะจอมมาร Morroc Mantle (Mythic)',
    category: 'armor',
    rarity: 'mvp',
    description: 'ชุดเกราะสูงสุด (+6,800 HP, +340 DEF, +260 ATK/MATK, ลดดาเมจ 30%)',
    icon: 'armor_mvp',
    price: 45000,
    refine: 0,
    hpBonus: 6800,
    defBonus: 340,
    atkBonus: 260,
    matkBonus: 260,
    dmgReducePct: 0.3,
    isGoldenBoss: true,
  },
  // New Endgame Boss Cards (Lv.110-115)
  valkyrie_card: {
    id: 'valkyrie_card',
    name: 'Valkyrie Randgris MVP Card',
    thaiName: 'การ์ดเทพธิดา Valkyrie Randgris (MVP Lv.110)',
    category: 'card',
    rarity: 'mvp',
    description: 'เสียบช่องเกราะ: +4,500 HP, +320 ATK/MATK, +15% Crit, ลด CD 15%',
    icon: 'card_mvp',
    price: 75000,
    hpBonus: 4500,
    atkBonus: 320,
    matkBonus: 320,
    critBonus: 15,
    cdrBonus: 0.15,
    cardTarget: 'armor',
  },
  morroc_card: {
    id: 'morroc_card',
    name: 'Satan Morroc MVP Card',
    thaiName: 'การ์ดจอมมาร Satan Morroc (MVP Lv.115)',
    category: 'card',
    rarity: 'mvp',
    description: 'เสียบช่องอาวุธ: +520 ATK/MATK, +45% Boss DMG, +40% Crit DMG, เจาะเวท 35%',
    icon: 'card_mvp',
    price: 95000,
    atkBonus: 520,
    matkBonus: 520,
    bossDmgBonus: 0.45,
    critDamageBonus: 0.4,
    magicPenBonus: 0.35,
    cardTarget: 'weapon',
  },
};

export const MONSTERS: Record<string, MonsterTemplate> = {
  poring: {
    id: 'poring',
    name: 'Poring',
    lv: 3,
    element: 'water',
    maxHp: 620,
    atk: 18,
    exp: 22,
    jobExp: 14,
    zenyMin: 40,
    zenyMax: 85,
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
    element: 'wind',
    maxHp: 1050,
    atk: 26,
    exp: 34,
    jobExp: 22,
    zenyMin: 60,
    zenyMax: 120,
    speed: 3.1,
    scale: 1.0,
    isMvp: false,
    aggressive: false,
    drops: [
      { itemId: 'red_potion', chance: 0.45 },
      { itemId: 'apple', chance: 0.4 },
      { itemId: 'lunatic_card', chance: 0.04 },
    ],
  },
  fabre: {
    id: 'fabre',
    name: 'Fabre',
    lv: 9,
    element: 'earth',
    maxHp: 1450,
    atk: 34,
    exp: 48,
    jobExp: 30,
    zenyMin: 80,
    zenyMax: 160,
    speed: 2.4,
    scale: 1.05,
    isMvp: false,
    aggressive: false,
    drops: [
      { itemId: 'jellopy', chance: 0.55 },
      { itemId: 'orange_potion', chance: 0.25 },
      { itemId: 'oridecon', chance: 0.06 },
    ],
  },
  spore: {
    id: 'spore',
    name: 'Spore',
    lv: 12,
    element: 'fire',
    maxHp: 2400,
    atk: 48,
    exp: 84,
    jobExp: 52,
    zenyMin: 130,
    zenyMax: 250,
    speed: 2.6,
    scale: 1.1,
    isMvp: false,
    aggressive: false,
    drops: [
      { itemId: 'red_potion', chance: 0.5 },
      { itemId: 'blue_potion', chance: 0.25 },
      { itemId: 'spore_card', chance: 0.045 },
    ],
  },
  elder_willow: {
    id: 'elder_willow',
    name: 'Elder Willow',
    lv: 16,
    element: 'earth',
    maxHp: 3600,
    atk: 65,
    exp: 128,
    jobExp: 78,
    zenyMin: 190,
    zenyMax: 350,
    speed: 2.0,
    scale: 1.35,
    isMvp: false,
    aggressive: true,
    drops: [
      { itemId: 'orange_potion', chance: 0.4 },
      { itemId: 'blue_potion', chance: 0.35 },
      { itemId: 'arc_wand', chance: 0.08 },
      { itemId: 'elunium', chance: 0.08 },
    ],
  },
  wolf: {
    id: 'wolf',
    name: 'Savage Wolf',
    lv: 20,
    element: 'wind',
    maxHp: 4600,
    atk: 82,
    exp: 176,
    jobExp: 104,
    zenyMin: 260,
    zenyMax: 440,
    speed: 4.1,
    scale: 1.15,
    isMvp: false,
    aggressive: true,
    drops: [
      { itemId: 'wolf_claw', chance: 0.65 },
      { itemId: 'orange_potion', chance: 0.45 },
      { itemId: 'bastard_sword', chance: 0.07 },
      { itemId: 'hunter_bow', chance: 0.08 },
      { itemId: 'wolf_card', chance: 0.045 },
    ],
  },
  skeleton: {
    id: 'skeleton',
    name: 'Skeleton Soldier',
    lv: 24,
    element: 'dark',
    maxHp: 6200,
    atk: 105,
    exp: 248,
    jobExp: 152,
    zenyMin: 360,
    zenyMax: 620,
    speed: 3.3,
    scale: 1.15,
    isMvp: false,
    aggressive: true,
    drops: [
      { itemId: 'orange_potion', chance: 0.5 },
      { itemId: 'blue_potion', chance: 0.4 },
      { itemId: 'oridecon', chance: 0.12 },
      { itemId: 'skeleton_card', chance: 0.05 },
    ],
  },
  whisper: {
    id: 'whisper',
    name: 'Whisper',
    lv: 28,
    element: 'dark',
    maxHp: 7400,
    atk: 122,
    exp: 312,
    jobExp: 184,
    zenyMin: 440,
    zenyMax: 800,
    speed: 3.7,
    scale: 1.2,
    isMvp: false,
    aggressive: true,
    drops: [
      { itemId: 'blue_potion', chance: 0.55 },
      { itemId: 'elunium', chance: 0.14 },
      { itemId: 'devil_horns_item', chance: 0.08 },
      { itemId: 'whisper_card', chance: 0.05 },
    ],
  },
  abysmal_knight: {
    id: 'abysmal_knight',
    name: 'Abysmal Knight',
    lv: 34,
    element: 'dark',
    maxHp: 9800,
    atk: 148,
    exp: 440,
    jobExp: 260,
    zenyMin: 620,
    zenyMax: 1150,
    speed: 3.5,
    scale: 1.4,
    isMvp: false,
    aggressive: true,
    drops: [
      { itemId: 'yggdrasil_berry', chance: 0.2 },
      { itemId: 'oridecon', chance: 0.22 },
      { itemId: 'elunium', chance: 0.22 },
      { itemId: 'holy_rod', chance: 0.1 },
      { itemId: 'abysmal_card', chance: 0.045 },
    ],
  },
  king_poring: {
    id: 'king_poring',
    name: 'King Poring (MVP)',
    lv: 15,
    element: 'water',
    maxHp: 360000,
    atk: 165,
    exp: 3400,
    jobExp: 2080,
    zenyMin: 8500,
    zenyMax: 14000,
    speed: 3.1,
    scale: 2.45,
    isMvp: true,
    aggressive: true,
    drops: [
      { itemId: 'yggdrasil_berry', chance: 0.7 },
      { itemId: 'oridecon', chance: 0.6 },
      { itemId: 'poring_card', chance: 0.015 },
      { itemId: 'crown_item', chance: 0.015 },
      { itemId: 'poring_hat_item', chance: 0.02 },
      { itemId: 'golden_excalibur', chance: 0.01 },
      { itemId: 'golden_windbow', chance: 0.01 },
      { itemId: 'golden_staff', chance: 0.01 },
      { itemId: 'golden_scepter', chance: 0.01 },
      { itemId: 'golden_asura_fists', chance: 0.01 },
      { itemId: 'golden_katar', chance: 0.01 },
    ],
  },
  eddga: {
    id: 'eddga',
    name: 'Eddga (MVP)',
    lv: 28,
    element: 'fire',
    maxHp: 520000,
    atk: 235,
    exp: 5800,
    jobExp: 3520,
    zenyMin: 14000,
    zenyMax: 22000,
    speed: 3.9,
    scale: 2.5,
    isMvp: true,
    aggressive: true,
    drops: [
      { itemId: 'yggdrasil_berry', chance: 0.75 },
      { itemId: 'oridecon', chance: 0.65 },
      { itemId: 'elunium', chance: 0.65 },
      { itemId: 'eddga_card', chance: 0.015 },
      { itemId: 'executioner_blade', chance: 0.02 },
      { itemId: 'rudra_bow', chance: 0.02 },
      { itemId: 'combo_claws', chance: 0.02 },
      { itemId: 'infiltrator_katar', chance: 0.02 },
      { itemId: 'golden_excalibur', chance: 0.012 },
      { itemId: 'golden_windbow', chance: 0.012 },
      { itemId: 'golden_staff', chance: 0.012 },
      { itemId: 'golden_scepter', chance: 0.012 },
      { itemId: 'golden_asura_fists', chance: 0.012 },
      { itemId: 'golden_katar', chance: 0.012 },
    ],
  },
  baphomet: {
    id: 'baphomet',
    name: 'Baphomet (MVP)',
    lv: 45,
    element: 'dark',
    maxHp: 680000,
    atk: 310,
    exp: 9600,
    jobExp: 5800,
    zenyMin: 22000,
    zenyMax: 35000,
    speed: 4.1,
    scale: 2.75,
    isMvp: true,
    aggressive: true,
    drops: [
      { itemId: 'yggdrasil_berry', chance: 0.8 },
      { itemId: 'oridecon', chance: 0.75 },
      { itemId: 'elunium', chance: 0.75 },
      { itemId: 'baphomet_card', chance: 0.018 },
      { itemId: 'lich_bone_wand', chance: 0.02 },
      { itemId: 'executioner_blade', chance: 0.02 },
      { itemId: 'rudra_bow', chance: 0.02 },
      { itemId: 'combo_claws', chance: 0.02 },
      { itemId: 'infiltrator_katar', chance: 0.02 },
      { itemId: 'golden_excalibur', chance: 0.015 },
      { itemId: 'golden_windbow', chance: 0.015 },
      { itemId: 'golden_staff', chance: 0.015 },
      { itemId: 'golden_scepter', chance: 0.015 },
      { itemId: 'golden_asura_fists', chance: 0.015 },
      { itemId: 'golden_katar', chance: 0.015 },
      { itemId: 'devil_horns_item', chance: 0.02 },
    ],
  },
  // Glast Heim (Lv. 65 - 85)
  raydric: {
    id: 'raydric',
    name: 'Raydric Knight',
    lv: 68,
    element: 'dark',
    maxHp: 28000,
    atk: 215,
    exp: 1280,
    jobExp: 760,
    zenyMin: 1450,
    zenyMax: 2450,
    speed: 3.7,
    scale: 1.35,
    isMvp: false,
    aggressive: true,
    drops: [
      { itemId: 'oridecon', chance: 0.38 },
      { itemId: 'elunium', chance: 0.34 },
      { itemId: 'yggdrasil_berry', chance: 0.28 },
      { itemId: 'raydric_card', chance: 0.045 },
    ],
  },
  evil_druid: {
    id: 'evil_druid',
    name: 'Evil Druid',
    lv: 74,
    element: 'dark',
    maxHp: 36000,
    atk: 250,
    exp: 1680,
    jobExp: 990,
    zenyMin: 1850,
    zenyMax: 3050,
    speed: 3.4,
    scale: 1.38,
    isMvp: false,
    aggressive: true,
    drops: [
      { itemId: 'elunium', chance: 0.42 },
      { itemId: 'blue_potion', chance: 0.65 },
      { itemId: 'yggdrasil_berry', chance: 0.32 },
      { itemId: 'evil_druid_card', chance: 0.045 },
    ],
  },
  khalitzburg: {
    id: 'khalitzburg',
    name: 'Khalitzburg',
    lv: 79,
    element: 'dark',
    maxHp: 46000,
    atk: 285,
    exp: 2200,
    jobExp: 1280,
    zenyMin: 2450,
    zenyMax: 3850,
    speed: 3.9,
    scale: 1.48,
    isMvp: false,
    aggressive: true,
    drops: [
      { itemId: 'oridecon', chance: 0.45 },
      { itemId: 'elunium', chance: 0.38 },
      { itemId: 'yggdrasil_berry', chance: 0.36 },
      { itemId: 'khalitzburg_card', chance: 0.045 },
    ],
  },
  dark_lord: {
    id: 'dark_lord',
    name: 'Dark Lord (MVP)',
    lv: 85,
    element: 'dark',
    maxHp: 1180000,
    atk: 455,
    exp: 22000,
    jobExp: 13500,
    zenyMin: 45000,
    zenyMax: 72000,
    speed: 4.2,
    scale: 2.85,
    isMvp: true,
    aggressive: true,
    drops: [
      { itemId: 'yggdrasil_berry', chance: 0.9 },
      { itemId: 'oridecon', chance: 0.88 },
      { itemId: 'elunium', chance: 0.88 },
      { itemId: 'dark_lord_card', chance: 0.018 },
      { itemId: 'golden_excalibur', chance: 0.015 },
      { itemId: 'golden_windbow', chance: 0.015 },
      { itemId: 'golden_staff', chance: 0.015 },
      { itemId: 'golden_scepter', chance: 0.015 },
      { itemId: 'golden_asura_fists', chance: 0.015 },
      { itemId: 'golden_katar', chance: 0.015 },
      { itemId: 'valkyrie_wings_item', chance: 0.015 },
    ],
  },
  // Bio Lab (Lv. 85 - 100)
  sniper_cecil: {
    id: 'sniper_cecil',
    name: 'Sniper Cecil',
    lv: 88,
    element: 'wind',
    maxHp: 62000,
    atk: 330,
    exp: 3100,
    jobExp: 1850,
    zenyMin: 3200,
    zenyMax: 5200,
    speed: 4.3,
    scale: 1.32,
    isMvp: false,
    aggressive: true,
    drops: [
      { itemId: 'oridecon', chance: 0.55 },
      { itemId: 'yggdrasil_berry', chance: 0.45 },
      { itemId: 'cecil_card', chance: 0.04 },
    ],
  },
  high_wiz_kathryne: {
    id: 'high_wiz_kathryne',
    name: 'High Wizard Kathryne',
    lv: 93,
    element: 'fire',
    maxHp: 74000,
    atk: 365,
    exp: 3900,
    jobExp: 2300,
    zenyMin: 3800,
    zenyMax: 6000,
    speed: 3.6,
    scale: 1.34,
    isMvp: false,
    aggressive: true,
    drops: [
      { itemId: 'elunium', chance: 0.55 },
      { itemId: 'yggdrasil_berry', chance: 0.5 },
      { itemId: 'evil_druid_card', chance: 0.05 },
    ],
  },
  biolab_assassin: {
    id: 'biolab_assassin',
    name: 'Assassin Cross Eremes',
    lv: 96,
    element: 'dark',
    maxHp: 88000,
    atk: 400,
    exp: 4800,
    jobExp: 2800,
    zenyMin: 4500,
    zenyMax: 7200,
    speed: 4.6,
    scale: 1.38,
    isMvp: false,
    aggressive: true,
    drops: [
      { itemId: 'oridecon', chance: 0.6 },
      { itemId: 'elunium', chance: 0.55 },
      { itemId: 'khalitzburg_card', chance: 0.05 },
    ],
  },
  lord_knight_seyren: {
    id: 'lord_knight_seyren',
    name: 'Lord Knight Seyren (MVP)',
    lv: 100,
    element: 'fire',
    maxHp: 1850000,
    atk: 580,
    exp: 38000,
    jobExp: 24000,
    zenyMin: 80000,
    zenyMax: 125000,
    speed: 4.5,
    scale: 2.8,
    isMvp: true,
    aggressive: true,
    drops: [
      { itemId: 'yggdrasil_berry', chance: 1.0 },
      { itemId: 'oridecon', chance: 1.0 },
      { itemId: 'elunium', chance: 1.0 },
      { itemId: 'seyren_card', chance: 0.02 },
      { itemId: 'plate_armor', chance: 0.03 },
      { itemId: 'valkyrie_armor', chance: 0.015 },
      { itemId: 'golden_excalibur', chance: 0.018 },
      { itemId: 'golden_windbow', chance: 0.018 },
      { itemId: 'golden_staff', chance: 0.018 },
      { itemId: 'golden_scepter', chance: 0.018 },
      { itemId: 'golden_asura_fists', chance: 0.018 },
      { itemId: 'golden_katar', chance: 0.018 },
      { itemId: 'flame_wings_item', chance: 0.015 },
    ],
  },
  // Dimensional Rift (Lv. 100 - 120)
  morroc_incarnation: {
    id: 'morroc_incarnation',
    name: 'Incarnation of Morroc',
    lv: 105,
    element: 'dark',
    maxHp: 128000,
    atk: 540,
    exp: 6800,
    jobExp: 4100,
    zenyMin: 6200,
    zenyMax: 9800,
    speed: 4.5,
    scale: 1.5,
    isMvp: false,
    aggressive: true,
    drops: [
      { itemId: 'oridecon', chance: 0.72 },
      { itemId: 'elunium', chance: 0.72 },
      { itemId: 'yggdrasil_berry', chance: 0.55 },
      { itemId: 'plate_armor', chance: 0.04 },
      { itemId: 'khalitzburg_card', chance: 0.05 },
    ],
  },
  valkyrie_guard: {
    id: 'valkyrie_guard',
    name: 'Skeggiold Valkyrie',
    lv: 110,
    element: 'holy',
    maxHp: 155000,
    atk: 610,
    exp: 8400,
    jobExp: 5100,
    zenyMin: 7500,
    zenyMax: 11500,
    speed: 4.7,
    scale: 1.55,
    isMvp: false,
    aggressive: true,
    drops: [
      { itemId: 'oridecon', chance: 0.75 },
      { itemId: 'elunium', chance: 0.75 },
      { itemId: 'yggdrasil_berry', chance: 0.6 },
      { itemId: 'valkyrie_armor', chance: 0.025 },
      { itemId: 'cecil_card', chance: 0.04 },
    ],
  },
  valkyrie_randgris: {
    id: 'valkyrie_randgris',
    name: 'Valkyrie Randgris (MVP)',
    lv: 112,
    element: 'holy',
    maxHp: 2650000,
    atk: 780,
    exp: 56000,
    jobExp: 36000,
    zenyMin: 120000,
    zenyMax: 185000,
    speed: 4.8,
    scale: 2.85,
    isMvp: true,
    aggressive: true,
    drops: [
      { itemId: 'yggdrasil_berry', chance: 1.0 },
      { itemId: 'oridecon', chance: 1.0 },
      { itemId: 'elunium', chance: 1.0 },
      { itemId: 'valkyrie_card', chance: 0.022 },
      { itemId: 'valkyrie_armor', chance: 0.03 },
      { itemId: 'tyrfing_mythic', chance: 0.016 },
      { itemId: 'dragon_wing_bow', chance: 0.016 },
      { itemId: 'dragon_claw_mythic', chance: 0.016 },
      { itemId: 'guillotine_mythic', chance: 0.016 },
      { itemId: 'valkyrie_wings_item', chance: 0.02 },
    ],
  },
  satan_morroc: {
    id: 'satan_morroc',
    name: 'Satan Morroc (MVP)',
    lv: 118,
    element: 'dark',
    maxHp: 3500000,
    atk: 940,
    exp: 82000,
    jobExp: 52000,
    zenyMin: 165000,
    zenyMax: 260000,
    speed: 4.9,
    scale: 3.1,
    isMvp: true,
    aggressive: true,
    drops: [
      { itemId: 'yggdrasil_berry', chance: 1.0 },
      { itemId: 'oridecon', chance: 1.0 },
      { itemId: 'elunium', chance: 1.0 },
      { itemId: 'morroc_card', chance: 0.022 },
      { itemId: 'morroc_mantle', chance: 0.025 },
      { itemId: 'tyrfing_mythic', chance: 0.018 },
      { itemId: 'dragon_wing_bow', chance: 0.018 },
      { itemId: 'chronos_staff', chance: 0.018 },
      { itemId: 'mjolnir_hammer', chance: 0.018 },
      { itemId: 'dragon_claw_mythic', chance: 0.018 },
      { itemId: 'guillotine_mythic', chance: 0.018 },
      { itemId: 'flame_wings_item', chance: 0.02 },
    ],
  },
  // War of Emperium Siege Structures
  woe_barricade: {
    id: 'woe_barricade',
    name: 'ป้อมปราการกิลด์ (Barricade Gate)',
    lv: 85,
    element: 'earth',
    maxHp: 115000,
    atk: 0,
    exp: 1400,
    jobExp: 900,
    zenyMin: 1600,
    zenyMax: 2800,
    speed: 0,
    scale: 1.75,
    isMvp: false,
    aggressive: false,
    drops: [],
  },
  emperium: {
    id: 'emperium',
    name: 'Emperium (หินกิลด์จักรพรรดิ)',
    lv: 105,
    element: 'holy',
    maxHp: 420000,
    atk: 0,
    exp: 22000,
    jobExp: 14000,
    zenyMin: 35000,
    zenyMax: 50000,
    speed: 0,
    scale: 2.2,
    isMvp: false,
    aggressive: false,
    drops: [],
  },
};

export const MAPS: Record<MapId, MapDef> = {
  prontera: {
    id: 'prontera',
    name: 'Prontera Capital',
    thaiName: 'เมืองหลวง Prontera',
    levelRange: 'Safe Zone',
    description: 'ศูนย์กลางแห่งอาณาจักร Rune-Midgarts เต็มไปด้วยร้านค้า ช่างตีบวก อาจารย์เปลี่ยนอาชีพ และทางเข้าหอคอยร้อยชั้น',
    bounds: 34,
    isTown: true,
    isInstance: false,
    skyDay: '#7cc4fa',
    skyNight: '#0f172a',
    groundTheme: 'cobble',
    portals: [
      { id: 'to_field', targetMap: 'prontera_field', label: 'ทุ่งหญ้า Prontera Field', x: 0, z: 27, spawnX: 0, spawnZ: -25 },
      { id: 'to_payon', targetMap: 'payon_forest', label: 'ป่า Payon Forest', x: 27, z: 0, spawnX: -25, spawnZ: 0 },
      { id: 'to_dungeon', targetMap: 'underground_dungeon', label: 'ดันเจี้ยนใต้ดิน', x: -27, z: 0, spawnX: 24, spawnZ: 0 },
      { id: 'to_tower', targetMap: 'endless_tower', label: 'หอคอยร้อยชั้น Endless Tower', x: 0, z: -27, spawnX: 0, spawnZ: 16 },
    ],
    monsterSpawns: [],
  },
  prontera_field: {
    id: 'prontera_field',
    name: 'Prontera Field',
    thaiName: 'ทุ่งหญ้า Prontera Field',
    levelRange: 'Lv. 1–14',
    minRecLv: 1,
    maxRecLv: 14,
    description: 'ทุ่งหญ้าเขียวขจี สะพานไม้ข้ามลำธาร และน้ำตกธรรมชาติ แหล่งเก็บเลเวลเริ่มต้น',
    bounds: 38,
    isTown: false,
    isInstance: false,
    skyDay: '#68bdf9',
    skyNight: '#0d1526',
    groundTheme: 'grass',
    portals: [
      { id: 'to_prontera', targetMap: 'prontera', label: 'กลับเมือง Prontera', x: 0, z: -31, spawnX: 0, spawnZ: 21 },
      { id: 'to_payon_from_field', targetMap: 'payon_forest', label: 'ป่า Payon Forest', x: 31, z: 8, spawnX: -26, spawnZ: 0 },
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
    levelRange: 'Lv. 14–28',
    minRecLv: 14,
    maxRecLv: 28,
    description: 'ป่าไผ่ลึกลับแสนสงบที่มีมอนสเตอร์ดุร้ายซุ่มซ่อน พร้อมบอสเสือโคร่ง Eddga',
    bounds: 38,
    isTown: false,
    isInstance: false,
    skyDay: '#81c7a5',
    skyNight: '#0b1918',
    groundTheme: 'bamboo',
    portals: [
      { id: 'payon_to_town', targetMap: 'prontera', label: 'กลับเมือง Prontera', x: -31, z: 0, spawnX: 21, spawnZ: 0 },
      { id: 'payon_to_dung', targetMap: 'underground_dungeon', label: 'ดันเจี้ยนใต้ดิน', x: 31, z: 0, spawnX: 24, spawnZ: 0 },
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
    levelRange: 'Lv. 28–65',
    minRecLv: 28,
    maxRecLv: 65,
    description: 'ถ้ำหินใต้ดินมืดมิดที่ส่องสว่างด้วยคบเพลิง ถิ่นของอัศวินปีศาจและจอมมาร Baphomet',
    bounds: 36,
    isTown: false,
    isInstance: false,
    skyDay: '#10121f',
    skyNight: '#090a12',
    groundTheme: 'dungeon',
    portals: [
      { id: 'dung_to_town', targetMap: 'prontera', label: 'กลับเมือง Prontera', x: 29, z: 0, spawnX: -21, spawnZ: 0 },
      { id: 'dung_to_gh', targetMap: 'glast_heim', label: 'ปราสาทต้องสาป Glast Heim', x: -29, z: 0, spawnX: 28, spawnZ: 0 },
    ],
    monsterSpawns: [
      { templateId: 'skeleton', count: 6 },
      { templateId: 'whisper', count: 5 },
      { templateId: 'abysmal_knight', count: 4 },
    ],
    mvpBossId: 'baphomet',
  },
  glast_heim: {
    id: 'glast_heim',
    name: 'Glast Heim Castle',
    thaiName: 'ปราสาทต้องสาป Glast Heim',
    levelRange: 'Lv. 65–85',
    minRecLv: 65,
    maxRecLv: 85,
    description: 'ซากปราสาทโบราณต้องสาป แหล่งฟาร์มแร่ตีบวกชั้นสูง การ์ดอัศวิน Raydric / Khalitzburg และจอมมาร Dark Lord',
    bounds: 40,
    isTown: false,
    isInstance: false,
    skyDay: '#1e1633',
    skyNight: '#0d0919',
    groundTheme: 'dungeon',
    portals: [
      { id: 'gh_to_dung', targetMap: 'underground_dungeon', label: 'กลับดันเจี้ยนใต้ดิน', x: 32, z: 0, spawnX: -24, spawnZ: 0 },
      { id: 'gh_to_town', targetMap: 'prontera', label: 'กลับเมือง Prontera', x: 0, z: 32, spawnX: 0, spawnZ: 8 },
      { id: 'gh_to_biolab', targetMap: 'bio_lab', label: 'ห้องทดลองมรณะ Bio Lab', x: -32, z: 0, spawnX: 26, spawnZ: 0 },
    ],
    monsterSpawns: [
      { templateId: 'raydric', count: 6 },
      { templateId: 'evil_druid', count: 5 },
      { templateId: 'khalitzburg', count: 4 },
    ],
    mvpBossId: 'dark_lord',
  },
  bio_lab: {
    id: 'bio_lab',
    name: 'Somatology Bio Lab',
    thaiName: 'ห้องทดลองมรณะ Bio Lab',
    levelRange: 'Lv. 85–100',
    minRecLv: 85,
    maxRecLv: 100,
    description: 'เขตต้องห้ามระดับสูงสุด Lv.85–100 เต็มไปด้วยร่างโคลน High Class สุดโหดและราชันย์อัศวิน Lord Knight Seyren!',
    bounds: 38,
    isTown: false,
    isInstance: false,
    skyDay: '#10242c',
    skyNight: '#071017',
    groundTheme: 'dungeon',
    portals: [
      { id: 'biolab_to_gh', targetMap: 'glast_heim', label: 'กลับ Glast Heim', x: 30, z: 0, spawnX: -26, spawnZ: 0 },
      { id: 'biolab_to_town', targetMap: 'prontera', label: 'กลับเมือง Prontera', x: 0, z: 30, spawnX: 0, spawnZ: 8 },
      { id: 'biolab_to_rift', targetMap: 'dimensional_rift', label: 'รอยแยกมิติ Morroc Rift', x: -30, z: 0, spawnX: 30, spawnZ: 0 },
    ],
    monsterSpawns: [
      { templateId: 'sniper_cecil', count: 5 },
      { templateId: 'high_wiz_kathryne', count: 5 },
      { templateId: 'biolab_assassin', count: 4 },
    ],
    mvpBossId: 'lord_knight_seyren',
  },
  dimensional_rift: {
    id: 'dimensional_rift',
    name: 'Dimensional Rift: Satan Morroc',
    thaiName: 'รอยแยกมิติ Morroc Rift',
    levelRange: 'Lv. 100–120',
    minRecLv: 100,
    maxRecLv: 120,
    description: 'รอยแยกกาลเวลาสุดอันตราย แหล่งล่าจอมมาร Satan Morroc และเทพธิดา Valkyrie Randgris เพื่ออาวุธ Mythic และเกราะ Morroc!',
    bounds: 42,
    isTown: false,
    isInstance: false,
    skyDay: '#260b1c',
    skyNight: '#12050d',
    groundTheme: 'dungeon',
    portals: [
      { id: 'rift_to_biolab', targetMap: 'bio_lab', label: 'กลับ Bio Lab', x: 34, z: 0, spawnX: -24, spawnZ: 0 },
      { id: 'rift_to_town', targetMap: 'prontera', label: 'กลับเมือง Prontera', x: 0, z: 34, spawnX: 0, spawnZ: 8 },
    ],
    monsterSpawns: [
      { templateId: 'morroc_incarnation', count: 6 },
      { templateId: 'valkyrie_guard', count: 5 },
      { templateId: 'biolab_assassin', count: 3 },
    ],
    mvpBossId: 'satan_morroc',
  },
  instance_poring: {
    id: 'instance_poring',
    name: 'Poring Cave (Instance)',
    thaiName: 'ดันเจี้ยนพิเศษ: Poring Cave',
    levelRange: 'Easy · 3 Waves',
    minRecLv: 5,
    maxRecLv: 20,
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
    minRecLv: 18,
    maxRecLv: 38,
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
    minRecLv: 32,
    maxRecLv: 100,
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
  endless_tower: {
    id: 'endless_tower',
    name: 'Endless Tower',
    thaiName: 'หอคอยร้อยชั้น (Endless Tower)',
    levelRange: 'Floor 1–100',
    minRecLv: 15,
    maxRecLv: 100,
    description: 'หอคอยท้าทาย 100 ชั้น ศัตรูแกร่งขึ้นทุกชั้น และทุก 5 ชั้นจะพบบอส MVP พร้อมโอกาสดรอปการ์ดและอาวุธทองสูงมาก',
    bounds: 26,
    isTown: false,
    isInstance: true,
    skyDay: '#1a1630',
    skyNight: '#0e0b1c',
    groundTheme: 'dungeon',
    portals: [
      { id: 'tower_to_town', targetMap: 'prontera', label: 'กลับเมือง Prontera', x: 0, z: 21, spawnX: 0, spawnZ: -18 },
    ],
    monsterSpawns: [],
    mvpBossId: 'baphomet',
  },
  guild_war: {
    id: 'guild_war',
    name: 'War of Emperium Castle',
    thaiName: 'สมรภูมิกิลด์วอร์ (WoE 3 vs 50)',
    levelRange: '3 vs 50 · 8:00',
    minRecLv: 1,
    maxRecLv: 120,
    description: 'ศึกชิงปราสาทระยะยาว! ปาร์ตี้ 3 คนบุกฝ่าป้อมปราการ 5 ด่าน ปะทะกองทัพกิลด์ป้องกัน 50 คน เพื่อทำลายหิน Emperium ภายใน 8 นาที!',
    bounds: 76,
    isTown: false,
    isInstance: true,
    skyDay: '#271422',
    skyNight: '#140812',
    groundTheme: 'cobble',
    portals: [
      { id: 'woe_to_town', targetMap: 'prontera', label: 'ถอนทัพกลับ Prontera', x: 0, z: 72, spawnX: 0, spawnZ: 8 },
    ],
    monsterSpawns: [],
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
    title: 'ร้านขายยา & สัตว์เลี้ยง (Merchant)',
    mapId: 'prontera',
    x: 8,
    z: 6,
    role: 'merchant',
    shirtColor: '#be185d',
    hairColor: '#2563eb',
    headgear: 'ribbon',
    dialogue:
      'สวัสดีค่ะ! ต้องการซื้อ Red/Blue Potion แร่ตีบวก อาวุธใหม่ หรือขายของดรอปจากมอนสเตอร์ไหมคะ?',
  },
  {
    id: 'npc_blacksmith',
    name: 'Master Whitesmith',
    title: 'ช่างตีบวก +15 & สุ่มออฟชั่น',
    mapId: 'prontera',
    x: 11,
    z: -7,
    role: 'refiner',
    shirtColor: '#9a3412',
    hairColor: '#6b3e26',
    headgear: 'devil_horns',
    dialogue:
      'ฮ่าฮ่า! อยากตีบวกอาวุธทะลุ +15 ให้มีออร่าฟ้า ทอง แดง หรือสุ่มออฟชั่นและใส่การ์ดบอสไหม? จัดให้เลย!',
  },
  {
    id: 'npc_gatekeeper',
    name: 'Valkyrie Herald',
    title: 'ผู้พิทักษ์หอคอย & เปลี่ยนอาชีพ',
    mapId: 'prontera',
    x: -11,
    z: -7,
    role: 'jobmaster',
    shirtColor: '#f8fafc',
    hairColor: '#e2e8f0',
    headgear: 'angel_halo',
    dialogue:
      'เมื่อ Base Lv.30/Job Lv.20 สามารถเปลี่ยนเป็นคลาส 2 ได้ และเมื่อ Base Lv.60/Job Lv.30 ข้าจะประทานพรจุติ High Class ให้เจ้า!',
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
    thaiTitle: 'กำจัด Poring 5 ตัว',
    npcId: 'npc_commander',
    description: 'ออกไปที่ทุ่งหญ้า Prontera Field (วาร์ปทิศใต้) แล้วกำจัด Poring จำนวน 5 ตัว',
    targetType: 'kill_monster',
    targetId: 'poring',
    targetMapId: 'prontera_field',
    requiredCount: 5,
    rewardExp: 250,
    rewardZeny: 1000,
    rewardItemId: 'poring_hat_item',
  },
  {
    id: 'q_payon_wolves',
    title: 'Forest Threat: Payon Wolves',
    thaiTitle: 'ล่า Savage Wolf 5 ตัว',
    npcId: 'npc_commander',
    description: 'เดินทางไปยังป่า Payon Forest (วาร์ปทิศตะวันออก) และกำจัด Savage Wolf 5 ตัว',
    targetType: 'kill_monster',
    targetId: 'wolf',
    targetMapId: 'payon_forest',
    requiredCount: 5,
    rewardExp: 900,
    rewardZeny: 2600,
    rewardItemId: 'oridecon',
  },
  {
    id: 'q_dungeon_purge',
    title: 'Cavern Purge: Undead Knights',
    thaiTitle: 'ปราบ Skeleton 5 ตัว',
    npcId: 'npc_commander',
    description: 'บุกเข้าสู่ดันเจี้ยนใต้ดิน (วาร์ปทิศตะวันตก) และปราบ Skeleton Soldier 5 ตัว',
    targetType: 'kill_monster',
    targetId: 'skeleton',
    targetMapId: 'underground_dungeon',
    requiredCount: 5,
    rewardExp: 1800,
    rewardZeny: 4800,
    rewardItemId: 'devil_horns_item',
  },
  {
    id: 'q_slay_mvp',
    title: 'Hero of Midgard: MVP Slayer',
    thaiTitle: 'ปราบบอส MVP 1 ตัว',
    npcId: 'npc_field_scout',
    description: 'ร่วมล่าบอส MVP ประจำแผนที่หรือบอสในหอคอยร้อยชั้นให้สำเร็จ 1 ครั้ง',
    targetType: 'kill_mvp',
    targetId: 'any_mvp',
    targetMapId: 'prontera_field',
    requiredCount: 1,
    rewardExp: 3500,
    rewardZeny: 12000,
    rewardItemId: 'yggdrasil_berry',
  },
];

export const DAILY_QUESTS: DailyQuestDef[] = [
  {
    id: 'dq_hunt_15',
    title: 'นักล่าประจำวัน: กำจัดมอนสเตอร์ 15 ตัว',
    description: 'กำจัดมอนสเตอร์ใดก็ได้ในโลก Midgard หรือหอคอยร้อยชั้นครบ 15 ตัว',
    type: 'kill_any',
    requiredCount: 15,
    rewardTickets: 2,
    rewardZeny: 2500,
    rewardExp: 600,
  },
  {
    id: 'dq_mvp_1',
    title: 'ผู้พิชิตบอสประจำวัน: ปราบบอส MVP 1 ตัว',
    description: 'กำจัดบอส MVP ประจำแมพ หรือบอสประจำชั้นใน Endless Tower',
    type: 'kill_mvp',
    requiredCount: 1,
    rewardTickets: 3,
    rewardZeny: 5000,
    rewardExp: 1500,
  },
  {
    id: 'dq_craft_1',
    title: 'ช่างตีเหล็กฝึกหัด: ตีบวกหรือสุ่มออฟชั่น 1 ครั้ง',
    description: 'ตีบวกอาวุธหรือสุ่มออฟชั่นอุปกรณ์อย่างน้อย 1 ครั้ง',
    type: 'refine_or_enchant',
    requiredCount: 1,
    rewardTickets: 2,
    rewardZeny: 2000,
    rewardExp: 500,
  },
  {
    id: 'dq_tower_2',
    title: 'ผู้ท้าทายหอคอย: ผ่านหอคอยร้อยชั้น 2 ชั้น',
    description: 'เคลียร์มอนสเตอร์ในหอคอย Endless Tower ครบ 2 ชั้น',
    type: 'tower_floor',
    requiredCount: 2,
    rewardTickets: 3,
    rewardZeny: 4000,
    rewardExp: 1200,
  },
];

export const GACHA_POOL: { itemId: string; weight: number; label: string }[] = [
  { itemId: 'flame_wings_item', weight: 6, label: 'UR · ปีกเพลิงอมตะ (Phoenix Wings)' },
  { itemId: 'valkyrie_wings_item', weight: 10, label: 'SSR · ปีกวัลคีเรีย (Valkyrie Wings)' },
  { itemId: 'devil_wings_item', weight: 14, label: 'SR · ปีกปีศาจ (Devil Wings)' },
  { itemId: 'angel_wings_item', weight: 16, label: 'SR · ปีกนางฟ้า (Angel Wings)' },
  { itemId: 'crown_item', weight: 12, label: 'SSR · มงกุฎ Golden Crown' },
  { itemId: 'angel_halo_item', weight: 14, label: 'SR · วงแหวนนางฟ้า' },
  { itemId: 'devil_horns_item', weight: 14, label: 'SR · เขาปีศาจ' },
  { itemId: 'cat_ears_item', weight: 14, label: 'R · หูแมวน่ารัก' },
];

export const GUILD_WAR_SHOP: {
  id: string;
  itemId: string;
  costCoins: number;
  tag: string;
}[] = [
  { id: 'woe_ygg', itemId: 'yggdrasil_berry', costCoins: 10, tag: 'ยาฟื้นเต็ม' },
  { id: 'woe_ori', itemId: 'oridecon', costCoins: 15, tag: 'แร่ตีบวกอาวุธ' },
  { id: 'woe_elu', itemId: 'elunium', costCoins: 15, tag: 'แร่ตีบวกเกราะ' },
  { id: 'woe_plate', itemId: 'plate_armor', costCoins: 45, tag: 'เกราะอัศวิน' },
  { id: 'woe_valk_armor', itemId: 'valkyrie_armor', costCoins: 135, tag: 'เกราะเทพธิดา' },
  { id: 'woe_morroc_armor', itemId: 'morroc_mantle', costCoins: 240, tag: 'เกราะ Mythic' },
  { id: 'woe_raydric', itemId: 'raydric_card', costCoins: 65, tag: 'การ์ดเกราะแรร์' },
  { id: 'woe_khalitz', itemId: 'khalitzburg_card', costCoins: 80, tag: 'การ์ดอาวุธบอส' },
  { id: 'woe_g_sword', itemId: 'golden_excalibur', costCoins: 140, tag: 'อาวุธทองบอส' },
  { id: 'woe_g_bow', itemId: 'golden_windbow', costCoins: 140, tag: 'อาวุธทองบอส' },
  { id: 'woe_g_staff', itemId: 'golden_staff', costCoins: 140, tag: 'อาวุธทองบอส' },
  { id: 'woe_g_rod', itemId: 'golden_scepter', costCoins: 140, tag: 'อาวุธทองบอส' },
  { id: 'woe_g_monk', itemId: 'golden_asura_fists', costCoins: 140, tag: 'อาวุธทองบอส' },
  { id: 'woe_g_asin', itemId: 'golden_katar', costCoins: 140, tag: 'อาวุธทองบอส' },
  { id: 'woe_m_sword', itemId: 'tyrfing_mythic', costCoins: 280, tag: 'อาวุธ Mythic' },
  { id: 'woe_m_bow', itemId: 'dragon_wing_bow', costCoins: 280, tag: 'อาวุธ Mythic' },
  { id: 'woe_m_staff', itemId: 'chronos_staff', costCoins: 280, tag: 'อาวุธ Mythic' },
  { id: 'woe_m_rod', itemId: 'mjolnir_hammer', costCoins: 280, tag: 'อาวุธ Mythic' },
  { id: 'woe_m_monk', itemId: 'dragon_claw_mythic', costCoins: 280, tag: 'อาวุธ Mythic' },
  { id: 'woe_m_asin', itemId: 'guillotine_mythic', costCoins: 280, tag: 'อาวุธ Mythic' },
  { id: 'woe_darklord', itemId: 'dark_lord_card', costCoins: 170, tag: 'การ์ด MVP Lv.85' },
  { id: 'woe_valk_wings', itemId: 'valkyrie_wings_item', costCoins: 185, tag: 'ปีกแฟชั่น SSR' },
  { id: 'woe_seyren', itemId: 'seyren_card', costCoins: 230, tag: 'การ์ด MVP Lv.100' },
  { id: 'woe_valkyrie_card', itemId: 'valkyrie_card', costCoins: 290, tag: 'การ์ด MVP Lv.112' },
  { id: 'woe_morroc_card', itemId: 'morroc_card', costCoins: 340, tag: 'การ์ด MVP Lv.118' },
  { id: 'woe_flame_wings', itemId: 'flame_wings_item', costCoins: 250, tag: 'ปีกเพลิง UR' },
];

export const LEVELING_GUIDES: {
  minLv: number;
  maxLv: number;
  mapId: MapId;
  title: string;
  monsters: string;
  mvpName: string;
  tip: string;
}[] = [
  {
    minLv: 1,
    maxLv: 13,
    mapId: 'prontera_field',
    title: 'ทุ่งหญ้า Prontera Field (Lv. 1–14)',
    monsters: 'Poring (น้ำ), Lunatic (ลม), Fabre (ดิน)',
    mvpName: 'King Poring (ธาตุน้ำ)',
    tip: 'จุดเริ่มต้นที่ดีที่สุด ฟาร์มหาหมวก Poring Hat และแร่ Oridecon ง่ายๆ',
  },
  {
    minLv: 14,
    maxLv: 27,
    mapId: 'payon_forest',
    title: 'ป่า Payon Forest (Lv. 14–28)',
    monsters: 'Spore (ไฟ), Elder Willow (ดิน), Savage Wolf (ลม)',
    mvpName: 'Eddga (ธาตุไฟ)',
    tip: 'ใช้เวทหรือลูกธาตุน้ำชนะทาง Eddga และฟาร์ม Wolf Card / Savage Wolf',
  },
  {
    minLv: 28,
    maxLv: 64,
    mapId: 'underground_dungeon',
    title: 'ดันเจี้ยนใต้ดิน (Lv. 28–65)',
    monsters: 'Skeleton (มืด), Whisper (มืด), Abysmal Knight (มืด)',
    mvpName: 'Baphomet (ธาตุมืด)',
    tip: 'มอนสเตอร์ส่วนใหญ่ธาตุมืด ใช้สกิลหรือลูกธนูธาตุศักดิ์สิทธิ์ (Holy) ตีแรง +150%!',
  },
  {
    minLv: 65,
    maxLv: 84,
    mapId: 'glast_heim',
    title: 'ปราสาทต้องสาป Glast Heim (Lv. 65–85)',
    monsters: 'Raydric (มืด), Evil Druid (มืด), Khalitzburg (มืด)',
    mvpName: 'Dark Lord (ธาตุมืด Lv.85)',
    tip: 'แหล่งฟาร์ม Zeny สูง แร่ตีบวก Oridecon/Elunium และการ์ดระดับ Tier II โบนัสหนัก!',
  },
  {
    minLv: 85,
    maxLv: 100,
    mapId: 'bio_lab',
    title: 'ห้องทดลองมรณะ Bio Lab (Lv. 85–100)',
    monsters: 'Sniper Cecil (ลม), High Wizard Kathryne (ไฟ), Assassin Cross (มืด)',
    mvpName: 'Lord Knight Seyren (ธาตุไฟ Lv.100)',
    tip: 'โซนปลายเกม Lv.100 ดรอป Zeny มหาศาล แร่ตีบวกเกือบทุกตัว และการ์ด Seyren / Cecil สุดโหด!',
  },
  {
    minLv: 100,
    maxLv: 130,
    mapId: 'dimensional_rift',
    title: 'รอยแยกมิติ Morroc Rift (Lv. 100–120+)',
    monsters: 'Incarnation of Morroc (มืด), Skeggiold Valkyrie (ศักดิ์สิทธิ์)',
    mvpName: 'Satan Morroc (Lv.118) & Valkyrie Randgris (Lv.112)',
    tip: 'แผนที่ระดับสูงสุด! แนะนำอาวุธและเกราะตีบวก +10 ขึ้นไปเพื่อล่าอาวุธ Mythic และเกราะ Morroc Mantle!',
  },
  {
    minLv: 15,
    maxLv: 130,
    mapId: 'endless_tower',
    title: 'หอคอยร้อยชั้น Endless Tower (Floor 1–100)',
    monsters: 'ศัตรูไต่ระดับ 100 ชั้น + บอส MVP ทุก 5 ชั้น',
    mvpName: 'Floor MVP Boss ทุก 5 ชั้น (รวม Seyren, Randgris & Satan Morroc!)',
    tip: 'แหล่งฟาร์มการ์ดบอส แร่ Oridecon/Elunium และอาวุธ/เกราะระดับตำนาน',
  },
];

export function computeHandbookBonuses(hb?: HandbookState): {
  atk: number;
  matk: number;
  hp: number;
  crit: number;
  def: number;
} {
  if (!hb) return { atk: 0, matk: 0, hp: 0, crit: 0, def: 0 };
  const mobKinds = Object.keys(hb.monstersKilled || {}).length;
  const itemCount = (hb.itemsCollected || []).length;
  const cardCount = (hb.cardsCollected || []).length;
  return {
    atk: mobKinds * 12 + itemCount * 15 + cardCount * 28,
    matk: mobKinds * 12 + itemCount * 15 + cardCount * 28,
    hp: mobKinds * 85 + itemCount * 110 + cardCount * 250,
    crit: Math.min(20, Math.floor(cardCount * 1.5)),
    def: mobKinds * 3 + itemCount * 2,
  };
}

export function getTodayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export interface RefineConfig {
  nextLevel: number;
  zenyCost: number;
  oreCost: number;
  successRate: number; // 0..1
  downgradeChance: number; // 0..1 on fail
  maxDropLevels: 0 | 1 | 2;
  safe: boolean;
}

export function getRefineConfig(curRefine: number): RefineConfig {
  const cur = Math.max(0, Math.min(15, curRefine));
  const next = Math.min(15, cur + 1);
  const zenyCost = 450 + cur * 550 + (cur >= 9 ? (cur - 8) * 900 : 0);
  const oreCost = cur >= 3 ? (cur >= 10 ? 2 : 1) : 0;

  if (cur < 3) {
    return {
      nextLevel: next,
      zenyCost,
      oreCost,
      successRate: 1.0,
      downgradeChance: 0,
      maxDropLevels: 0,
      safe: true,
    };
  }
  if (cur < 6) {
    // +3->+4 (75%), +4->+5 (65%), +5->+6 (56%)
    const rates = [0.75, 0.65, 0.56];
    return {
      nextLevel: next,
      zenyCost,
      oreCost,
      successRate: rates[cur - 3],
      downgradeChance: 1.0,
      maxDropLevels: 1,
      safe: false,
    };
  }
  if (cur < 10) {
    // +6->+7 (46%), +7->+8 (38%), +8->+9 (32%), +9->+10 (27%)
    const rates = [0.46, 0.38, 0.32, 0.27];
    return {
      nextLevel: next,
      zenyCost,
      oreCost,
      successRate: rates[cur - 6],
      downgradeChance: 1.0,
      maxDropLevels: cur >= 8 ? 2 : 1,
      safe: false,
    };
  }
  // +10..+14 -> +11..+15
  const rates = [0.22, 0.19, 0.16, 0.14, 0.12];
  return {
    nextLevel: next,
    zenyCost,
    oreCost,
    successRate: rates[Math.min(4, cur - 10)],
    downgradeChance: 1.0,
    maxDropLevels: 2,
    safe: false,
  };
}

export function computeDerivedStats(
  job: JobClass,
  baseLv: number,
  stats: CoreStats,
  inventory: GameItem[],
  equippedWeaponId: string | null,
  equippedHeadgearId: HeadgearId,
  blessingActive: boolean,
  equippedCardIds: string[] = [],
  options?: {
    jobTier?: JobTier;
    rebirthCount?: number;
    equippedArmorId?: string | null;
    equippedWingId?: WingId;
    equippedPetId?: PetId;
    isMounted?: boolean;
    inCombat?: boolean;
    weaponCardSlots?: string[];
    armorCardSlots?: string[];
    handbook?: HandbookState;
    isCastleLord?: boolean;
    activeBuffs?: Record<string, boolean>;
    activeDebuffs?: Record<string, boolean>;
  }
): DerivedStats {
  const weapon = inventory.find((i) => i.id === equippedWeaponId);
  const refine = weapon?.refine ?? 0;
  // +1..+15 scaling: strong flat bonus + multiplicative gear factor
  const refineAtk = refine <= 10 ? refine * 45 : 450 + (refine - 10) * 85;
  const weaponEnchant = weapon?.enchant;

  const weaponAtk = (weapon?.atkBonus ?? 0) + (weapon && weapon.atkBonus ? refineAtk : 0) + (weaponEnchant?.atkBonus ?? 0);
  const weaponMatk = (weapon?.matkBonus ?? 0) + (weapon && weapon.matkBonus ? refineAtk : 0) + (weaponEnchant?.matkBonus ?? 0);

  // Armor bonuses (+0..+15)
  const armor = options?.equippedArmorId
    ? inventory.find((i) => i.id === options.equippedArmorId)
    : inventory.find((i) => i.category === 'armor');
  const armorRefine = armor?.refine ?? 0;
  const armorHp = (armor?.hpBonus ?? 0) + (armor ? armorRefine * 240 : 0);
  const armorDef = (armor?.defBonus ?? 0) + (armor ? armorRefine * 22 : 0);
  const armorAtk = armor?.atkBonus ?? 0;
  const armorMatk = armor?.matkBonus ?? 0;
  const armorEnchant = armor?.enchant;
  const armorReducePct = (armor?.dmgReducePct ?? 0) + (armor ? armorRefine * 0.014 : 0);

  // Equipped Card bonuses (merge weaponCardSlots + armorCardSlots + legacy equippedCardIds deduped)
  const slotCards = [
    ...(options?.weaponCardSlots || []),
    ...(options?.armorCardSlots || []),
  ];
  const activeCards = slotCards.length > 0 ? slotCards : equippedCardIds;

  let cardHp = 0;
  let cardSp = 0;
  let cardAtk = 0;
  let cardMatk = 0;
  let cardCrit = 0;
  let cardAspd = 0;
  let cardCritDmg = 0;
  let cardMagicPen = 0;
  let cardBossDmg = 0;
  let cardCdr = 0;
  let cardSpOnHit = 0;

  for (const cardId of activeCards) {
    const item = inventory.find((i) => i.id === cardId && i.category === 'card') || ITEM_CATALOG[cardId];
    if (item) {
      cardHp += item.hpBonus ?? 0;
      cardSp += item.spBonus ?? 0;
      cardAtk += item.atkBonus ?? 0;
      cardMatk += item.matkBonus ?? 0;
      cardCrit += item.critBonus ?? 0;
      cardAspd += item.aspdBonus ?? 0;
      cardCritDmg += item.critDamageBonus ?? 0;
      cardMagicPen += item.magicPenBonus ?? 0;
      cardBossDmg += item.bossDmgBonus ?? 0;
      cardCdr += item.cdrBonus ?? 0;
      cardSpOnHit += item.spOnHit ?? 0;
    }
  }

  // Headgear bonuses + Enchant on headgear
  const hgItem = inventory.find((i) => i.headgearId === equippedHeadgearId);
  const hgEnchant = hgItem?.enchant;
  let hgHp = hgEnchant?.hpBonus ?? 0;
  let hgSp = 0;
  let hgAtk = hgEnchant?.atkBonus ?? 0;
  let hgMatk = hgEnchant?.matkBonus ?? 0;
  let hgCrit = hgEnchant?.critBonus ?? 0;
  let hgDef = 0;
  let hgAspd = 0;
  if (equippedHeadgearId === 'poring_hat') {
    hgHp += 120;
    hgCrit += 4;
  } else if (equippedHeadgearId === 'cat_ears') {
    hgAspd += 0.1;
  } else if (equippedHeadgearId === 'crown') {
    hgAtk += 45;
    hgMatk += 45;
  } else if (equippedHeadgearId === 'ribbon') {
    hgSp += 80;
    hgDef += 15;
  } else if (equippedHeadgearId === 'angel_halo') {
    hgMatk += 60;
    hgHp += 100;
  } else if (equippedHeadgearId === 'devil_horns') {
    hgAtk += 50;
    hgCrit += 8;
  }

  // Fashion Wings bonuses
  const wingDef = WINGS.find((w) => w.id === (options?.equippedWingId ?? 'none'));
  // Pet bonuses
  const petDef = PETS.find((p) => p.id === (options?.equippedPetId ?? 'none'));
  // Handbook permanent bonuses
  const hbBonus = computeHandbookBonuses(options?.handbook);

  const buffs = options?.activeBuffs || {};
  const debuffs = options?.activeDebuffs || {};

  const tier = options?.jobTier ?? 1;
  const rebirth = options?.rebirthCount ?? 0;
  const tierMult = tier === 3 ? 1.32 + rebirth * 0.08 : tier === 2 ? 1.15 : 1.0;
  const blessMult = blessingActive ? 1.3 : 1.0;
  const atkBuffMult =
    (buffs.endure ? 1.2 : 1.0) *
    (buffs.true_sight ? 1.2 : 1.0) *
    (buffs.kyrie ? 1.25 : 1.0) *
    (buffs.steel_body ? 1.25 : 1.0) *
    (buffs.edp ? 1.25 : 1.0);
  const matkBuffMult =
    (buffs.energy_coat ? 1.3 : 1.0) *
    (buffs.kyrie ? 1.25 : 1.0);
  const cursePenalty = debuffs.curse ? 0.7 : 1.0;

  const lordAtk = options?.isCastleLord ? 150 : 0;
  const lordHp = options?.isCastleLord ? 1400 : 0;
  const lordBossDmg = options?.isCastleLord ? 0.08 : 0;

  // Gear progression multiplier: un-upgraded characters deal restrained damage; upgrading weapon + refining ramps power dramatically!
  const weaponCore = weapon ? Math.max(weapon.atkBonus ?? 0, weapon.matkBonus ?? 0) : 0;
  const refineMult = weapon ? 1 + refine * 0.13 + Math.max(0, refine - 9) * 0.08 : 0.65;
  const gearPowerFactor = weapon
    ? Math.min(4.8, (0.56 + Math.min(2.2, weaponCore / 250)) * refineMult)
    : 0.42;

  const jobHpBase =
    job === 'swordsman'
      ? 1100
      : job === 'monk'
        ? 1040
        : job === 'priest'
          ? 900
          : job === 'assassin'
            ? 880
            : job === 'archer'
              ? 820
              : 760;
  const maxHp = Math.round(
    (jobHpBase +
      baseLv * 115 +
      stats.vit * 50 +
      (weapon?.hpBonus ?? 0) +
      (weaponEnchant?.hpBonus ?? 0) +
      armorHp +
      (armorEnchant?.hpBonus ?? 0) +
      cardHp +
      hgHp +
      (wingDef?.hpBonus ?? 0) +
      (petDef?.hpBonus ?? 0) +
      hbBonus.hp +
      lordHp) *
      tierMult
  );
  const maxSp = Math.round(
    (160 + baseLv * 16 + stats.int * 16 + (weapon?.spBonus ?? 0) + cardSp + hgSp) *
      (tier === 3 ? 1.25 : tier === 2 ? 1.12 : 1.0)
  );

  const atkRaw =
    job === 'archer'
      ? 52 +
        baseLv * 8.5 +
        stats.dex * 8.2 +
        stats.agi * 3.5 +
        stats.str * 2.5 +
        weaponAtk +
        armorAtk +
        (armorEnchant?.atkBonus ?? 0) +
        cardAtk +
        hgAtk +
        (wingDef?.atkBonus ?? 0) +
        (petDef?.atkBonus ?? 0) +
        hbBonus.atk +
        lordAtk
      : job === 'assassin'
        ? 50 +
          baseLv * 8.6 +
          stats.str * 7.6 +
          stats.agi * 3.2 +
          stats.dex * 2.8 +
          weaponAtk +
          armorAtk +
          (armorEnchant?.atkBonus ?? 0) +
          cardAtk +
          hgAtk +
          (wingDef?.atkBonus ?? 0) +
          (petDef?.atkBonus ?? 0) +
          hbBonus.atk +
          lordAtk
        : 48 +
          baseLv * 8.5 +
          stats.str * 8.2 +
          stats.dex * 2.5 +
          weaponAtk +
          armorAtk +
          (armorEnchant?.atkBonus ?? 0) +
          cardAtk +
          hgAtk +
          (wingDef?.atkBonus ?? 0) +
          (petDef?.atkBonus ?? 0) +
          hbBonus.atk +
          lordAtk;

  const atk = Math.round(atkRaw * gearPowerFactor * tierMult * blessMult * atkBuffMult * cursePenalty);

  const matkRaw =
    52 +
    baseLv * 9.0 +
    stats.int * 8.8 +
    stats.dex * 3.0 +
    weaponMatk +
    armorMatk +
    (armorEnchant?.matkBonus ?? 0) +
    cardMatk +
    hgMatk +
    (wingDef?.matkBonus ?? 0) +
    (petDef?.matkBonus ?? 0) +
    hbBonus.matk +
    lordAtk;

  const matk = Math.round(matkRaw * gearPowerFactor * tierMult * blessMult * matkBuffMult * cursePenalty);

  let def = Math.round(12 + baseLv * 2.0 + stats.vit * 2.8 + armorDef + hgDef + hbBonus.def);
  if (buffs.endure) def = Math.round(def * 1.35);
  if (buffs.steel_body) def = Math.round(def * 1.45);
  if (debuffs.armor_break) def = Math.round(def * 0.55);

  const dmgReduceBuff =
    (buffs.endure ? 0.18 : 0) +
    (buffs.energy_coat ? 0.22 : 0) +
    (buffs.kyrie ? 0.28 : 0) +
    (buffs.steel_body ? 0.32 : 0);
  const dmgReduceBreak = debuffs.armor_break ? 0.22 : 0;
  const dmgReducePct = Math.max(
    0,
    Math.min(
      0.78,
      armorReducePct + (options?.isCastleLord ? 0.04 : 0) + dmgReduceBuff - dmgReduceBreak
    )
  );

  const baseCrit =
    job === 'swordsman'
      ? 38
      : job === 'assassin'
        ? 40
        : job === 'monk'
          ? 32
          : job === 'archer'
            ? 28
            : 14;
  const rawCrit =
    baseCrit +
    stats.luk * 0.95 +
    (weapon?.critBonus ?? 0) +
    (weaponEnchant?.critBonus ?? 0) +
    (armorEnchant?.critBonus ?? 0) +
    cardCrit +
    hgCrit +
    (wingDef?.critBonus ?? 0) +
    (petDef?.critBonus ?? 0) +
    hbBonus.crit +
    (buffs.true_sight ? 22 : 0) +
    (buffs.edp ? 20 : 0);
  const critRate = Math.min(100, rawCrit);
  const critOverflowBonus = Math.max(0, rawCrit - 100) * 0.01;
  const critFloor = 0;

  const baseAspd =
    job === 'assassin'
      ? 2.65
      : job === 'archer'
        ? 2.45
        : job === 'monk'
          ? 2.2
          : job === 'swordsman'
            ? 1.75
            : 1.25;
  const attackSpeed =
    baseAspd *
    (1 + stats.agi * 0.016 + hgAspd + cardAspd + (blessingActive ? 0.15 : 0) + (buffs.edp ? 0.2 : 0)) *
    (debuffs.slow ? 0.7 : 1.0);

  let moveSpeed =
    (job === 'assassin' ? 8.3 : job === 'archer' || job === 'monk' ? 7.9 : 7.4) +
    Math.min(3.0, stats.agi * 0.04) +
    (blessingActive ? 1.1 : 0) +
    (wingDef?.speedBonus ?? 0);
  if (debuffs.slow) {
    moveSpeed *= 0.6;
  }
  if (options?.isMounted && !options?.inCombat) {
    moveSpeed *= 1.4; // +40% movement speed out of combat while mounted!
  }

  const critDamageBonus =
    (weapon?.critDamageBonus ?? 0) +
    cardCritDmg +
    critOverflowBonus +
    (buffs.true_sight ? 0.35 : 0) +
    (buffs.edp ? 0.5 : 0);
  const magicPen = Math.min(0.95, (weapon?.magicPenBonus ?? 0) + cardMagicPen);
  const bossDamageBonus =
    cardBossDmg +
    (weaponEnchant?.bossDmgBonus ?? 0) +
    (armorEnchant?.bossDmgBonus ?? 0) +
    (hgEnchant?.bossDmgBonus ?? 0) +
    lordBossDmg;
  const cooldownReduction = Math.min(
    0.55,
    cardCdr +
      (weaponEnchant?.cdrBonus ?? 0) +
      (armorEnchant?.cdrBonus ?? 0) +
      (hgEnchant?.cdrBonus ?? 0)
  );
  let lifestealPerHit = Math.max(8, Math.round(atk * 0.14));
  if (debuffs.bleed) {
    lifestealPerHit = Math.max(4, Math.round(lifestealPerHit * 0.5));
  }

  return {
    maxHp,
    maxSp,
    atk,
    matk,
    def,
    dmgReducePct,
    critRate,
    critFloor,
    critDamageBonus,
    magicPen,
    lifestealPerHit,
    attackSpeed,
    moveSpeed,
    bossDamageBonus,
    cooldownReduction,
    spOnHit: cardSpOnHit,
  };
}

export function createInitialSaveState(
  customization: SaveState['customization']
): SaveState {
  const jobInfo = JOB_INFO[customization.job];
  const starterWeaponId =
    customization.job === 'swordsman'
      ? 'bastard_sword'
      : customization.job === 'archer'
        ? 'hunter_bow'
        : customization.job === 'mage'
          ? 'arc_wand'
          : customization.job === 'monk'
            ? 'iron_knuckles'
            : customization.job === 'assassin'
              ? 'jur_katar'
              : 'holy_rod';

  const starterItems: GameItem[] = [
    { ...ITEM_CATALOG[starterWeaponId], quantity: 1, refine: 1 },
    { ...ITEM_CATALOG.cotton_shirt, quantity: 1, refine: 0 },
    { ...ITEM_CATALOG.red_potion, quantity: 15 },
    { ...ITEM_CATALOG.blue_potion, quantity: 10 },
    { ...ITEM_CATALOG.apple, quantity: 5 },
    { ...ITEM_CATALOG.oridecon, quantity: 3 },
    { ...ITEM_CATALOG.elunium, quantity: 3 },
  ];

  const derived = computeDerivedStats(
    customization.job,
    1,
    jobInfo.baseStats,
    starterItems,
    starterWeaponId,
    customization.headgear,
    false,
    [],
    { equippedArmorId: 'cotton_shirt' }
  );

  const initialSkillLevels: Record<string, number> = {};
  SKILLS_BY_JOB[customization.job].forEach((sk) => {
    initialSkillLevels[sk.id] = 1;
  });

  return {
    customization: { ...customization, jobTier: 1, wings: 'none' },
    jobTier: 1,
    rebirthCount: 0,
    baseLv: 1,
    jobLv: 1,
    exp: 0,
    maxExp: calcMaxExp(1, 0),
    jobExp: 0,
    maxJobExp: calcMaxJobExp(1, 1),
    zeny: 1500,
    hp: derived.maxHp,
    sp: derived.maxSp,
    statPoints: 6,
    skillPoints: 2,
    skillLevels: initialSkillLevels,
    stats: { ...jobInfo.baseStats },
    mapId: 'prontera',
    inventory: starterItems,
    equippedWeaponId: starterWeaponId,
    equippedArmorId: 'cotton_shirt',
    equippedHeadgearId: customization.headgear,
    equippedWingId: 'none',
    equippedCardIds: [],
    weaponCardSlots: [],
    armorCardSlots: [],
    activeArrowElement: 'neutral',
    equippedPetId: 'none',
    unlockedPets: [],
    equippedMountId: 'none',
    unlockedMounts: [],
    isMounted: false,
    towerFloor: 1,
    bestTowerFloor: 1,
    gachaTickets: 2,
    guildWarCoins: 0,
    guildWarWins: 0,
    isCastleLord: false,
    dailyQuests: {
      dateKey: getTodayDateKey(),
      progress: {},
      claimed: {},
    },
    handbook: {
      monstersKilled: {},
      itemsCollected: [starterWeaponId, 'cotton_shirt'],
      cardsCollected: [],
    },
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
      autoBattleMode: 'roam',
      autoHealHp: true,
      autoHealHpPct: 65,
      autoHealSp: true,
      autoHealSpPct: 40,
      autoSellJunk: false,
    },
  };
}

export const SAVE_STORAGE_KEY = 'ro_chronicles_midgard_save_v1';
