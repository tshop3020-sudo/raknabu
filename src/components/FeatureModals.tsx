import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarCheck,
  Check,
  Compass,
  Crown,
  Gift,
  Heart,
  Layers,
  MapPin,
  Navigation,
  Sparkles,
  Ticket,
  Zap,
} from 'lucide-react';
import {
  computeHandbookBonuses,
  DAILY_QUESTS,
  ELEMENT_INFO,
  GACHA_POOL,
  getJobDisplayTitle,
  ITEM_CATALOG,
  JOB_INFO,
  LEVELING_GUIDES,
  MONSTERS,
  MOUNTS,
  PETS,
  SKILLS_BY_JOB,
} from '../game/data';
import { GameItem, MapId, MountId, PetId, SaveState } from '../game/types';
import { ActiveModal, ModalShell } from './ModalShell';

interface FeatureModalsProps {
  modal: ActiveModal;
  onClose: () => void;
  saveState: SaveState;
  onTeleportMap: (mapId: MapId) => void;
  onStartAutoPath: (mapId: MapId, x?: number, z?: number, label?: string) => void;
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

export const FeatureModals: React.FC<FeatureModalsProps> = ({
  modal,
  onClose,
  saveState,
  onTeleportMap,
  onStartAutoPath,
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
  const [hbTab, setHbTab] = useState<'monsters' | 'gear' | 'cards'>('monsters');

  if (modal === 'class_change') {
    const job = saveState.customization.job;
    const info = JOB_INFO[job];
    const tier = saveState.jobTier ?? 1;
    const rebirth = saveState.rebirthCount ?? 0;
    const canTier2 = tier === 1 && saveState.baseLv >= 30 && saveState.jobLv >= 20;
    const canRebirth = tier >= 2 && saveState.baseLv >= 60 && saveState.jobLv >= 30;
    const tier2Skill = SKILLS_BY_JOB[job].find((s) => s.requiredTier === 2);
    const tier3Skill = SKILLS_BY_JOB[job].find((s) => s.requiredTier === 3);

    return (
      <ModalShell
        onClose={onClose}
        title="เปลี่ยนอาชีพคลาส 2 & จุติ High Class Rebirth"
        icon={<Crown className="w-5 h-5" />}
        maxWidth="max-w-3xl"
      >
        <div className="flex flex-col gap-4">
          <div className="bg-slate-900/90 border border-amber-400/40 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-slate-400">สายอาชีพปัจจุบัน</div>
              <div className="text-lg font-extrabold text-amber-300">
                {getJobDisplayTitle(job, tier)}
              </div>
              <div className="text-xs text-slate-300 font-mono-num mt-0.5">
                Base Lv.{saveState.baseLv} · Job Lv.{saveState.jobLv} · จุติแล้ว {rebirth} ครั้ง
              </div>
            </div>
            <div className="px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-700 text-xs text-slate-300">
              Tier ปัจจุบัน: <span className="font-bold text-amber-300">Class {tier}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Class 2 Card */}
            <div
              className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                tier >= 2
                  ? 'bg-emerald-500/10 border-emerald-400/50'
                  : 'bg-slate-900/85 border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-sky-300">
                    คลาส 2: {info.tier2ThaiName}
                  </span>
                  {tier >= 2 && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                      ปลดล็อกแล้ว
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300 mt-2">
                  เงื่อนไข: Base Lv.30 และ Job Lv.20 ขึ้นไป
                </p>
                <ul className="text-xs text-slate-300 mt-2 space-y-1">
                  <li>• เปลี่ยนชุดเกราะคลาส 2 สุดเท่พร้อมโบนัสสเตตัส +15%</li>
                  <li>• รับแต้มสเตตัสทันที +20 Stat Points</li>
                  {tier2Skill && (
                    <li className="text-amber-300">
                      • ปลดล็อกสกิล [Q]: {tier2Skill.thaiName}
                    </li>
                  )}
                </ul>
              </div>
              <button
                type="button"
                disabled={!canTier2}
                onClick={onClassChange}
                className={`py-2.5 px-4 rounded-xl text-xs font-bold cursor-pointer ${
                  tier >= 2
                    ? 'bg-emerald-700/40 text-emerald-200 cursor-default'
                    : canTier2
                      ? 'ro-btn-gold'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                {tier >= 2
                  ? 'เปลี่ยนเป็นคลาส 2 เรียบร้อย'
                  : canTier2
                    ? `เปลี่ยนเป็น ${info.tier2Name} ทันที!`
                    : `ต้องการ Base Lv.30 (${saveState.baseLv}/30) · Job Lv.20 (${saveState.jobLv}/20)`}
              </button>
            </div>

            {/* High Class Rebirth Card */}
            <div
              className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                tier === 3
                  ? 'bg-amber-500/15 border-amber-400/70'
                  : 'bg-slate-900/85 border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-amber-300">
                    จุติ Rebirth: {info.tier3ThaiName}
                  </span>
                  {rebirth > 0 && (
                    <span className="px-2 py-0.5 rounded bg-amber-400/25 text-amber-200 text-[10px] font-bold">
                      Rebirth x{rebirth}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300 mt-2">
                  เงื่อนไข: คลาส 2+, Base Lv.60 และ Job Lv.30 (ตัน)
                </p>
                <ul className="text-xs text-slate-300 mt-2 space-y-1">
                  <li>• รีเซ็ต Base/Job กลับ Lv.1 เพื่อเติบโตใหม่ที่แกร่งกว่าเดิม</li>
                  <li>• ได้แต้มเริ่มต้นมหาศาล (+{35 * (rebirth + 1)} Points) & ออร่าทองรอบตัว</li>
                  <li>• อาวุธ, การ์ด, ปีก, สัตว์เลี้ยง, หอคอย และสมุดสะสมอยู่ครบ 100%</li>
                  {tier3Skill && (
                    <li className="text-amber-300">
                      • ปลดล็อกท่าไม้ตาย [E]: {tier3Skill.thaiName}
                    </li>
                  )}
                </ul>
              </div>
              <button
                type="button"
                disabled={!canRebirth}
                onClick={onRebirth}
                className={`py-2.5 px-4 rounded-xl text-xs font-bold cursor-pointer ${
                  canRebirth
                    ? 'ro-btn-gold'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                {canRebirth
                  ? `จุติเป็น ${info.tier3Name} ทันที!`
                  : `ต้องการ Base Lv.60 (${saveState.baseLv}/60) · Job Lv.30 (${saveState.jobLv}/30)`}
              </button>
            </div>
          </div>
        </div>
      </ModalShell>
    );
  }

  if (modal === 'tower') {
    const floor = saveState.towerFloor || 1;
    const best = saveState.bestTowerFloor || 1;
    const isInTower = saveState.mapId === 'endless_tower';
    return (
      <ModalShell
        onClose={onClose}
        title="หอคอยร้อยชั้น (Endless Tower 1–100F)"
        icon={<Layers className="w-5 h-5" />}
        maxWidth="max-w-2xl"
      >
        <div className="flex flex-col gap-4">
          <div className="bg-gradient-to-r from-indigo-950/90 via-slate-900 to-purple-950/80 border border-purple-400/40 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-purple-300 font-bold">ความคืบหน้าหอคอย</div>
              <div className="text-2xl font-extrabold text-white font-mono-num mt-0.5">
                ชั้นปัจจุบัน: Floor {floor} / 100
              </div>
              <div className="text-xs text-amber-300 font-mono-num mt-1">
                สถิติสูงสุดของคุณ: Floor {best}
              </div>
            </div>
            <div className="text-right text-xs text-slate-300">
              <div className="text-amber-300 font-bold">โบนัสหอคอย:</div>
              <div>อัตราดรอปการ์ด & แร่ +55%</div>
              <div>บอส MVP ประจำชั้นทุกๆ 5 ชั้น (5F, 10F, ...)</div>
            </div>
          </div>

          <div className="bg-slate-900/85 border border-slate-700 rounded-xl p-4 text-xs text-slate-300 space-y-1.5">
            <div className="font-bold text-amber-300 text-sm">กติกาการไต่หอคอยร้อยชั้น</div>
            <p>• ศัตรูจะแข็งแกร่งขึ้นและให้ EXP/Zeny มากขึ้นในทุกๆ ชั้น</p>
            <p>• ทุกชั้นที่ลงท้ายด้วย 5 หรือ 0 (เช่น ชั้น 5, 10, 15...) จะมีบอส MVP ปรากฏตัว</p>
            <p>• เมื่อกำจัดมอนสเตอร์ในชั้นครบทั้งหมด สามารถกดปุ่ม "ขึ้นชั้นถัดไป" บนหน้าจอได้เลย</p>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            {isInTower ? (
              <button
                type="button"
                onClick={() => {
                  onNextTowerFloor();
                  onClose();
                }}
                className="ro-btn-gold px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                รีสตาร์ท / ข้ามไปชั้น {Math.min(100, floor + 1)} (เมื่อเคลียร์แล้ว)
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onTeleportMap('endless_tower');
                  onClose();
                }}
                className="ro-btn-gold px-6 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                วาร์ปเข้าหอคอยชั้นที่ {floor} ทันที
              </button>
            )}
          </div>
        </div>
      </ModalShell>
    );
  }

  if (modal === 'pets_mounts') {
    const unlockedPets = saveState.unlockedPets || [];
    const unlockedMounts = saveState.unlockedMounts || [];
    return (
      <ModalShell
        onClose={onClose}
        title="สัตว์เลี้ยงคู่ใจ & สัตว์ขี่ (Pets & Mounts)"
        icon={<Heart className="w-5 h-5" />}
        maxWidth="max-w-3xl"
      >
        <div className="flex flex-col gap-5">
          {/* Pets */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-amber-300">
                สัตว์เลี้ยง (เดินตามช่วยเก็บไอเทมอัตโนมัติ & เพิ่มสเตตัส)
              </h3>
              <span className="font-mono-num text-xs text-amber-200">
                Zeny: {saveState.zeny.toLocaleString()} z
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PETS.filter((p) => p.id !== 'none').map((pet) => {
                const owned = unlockedPets.includes(pet.id);
                const equipped = saveState.equippedPetId === pet.id;
                return (
                  <div
                    key={pet.id}
                    className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${
                      equipped
                        ? 'bg-emerald-500/15 border-emerald-400'
                        : 'bg-slate-900/85 border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-white">{pet.thaiName}</span>
                        <span className="text-[11px] font-bold text-emerald-300">{pet.bonusText}</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{pet.description}</p>
                    </div>
                    {owned ? (
                      <button
                        type="button"
                        onClick={() => onEquipPet(equipped ? 'none' : pet.id)}
                        className={`py-2 px-3 rounded-lg text-xs font-bold cursor-pointer ${
                          equipped
                            ? 'bg-rose-600 hover:bg-rose-500 text-white'
                            : 'bg-sky-600 hover:bg-sky-500 text-white'
                        }`}
                      >
                        {equipped ? 'เก็บสัตว์เลี้ยง' : 'เรียกออกมาเดินตาม'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={saveState.zeny < pet.price}
                        onClick={() => onBuyPet(pet.id)}
                        className={`py-2 px-3 rounded-lg text-xs font-bold font-mono-num cursor-pointer ${
                          saveState.zeny >= pet.price
                            ? 'ro-btn-gold'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        รับเลี้ยง ({pet.price.toLocaleString()} z)
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mounts */}
          <div className="flex flex-col gap-2.5 pt-3 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-sky-300">
                สัตว์ขี่ (วิ่งเร็วขึ้น +40% นอกการต่อสู้ · กดปุ่ม [G] เพื่อขึ้น/ลง)
              </h3>
              {saveState.equippedMountId !== 'none' && (
                <button
                  type="button"
                  onClick={onToggleMount}
                  className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  {saveState.isMounted ? 'ลงจากสัตว์ขี่ (G)' : 'ขี่สัตว์ขี่ทันที (G)'}
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {MOUNTS.filter((m) => m.id !== 'none').map((mt) => {
                const owned = unlockedMounts.includes(mt.id);
                const equipped = saveState.equippedMountId === mt.id;
                return (
                  <div
                    key={mt.id}
                    className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${
                      equipped
                        ? 'bg-sky-500/15 border-sky-400'
                        : 'bg-slate-900/85 border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-sm text-white">{mt.thaiName}</div>
                      <p className="text-xs text-slate-400 mt-1">{mt.description}</p>
                    </div>
                    {owned ? (
                      <button
                        type="button"
                        onClick={() => onEquipMount(mt.id)}
                        className={`py-2 px-3 rounded-lg text-xs font-bold cursor-pointer ${
                          equipped
                            ? 'bg-emerald-600/80 text-white'
                            : 'bg-sky-600 hover:bg-sky-500 text-white'
                        }`}
                      >
                        {equipped ? 'กำลังเลือกใช้งาน (กด G ขี่/ลง)' : 'เลือกใช้สัตว์ขี่นี้'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={saveState.zeny < mt.price}
                        onClick={() => onBuyMount(mt.id)}
                        className={`py-2 px-3 rounded-lg text-xs font-bold font-mono-num cursor-pointer ${
                          saveState.zeny >= mt.price
                            ? 'ro-btn-gold'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        ซื้อสัตว์ขี่ ({mt.price.toLocaleString()} z)
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </ModalShell>
    );
  }

  if (modal === 'daily_gacha') {
    const dqState = saveState.dailyQuests;
    return (
      <ModalShell
        onClose={onClose}
        title="ภารกิจรายวัน & ตู้สุ่มแฟชั่น (Daily & Costume Gacha)"
        icon={<Gift className="w-5 h-5" />}
        maxWidth="max-w-4xl"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Daily Quests */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
              <CalendarCheck className="w-4 h-4" />
              ภารกิจรายวัน (รีเซ็ตทุกวัน)
            </div>
            {DAILY_QUESTS.map((dq) => {
              const prog = dqState?.progress?.[dq.id] ?? 0;
              const claimed = Boolean(dqState?.claimed?.[dq.id]);
              const done = prog >= dq.requiredCount;
              return (
                <div
                  key={dq.id}
                  className="p-3 rounded-xl bg-slate-900/85 border border-slate-700 flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-xs text-white">{dq.title}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{dq.description}</div>
                    </div>
                    <span className="font-mono-num text-xs text-amber-300 shrink-0">
                      {Math.min(prog, dq.requiredCount)}/{dq.requiredCount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-800">
                    <span className="text-[11px] text-emerald-300 font-mono-num">
                      รางวัล: {dq.rewardTickets} ตั๋วกาชา · {dq.rewardZeny.toLocaleString()}z · {dq.rewardExp} EXP
                    </span>
                    <button
                      type="button"
                      disabled={!done || claimed}
                      onClick={() => onClaimDailyQuest(dq.id)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                        claimed
                          ? 'bg-slate-800 text-slate-400'
                          : done
                            ? 'ro-btn-gold'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {claimed ? 'รับแล้ว' : done ? 'รับรางวัล' : 'ยังไม่ครบ'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Costume Gacha */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-pink-300">
                <Sparkles className="w-4 h-4" />
                ตู้สุ่มปีก & หมวกแฟชั่นหายาก
              </div>
              <div className="flex items-center gap-2 font-mono-num text-xs">
                <span className="px-2.5 py-1 rounded-lg bg-pink-500/20 border border-pink-400/50 text-pink-200 font-bold flex items-center gap-1">
                  <Ticket className="w-3.5 h-3.5" />
                  {saveState.gachaTickets ?? 0} ใบ
                </span>
                <span className="text-amber-300 font-bold">{saveState.zeny.toLocaleString()}z</span>
              </div>
            </div>

            {lastGachaReward && (
              <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-500/25 via-pink-500/20 to-purple-500/25 border border-amber-400 text-center">
                <div className="text-[11px] font-bold text-amber-200">ยินดีด้วย! คุณสุ่มได้รับ</div>
                <div className="text-base font-extrabold text-white mt-0.5">
                  {lastGachaReward.item.thaiName}
                </div>
                <div className="text-xs text-emerald-300 mt-0.5">
                  {lastGachaReward.item.description}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={(saveState.gachaTickets ?? 0) <= 0}
                onClick={() => onPullGacha(true)}
                className={`py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  (saveState.gachaTickets ?? 0) > 0
                    ? 'ro-btn-gold'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Ticket className="w-4 h-4" />
                สุ่มด้วยตั๋ว (1 ใบ)
              </button>
              <button
                type="button"
                disabled={saveState.zeny < 1500}
                onClick={() => onPullGacha(false)}
                className={`py-3 px-4 rounded-xl text-xs font-bold font-mono-num cursor-pointer ${
                  saveState.zeny >= 1500
                    ? 'bg-pink-600 hover:bg-pink-500 text-white'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                สุ่มด้วย Zeny (1,500 z)
              </button>
            </div>

            <div className="bg-slate-900/85 border border-slate-700 rounded-xl p-3 flex flex-col gap-1.5">
              <div className="text-xs font-bold text-amber-300 mb-1">รายการของรางวัลในตู้สุ่ม</div>
              {GACHA_POOL.map((g) => (
                <div key={g.itemId} className="flex items-center justify-between text-xs py-1 border-b border-slate-800 last:border-none">
                  <span className="text-slate-200">{g.label}</span>
                  <span className="font-mono-num text-slate-400">{g.weight}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </ModalShell>
    );
  }

  if (modal === 'leveling_guide') {
    return (
      <ModalShell
        onClose={onClose}
        title="คู่มือแนะนำจุดเก็บเลเวล & จุดฟาร์ม (Leveling Guide)"
        icon={<Compass className="w-5 h-5" />}
        maxWidth="max-w-3xl"
      >
        <div className="flex flex-col gap-3">
          <div className="text-xs text-slate-300">
            เลเวลปัจจุบันของคุณ: <span className="font-bold text-amber-300">Base Lv.{saveState.baseLv}</span> — เลือกแผนที่ที่เหมาะสมแล้วกดนำทางอัตโนมัติหรือวาร์ปได้ทันที
          </div>
          {LEVELING_GUIDES.map((g) => {
            const isRec = saveState.baseLv >= g.minLv && saveState.baseLv <= g.maxLv;
            return (
              <div
                key={g.mapId}
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isRec
                    ? 'bg-amber-500/15 border-amber-400'
                    : 'bg-slate-900/85 border-slate-700'
                }`}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-white">{g.title}</span>
                    {isRec && (
                      <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-extrabold">
                        แนะนำสำหรับคุณ!
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-sky-300 mt-1">มอนสเตอร์: {g.monsters}</div>
                  <div className="text-xs text-rose-300 mt-0.5">บอส MVP: {g.mvpName}</div>
                  <div className="text-xs text-slate-400 mt-1">{g.tip}</div>
                </div>
                <div className="flex sm:flex-col gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onStartAutoPath(g.mapId, 0, 0, g.title);
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    นำทางเดินไป
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onTeleportMap(g.mapId);
                      onClose();
                    }}
                    className="ro-btn-gold px-3.5 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    วาร์ปทันที
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  // Adventure Handbook
  const hb = saveState.handbook;
  const hbBonuses = computeHandbookBonuses(hb);
  const allGear = Object.values(ITEM_CATALOG).filter(
    (it) => it.category === 'weapon' || it.category === 'headgear' || it.category === 'wing'
  );
  const allCards = Object.values(ITEM_CATALOG).filter((it) => it.category === 'card');

  return (
    <ModalShell
      onClose={onClose}
      title="สมุดสะสมผจญภัย (Adventure Handbook)"
      icon={<BookOpen className="w-5 h-5" />}
      maxWidth="max-w-4xl"
    >
      <div className="flex flex-col gap-4">
        <div className="bg-slate-900/90 border border-amber-400/40 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <div className="font-bold text-amber-300 flex items-center gap-1.5">
              <Award className="w-4 h-4" />
              โบนัสสเตตัสถาวรจากสมุดสะสม
            </div>
            <div className="text-slate-300 mt-1 font-mono-num">
              +{hbBonuses.atk} ATK · +{hbBonuses.matk} MATK · +{hbBonuses.hp} HP · +{hbBonuses.crit}% CRIT · +{hbBonuses.def} DEF
            </div>
          </div>
          <div className="flex gap-1.5">
            {(
              [
                ['monsters', 'มอนสเตอร์ & บอส'],
                ['gear', 'อาวุธ/หมวก/ปีก'],
                ['cards', 'การ์ดสะสม'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setHbTab(k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  hbTab === k ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {hbTab === 'monsters' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {Object.values(MONSTERS).map((m) => {
              const kills = hb?.monstersKilled?.[m.id] ?? 0;
              const elInfo = ELEMENT_INFO[m.element];
              return (
                <div
                  key={m.id}
                  className={`p-3 rounded-xl border ${
                    kills > 0
                      ? 'bg-slate-900/90 border-emerald-400/50'
                      : 'bg-slate-950/70 border-slate-800 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs text-white">{m.name}</span>
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-bold"
                      style={{ color: elInfo.color, backgroundColor: elInfo.bg }}
                    >
                      {elInfo.thaiName}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono-num mt-1">
                    Lv.{m.lv} · EXP {m.exp} · HP {m.maxHp.toLocaleString()}
                  </div>
                  <div className="text-xs font-mono-num mt-1.5 text-emerald-300 font-bold">
                    {kills > 0 ? `ล่าแล้ว ${kills} ตัว` : 'ยังไม่เคยกำจัด'}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {hbTab === 'gear' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {allGear.map((it) => {
              const unlocked = (hb?.itemsCollected || []).includes(it.id);
              return (
                <div
                  key={it.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                    unlocked
                      ? 'bg-slate-900/90 border-amber-400/50'
                      : 'bg-slate-950/70 border-slate-800 opacity-65'
                  }`}
                >
                  <div>
                    <div className="font-bold text-xs text-white">{it.thaiName}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{it.description}</div>
                  </div>
                  {unlocked ? (
                    <span className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold flex items-center gap-1 shrink-0">
                      <Check className="w-3 h-3" />
                      สะสมแล้ว
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-500 shrink-0">ยังไม่พบ</span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {hbTab === 'cards' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {allCards.map((it) => {
              const unlocked = (hb?.cardsCollected || []).includes(it.id);
              return (
                <div
                  key={it.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                    unlocked
                      ? 'bg-amber-500/10 border-amber-400'
                      : 'bg-slate-950/70 border-slate-800 opacity-65'
                  }`}
                >
                  <div>
                    <div className="font-bold text-xs text-amber-200">{it.thaiName}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{it.description}</div>
                  </div>
                  {unlocked ? (
                    <span className="px-2 py-1 rounded bg-amber-400/25 text-amber-200 text-[10px] font-bold flex items-center gap-1 shrink-0">
                      <Zap className="w-3 h-3" />
                      มีในสมุด
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-500 shrink-0">ยังไม่พบ</span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </ModalShell>
  );
};
