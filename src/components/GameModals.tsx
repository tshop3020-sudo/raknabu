import React, { useState } from 'react';
import {
  X,
  MapPin,
  Sword,
  Crown,
  Package,
  Hammer,
  Users,
  Settings as SettingsIcon,
  BookOpen,
  Sparkles,
  Plus,
  Check,
  Skull,
} from 'lucide-react';
import {
  computeDerivedStats,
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
} from '../game/data';
import {
  CoreStats,
  GameItem,
  GameSettings,
  HairStyle,
  HeadgearId,
  ItemCategory,
  MapId,
  PartyMemberState,
  SaveState,
} from '../game/types';

export type ActiveModal =
  | null
  | 'worldmap'
  | 'inventory'
  | 'status'
  | 'fashion'
  | 'party'
  | 'dungeon'
  | 'settings'
  | 'guide'
  | 'npc';

interface GameModalsProps {
  modal: ActiveModal;
  onClose: () => void;
  saveState: SaveState;
  activeNpcId: string | null;
  partyMembers: PartyMemberState[];
  aiPartyEnabled: boolean;
  roomCode: string | null;
  onTeleportMap: (mapId: MapId) => void;
  onUseItem: (itemId: string) => void;
  onEquipItem: (item: GameItem) => void;
  onSellItem: (itemId: string) => void;
  onBuyItem: (itemId: string) => void;
  onRefineWeapon: () => void;
  onAddStat: (key: keyof CoreStats) => void;
  onUpdateCustomization: (patch: Partial<SaveState['customization']>, headgear?: HeadgearId) => void;
  onToggleAiParty: (enabled: boolean) => void;
  onJoinRoom: (code: string | null) => void;
  onAcceptQuest: (questId: string) => void;
  onTurnInQuest: (questId: string) => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onResetSave: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  modal,
  onClose,
  saveState,
  activeNpcId,
  partyMembers,
  aiPartyEnabled,
  roomCode,
  onTeleportMap,
  onUseItem,
  onEquipItem,
  onSellItem,
  onBuyItem,
  onRefineWeapon,
  onAddStat,
  onUpdateCustomization,
  onToggleAiParty,
  onJoinRoom,
  onAcceptQuest,
  onTurnInQuest,
  onUpdateSettings,
  onResetSave,
}) => {
  const [invFilter, setInvFilter] = useState<'all' | ItemCategory>('all');
  const [roomInput, setRoomInput] = useState(roomCode || '');
  const [confirmReset, setConfirmReset] = useState(false);

  if (!modal) return null;

  const derived = computeDerivedStats(
    saveState.customization.job,
    saveState.baseLv,
    saveState.stats,
    saveState.inventory,
    saveState.equippedWeaponId,
    saveState.equippedHeadgearId,
    false
  );

  const equippedWeapon = saveState.inventory.find((i) => i.id === saveState.equippedWeaponId);

  const ModalShell: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode; maxWidth?: string }> = ({
    title,
    icon,
    children,
    maxWidth = 'max-w-3xl',
  }) => (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className={`ro-panel w-full ${maxWidth} rounded-2xl overflow-hidden flex flex-col max-h-[88vh]`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-amber-400/25 bg-slate-900/90">
          <div className="flex items-center gap-2.5 text-amber-300 font-bold text-base">
            {icon}
            <span>{title}</span>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );

  if (modal === 'worldmap') {
    const worldMaps: MapId[] = ['prontera', 'prontera_field', 'payon_forest', 'underground_dungeon'];
    return (
      <ModalShell title="แผนที่โลก Rune-Midgarts (World Map)" icon={<MapPin className="w-5 h-5" />}>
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
                  disabled={isHere}
                  onClick={() => {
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
    return (
      <ModalShell title="กระเป๋าและอุปกรณ์ (Inventory)" icon={<Package className="w-5 h-5" />} maxWidth="max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-700/70">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'ทั้งหมด'],
                ['consumable', 'ยาฟื้นฟู'],
                ['weapon', 'อาวุธ'],
                ['headgear', 'หมวกแฟชั่น'],
                ['card', 'การ์ดบอส'],
                ['material', 'ของดรอป'],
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
          <div className="font-mono-num text-sm font-bold text-amber-300">
            Zeny: {saveState.zeny.toLocaleString()} z
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filtered.map((item) => {
            const isEquippedWeapon = saveState.equippedWeaponId === item.id;
            const isEquippedHg =
              item.headgearId && saveState.equippedHeadgearId === item.headgearId;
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
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                  <span className="text-xs font-mono-num text-amber-300/80">
                    ราคาขาย {Math.round(item.price * 0.5)}z
                  </span>
                  <div className="flex gap-1.5">
                    {item.category === 'consumable' && (
                      <button
                        onClick={() => onUseItem(item.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                      >
                        กดใช้
                      </button>
                    )}
                    {(item.category === 'weapon' || item.category === 'headgear') && (
                      <button
                        onClick={() => onEquipItem(item)}
                        disabled={Boolean(isEquippedWeapon || isEquippedHg)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          isEquippedWeapon || isEquippedHg
                            ? 'bg-slate-700 text-amber-300 cursor-default'
                            : 'bg-sky-600 hover:bg-sky-500 text-white'
                        }`}
                      >
                        {isEquippedWeapon || isEquippedHg ? 'สวมใส่อยู่' : 'สวมใส่'}
                      </button>
                    )}
                    {!isEquippedWeapon && !isEquippedHg && (
                      <button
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
    return (
      <ModalShell title="สถานะและสกิล (Status & Skills)" icon={<Sword className="w-5 h-5" />} maxWidth="max-w-4xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Core Stats Allocation */}
          <div className="bg-slate-900/80 border border-slate-700/70 rounded-xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-amber-300">อัปเกรดสเตตัส</span>
              <span className="font-mono-num text-xs font-bold text-emerald-400">
                Points คงเหลือ: {saveState.statPoints}
              </span>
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
                <div className="flex items-center gap-2.5">
                  <span className="font-mono-num font-bold text-base text-amber-300 w-8 text-right">
                    {saveState.stats[st.key]}
                  </span>
                  <button
                    disabled={saveState.statPoints <= 0}
                    onClick={() => onAddStat(st.key)}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                      saveState.statPoints > 0
                        ? 'ro-btn-gold'
                        : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Derived Combat Stats & Skills */}
          <div className="flex flex-col gap-4">
            <div className="bg-slate-900/80 border border-slate-700/70 rounded-xl p-4">
              <div className="font-bold text-sm text-amber-300 mb-3">
                พลังต่อสู้ ({JOB_INFO[saveState.customization.job].thaiName})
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
                {derived.critFloor > 0 && (
                  <div className="col-span-2 flex justify-between bg-amber-500/15 border border-amber-400/40 px-3 py-2 rounded">
                    <span className="text-amber-200">Min Crit Floor</span>
                    <span className="text-amber-300 font-bold">{derived.critFloor.toLocaleString()}+ DMG</span>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-700/70 rounded-xl p-4 flex flex-col gap-2">
              <div className="font-bold text-sm text-amber-300">สกิลอาชีพ (ปุ่มลัด 1–3)</div>
              {skills.map((sk) => (
                <div key={sk.id} className="bg-slate-950/60 rounded-lg p-2.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span style={{ color: sk.color }}>[{sk.hotkey}] {sk.thaiName}</span>
                    <span className="font-mono-num text-sky-300">SP {sk.spCost}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">{sk.description}</p>
                </div>
              ))}
            </div>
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
      <ModalShell title="แต่งตัวแฟชั่น (Fashion Wardrobe)" icon={<Sparkles className="w-5 h-5" />}>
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
        </div>
      </ModalShell>
    );
  }

  if (modal === 'party') {
    return (
      <ModalShell title="ระบบปาร์ตี้ 3 คน (3-Player Party & P2P Room)" icon={<Users className="w-5 h-5" />}>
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
      <ModalShell title="โหมดลงดันเจี้ยนพิเศษ (Dungeon Instance)" icon={<Skull className="w-5 h-5" />}>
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
      ITEM_CATALOG.yggdrasil_berry,
      ITEM_CATALOG.bastard_sword,
      ITEM_CATALOG.arc_wand,
      ITEM_CATALOG.holy_rod,
      ITEM_CATALOG.poring_hat_item,
      ITEM_CATALOG.crown_item,
    ];
    const refineCost = 400 + (equippedWeapon?.refine ?? 0) * 350;

    return (
      <ModalShell title={`${npc.name} — ${npc.title}`} icon={<Crown className="w-5 h-5" />} maxWidth="max-w-3xl">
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
                <span>ร้านค้าไอเทมและอาวุธ</span>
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
            <div className="bg-slate-900/80 border border-slate-700 rounded-xl p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2 font-bold text-sm text-amber-300">
                <Hammer className="w-4 h-4" />
                ตีบวกอาวุธที่สวมใส่ (+0 ถึง +10)
              </div>
              {equippedWeapon ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-white text-sm">
                      +{equippedWeapon.refine ?? 0} {equippedWeapon.thaiName}
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      ตีบวกสำเร็จจะเพิ่ม ATK/MATK +18 ต่อระดับ และเมื่อ +4 ขึ้นไปอาวุธจะมีออร่าเปล่งแสง!
                    </div>
                  </div>
                  <button
                    disabled={(equippedWeapon.refine ?? 0) >= 10 || saveState.zeny < refineCost}
                    onClick={onRefineWeapon}
                    className={`px-4 py-2.5 rounded-lg text-xs font-bold font-mono-num cursor-pointer ${
                      (equippedWeapon.refine ?? 0) < 10 && saveState.zeny >= refineCost
                        ? 'ro-btn-gold'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {(equippedWeapon.refine ?? 0) >= 10
                      ? 'ตีบวกเต็ม +10 แล้ว'
                      : `ตีบวก (${refineCost} z)`}
                  </button>
                </div>
              ) : (
                <div className="text-xs text-slate-400">กรุณาสวมใส่อาวุธก่อนตีบวก</div>
              )}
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
      <ModalShell title="ตั้งค่าเกมและกราฟิก (Settings)" icon={<SettingsIcon className="w-5 h-5" />}>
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
    <ModalShell title="คู่มือการเล่น (Chronicles of Midgard Guide)" icon={<BookOpen className="w-5 h-5" />} maxWidth="max-w-3xl">
      <div className="flex flex-col gap-4 text-xs text-slate-200 leading-relaxed">
        <div className="bg-slate-900/80 border border-slate-700 rounded-xl p-4">
          <h3 className="font-bold text-amber-300 text-sm mb-2">1. การควบคุมตัวละคร (PC & Mobile)</h3>
          <ul className="space-y-1 text-slate-300">
            <li>• เดิน: กด <span className="text-white font-bold">W A S D</span> หรือ <span className="text-white font-bold">ปุ่มลูกศร</span> (รองรับคีย์บอร์ดไทย-อังกฤษ), คลิกพื้นเพื่อเดิน หรือใช้ Virtual Joystick บนมือถือ</li>
            <li>• พุ่งหลบ (Dodge): กด <span className="text-sky-300 font-bold">Shift</span> หรือปุ่มลมมุมขวาล่าง เพื่อพุ่งตัวและได้อมตะชั่วคราว (I-Frame) หลบวงแดงของบอส</li>
            <li>• โจมตี: คลิกซ้ายที่มอนสเตอร์ หรือกด <span className="text-white font-bold">Spacebar</span> / ปุ่มโจมตีมุมขวาล่าง หรือเปิด <span className="text-emerald-300 font-bold">Auto-Battle</span></li>
            <li>• กล้อง: คลิกขวาค้างแล้วลากเพื่อหมุนมุมกล้อง, เลื่อนล้อเมาส์เพื่อซูมเข้า-ออก</li>
            <li>• ปุ่มลัด: <span className="text-amber-300 font-bold">1–9</span> ใช้สกิลและยา, <span className="text-amber-300 font-bold">M</span> แผนที่โลก, <span className="text-amber-300 font-bold">I</span> กระเป๋า, <span className="text-amber-300 font-bold">C</span> สเตตัส, <span className="text-amber-300 font-bold">V</span> แต่งตัว</li>
          </ul>
        </div>

        <div className="bg-slate-900/80 border border-slate-700 rounded-xl p-4">
          <h3 className="font-bold text-amber-300 text-sm mb-2">2. สายอาชีพหลักทั้ง 3 สาย</h3>
          <ul className="space-y-1.5 text-slate-300">
            <li>• <span className="text-rose-300 font-bold">นักดาบ (Swordsman):</span> โจมตีระยะประชิดรวดเร็ว ติดคริติคอลถี่และทำดาเมจคริติคอลขั้นต่ำ <span className="text-amber-300 font-bold">1,500+</span> ด้วย Bash, Magnum Break, Sonic Blow</li>
            <li>• <span className="text-sky-300 font-bold">นักเวท (Mage):</span> ร่ายเวทมนตร์วงกว้างถล่มมอนสเตอร์เป็นกลุ่มใหญ่ด้วย Fire Bolt, Storm Gust และ Meteor Storm</li>
            <li>• <span className="text-amber-200 font-bold">พระซัพพอร์ต (Support Priest):</span> ฮีลฟื้นฟู HP หมู่ให้ตนเองและปาร์ตี้ บัฟ Blessing และโจมตีด้วย Holy Light</li>
          </ul>
        </div>

        <div className="bg-slate-900/80 border border-slate-700 rounded-xl p-4">
          <h3 className="font-bold text-amber-300 text-sm mb-2">3. บอส MVP · สกิลวงแดง · ปาร์ตี้ · ดันเจี้ยน</h3>
          <ul className="space-y-1 text-slate-300">
            <li>• บอส MVP เกิดทุก 5 นาที (มีตัวนับเวลาถอยหลังมุมขวาบน และปุ่มวาร์ปไปล่าบอสทันที) บอสมีเลือดมหาศาลสู้ยาวนาน 5 นาทีขึ้นไป และจะเข้าสู่ Phase 2 Enrage เมื่อ HP ต่ำกว่า 50%</li>
            <li>• บอสจะร่ายสกิลเตือนภัยบนพื้น (วงกลมแดง / เส้นพุ่งชน) ให้รีบวิ่งออกหรือกด <span className="text-sky-300 font-bold">Shift</span> พุ่งหลบก่อนหมดเวลา!</li>
            <li>• เมื่อบอส MVP ตาย จะเกิดสโลว์โมชัน เสาแสงสีทอง ป้าย <span className="text-amber-300 font-bold">MVP!</span> เหนือหัวผู้ทำดาเมจสูงสุด และโปรยการ์ด/ไอเทมเต็มพื้น</li>
            <li>• ระบบปาร์ตี้ 3 คน: สามารถเรียกเพื่อน AI อีก 2 อาชีพมาช่วยสู้ หรือเล่นกับเพื่อนผ่านรหัสห้อง P2P Room Code ได้</li>
          </ul>
        </div>
      </div>
    </ModalShell>
  );
};
