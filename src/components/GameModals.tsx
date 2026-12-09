import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Crown,
  Hammer,
  Heart,
  Layers,
  MapPin,
  Package,
  Plus,
  Settings as SettingsIcon,
  Skull,
  Sparkles,
  Sword,
  Trophy,
  Users,
  Wand2,
  Zap,
} from 'lucide-react';
import {
  computeDerivedStats,
  getJobDisplayTitle,
  HAIR_COLORS,
  HEADGEARS,
  ITEM_CATALOG,
  JOB_INFO,
  MAPS,
  NPCS,
  OUTFIT_COLORS,
  QUESTS,
  SKILLS_BY_JOB,
  SKIN_TONES,
  WINGS,
} from '../game/data';
import {
  CoreStats,
  GameItem,
  GameSettings,
  HairStyle,
  HeadgearId,
  ItemCategory,
  MapId,
  MountId,
  MvpResultSummary,
  PartyMemberState,
  PetId,
  SaveState,
  WingId,
} from '../game/types';
import { FeatureModals } from './FeatureModals';
import { ActiveModal, ModalShell } from './ModalShell';

export type { ActiveModal };

interface GameModalsProps {
  modal: ActiveModal;
  onClose: () => void;
  saveState: SaveState;
  activeNpcId: string | null;
  mvpResult: MvpResultSummary | null;
  partyMembers: PartyMemberState[];
  aiPartyEnabled: boolean;
  roomCode: string | null;
  onTeleportMap: (mapId: MapId) => void;
  onStartAutoPath: (mapId: MapId, x?: number, z?: number, label?: string) => void;
  onUseItem: (itemId: string) => void;
  onEquipItem: (item: GameItem) => void;
  onSellItem: (itemId: string) => void;
  onSellAllJunk: () => void;
  onBuyItem: (itemId: string) => void;
  onRefineWeapon: () => void;
  onEnchantItem: (slot: 'weapon' | 'headgear') => void;
  onSocketCard: (slotType: 'weapon' | 'armor', cardId: string) => void;
  onUnsocketCard: (slotType: 'weapon' | 'armor', index: number) => void;
  onAddStat: (key: keyof CoreStats, amount?: number | 'max') => void;
  onUpgradeSkill: (skillId: string) => void;
  onOpenSkills: () => void;
  onOpenClassChange: () => void;
  onOpenTower: () => void;
  onUpdateCustomization: (patch: Partial<SaveState['customization']>, headgear?: HeadgearId) => void;
  onEquipWing: (wingId: WingId) => void;
  onToggleAiParty: (enabled: boolean) => void;
  onJoinRoom: (code: string | null) => void;
  onAcceptQuest: (questId: string) => void;
  onTurnInQuest: (questId: string) => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onResetSave: () => void;
  onClassChange: () => void;
  onRebirth: () => void;
  onNextTowerFloor: () => void;
  onBuyPet: (petId: PetId) => void;
  onEquipPet: (petId: PetId) => void;
  onBuyMount: (mountId: MountId) => void;
  onEquipMount: (mountId: MountId) => void;
  onToggleMount: () => void;
  onClaimDailyQuest: (dqId: string) => void;
  onPullGacha: (useTicket: boolean) => void;
  lastGachaReward: { item: Omit<GameItem, 'quantity'>; label: string } | null;
}

export const GameModals: React.FC<GameModalsProps> = ({
  modal,
  onClose,
  saveState,
  activeNpcId,
  mvpResult,
  partyMembers,
  aiPartyEnabled,
  roomCode,
  onTeleportMap,
  onStartAutoPath,
  onUseItem,
  onEquipItem,
  onSellItem,
  onSellAllJunk,
  onBuyItem,
  onRefineWeapon,
  onEnchantItem,
  onSocketCard,
  onUnsocketCard,
  onAddStat,
  onUpgradeSkill,
  onOpenSkills,
  onOpenClassChange,
  onOpenTower,
  onUpdateCustomization,
  onEquipWing,
  onToggleAiParty,
  onJoinRoom,
  onAcceptQuest,
  onTurnInQuest,
  onUpdateSettings,
  onResetSave,
  onClassChange,
  onRebirth,
  onNextTowerFloor,
  onBuyPet,
  onEquipPet,
  onBuyMount,
  onEquipMount,
  onToggleMount,
  onClaimDailyQuest,
  onPullGacha,
  lastGachaReward,
}) => {
  const [invFilter, setInvFilter] = useState<'all' | ItemCategory>('all');
  const [statStep, setStatStep] = useState<number | 'max'>(1);
  const [roomInput, setRoomInput] = useState(roomCode || '');
  const [confirmReset, setConfirmReset] = useState(false);

  if (!modal) return null;

  if (
    modal === 'class_change' ||
    modal === 'tower' ||
    modal === 'pets_mounts' ||
    modal === 'daily_gacha' ||
    modal === 'leveling_guide' ||
    modal === 'handbook'
  ) {
    return (
      <FeatureModals
        modal={modal}
        onClose={onClose}
        saveState={saveState}
        onTeleportMap={onTeleportMap}
        onStartAutoPath={onStartAutoPath}
        onClassChange={onClassChange}
        onRebirth={onRebirth}
        onNextTowerFloor={onNextTowerFloor}
        onBuyPet={onBuyPet}
        onEquipPet={onEquipPet}
        onBuyMount={onBuyMount}
        onEquipMount={onEquipMount}
        onToggleMount={onToggleMount}
        onClaimDailyQuest={onClaimDailyQuest}
        onPullGacha={onPullGacha}
        lastGachaReward={lastGachaReward}
      />
    );
  }

  const equippedCards = saveState.equippedCardIds || [];
  const weaponSlots = saveState.weaponCardSlots || [];
  const armorSlots = saveState.armorCardSlots || [];
  const derived = computeDerivedStats(
    saveState.customization.job,
    saveState.baseLv,
    saveState.stats,
    saveState.inventory,
    saveState.equippedWeaponId,
    saveState.equippedHeadgearId,
    false,
    equippedCards,
    {
      jobTier: saveState.jobTier ?? 1,
      rebirthCount: saveState.rebirthCount ?? 0,
      equippedWingId: saveState.equippedWingId ?? 'none',
      equippedPetId: saveState.equippedPetId ?? 'none',
      isMounted: saveState.isMounted,
      inCombat: false,
      weaponCardSlots: weaponSlots,
      armorCardSlots: armorSlots,
      handbook: saveState.handbook,
    }
  );

  const equippedWeapon = saveState.inventory.find((i) => i.id === saveState.equippedWeaponId);
  const equippedHeadgearItem = saveState.inventory.find(
    (i) => i.headgearId && i.headgearId === saveState.equippedHeadgearId
  );

  if (modal === 'mvp_result' && mvpResult) {
    return (
      <ModalShell
        onClose={onClose}
        title={`ผลการจัดอันดับดาเมจบอส MVP — ${mvpResult.bossName}`}
        icon={<Trophy className="w-5 h-5" />}
        maxWidth="max-w-3xl"
      >
        <div className="flex flex-col gap-4">
          <div className="bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-slate-900 border border-amber-400/50 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-amber-200 font-bold uppercase tracking-wider">
                ผู้พิชิตอันดับ 1 (MVP Winner)
              </div>
              <div className="text-xl font-extrabold text-white mt-0.5 flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-400" />
                {mvpResult.mvpWinnerName}
              </div>
              <div className="text-xs text-slate-300 font-mono-num mt-1">
                ดาเมจรวมทั้งหมด: {mvpResult.totalDamage.toLocaleString()} DMG
              </div>
            </div>
            {mvpResult.playerRank ? (
              <div className="px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/60 text-right">
                <div className="text-[11px] font-bold text-emerald-300">
                  คุณติดอันดับ #{mvpResult.playerRank} (สุ่มรับรางวัลแล้ว!)
                </div>
                <div className="text-xs font-bold text-white mt-0.5">
                  {mvpResult.playerRewardText}
                </div>
              </div>
            ) : (
              <div className="px-4 py-2 rounded-xl bg-slate-900/90 border border-slate-700 text-xs text-slate-300">
                ร่วมสร้างดาเมจให้ติด Top 1–5 เพื่อลุ้นรับรางวัลสุ่ม!
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <div className="text-xs font-bold text-amber-300">
              ตารางอันดับดาเมจ Top 1–5 และรางวัลสุ่มประจำอันดับ
            </div>
            {mvpResult.rankings.map((r) => {
              const rankColor =
                r.rank === 1
                  ? 'border-amber-400 bg-amber-500/15'
                  : r.rank === 2
                    ? 'border-slate-300/70 bg-slate-800/80'
                    : r.rank === 3
                      ? 'border-orange-400/70 bg-orange-950/35'
                      : 'border-slate-700 bg-slate-900/80';
              return (
                <div
                  key={`${r.rank}-${r.name}`}
                  className={`p-3 rounded-xl border ${rankColor} flex flex-col sm:flex-row sm:items-center justify-between gap-2.5`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center font-mono-num font-extrabold text-sm shrink-0 ${
                        r.rank === 1
                          ? 'bg-amber-400 text-slate-950'
                          : r.rank === 2
                            ? 'bg-slate-300 text-slate-950'
                            : r.rank === 3
                              ? 'bg-orange-400 text-slate-950'
                              : 'bg-slate-800 text-slate-200'
                      }`}
                    >
                      #{r.rank}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-white truncate">
                          {r.name}
                        </span>
                        {r.isPlayer && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/25 border border-emerald-400/50 text-[10px] font-bold text-emerald-300">
                            คุณ
                          </span>
                        )}
                        {r.rank === 1 && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-400/25 text-[10px] font-extrabold text-amber-300">
                            MVP
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex-1 h-1.5 w-28 sm:w-40 rounded-full bg-slate-950 overflow-hidden">
                          <div
                            className={`h-full ${
                              r.rank === 1 ? 'bg-amber-400' : 'bg-sky-400'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(4, r.damagePct))}%` }}
                          />
                        </div>
                        <span className="font-mono-num text-[11px] text-slate-300 whitespace-nowrap">
                          {r.damage.toLocaleString()} ({r.damagePct.toFixed(1)}%)
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="sm:text-right pl-12 sm:pl-0">
                    <div className="text-[11px] text-slate-400">ของรางวัลสุ่มที่ได้:</div>
                    <div
                      className={`text-xs font-bold ${
                        r.isGoldenBoss ? 'text-amber-300' : 'text-emerald-300'
                      }`}
                    >
                      {r.rewardName}{' '}
                      <span className="font-mono-num text-amber-200">
                        +{r.rewardZeny.toLocaleString()}z
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="ro-btn-gold px-6 py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              ตกลง · เก็บของเข้ากระเป๋าแล้ว
            </button>
          </div>
        </div>
      </ModalShell>
    );
  }

  if (modal === 'worldmap') {
    const worldMaps: MapId[] = [
      'prontera',
      'prontera_field',
      'payon_forest',
      'underground_dungeon',
      'endless_tower',
    ];
    return (
      <ModalShell onClose={onClose} title="แผนที่โลก Rune-Midgarts (World Map)" icon={<MapPin className="w-5 h-5" />}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {worldMaps.map((mId) => {
            const m = MAPS[mId];
            const isHere = saveState.mapId === mId;
            return (
              <div
                key={mId}
                className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                  isHere
                    ? 'bg-amber-500/15 border-amber-400'
                    : 'bg-slate-900/80 border-slate-700/80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-white text-sm">{m.thaiName}</h3>
                    <span className="text-xs font-mono-num text-amber-300">{m.levelRange}</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{m.description}</p>
                  {m.mvpBossId && (
                    <p className="text-xs text-rose-300 mt-2">
                      บอส MVP: {m.mvpBossId.replace('_', ' ').toUpperCase()}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={isHere}
                  onClick={(e) => {
                    e.stopPropagation();
                    onTeleportMap(mId);
                    onClose();
                  }}
                  className={`py-2 px-4 rounded-lg text-xs font-bold cursor-pointer ${
                    isHere
                      ? 'bg-slate-800 text-slate-400 cursor-default'
                      : 'ro-btn-gold'
                  }`}
                >
                  {isHere ? 'อยู่ที่แผนที่นี้' : 'วาร์ปไปแผนที่นี้ทันที'}
                </button>
              </div>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'inventory') {
    const filtered = saveState.inventory.filter((it) =>
      invFilter === 'all' ? true : it.category === invFilter
    );
    const hasJunk = saveState.inventory.some((it) => it.isJunk && it.quantity > 0);
    return (
      <ModalShell onClose={onClose} title="กระเป๋าและอุปกรณ์ (Inventory)" icon={<Package className="w-5 h-5" />} maxWidth="max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-700/70">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'ทั้งหมด'],
                ['consumable', 'ยาฟื้นฟู'],
                ['weapon', 'อาวุธ'],
                ['headgear', 'หมวกแฟชั่น'],
                ['wing', 'ปีกแฟชั่น'],
                ['card', 'การ์ดสะสม'],
                ['material', 'แร่/ของดรอป'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setInvFilter(k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  invFilter === k
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2.5">
            {hasJunk && (
              <button
                type="button"
                onClick={onSellAllJunk}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
              >
                ขายขยะทั้งหมด
              </button>
            )}
            <div className="font-mono-num text-sm font-bold text-amber-300">
              Zeny: {saveState.zeny.toLocaleString()} z
            </div>
          </div>
        </div>

        <div className="mb-3 px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-amber-400/35 flex flex-col gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-amber-300">ช่องการ์ดอาวุธ ({weaponSlots.length}/2):</span>
            {weaponSlots.length === 0 ? (
              <span className="text-slate-400">ว่าง (2 ช่อง)</span>
            ) : (
              weaponSlots.map((cid, idx) => {
                const tpl = ITEM_CATALOG[cid];
                return (
                  <button
                    key={`w-${cid}-${idx}`}
                    type="button"
                    onClick={() => onUnsocketCard('weapon', idx)}
                    title="คลิกเพื่อถอดการ์ด"
                    className="px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-400/60 text-amber-200 font-bold hover:bg-rose-500/30 cursor-pointer"
                  >
                    {tpl?.thaiName || cid} ×
                  </button>
                );
              })
            )}
            <span className="font-bold text-sky-300 ml-2">ช่องการ์ดเกราะ ({armorSlots.length}/2):</span>
            {armorSlots.length === 0 ? (
              <span className="text-slate-400">ว่าง (2 ช่อง)</span>
            ) : (
              armorSlots.map((cid, idx) => {
                const tpl = ITEM_CATALOG[cid];
                return (
                  <button
                    key={`a-${cid}-${idx}`}
                    type="button"
                    onClick={() => onUnsocketCard('armor', idx)}
                    title="คลิกเพื่อถอดการ์ด"
                    className="px-2 py-0.5 rounded-lg bg-sky-500/20 border border-sky-400/60 text-sky-200 font-bold hover:bg-rose-500/30 cursor-pointer"
                  >
                    {tpl?.thaiName || cid} ×
                  </button>
                );
              })
            )}
          </div>
          <span className="text-[11px] text-slate-400">
            อาวุธใส่การ์ดได้ 2 ใบ · เกราะใส่การ์ดได้ 2 ใบ (หรือกดสลับ/ถอดที่ช่างตีเหล็ก Master Whitesmith)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filtered.map((item) => {
            const isEquippedWeapon = saveState.equippedWeaponId === item.id;
            const isEquippedHg = Boolean(
              item.headgearId && saveState.equippedHeadgearId === item.headgearId
            );
            const isEquippedWing = Boolean(
              item.wingId && saveState.equippedWingId === item.wingId
            );
            const isEquippedCard =
              item.category === 'card' &&
              (weaponSlots.includes(item.id) || armorSlots.includes(item.id));
            const isEquipped = isEquippedWeapon || isEquippedHg || isEquippedWing || isEquippedCard;
            const rarityBorder =
              item.rarity === 'mvp'
                ? 'border-amber-400/80'
                : item.rarity === 'rare'
                  ? 'border-purple-400/70'
                  : item.rarity === 'uncommon'
                    ? 'border-sky-400/60'
                    : 'border-slate-700';
            return (
              <div
                key={item.id}
                className={`p-3 rounded-xl bg-slate-900/85 border ${rarityBorder} flex flex-col justify-between gap-2`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-white">
                      {item.refine && item.refine > 0 ? `+${item.refine} ` : ''}
                      {item.thaiName}
                    </span>
                    <span className="font-mono-num text-xs text-slate-300">x{item.quantity}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{item.description}</p>
                  {item.enchant && (
                    <div className="mt-1 inline-block px-2 py-0.5 rounded bg-purple-500/20 border border-purple-400/50 text-[10px] font-bold text-purple-200">
                      ออฟชั่น: {item.enchant.label}
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                  <span className="text-xs font-mono-num text-amber-300/80">
                    ราคาขาย {Math.round(item.price * 0.5)}z
                  </span>
                  <div className="flex gap-1.5">
                    {item.category === 'consumable' && (
                      <button
                        type="button"
                        onClick={() => onUseItem(item.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                      >
                        กดใช้
                      </button>
                    )}
                    {item.category === 'weapon' && (
                      <button
                        type="button"
                        onClick={() => onEquipItem(item)}
                        disabled={isEquippedWeapon}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          isEquippedWeapon
                            ? 'bg-slate-700 text-amber-300 cursor-default'
                            : 'bg-sky-600 hover:bg-sky-500 text-white'
                        }`}
                      >
                        {isEquippedWeapon ? 'สวมใส่อยู่' : 'สวมใส่'}
                      </button>
                    )}
                    {(item.category === 'headgear' ||
                      item.category === 'wing' ||
                      item.category === 'card') && (
                      <button
                        type="button"
                        onClick={() => onEquipItem(item)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          isEquipped
                            ? 'bg-amber-600/80 hover:bg-rose-600 text-white'
                            : 'bg-sky-600 hover:bg-sky-500 text-white'
                        }`}
                      >
                        {isEquipped ? 'ถอดออก' : 'สวมใส่'}
                      </button>
                    )}
                    {!isEquipped && (
                      <button
                        type="button"
                        onClick={() => onSellItem(item.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-700 text-slate-300 hover:text-white text-xs cursor-pointer"
                      >
                        ขาย
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="col-span-2 text-center py-8 text-sm text-slate-400">
              ไม่มีไอเทมในหมวดนี้
            </div>
          )}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'status') {
    const statList: { key: keyof CoreStats; label: string; desc: string }[] = [
      { key: 'str', label: 'STR', desc: 'เพิ่มพลังโจมตีกายภาพ (ATK)' },
      { key: 'agi', label: 'AGI', desc: 'เพิ่มความเร็วโจมตี (ASPD) และวิ่งไว' },
      { key: 'vit', label: 'VIT', desc: 'เพิ่มพลังชีวิตสูงสุด (Max HP) และ DEF' },
      { key: 'int', label: 'INT', desc: 'เพิ่มพลังเวท (MATK) และ Max SP' },
      { key: 'dex', label: 'DEX', desc: 'เพิ่มความแม่นยำและพลังโจมตีรอง' },
      { key: 'luk', label: 'LUK', desc: 'เพิ่มโอกาสติดคริติคอล (Crit Rate)' },
    ];
    const skills = SKILLS_BY_JOB[saveState.customization.job];
    const skillPoints = saveState.skillPoints ?? 0;
    const jobTier = saveState.jobTier ?? 1;
    const rebirth = saveState.rebirthCount ?? 0;
    const totalCards = weaponSlots.length + armorSlots.length;
    return (
      <ModalShell onClose={onClose} title="สถานะและสกิล (Status & Skills)" icon={<Sword className="w-5 h-5" />} maxWidth="max-w-4xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Core Stats Allocation */}
          <div className="bg-slate-900/80 border border-slate-700/70 rounded-xl p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sm text-amber-300">อัปเกรดสเตตัส</span>
              <span className="font-mono-num text-xs font-bold text-emerald-400">
                Points คงเหลือ: {saveState.statPoints}
              </span>
            </div>

            {/* Bulk Stat Step Selector */}
            <div className="flex items-center justify-between gap-1.5 bg-slate-950/70 border border-slate-800 rounded-lg p-1.5">
              <span className="text-[11px] text-slate-400 pl-1">ใส่ทีเดียว:</span>
              <div className="flex gap-1">
                {([1, 5, 10, 'max'] as const).map((step) => (
                  <button
                    key={String(step)}
                    type="button"
                    onClick={() => setStatStep(step)}
                    className={`px-2.5 py-1 rounded text-[11px] font-mono-num font-bold cursor-pointer ${
                      statStep === step
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {step === 'max' ? 'ทั้งหมด (ALL)' : `+${step}`}
                  </button>
                ))}
              </div>
            </div>

            {statList.map((st) => (
              <div
                key={st.key}
                className="flex items-center justify-between py-2 border-b border-slate-800 last:border-none"
              >
                <div>
                  <div className="font-bold text-sm text-white">{st.label}</div>
                  <div className="text-[11px] text-slate-400">{st.desc}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono-num font-bold text-base text-amber-300 w-9 text-right mr-1">
                    {saveState.stats[st.key]}
                  </span>
                  <button
                    type="button"
                    disabled={saveState.statPoints <= 0}
                    onClick={() => onAddStat(st.key, statStep)}
                    className={`px-2.5 h-8 rounded-lg text-xs font-mono-num font-bold flex items-center justify-center gap-0.5 cursor-pointer ${
                      saveState.statPoints > 0
                        ? 'ro-btn-gold'
                        : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    {statStep === 'max' ? 'MAX' : `+${Math.min(saveState.statPoints || statStep, statStep)}`}
                  </button>
                  {statStep !== 'max' && (
                    <button
                      type="button"
                      disabled={saveState.statPoints <= 0}
                      onClick={() => onAddStat(st.key, 'max')}
                      title="ลงแต้มที่เหลือทั้งหมด"
                      className={`px-2 h-8 rounded-lg text-[10px] font-bold cursor-pointer ${
                        saveState.statPoints > 0
                          ? 'bg-emerald-600/80 hover:bg-emerald-500 text-white'
                          : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      ALL
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Derived Combat Stats & Skills */}
          <div className="flex flex-col gap-4">
            <div className="bg-slate-900/80 border border-slate-700/70 rounded-xl p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="font-bold text-sm text-amber-300">
                  {getJobDisplayTitle(saveState.customization.job, jobTier)}
                </span>
                {rebirth > 0 && (
                  <span className="px-2 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-[10px] font-bold text-amber-200">
                    Rebirth x{rebirth}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono-num">
                <div className="flex justify-between bg-slate-950/60 px-3 py-2 rounded">
                  <span className="text-slate-400">ATK</span>
                  <span className="text-white font-bold">{derived.atk}</span>
                </div>
                <div className="flex justify-between bg-slate-950/60 px-3 py-2 rounded">
                  <span className="text-slate-400">MATK</span>
                  <span className="text-sky-300 font-bold">{derived.matk}</span>
                </div>
                <div className="flex justify-between bg-slate-950/60 px-3 py-2 rounded">
                  <span className="text-slate-400">DEF</span>
                  <span className="text-white font-bold">{derived.def}</span>
                </div>
                <div className="flex justify-between bg-slate-950/60 px-3 py-2 rounded">
                  <span className="text-slate-400">CRIT %</span>
                  <span className="text-amber-300 font-bold">{derived.critRate.toFixed(0)}%</span>
                </div>
                <div className="flex justify-between bg-slate-950/60 px-3 py-2 rounded">
                  <span className="text-slate-400">ASPD</span>
                  <span className="text-emerald-300 font-bold">{derived.attackSpeed.toFixed(2)} / s</span>
                </div>
                <div className="flex justify-between bg-slate-950/60 px-3 py-2 rounded">
                  <span className="text-slate-400">การ์ดที่ใส่</span>
                  <span className="text-amber-300 font-bold">{totalCards} / 4 ช่อง</span>
                </div>
                <div className="col-span-2 flex justify-between bg-emerald-500/10 border border-emerald-400/30 px-3 py-2 rounded">
                  <span className="text-emerald-300">ดูดเลือด (ATK Lifesteal)</span>
                  <span className="text-emerald-300 font-bold">+{derived.lifestealPerHit} HP / Hit</span>
                </div>
                {derived.bossDamageBonus > 0 && (
                  <div className="col-span-2 flex justify-between bg-rose-500/15 border border-rose-400/40 px-3 py-2 rounded">
                    <span className="text-rose-200">ตีบอส MVP แรงขึ้น</span>
                    <span className="text-rose-300 font-bold">
                      +{(derived.bossDamageBonus * 100).toFixed(0)}% Boss DMG
                    </span>
                  </div>
                )}
                {(derived.cooldownReduction > 0 || derived.spOnHit > 0) && (
                  <div className="col-span-2 flex justify-between bg-purple-500/15 border border-purple-400/40 px-3 py-2 rounded">
                    <span className="text-purple-200">ลด CD / ฟื้น SP ต่อฮิต</span>
                    <span className="text-purple-200 font-bold">
                      -{(derived.cooldownReduction * 100).toFixed(0)}% CD · +{derived.spOnHit} SP
                    </span>
                  </div>
                )}
                {derived.critDamageBonus > 0 && (
                  <div className="col-span-2 flex justify-between bg-amber-500/15 border border-amber-400/40 px-3 py-2 rounded">
                    <span className="text-amber-200">โบนัสคริติคอล (อาวุธ/การ์ด)</span>
                    <span className="text-amber-300 font-bold">
                      +{(derived.critDamageBonus * 100).toFixed(0)}% CRIT DMG
                    </span>
                  </div>
                )}
                {derived.magicPen > 0 && (
                  <div className="col-span-2 flex justify-between bg-sky-500/15 border border-sky-400/40 px-3 py-2 rounded">
                    <span className="text-sky-200">โบนัสเจาะเวท (อาวุธ/การ์ด)</span>
                    <span className="text-sky-300 font-bold">
                      เจาะเกราะเวท {(derived.magicPen * 100).toFixed(0)}%
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-700/70 rounded-xl p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm text-amber-300">สกิลอาชีพ (1, 2, 3, Q, E)</span>
                <button
                  type="button"
                  onClick={onOpenSkills}
                  className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold cursor-pointer flex items-center gap-1"
                >
                  <Zap className="w-3 h-3" />
                  อัพเลเวลสกิล ({skillPoints})
                </button>
              </div>
              {skills.map((sk) => {
                const lv = saveState.skillLevels?.[sk.id] ?? 1;
                const locked = (sk.requiredTier ?? 1) > jobTier;
                const keyLabel = sk.hotkey === 4 ? 'Q' : sk.hotkey === 5 ? 'E' : String(sk.hotkey);
                return (
                  <div key={sk.id} className={`bg-slate-950/60 rounded-lg p-2.5 ${locked ? 'opacity-55' : ''}`}>
                    <div className="flex justify-between text-xs font-bold">
                      <span style={{ color: sk.color }}>
                        [{keyLabel}] {sk.thaiName}{' '}
                        {locked ? (
                          <span className="text-rose-300">(ปลดล็อก Class {sk.requiredTier})</span>
                        ) : (
                          <span className="text-amber-300 font-mono-num">Lv.{lv}/10</span>
                        )}
                      </span>
                      <span className="font-mono-num text-sky-300">SP {sk.spCost}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">{sk.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </ModalShell>
    );
  }

  if (modal === 'skills') {
    const skills = SKILLS_BY_JOB[saveState.customization.job];
    const skillPoints = saveState.skillPoints ?? 0;
    const jobTier = saveState.jobTier ?? 1;
    return (
      <ModalShell
        onClose={onClose}
        title="อัพเกรดเลเวลสกิลอาชีพ (Job Skill Mastery)"
        icon={<Zap className="w-5 h-5" />}
        maxWidth="max-w-3xl"
      >
        <div className="flex flex-col gap-4">
          <div className="bg-slate-900/90 border border-sky-400/40 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-bold text-sm text-amber-300">
                {getJobDisplayTitle(saveState.customization.job, jobTier)} · Job Lv.{saveState.jobLv}
              </div>
              <p className="text-xs text-slate-300 mt-1">
                ทุกครั้งที่ Job Lv ขึ้น 1 เลเวล จะได้รับ +2 Skill Points ใช้เพิ่มความแรงสกิลได้สูงสุด Lv.10
              </p>
            </div>
            <div className="px-4 py-2 rounded-xl bg-sky-500/20 border border-sky-400/60 text-center">
              <div className="text-[10px] text-sky-200 uppercase">Skill Points คงเหลือ</div>
              <div className="font-mono-num text-xl font-extrabold text-amber-300">
                {skillPoints}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {skills.map((sk) => {
              const locked = (sk.requiredTier ?? 1) > jobTier;
              const curLv = Math.min(10, Math.max(1, saveState.skillLevels?.[sk.id] ?? 1));
              const isMax = curLv >= 10;
              const curBonusPct = (curLv - 1) * 16;
              const nextBonusPct = curLv * 16;
              const keyLabel = sk.hotkey === 4 ? 'Q' : sk.hotkey === 5 ? 'E' : String(sk.hotkey);
              return (
                <div
                  key={sk.id}
                  className={`bg-slate-900/85 border border-slate-700/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    locked ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm" style={{ color: sk.color }}>
                        [{keyLabel}] {sk.thaiName}
                      </span>
                      {locked ? (
                        <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 text-rose-200 text-xs font-bold">
                          ต้องเปลี่ยนเป็น Class {sk.requiredTier} ก่อน
                        </span>
                      ) : (
                        <>
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 font-mono-num text-xs font-bold">
                            Lv.{curLv} / 10
                          </span>
                          <span className="text-[11px] font-mono-num text-emerald-300">
                            {sk.isBuff
                              ? `ระยะเวลาบัฟ ${20 + (curLv - 1) * 2}s`
                              : `ความแรง +${curBonusPct}%`}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 mt-1.5">{sk.description}</p>
                    {!locked && (
                      <div className="mt-2.5 flex items-center gap-2">
                        <div className="flex-1 h-2 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-sky-500 to-amber-400"
                            style={{ width: `${(curLv / 10) * 100}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-mono-num text-slate-400">
                          {isMax
                            ? 'MAX POWER!'
                            : sk.isBuff
                              ? `ถัดไป: ${20 + curLv * 2}s`
                              : `ถัดไป: +${nextBonusPct}%`}
                        </span>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={locked || isMax || skillPoints <= 0}
                    onClick={() => onUpgradeSkill(sk.id)}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer ${
                      locked
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        : isMax
                          ? 'bg-emerald-700/40 border border-emerald-400/40 text-emerald-200 cursor-default'
                          : skillPoints > 0
                            ? 'ro-btn-gold'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                    {locked ? 'ยังไม่ปลดล็อก' : isMax ? 'ตันแล้ว (Lv.10)' : 'อัพเกรด (1 Pt)'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </ModalShell>
    );
  }

  if (modal === 'fashion') {
    const styles: { id: HairStyle; label: string }[] = [
      { id: 'short', label: 'สั้น (Short)' },
      { id: 'spiky', label: 'ตั้ง (Spiky)' },
      { id: 'long', label: 'ยาว (Long)' },
      { id: 'twintail', label: 'ทวินเทล (Twintail)' },
    ];
    return (
      <ModalShell onClose={onClose} title="แต่งตัวแฟชั่น (Fashion Wardrobe)" icon={<Sparkles className="w-5 h-5" />}>
        <div className="flex flex-col gap-4">
          <div>
            <div className="text-xs font-bold text-slate-300 mb-2">ทรงผม</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {styles.map((s) => (
                <button
                  key={s.id}
                  onClick={() => onUpdateCustomization({ hairStyle: s.id })}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                    saveState.customization.hairStyle === s.id
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <div className="text-xs font-bold text-slate-300 mb-2">สีผม</div>
              <div className="flex flex-wrap gap-2">
                {HAIR_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    onClick={() => onUpdateCustomization({ hairColor: c.hex })}
                    className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                      saveState.customization.hairColor === c.hex ? 'border-white scale-110' : 'border-slate-700'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-300 mb-2">สีชุด</div>
              <div className="flex flex-wrap gap-2">
                {OUTFIT_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    onClick={() => onUpdateCustomization({ outfitColor: c.hex })}
                    className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                      saveState.customization.outfitColor === c.hex ? 'border-white scale-110' : 'border-slate-700'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-300 mb-2">สีผิว</div>
              <div className="flex flex-wrap gap-2">
                {SKIN_TONES.map((c) => (
                  <button
                    key={c.hex}
                    onClick={() => onUpdateCustomization({ skinTone: c.hex })}
                    className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                      saveState.customization.skinTone === c.hex ? 'border-white scale-110' : 'border-slate-700'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-bold text-slate-300 mb-2">หมวกแฟชั่น (Headgear)</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {HEADGEARS.map((hg) => (
                <button
                  key={hg.id}
                  onClick={() => onUpdateCustomization({ headgear: hg.id }, hg.id)}
                  className={`text-left p-2.5 rounded-lg border text-xs cursor-pointer ${
                    saveState.equippedHeadgearId === hg.id
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}
                >
                  <div className="font-bold">{hg.name}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{hg.bonusText}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-bold text-slate-300 mb-2">
              ปีกแฟชั่น 3D (Fashion Wings — สะสมได้จากตู้กาชาหรือสวมใส่จากกระเป๋า)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {WINGS.map((w) => {
                const owned =
                  w.id === 'none' ||
                  saveState.inventory.some((i) => i.wingId === w.id) ||
                  (saveState.handbook?.itemsCollected || []).some(
                    (id) => ITEM_CATALOG[id]?.wingId === w.id
                  );
                return (
                  <button
                    key={w.id}
                    type="button"
                    disabled={!owned}
                    onClick={() => onEquipWing(w.id)}
                    className={`text-left p-2.5 rounded-lg border text-xs ${
                      !owned
                        ? 'bg-slate-950/60 border-slate-800 text-slate-500 cursor-not-allowed'
                        : (saveState.equippedWingId ?? 'none') === w.id
                          ? 'bg-pink-500/20 border-pink-400 text-pink-200 cursor-pointer'
                          : 'bg-slate-900 border-slate-700 text-slate-300 cursor-pointer hover:border-pink-400/50'
                    }`}
                  >
                    <div className="font-bold">{w.name}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {owned ? w.bonusText : 'ปลดล็อกได้จากตู้สุ่มแฟชั่น (Gacha)'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </ModalShell>
    );
  }

  if (modal === 'party') {
    return (
      <ModalShell onClose={onClose} title="ระบบปาร์ตี้ 3 คน (3-Player Party & P2P Room)" icon={<Users className="w-5 h-5" />}>
        <div className="flex flex-col gap-5">
          {/* AI Companion Party */}
          <div className="bg-slate-900/85 border border-slate-700 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-sm text-amber-300">เรียกเพื่อนร่วมทีม AI อีก 2 อาชีพ</h3>
              <p className="text-xs text-slate-300 mt-1">
                เพื่อน AI อีก 2 อาชีพที่ต่างสายกับคุณจะเดินตาม ฟันคริ ยิงเวทหมู่ และฮีลให้คุณอัตโนมัติพร้อมแชร์โบนัส EXP
              </p>
            </div>
            <button
              onClick={() => onToggleAiParty(!aiPartyEnabled)}
              className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                aiPartyEnabled ? 'bg-rose-600 hover:bg-rose-500 text-white' : 'ro-btn-gold'
              }`}
            >
              {aiPartyEnabled ? 'ยุบทีม AI' : 'เรียกเพื่อน AI เข้าร่วมทีม'}
            </button>
          </div>

          {/* P2P Room Code */}
          <div className="bg-slate-900/85 border border-slate-700 rounded-xl p-4 flex flex-col gap-3">
            <div>
              <h3 className="font-bold text-sm text-sky-300">
                เล่นกับเพื่อนผ่านรหัสห้อง (P2P Room Code)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                เปิดหน้าต่าง/แท็บเบราว์เซอร์อีกอันแล้วกรอกรหัสห้องเดียวกัน เพื่อเดินและสู้พร้อมกันแบบเรียลไทม์
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={roomInput}
                onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                placeholder="เช่น MIDGARD99"
                className="flex-1 min-w-[160px] px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white font-mono-num"
              />
              <button
                onClick={() => {
                  const code = roomInput.trim() || `RO${Math.floor(1000 + Math.random() * 9000)}`;
                  setRoomInput(code);
                  onJoinRoom(code);
                }}
                className="ro-btn-gold px-4 py-2 rounded-lg text-xs font-bold cursor-pointer"
              >
                เข้าร่วม / สร้างห้อง
              </button>
              {roomCode && (
                <button
                  onClick={() => {
                    onJoinRoom(null);
                    setRoomInput('');
                  }}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 cursor-pointer"
                >
                  ออกจากห้อง ({roomCode})
                </button>
              )}
            </div>
          </div>

          {/* Current Party Roster */}
          <div className="flex flex-col gap-2">
            <div className="text-xs font-bold text-slate-300">
              สมาชิกปาร์ตี้ปัจจุบัน ({partyMembers.length}/3)
            </div>
            {partyMembers.map((pm) => (
              <div
                key={pm.id}
                className="flex items-center justify-between bg-slate-900/80 border border-slate-700/70 rounded-lg px-4 py-2.5"
              >
                <div>
                  <div className="font-bold text-sm text-white">
                    {pm.name} {pm.isPlayer ? '(คุณ)' : ''}
                  </div>
                  <div className="text-xs text-slate-400">
                    {JOB_INFO[pm.job].thaiName} · Lv.{pm.lv}
                  </div>
                </div>
                <div className="text-right font-mono-num text-xs">
                  <div className="text-emerald-400">
                    HP {pm.hp}/{pm.maxHp}
                  </div>
                  <div className="text-sky-400">
                    SP {pm.sp}/{pm.maxSp}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </ModalShell>
    );
  }

  if (modal === 'dungeon') {
    const dungeons: { id: MapId; diff: string; reward: string }[] = [
      { id: 'instance_poring', diff: 'ง่าย (Lv.5+)', reward: 'Poring Hat · King Poring Card · 3,000+ Zeny' },
      { id: 'instance_payon', diff: 'กลาง (Lv.15+)', reward: 'Eddga Card · Executioner Blade · 6,000+ Zeny' },
      { id: 'instance_abyss', diff: 'ยาก (Lv.25+)', reward: 'Baphomet Card · Lich Staff · 12,000+ Zeny' },
    ];
    return (
      <ModalShell onClose={onClose} title="โหมดลงดันเจี้ยนพิเศษ (Dungeon Instance)" icon={<Skull className="w-5 h-5" />}>
        <div className="flex flex-col gap-3.5">
          <p className="text-xs text-slate-300">
            เลือกดันเจี้ยนเพื่อลุยมอนสเตอร์ 3 เวฟและปราบบอสประจำด่านเพื่อรับรางวัลใหญ่ (รองรับเพื่อน AI ในปาร์ตี้)
          </p>
          {dungeons.map((d) => {
            const m = MAPS[d.id];
            return (
              <div
                key={d.id}
                className="p-4 rounded-xl bg-slate-900/85 border border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">{m.thaiName}</span>
                    <span className="text-xs text-amber-300">{d.diff}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{m.description}</p>
                  <div className="text-xs text-emerald-300 mt-1">รางวัล: {d.reward}</div>
                </div>
                <button
                  onClick={() => {
                    onTeleportMap(d.id);
                    onClose();
                  }}
                  className="ro-btn-gold px-5 py-2.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  เข้าดันเจี้ยน
                </button>
              </div>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'npc' && activeNpcId) {
    const npc = NPCS.find((n) => n.id === activeNpcId);
    if (!npc) return null;
    const npcQuests = QUESTS.filter((q) => q.npcId === npc.id);
    const shopItems = [
      ITEM_CATALOG.red_potion,
      ITEM_CATALOG.orange_potion,
      ITEM_CATALOG.blue_potion,
      ITEM_CATALOG.apple,
      ITEM_CATALOG.yggdrasil_berry,
      ITEM_CATALOG.oridecon,
      ITEM_CATALOG.elunium,
      ITEM_CATALOG.bastard_sword,
      ITEM_CATALOG.hunter_bow,
      ITEM_CATALOG.arc_wand,
      ITEM_CATALOG.holy_rod,
      ITEM_CATALOG.poring_hat_item,
      ITEM_CATALOG.crown_item,
    ];
    const curRef = equippedWeapon?.refine ?? 0;
    const refineCost = 400 + curRef * 400;
    const needsOridecon = curRef >= 10;
    const oriQty = saveState.inventory.find((i) => i.id === 'oridecon')?.quantity ?? 0;
    const eluQty = saveState.inventory.find((i) => i.id === 'elunium')?.quantity ?? 0;
    const ownedCards = saveState.inventory.filter((i) => i.category === 'card' && i.quantity > 0);

    return (
      <ModalShell onClose={onClose} title={`${npc.name} — ${npc.title}`} icon={<Crown className="w-5 h-5" />} maxWidth="max-w-3xl">
        <div className="flex flex-col gap-4">
          <div className="bg-slate-900/90 border border-amber-400/30 rounded-xl p-3.5 text-sm text-slate-200 leading-relaxed">
            “{npc.dialogue}”
          </div>

          {npc.role === 'quest' && (
            <div className="flex flex-col gap-3">
              <div className="text-xs font-bold text-amber-300">ภารกิจ (Quests)</div>
              {npcQuests.map((q) => {
                const prog = saveState.quests[q.id] || {
                  questId: q.id,
                  status: 'available',
                  progress: 0,
                };
                return (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-bold text-sm text-white">{q.thaiTitle}</div>
                      <p className="text-xs text-slate-400 mt-0.5">{q.description}</p>
                      <div className="text-xs text-emerald-300 mt-1 font-mono-num">
                        ความคืบหน้า: {Math.min(prog.progress, q.requiredCount)}/{q.requiredCount} · รางวัล {q.rewardExp} EXP / {q.rewardZeny}z
                      </div>
                    </div>
                    {prog.status === 'available' && (
                      <button
                        onClick={() => onAcceptQuest(q.id)}
                        className="ro-btn-gold px-4 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        รับภารกิจ
                      </button>
                    )}
                    {prog.status === 'active' && (
                      <span className="text-xs font-semibold text-amber-300 whitespace-nowrap">
                        กำลังทำภารกิจ
                      </span>
                    )}
                    {prog.status === 'completed' && (
                      <button
                        onClick={() => onTurnInQuest(q.id)}
                        className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <Check className="w-4 h-4" />
                        ส่งภารกิจรับรางวัล
                      </button>
                    )}
                    {prog.status === 'turned_in' && (
                      <span className="text-xs font-semibold text-slate-400 whitespace-nowrap">
                        สำเร็จแล้ว
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {npc.role === 'merchant' && (
            <div className="flex flex-col gap-3">
              <div className="flex justify-between text-xs font-bold text-amber-300">
                <span>ร้านค้าไอเทม แร่ตีบวก และอาวุธ</span>
                <span className="font-mono-num">Zeny ของคุณ: {saveState.zeny.toLocaleString()} z</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {shopItems.map((it) => (
                  <div
                    key={it.id}
                    className="p-3 rounded-xl bg-slate-900/80 border border-slate-700 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-bold text-xs text-white">{it.thaiName}</div>
                      <div className="text-[11px] text-slate-400">{it.description}</div>
                    </div>
                    <button
                      disabled={saveState.zeny < it.price}
                      onClick={() => onBuyItem(it.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono-num whitespace-nowrap cursor-pointer ${
                        saveState.zeny >= it.price
                          ? 'ro-btn-gold'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      ซื้อ {it.price}z
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {npc.role === 'refiner' && (
            <div className="flex flex-col gap-4">
              {/* +15 Refining */}
              <div className="bg-slate-900/80 border border-slate-700 rounded-xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-sm text-amber-300">
                    <Hammer className="w-4 h-4" />
                    ตีบวกอาวุธ (+0 ถึง +15 พร้อมออร่าอาวุธ)
                  </div>
                  <span className="font-mono-num text-xs text-sky-300">
                    Oridecon: {oriQty} · Elunium: {eluQty} · Zeny: {saveState.zeny.toLocaleString()}z
                  </span>
                </div>
                {equippedWeapon ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-white text-sm">
                        +{curRef} {equippedWeapon.thaiName}
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        +4 ออร่าส้ม · +7 ออร่าฟ้า · +10 ออร่าทอง · +15 ออร่าแดงเพลิง! (+11..+15 ใช้ 1 Oridecon)
                      </div>
                    </div>
                    <button
                      disabled={
                        curRef >= 15 ||
                        saveState.zeny < refineCost ||
                        (needsOridecon && oriQty < 1)
                      }
                      onClick={onRefineWeapon}
                      className={`px-4 py-2.5 rounded-lg text-xs font-bold font-mono-num cursor-pointer ${
                        curRef < 15 && saveState.zeny >= refineCost && (!needsOridecon || oriQty >= 1)
                          ? 'ro-btn-gold'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {curRef >= 15
                        ? 'ตีบวกเต็ม +15 แล้ว'
                        : needsOridecon
                          ? `ตีบวก +${curRef + 1} (${refineCost}z + 1 Oridecon)`
                          : `ตีบวก +${curRef + 1} (${refineCost}z)`}
                    </button>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400">กรุณาสวมใส่อาวุธก่อนตีบวก</div>
                )}
              </div>

              {/* Equipment Enchanting */}
              <div className="bg-slate-900/80 border border-purple-400/40 rounded-xl p-4 flex flex-col gap-3">
                <div className="flex items-center gap-2 font-bold text-sm text-purple-300">
                  <Wand2 className="w-4 h-4" />
                  สุ่มออฟชั่นเสริมพลัง (Equipment Enchanting)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 flex flex-col justify-between gap-2">
                    <div>
                      <div className="font-bold text-white">
                        อาวุธ: {equippedWeapon?.thaiName || 'ไม่มี'}
                      </div>
                      <div className="text-purple-300 mt-1">
                        {equippedWeapon?.enchant?.label || 'ยังไม่มีออฟชั่น'}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!equippedWeapon || oriQty < 1 || saveState.zeny < 800}
                      onClick={() => onEnchantItem('weapon')}
                      className={`py-2 px-3 rounded-lg font-bold cursor-pointer ${
                        equippedWeapon && oriQty >= 1 && saveState.zeny >= 800
                          ? 'bg-purple-600 hover:bg-purple-500 text-white'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      สุ่มออฟชั่นอาวุธ (1 Oridecon + 800z)
                    </button>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 flex flex-col justify-between gap-2">
                    <div>
                      <div className="font-bold text-white">
                        หมวก: {saveState.equippedHeadgearId === 'none' ? 'ไม่ได้ใส่หมวก' : saveState.equippedHeadgearId}
                      </div>
                      <div className="text-purple-300 mt-1">
                        {equippedHeadgearItem?.enchant?.label || 'ยังไม่มีออฟชั่น'}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={saveState.equippedHeadgearId === 'none' || eluQty < 1 || saveState.zeny < 800}
                      onClick={() => onEnchantItem('headgear')}
                      className={`py-2 px-3 rounded-lg font-bold cursor-pointer ${
                        saveState.equippedHeadgearId !== 'none' && eluQty >= 1 && saveState.zeny >= 800
                          ? 'bg-purple-600 hover:bg-purple-500 text-white'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      สุ่มออฟชั่นหมวก (1 Elunium + 800z)
                    </button>
                  </div>
                </div>
              </div>

              {/* Card Slotting */}
              <div className="bg-slate-900/80 border border-amber-400/35 rounded-xl p-4 flex flex-col gap-3">
                <div className="font-bold text-sm text-amber-300">
                  ใส่การ์ดมอนสเตอร์ & การ์ดบอส (2 ช่องอาวุธ + 2 ช่องเกราะ)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
                    <div className="font-bold text-amber-200 mb-1.5">
                      ช่องการ์ดอาวุธ ({weaponSlots.length}/2)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {weaponSlots.map((cid, idx) => (
                        <button
                          key={`ws-${idx}`}
                          onClick={() => onUnsocketCard('weapon', idx)}
                          className="px-2 py-1 rounded bg-amber-500/20 border border-amber-400 text-amber-200 font-bold cursor-pointer"
                        >
                          {ITEM_CATALOG[cid]?.thaiName || cid} ×
                        </button>
                      ))}
                      {weaponSlots.length === 0 && <span className="text-slate-500">ว่าง</span>}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
                    <div className="font-bold text-sky-200 mb-1.5">
                      ช่องการ์ดเกราะ ({armorSlots.length}/2)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {armorSlots.map((cid, idx) => (
                        <button
                          key={`as-${idx}`}
                          onClick={() => onUnsocketCard('armor', idx)}
                          className="px-2 py-1 rounded bg-sky-500/20 border border-sky-400 text-sky-200 font-bold cursor-pointer"
                        >
                          {ITEM_CATALOG[cid]?.thaiName || cid} ×
                        </button>
                      ))}
                      {armorSlots.length === 0 && <span className="text-slate-500">ว่าง</span>}
                    </div>
                  </div>
                </div>
                {ownedCards.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {ownedCards.map((c) => {
                      const targetSlot = c.cardTarget === 'armor' ? 'armor' : 'weapon';
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => onSocketCard(targetSlot, c.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-amber-600/40 border border-slate-600 text-xs text-white cursor-pointer"
                        >
                          + ใส่ {c.thaiName} ({targetSlot === 'weapon' ? 'อาวุธ' : 'เกราะ'})
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {npc.role === 'jobmaster' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenClassChange();
                }}
                className="p-4 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/60 text-left cursor-pointer"
              >
                <div className="font-bold text-sm text-amber-300 flex items-center gap-2">
                  <Crown className="w-4 h-4" />
                  เปลี่ยนอาชีพคลาส 2 & จุติ Rebirth
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  เปิดหน้าต่างเปลี่ยนคลาส 2 (Lv.30/Job 20) หรือจุติ High Class (Lv.60/Job 30)
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenTower();
                }}
                className="p-4 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/60 text-left cursor-pointer"
              >
                <div className="font-bold text-sm text-purple-300 flex items-center gap-2">
                  <Layers className="w-4 h-4" />
                  ท้าทายหอคอยร้อยชั้น (Endless Tower)
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  เข้าสู่หอคอย 1–100F เพื่อฟาร์มการ์ดบอสและแร่ Oridecon/Elunium
                </p>
              </button>
            </div>
          )}

          {npc.role === 'dungeon' && (
            <div className="flex flex-col gap-2.5">
              <p className="text-xs text-slate-300">เลือกดันเจี้ยนพิเศษที่ต้องการท้าทาย:</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(['instance_poring', 'instance_payon', 'instance_abyss'] as MapId[]).map((dId) => (
                  <button
                    key={dId}
                    onClick={() => {
                      onTeleportMap(dId);
                      onClose();
                    }}
                    className="p-3 rounded-xl bg-slate-900 border border-amber-400/40 hover:border-amber-400 text-left cursor-pointer"
                  >
                    <div className="font-bold text-xs text-amber-300">{MAPS[dId].thaiName}</div>
                    <div className="text-[11px] text-slate-400 mt-1">{MAPS[dId].levelRange}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'settings') {
    const s = saveState.settings;
    return (
      <ModalShell onClose={onClose} title="ตั้งค่าเกมและกราฟิก (Settings)" icon={<SettingsIcon className="w-5 h-5" />}>
        <div className="flex flex-col gap-4">
          <div>
            <div className="text-xs font-bold text-slate-300 mb-2">คุณภาพกราฟิก (Graphics Quality)</div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['low', 'ต่ำ (Low)'],
                  ['medium', 'กลาง (Medium)'],
                  ['high', 'สูง (High)'],
                ] as const
              ).map(([q, label]) => (
                <button
                  key={q}
                  onClick={() => onUpdateSettings({ quality: q })}
                  className={`py-2 px-3 rounded-lg text-xs font-bold border cursor-pointer ${
                    s.quality === q
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-bold text-slate-300 mb-2">ระบบกลางวัน / กลางคืน</div>
            <div className="grid grid-cols-4 gap-2">
              {(
                [
                  ['auto', 'หมุนอัตโนมัติ'],
                  ['day', 'กลางวัน'],
                  ['sunset', 'ยามเย็น'],
                  ['night', 'กลางคืน'],
                ] as const
              ).map(([t, label]) => (
                <button
                  key={t}
                  onClick={() => onUpdateSettings({ timeMode: t })}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                    s.timeMode === t
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-slate-300 mb-1">
              <span>จำนวนนักผจญภัย AI (Bot Adventurers)</span>
              <span className="font-mono-num text-amber-300">{s.botCount} ตัว</span>
            </div>
            <input
              type="range"
              min={0}
              max={15}
              value={s.botCount}
              onChange={(e) => onUpdateSettings({ botCount: Number(e.target.value) })}
              className="w-full accent-amber-400"
            />
          </div>

          {/* Auto-Heal HP & SP Configuration */}
          <div className="bg-slate-900/80 border border-slate-700/80 rounded-xl p-3.5 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
              <Heart className="w-4 h-4 text-rose-400" />
              ระบบปั๊มยาฟื้นฟู HP / SP อัตโนมัติ (Auto-Potion)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-slate-950/60 border border-slate-800 rounded-lg p-2.5 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rose-300">
                    Auto-Heal HP ({s.autoHealHpPct ?? 65}%)
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ autoHealHp: !s.autoHealHp })}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                      s.autoHealHp ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {s.autoHealHp ? 'เปิด' : 'ปิด'}
                  </button>
                </div>
                <input
                  type="range"
                  min={20}
                  max={90}
                  step={5}
                  value={s.autoHealHpPct ?? 65}
                  onChange={(e) => onUpdateSettings({ autoHealHpPct: Number(e.target.value) })}
                  className="w-full accent-rose-400"
                />
              </div>

              <div className="bg-slate-950/60 border border-slate-800 rounded-lg p-2.5 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-sky-300">
                    Auto-Heal SP ({s.autoHealSpPct ?? 35}%)
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ autoHealSp: !s.autoHealSp })}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                      s.autoHealSp ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {s.autoHealSp ? 'เปิด' : 'ปิด'}
                  </button>
                </div>
                <input
                  type="range"
                  min={15}
                  max={80}
                  step={5}
                  value={s.autoHealSpPct ?? 35}
                  onChange={(e) => onUpdateSettings({ autoHealSpPct: Number(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </div>
            </div>
          </div>

          {/* Auto-Battle Mode & Auto-Sell Junk */}
          <div className="bg-slate-900/80 border border-slate-700/80 rounded-xl p-3.5 flex flex-col gap-3">
            <div className="text-xs font-bold text-emerald-300">
              ตั้งค่าระบบบอทฟาร์ม & ขายขยะอัตโนมัติ (Auto-Battle & Loot)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="bg-slate-950/60 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-white">โหมดเดินฟาร์มบอท</div>
                  <div className="text-[10px] text-slate-400">วิ่งหาเป้าหมายทั่วแมพ vs ยืนตีรอบจุดเดิม</div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ autoBattleMode: 'roam' })}
                    className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                      (s.autoBattleMode ?? 'roam') === 'roam'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    ทั่วแมพ
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ autoBattleMode: 'stay' })}
                    className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                      s.autoBattleMode === 'stay'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    อยู่กับที่
                  </button>
                </div>
              </div>
              <div className="bg-slate-950/60 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-white">ขายขยะอัตโนมัติ (Auto-Sell Junk)</div>
                  <div className="text-[10px] text-slate-400">เปลี่ยน Jellopy / Wolf Claw เป็น Zeny ทันที</div>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ autoSellJunk: !s.autoSellJunk })}
                  className={`px-3 py-1 rounded text-[11px] font-bold cursor-pointer shrink-0 ${
                    s.autoSellJunk ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {s.autoSellJunk ? 'เปิดอยู่' : 'ปิดอยู่'}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              onClick={() => onUpdateSettings({ bgmEnabled: !s.bgmEnabled })}
              className={`py-2.5 px-3 rounded-lg text-xs font-bold border cursor-pointer ${
                s.bgmEnabled
                  ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              เพลงประกอบ (BGM): {s.bgmEnabled ? 'เปิด' : 'ปิด'}
            </button>
            <button
              onClick={() => onUpdateSettings({ sfxEnabled: !s.sfxEnabled })}
              className={`py-2.5 px-3 rounded-lg text-xs font-bold border cursor-pointer ${
                s.sfxEnabled
                  ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              เสียงเอฟเฟกต์ (SFX): {s.sfxEnabled ? 'เปิด' : 'ปิด'}
            </button>
            <button
              onClick={() => onUpdateSettings({ showMobileControls: !s.showMobileControls })}
              className={`py-2.5 px-3 rounded-lg text-xs font-bold border cursor-pointer ${
                s.showMobileControls
                  ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              จอยสติ๊กมือถือ: {s.showMobileControls ? 'แสดง' : 'อัตโนมัติ'}
            </button>
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              บันทึกความคืบหน้าลง LocalStorage อัตโนมัติทุก 4 วินาที
            </span>
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="px-3 py-1.5 rounded-lg bg-rose-900/60 hover:bg-rose-700 text-rose-200 text-xs font-bold cursor-pointer"
              >
                สร้างตัวละครใหม่ / ลบเซฟ
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setConfirmReset(false);
                    onResetSave();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                >
                  ยืนยันลบเซฟ
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs cursor-pointer"
                >
                  ยกเลิก
                </button>
              </div>
            )}
          </div>
        </div>
      </ModalShell>
    );
  }

  // Guide Modal
  return (
    <ModalShell onClose={onClose} title="คู่มือการเล่น (Chronicles of Midgard Guide)" icon={<BookOpen className="w-5 h-5" />} maxWidth="max-w-3xl">
      <div className="flex flex-col gap-4 text-xs text-slate-200 leading-relaxed">
        <div className="bg-slate-900/80 border border-slate-700 rounded-xl p-4">
          <h3 className="font-bold text-amber-300 text-sm mb-2">1. การควบคุมตัวละคร · นำทาง & ระบบอัตโนมัติ</h3>
          <ul className="space-y-1 text-slate-300">
            <li>• เดิน: <span className="text-white font-bold">W A S D / ลูกศร</span>, คลิกพื้น, คลิกบน <span className="text-sky-300 font-bold">มินิแมพมุมขวาบน</span>, หรือคลิกชื่อภารกิจเพื่อเปิดลูกศรนำทาง 3D</li>
            <li>• พุ่งหลบ (Dodge): กด <span className="text-sky-300 font-bold">Shift</span> เพื่อพุ่งตัวหลบวงแดงของบอส</li>
            <li>• Auto-Battle & Auto-Heal: เปิด <span className="text-emerald-300 font-bold">AUTO (9)</span> (สลับได้ทั้งโหมดทั่วแมพ/อยู่กับที่), <span className="text-rose-300 font-bold">AutoHP / AutoSP</span> และ <span className="text-amber-300 font-bold">AutoSell</span></li>
            <li>• ปุ่มลัด: <span className="text-amber-300 font-bold">1–3, Q, E</span> สกิลอาชีพ, <span className="text-amber-300 font-bold">G</span> ขี่/ลงสัตว์ขี่ (+40% ความเร็ว), <span className="text-amber-300 font-bold">4–8</span> ยา, <span className="text-amber-300 font-bold">M/I/C/K/V</span></li>
          </ul>
        </div>

        <div className="bg-slate-900/80 border border-slate-700 rounded-xl p-4">
          <h3 className="font-bold text-amber-300 text-sm mb-2">2. เปลี่ยนอาชีพคลาส 2 · จุติ Rebirth & ระบบชนะธาตุ +150%</h3>
          <ul className="space-y-1.5 text-slate-300">
            <li>• <span className="text-sky-300 font-bold">คลาส 2 (Base Lv.30 / Job Lv.20):</span> Knight, Hunter, Wizard, High Priest ปลดล็อกสกิล <span className="text-white font-bold">[Q]</span></li>
            <li>• <span className="text-amber-300 font-bold">จุติ Rebirth (Base Lv.60 / Job Lv.30):</span> Lord Knight, Sniper, High Wizard, Champion ได้ออร่าทอง + แต้มเริ่มต้นมหาศาล + ท่าไม้ตาย <span className="text-white font-bold">[E]</span></li>
            <li>• <span className="text-orange-300 font-bold">ชนะทางธาตุ (+150% ดาเมจ 2.5 เท่า!):</span> ไฟ &gt; ดิน &gt; ลม &gt; น้ำ &gt; ไฟ และ แสง ↔ มืด (นักธนูสลับลูกธนูธาตุได้ที่แถบด้านล่าง!)</li>
          </ul>
        </div>

        <div className="bg-slate-900/80 border border-slate-700 rounded-xl p-4">
          <h3 className="font-bold text-amber-300 text-sm mb-2">3. ตีบวก +15 · สุ่มออฟชั่น · การ์ด 4 ช่อง · หอคอย 100F & กาชา</h3>
          <ul className="space-y-1 text-slate-300">
            <li>• ช่างตีเหล็ก Master Whitesmith ตีบวกได้สูงสุด <span className="text-rose-300 font-bold">+15 ออร่าแดง</span>, สุ่มออฟชั่นด้วยแร่ <span className="text-sky-300 font-bold">Oridecon / Elunium</span> และเสียบการ์ดได้ <span className="text-amber-300 font-bold">2 ช่องอาวุธ + 2 ช่องเกราะ</span></li>
            <li>• <span className="text-purple-300 font-bold">หอคอยร้อยชั้น Endless Tower:</span> ไต่ระดับ 1–100F พร้อมบอส MVP ทุก 5 ชั้น และอัตราดรอปการ์ด/แร่ +55%</li>
            <li>• ทำ <span className="text-pink-300 font-bold">ภารกิจรายวัน</span> รับตั๋วสุ่ม <span className="text-pink-300 font-bold">ตู้กาชาปีก & หมวกแฟชั่น</span> สะสมใน <span className="text-emerald-300 font-bold">สมุดสะสม (Handbook)</span> เพื่อรับโบนัสสเตตัสถาวร</li>
          </ul>
        </div>
      </div>
    </ModalShell>
  );
};
