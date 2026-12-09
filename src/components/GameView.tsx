import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Backpack,
  BookOpen,
  Bot,
  Compass,
  Crown,
  Flame,
  Map as MapIcon,
  Settings,
  Shield,
  Shirt,
  Skull,
  Sparkles,
  Sword,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import {
  computeDerivedStats,
  ITEM_CATALOG,
  JOB_INFO,
  MAPS,
  QUESTS,
  SAVE_STORAGE_KEY,
  SKILLS_BY_JOB,
} from '../game/data';
import { GameEngine, HudSnapshot } from '../game/GameEngine';
import {
  ChatMessage,
  CoreStats,
  FloatingDamage,
  GameItem,
  GameSettings,
  HeadgearId,
  MapId,
  SaveState,
} from '../game/types';
import { ActiveModal, GameModals } from './GameModals';
import { MobileJoystick } from './MobileJoystick';

interface GameViewProps {
  initialSave: SaveState;
  onResetToCreator: () => void;
}

export const GameView: React.FC<GameViewProps> = ({ initialSave, onResetToCreator }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const saveRef = useRef<SaveState>(initialSave);

  const [saveState, setSaveState] = useState<SaveState>(initialSave);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [activeNpcId, setActiveNpcId] = useState<string | null>(null);
  const [damages, setDamages] = useState<FloatingDamage[]>([]);
  const [mvpBanner, setMvpBanner] = useState<{ winner: string; boss: string; key: number } | null>(
    null
  );
  const [chatLog, setChatLog] = useState<ChatMessage[]>([
    {
      id: 1,
      sender: 'Midgard',
      text: 'ยินดีต้อนรับสู่ RAGNAROK: CHRONICLES OF MIDGARD! กด WASD/คลิกพื้นเพื่อเดิน หรือกด [Guide] เพื่อดูวิธีเล่น',
      type: 'system',
      timestamp: '00:00',
    },
  ]);
  const [aiPartyEnabled, setAiPartyEnabled] = useState(false);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [chatCollapsed, setChatCollapsed] = useState(false);

  const persistSave = useCallback((state: SaveState) => {
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const pushChat = useCallback((msg: Omit<ChatMessage, 'id' | 'timestamp'>) => {
    const now = new Date();
    const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(
      2,
      '0'
    )}`;
    setChatLog((prev) => [
      ...prev.slice(-26),
      {
        ...msg,
        id: Date.now() + Math.random(),
        timestamp: ts,
      },
    ]);
  }, []);

  // Detect touch support once
  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
  }, []);

  // Sync audio toggles
  useEffect(() => {
    soundEngine.setBgmEnabled(saveState.settings.bgmEnabled);
    soundEngine.sfxEnabled = saveState.settings.sfxEnabled;
  }, [saveState.settings.bgmEnabled, saveState.settings.sfxEnabled]);

  const handleUseItem = useCallback(
    (itemId: string) => {
      const cur = engineRef.current?.getSaveState() || saveRef.current;
      const item = cur.inventory.find((i) => i.id === itemId);
      if (!item || item.quantity <= 0 || item.category !== 'consumable') return;

      const derived = computeDerivedStats(
        cur.customization.job,
        cur.baseLv,
        cur.stats,
        cur.inventory,
        cur.equippedWeaponId,
        cur.equippedHeadgearId,
        false
      );

      const nextHp = item.healHp ? Math.min(derived.maxHp, cur.hp + item.healHp) : cur.hp;
      const nextSp = item.healSp ? Math.min(derived.maxSp, cur.sp + item.healSp) : cur.sp;

      const nextInv = cur.inventory
        .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i))
        .filter((i) => i.quantity > 0);

      const updated: SaveState = {
        ...cur,
        hp: nextHp,
        sp: nextSp,
        inventory: nextInv,
      };
      saveRef.current = updated;
      setSaveState(updated);
      engineRef.current?.updateSaveState(updated);
      soundEngine.playHeal();
    },
    []
  );

  // Mount Three.js GameEngine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new GameEngine(container, saveRef.current, {
      onHudSync: (snapshot) => {
        setHud(snapshot);
      },
      onFloatingDamage: (dmg) => {
        setDamages((prev) => [...prev.slice(-18), dmg]);
        window.setTimeout(() => {
          setDamages((prev) => prev.filter((d) => d.id !== dmg.id));
        }, dmg.isCrit ? 1250 : 950);
      },
      onMvpBanner: (winner, boss) => {
        setMvpBanner({ winner, boss, key: Date.now() });
        window.setTimeout(() => setMvpBanner(null), 3700);
      },
      onChat: pushChat,
      onOpenNpc: (npcId) => {
        setActiveNpcId(npcId);
        setModal('npc');
        soundEngine.playClick();
      },
      onLootItem: (itemId, zeny) => {
        const cur = engineRef.current?.getSaveState() || saveRef.current;
        if (zeny > 0) {
          pushChat({ sender: 'Loot', text: `ได้รับ ${zeny} Zeny`, type: 'loot' });
          return;
        }
        const tpl = ITEM_CATALOG[itemId];
        if (!tpl) return;
        const existing = cur.inventory.find((i) => i.id === itemId);
        let nextInv: GameItem[];
        if (existing && tpl.category !== 'weapon') {
          nextInv = cur.inventory.map((i) =>
            i.id === itemId ? { ...i, quantity: i.quantity + 1 } : i
          );
        } else if (!existing) {
          nextInv = [...cur.inventory, { ...tpl, quantity: 1 }];
        } else {
          nextInv = cur.inventory.map((i) =>
            i.id === itemId ? { ...i, quantity: i.quantity + 1 } : i
          );
        }
        const updated = { ...cur, inventory: nextInv };
        saveRef.current = updated;
        setSaveState(updated);
        engineRef.current?.updateSaveState(updated);
        pushChat({ sender: 'Loot', text: `เก็บไอเทม ${tpl.thaiName}`, type: 'loot' });
      },
      onQuestProgress: (type, targetId) => {
        const cur = engineRef.current?.getSaveState() || saveRef.current;
        let changed = false;
        const nextQuests = { ...cur.quests };
        QUESTS.forEach((qDef) => {
          const qp = nextQuests[qDef.id];
          if (!qp || qp.status !== 'active') return;
          if (qDef.targetType === type && (qDef.targetId === targetId || qDef.targetId === 'any_mvp')) {
            const nextProg = Math.min(qDef.requiredCount, qp.progress + 1);
            nextQuests[qDef.id] = {
              ...qp,
              progress: nextProg,
              status: nextProg >= qDef.requiredCount ? 'completed' : 'active',
            };
            changed = true;
            if (nextProg >= qDef.requiredCount) {
              pushChat({
                sender: 'Quest',
                text: `✅ ภารกิจ "${qDef.thaiTitle}" สำเร็จแล้ว! กลับไปส่งกับ NPC ได้เลย`,
                type: 'mvp',
              });
            }
          }
        });
        if (changed) {
          const updated = { ...cur, quests: nextQuests };
          saveRef.current = updated;
          setSaveState(updated);
          engineRef.current?.updateSaveState(updated);
          engineRef.current?.updateNpcQuestMarkers();
        }
      },
      onSaveRequest: () => {
        const live = engineRef.current?.getSaveState() || saveRef.current;
        saveRef.current = live;
        setSaveState({ ...live });
        persistSave(live);
      },
    });

    engineRef.current = engine;
    return () => {
      persistSave(saveRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, [persistSave, pushChat]);

  // Global Keyboard Shortcuts (supports both Thai & English layouts via event.code)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }
      if (e.code === 'Escape') {
        setModal(null);
        return;
      }
      if (e.code === 'KeyM') {
        setModal((m) => (m === 'worldmap' ? null : 'worldmap'));
      } else if (e.code === 'KeyI') {
        setModal((m) => (m === 'inventory' ? null : 'inventory'));
      } else if (e.code === 'KeyC') {
        setModal((m) => (m === 'status' ? null : 'status'));
      } else if (e.code === 'KeyV') {
        setModal((m) => (m === 'fashion' ? null : 'fashion'));
      } else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') {
        const idx = Number(e.code.replace('Digit', ''));
        engineRef.current?.triggerSkill(idx);
      } else if (e.code === 'Digit4') {
        handleUseItem('red_potion');
      } else if (e.code === 'Digit5') {
        handleUseItem('orange_potion');
      } else if (e.code === 'Digit6') {
        handleUseItem('blue_potion');
      } else if (e.code === 'Digit7') {
        handleUseItem('apple');
      } else if (e.code === 'Digit8') {
        handleUseItem('yggdrasil_berry');
      } else if (e.code === 'Digit9') {
        setSaveState((prev) => {
          const next: SaveState = {
            ...prev,
            settings: { ...prev.settings, autoBattle: !prev.settings.autoBattle },
          };
          saveRef.current = next;
          engineRef.current?.updateSettings(next.settings);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUseItem]);

  const updateSaveAndEngine = (updater: (prev: SaveState) => SaveState) => {
    const cur = engineRef.current?.getSaveState() || saveRef.current;
    const next = updater(cur);
    saveRef.current = next;
    setSaveState(next);
    engineRef.current?.updateSaveState(next);
    persistSave(next);
  };

  const handleEquipItem = (item: GameItem) => {
    updateSaveAndEngine((prev) => {
      if (item.category === 'weapon') {
        if (item.jobRestrict && item.jobRestrict !== prev.customization.job) {
          pushChat({
            sender: 'System',
            text: `อาวุธ ${item.thaiName} ใช้ได้เฉพาะอาชีพ ${JOB_INFO[item.jobRestrict].thaiName}`,
            type: 'system',
          });
          return prev;
        }
        return { ...prev, equippedWeaponId: item.id };
      }
      if (item.category === 'headgear' && item.headgearId) {
        return {
          ...prev,
          equippedHeadgearId: item.headgearId,
          customization: { ...prev.customization, headgear: item.headgearId },
        };
      }
      return prev;
    });
    soundEngine.playClick();
  };

  const handleSellItem = (itemId: string) => {
    updateSaveAndEngine((prev) => {
      const target = prev.inventory.find((i) => i.id === itemId);
      if (!target) return prev;
      const gain = Math.round(target.price * 0.5);
      const nextInv = prev.inventory
        .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i))
        .filter((i) => i.quantity > 0);
      return { ...prev, zeny: prev.zeny + gain, inventory: nextInv };
    });
    soundEngine.playLoot();
  };

  const handleBuyItem = (itemId: string) => {
    const tpl = ITEM_CATALOG[itemId];
    if (!tpl) return;
    updateSaveAndEngine((prev) => {
      if (prev.zeny < tpl.price) return prev;
      const existing = prev.inventory.find((i) => i.id === itemId);
      const nextInv = existing
        ? prev.inventory.map((i) =>
            i.id === itemId ? { ...i, quantity: i.quantity + 1 } : i
          )
        : [...prev.inventory, { ...tpl, quantity: 1 }];
      return { ...prev, zeny: prev.zeny - tpl.price, inventory: nextInv };
    });
    soundEngine.playLoot();
  };

  const handleRefineWeapon = () => {
    updateSaveAndEngine((prev) => {
      const weapon = prev.inventory.find((i) => i.id === prev.equippedWeaponId);
      if (!weapon) return prev;
      const curRef = weapon.refine ?? 0;
      const cost = 400 + curRef * 350;
      if (curRef >= 10 || prev.zeny < cost) return prev;
      const nextInv = prev.inventory.map((i) =>
        i.id === weapon.id ? { ...i, refine: curRef + 1 } : i
      );
      pushChat({
        sender: 'Refiner',
        text: `🔨 ตีบวกสำเร็จ! ${weapon.thaiName} กลายเป็น +${curRef + 1} แล้ว!`,
        type: 'mvp',
      });
      soundEngine.playLevelUp();
      return { ...prev, zeny: prev.zeny - cost, inventory: nextInv };
    });
  };

  const handleAddStat = (key: keyof CoreStats) => {
    updateSaveAndEngine((prev) => {
      if (prev.statPoints <= 0) return prev;
      return {
        ...prev,
        statPoints: prev.statPoints - 1,
        stats: { ...prev.stats, [key]: prev.stats[key] + 1 },
      };
    });
    soundEngine.playClick();
  };

  const handleUpdateCustomization = (
    patch: Partial<SaveState['customization']>,
    headgear?: HeadgearId
  ) => {
    updateSaveAndEngine((prev) => ({
      ...prev,
      customization: { ...prev.customization, ...patch },
      equippedHeadgearId: headgear ?? prev.equippedHeadgearId,
    }));
  };

  const handleAcceptQuest = (questId: string) => {
    updateSaveAndEngine((prev) => ({
      ...prev,
      quests: {
        ...prev.quests,
        [questId]: { questId, status: 'active', progress: 0 },
      },
    }));
    engineRef.current?.updateNpcQuestMarkers();
    soundEngine.playClick();
  };

  const handleTurnInQuest = (questId: string) => {
    const qDef = QUESTS.find((q) => q.id === questId);
    if (!qDef) return;
    updateSaveAndEngine((prev) => {
      let nextInv = prev.inventory;
      if (qDef.rewardItemId && ITEM_CATALOG[qDef.rewardItemId]) {
        const rewardTpl = ITEM_CATALOG[qDef.rewardItemId];
        const exists = nextInv.find((i) => i.id === rewardTpl.id);
        nextInv = exists
          ? nextInv.map((i) => (i.id === rewardTpl.id ? { ...i, quantity: i.quantity + 1 } : i))
          : [...nextInv, { ...rewardTpl, quantity: 1 }];
      }
      let nextExp = prev.exp + qDef.rewardExp;
      let nextLv = prev.baseLv;
      let nextMaxExp = prev.maxExp;
      let nextStatPts = prev.statPoints;
      while (nextExp >= nextMaxExp) {
        nextExp -= nextMaxExp;
        nextLv++;
        nextStatPts += 5;
        nextMaxExp = Math.round(nextMaxExp * 1.35 + 80);
      }
      return {
        ...prev,
        exp: nextExp,
        baseLv: nextLv,
        maxExp: nextMaxExp,
        statPoints: nextStatPts,
        zeny: prev.zeny + qDef.rewardZeny,
        inventory: nextInv,
        quests: {
          ...prev.quests,
          [questId]: { questId, status: 'turned_in', progress: qDef.requiredCount },
        },
      };
    });
    engineRef.current?.updateNpcQuestMarkers();
    soundEngine.playLevelUp();
    pushChat({
      sender: 'Quest',
      text: `🎉 ส่งภารกิจ "${qDef.thaiTitle}" สำเร็จ! รับ ${qDef.rewardExp} EXP และ ${qDef.rewardZeny} Zeny`,
      type: 'mvp',
    });
  };

  const handleUpdateSettings = (patch: Partial<GameSettings>) => {
    const cur = engineRef.current?.getSaveState() || saveRef.current;
    const nextSettings = { ...cur.settings, ...patch };
    const next = { ...cur, settings: nextSettings };
    saveRef.current = next;
    setSaveState(next);
    engineRef.current?.updateSettings(nextSettings);
    persistSave(next);
  };

  const curMap = MAPS[hud?.mapId || saveState.mapId];
  const skills = SKILLS_BY_JOB[saveState.customization.job];
  const hpPct = hud ? Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100) : 100;
  const spPct = hud ? Math.min(100, (hud.sp / Math.max(1, hud.maxSp)) * 100) : 100;
  const expPct = hud ? Math.min(100, (hud.exp / Math.max(1, hud.maxExp)) * 100) : 0;

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const getQty = (id: string) =>
    saveState.inventory.find((i) => i.id === id)?.quantity ?? 0;

  const showMobileHud = isTouchDevice || saveState.settings.showMobileControls;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b1020]">
      {/* Dedicated Isolated 3D WebGL Mount Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full z-0" />

      {/* 3D-Projected World Overlays (Monster Bars, NPC Names, Bot Emoticons, Floating Damages) */}
      <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
        {hud?.npcLabels.map((nl) => (
          <div
            key={nl.id}
            style={{ left: nl.x, top: nl.y }}
            className="absolute -translate-x-1/2 -translate-y-full text-center whitespace-nowrap"
          >
            <div className="px-2 py-0.5 rounded bg-slate-950/80 border border-emerald-400/50 text-[11px] font-bold text-emerald-300">
              {nl.name}
            </div>
          </div>
        ))}

        {hud?.botEmoticons.map((be) => (
          <div
            key={be.id}
            style={{ left: be.x, top: be.y - 12 }}
            className="absolute -translate-x-1/2 -translate-y-full px-2 py-0.5 rounded-full bg-white text-slate-900 font-bold text-[11px] shadow-md"
          >
            {be.text}
          </div>
        ))}

        {hud?.monsterBars.map((mb) => (
          <div
            key={mb.uid}
            style={{ left: mb.x, top: mb.y }}
            className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center"
          >
            <span
              className={`text-[11px] font-bold whitespace-nowrap drop-shadow ${
                mb.isMvp ? 'text-amber-300 text-xs' : 'text-white'
              }`}
            >
              {mb.name}
            </span>
            <div
              className={`h-1.5 rounded-full bg-slate-950/85 border border-white/20 overflow-hidden mt-0.5 ${
                mb.isMvp ? 'w-24' : 'w-14'
              }`}
            >
              <div
                className={`h-full ${mb.isMvp ? 'bg-amber-400' : 'bg-rose-500'}`}
                style={{ width: `${Math.max(0, Math.min(100, mb.hpPct))}%` }}
              />
            </div>
          </div>
        ))}

        {/* Floating Damage Numbers (Normal & Explosive Crit) */}
        {damages.map((d) => (
          <div
            key={d.id}
            style={{ left: d.x, top: d.y }}
            className={`absolute pointer-events-none select-none text-center ${
              d.isCrit ? 'animate-dmg-crit z-20' : 'animate-dmg-normal z-10'
            }`}
          >
            {d.isCrit && !(d.isHeal && d.amount === 0) && (
              <div className="text-[10px] font-extrabold tracking-wider text-amber-200 uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] flex items-center justify-center gap-0.5">
                <Zap className="w-3 h-3 text-amber-300 fill-amber-300" />
                {d.skillLabel || 'CRITICAL!'}
              </div>
            )}
            <div
              className={`font-mono-num font-extrabold leading-none ${
                d.isHeal && d.amount === 0
                  ? 'text-lg sm:text-xl text-sky-300 drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]'
                  : d.isHeal
                    ? 'text-xl heal-text-gradient'
                    : d.isCrit
                      ? 'text-3xl sm:text-4xl crit-text-gradient'
                      : 'text-base sm:text-lg text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)]'
              }`}
            >
              {d.isHeal && d.amount === 0
                ? d.skillLabel || 'EVADED!'
                : d.isHeal
                  ? `+${d.amount.toLocaleString()}`
                  : d.amount.toLocaleString()}
            </div>
          </div>
        ))}

        {/* MVP Victory Banner */}
        {mvpBanner && hud && (
          <div
            key={mvpBanner.key}
            style={{ left: '50%', top: '22%' }}
            className="absolute animate-mvp-banner flex flex-col items-center text-center pointer-events-none z-30"
          >
            <div className="font-display text-5xl sm:text-6xl font-extrabold crit-text-gradient tracking-widest">
              MVP!
            </div>
            <div className="mt-1 px-4 py-1.5 rounded-xl bg-slate-950/90 border border-amber-400 text-amber-200 text-xs sm:text-sm font-bold shadow-xl">
              {mvpBanner.winner} พิชิต {mvpBanner.boss} สำเร็จ!
            </div>
          </div>
        )}
      </div>

      {/* TOP-LEFT HUD: Profile, HP/SP/EXP & 3-Player Party Bars */}
      <div className="absolute top-3 left-3 z-20 flex flex-col gap-2 w-[250px] sm:w-[275px] pointer-events-auto">
        <div className="ro-panel rounded-xl p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-400/70 flex items-center justify-center shrink-0">
                {saveState.customization.job === 'swordsman' ? (
                  <Shield className="w-5 h-5 text-rose-400" />
                ) : saveState.customization.job === 'mage' ? (
                  <Sparkles className="w-5 h-5 text-sky-400" />
                ) : (
                  <Crown className="w-5 h-5 text-amber-300" />
                )}
              </div>
              <div className="min-w-0">
                <div className="font-bold text-sm text-white truncate">
                  {saveState.customization.name}
                </div>
                <div className="text-[11px] text-amber-300 font-mono-num">
                  Base Lv.{hud?.baseLv ?? saveState.baseLv} · Job Lv.{hud?.jobLv ?? saveState.jobLv}
                </div>
              </div>
            </div>
            <div className="text-right font-mono-num text-[11px] text-amber-300 font-bold shrink-0">
              {(hud?.zeny ?? saveState.zeny).toLocaleString()} z
            </div>
          </div>

          {/* HP / SP / EXP */}
          <div className="mt-2.5 flex flex-col gap-1.5">
            <div>
              <div className="flex justify-between text-[10px] font-mono-num text-slate-300 mb-0.5">
                <span>HP</span>
                <span>
                  {hud?.hp ?? Math.round(saveState.hp)} / {hud?.maxHp ?? 1000}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-700">
                <div className="h-full bg-emerald-500" style={{ width: `${hpPct}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[10px] font-mono-num text-slate-300 mb-0.5">
                <span>SP</span>
                <span>
                  {hud?.sp ?? Math.round(saveState.sp)} / {hud?.maxSp ?? 200}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-700">
                <div className="h-full bg-sky-500" style={{ width: `${spPct}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[10px] font-mono-num text-slate-400 mb-0.5">
                <span>EXP</span>
                <span>{expPct.toFixed(1)}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden">
                <div className="h-full bg-amber-400" style={{ width: `${expPct}%` }} />
              </div>
            </div>
          </div>

          {hud && hud.blessingTimer > 0 && (
            <div className="mt-2 text-[11px] text-amber-200 font-semibold font-mono-num">
              Blessing +30% ATK ({Math.ceil(hud.blessingTimer)}s)
            </div>
          )}
        </div>

        {/* 3-Player Party HUD */}
        <div className="ro-panel rounded-xl p-2.5 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-slate-200 flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-amber-300" />
              ปาร์ตี้ ({hud?.partyMembers.length ?? 1}/3)
            </span>
            <button
              onClick={() => setModal('party')}
              className="text-amber-300 hover:text-amber-200 font-semibold cursor-pointer"
            >
              จัดการทีม
            </button>
          </div>
          {hud?.partyMembers
            .filter((pm) => !pm.isPlayer)
            .map((pm) => (
              <div key={pm.id} className="bg-slate-900/80 rounded-lg px-2 py-1.5">
                <div className="flex justify-between text-[11px]">
                  <span className="font-semibold text-white truncate">{pm.name}</span>
                  <span className="font-mono-num text-slate-400">Lv.{pm.lv}</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-950 mt-1 overflow-hidden">
                  <div
                    className="h-full bg-emerald-400"
                    style={{ width: `${Math.min(100, (pm.hp / Math.max(1, pm.maxHp)) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          {(!hud || hud.partyMembers.length <= 1) && (
            <button
              onClick={() => {
                const next = !aiPartyEnabled;
                setAiPartyEnabled(next);
                engineRef.current?.setAiPartyEnabled(next);
              }}
              className="w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-amber-300 font-semibold cursor-pointer"
            >
              + เรียกเพื่อน AI 2 อาชีพเข้าปาร์ตี้
            </button>
          )}
        </div>
      </div>

      {/* TOP-CENTER: MVP Raid Boss Bar, Skill Danger Alert, Target Monster HP & Dungeon Wave */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-none">
        {hud && hud.instanceWave > 0 && (
          <div className="ro-panel px-4 py-1.5 rounded-xl text-xs font-bold text-amber-300">
            ดันเจี้ยนพิเศษ · Wave {hud.instanceWave}/{hud.instanceMaxWaves}
          </div>
        )}

        {hud?.mvpBossHud && (
          <div className="ro-panel rounded-xl px-4 py-2.5 w-[290px] sm:w-[360px] border border-amber-400/70">
            <div className="flex items-center justify-between gap-2 text-xs font-bold">
              <div className="flex items-center gap-1.5 min-w-0">
                <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-amber-300 truncate">{hud.mvpBossHud.name}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                    hud.mvpBossHud.phase === 2
                      ? 'bg-rose-600/80 text-white'
                      : 'bg-slate-800 text-amber-200'
                  }`}
                >
                  {hud.mvpBossHud.phase === 2 ? 'PHASE 2 ENRAGE' : 'PHASE 1'}
                </span>
              </div>
              <span className="font-mono-num text-[11px] text-slate-300 shrink-0">
                {formatCountdown(hud.mvpBossHud.fightTimeSec)}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-950 overflow-hidden mt-1.5 border border-amber-400/40">
              <div
                className="h-full bg-gradient-to-r from-rose-600 via-orange-500 to-amber-400"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, (hud.mvpBossHud.hp / Math.max(1, hud.mvpBossHud.maxHp)) * 100)
                  )}%`,
                }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-mono-num text-slate-300 mt-1">
              <span>Lv.{hud.mvpBossHud.lv}</span>
              <span>
                {hud.mvpBossHud.hp.toLocaleString()} / {hud.mvpBossHud.maxHp.toLocaleString()}
              </span>
            </div>
          </div>
        )}

        {hud?.bossAlert && (
          <div className="ro-panel rounded-xl px-4 py-2 w-[290px] sm:w-[350px] border-2 border-rose-500 bg-rose-950/90 shadow-lg">
            <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-rose-200">
              <span className="flex items-center gap-1.5 truncate">
                <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
                {hud.bossAlert.skillName}
              </span>
              <span className="font-mono-num text-amber-300 shrink-0">
                {hud.bossAlert.remainingSec.toFixed(1)}s
              </span>
            </div>
            <div className="text-[11px] text-amber-100 mt-0.5">
              รีบหลบออกจากวงสีแดง หรือกด [Shift] พุ่งหลบ!
            </div>
            <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden mt-1.5">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-rose-500"
                style={{ width: `${Math.min(100, hud.bossAlert.progress * 100)}%` }}
              />
            </div>
          </div>
        )}

        {hud?.targetInfo && !hud.targetInfo.isMvp && (
          <div className="ro-panel rounded-xl px-4 py-2 min-w-[220px]">
            <div className="flex items-center justify-between gap-3 text-xs font-bold">
              <span className="text-white">{hud.targetInfo.name}</span>
              <span className="font-mono-num text-slate-300">Lv.{hud.targetInfo.lv}</span>
            </div>
            <div className="h-2 rounded-full bg-slate-950 overflow-hidden mt-1 border border-slate-700">
              <div
                className="h-full bg-rose-500"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, (hud.targetInfo.hp / Math.max(1, hud.targetInfo.maxHp)) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* TOP-RIGHT HUD: Mini-Map, MVP Countdown & World Map */}
      <div className="absolute top-3 right-3 z-20 flex flex-col items-end gap-2 pointer-events-auto">
        <div className="ro-panel rounded-xl p-2.5 w-[185px] sm:w-[210px]">
          <div className="flex items-center justify-between gap-1 text-[11px] mb-1.5">
            <span className="font-bold text-amber-300 truncate">{curMap.thaiName}</span>
            <button
              onClick={() => setModal('worldmap')}
              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 cursor-pointer"
              title="แผนที่โลก (M)"
            >
              <MapIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Radar Mini-Map */}
          <div className="w-full h-28 rounded-lg bg-slate-950/90 border border-slate-700/80 relative overflow-hidden">
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#94a3b8_1px,transparent_1px)] [background-size:12px_12px]" />
            {hud?.minimapBlips.map((b, i) => {
              const leftPct = Math.max(4, Math.min(96, 50 + b.x * 46));
              const topPct = Math.max(4, Math.min(96, 50 + b.z * 46));
              const color =
                b.type === 'player'
                  ? 'bg-emerald-400 w-2.5 h-2.5 z-10 border border-white'
                  : b.type === 'mvp'
                    ? 'bg-amber-400 w-2.5 h-2.5 z-10'
                    : b.type === 'portal'
                      ? 'bg-sky-400 w-2 h-2'
                      : b.type === 'npc'
                        ? 'bg-lime-300 w-2 h-2'
                        : b.type === 'ally'
                          ? 'bg-cyan-300 w-2 h-2'
                          : 'bg-rose-500 w-1.5 h-1.5';
              return (
                <div
                  key={i}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${color}`}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1.5">
            <span>{hud?.timeOfDayLabel || 'กลางวัน'}</span>
            <span className="font-mono-num">{curMap.levelRange}</span>
          </div>
        </div>

        {/* MVP Boss 5-Minute Countdown Widget */}
        <div className="ro-panel rounded-xl px-3 py-2 w-[185px] sm:w-[210px] flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-amber-300 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              MVP Boss
            </span>
            <span className="font-mono-num font-bold text-white">
              {hud?.mvpAliveName ? 'บอสเกิดแล้ว!' : formatCountdown(hud?.mvpTimerSec ?? 300)}
            </span>
          </div>
          <button
            onClick={() => {
              soundEngine.unlock();
              engineRef.current?.summonMvpBossNow();
            }}
            className="w-full py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-200 text-[11px] font-bold cursor-pointer"
          >
            {hud?.mvpAliveName ? `กำลังสู้: ${hud.mvpAliveName}` : 'วาร์ปล่าบอส MVP ทันที'}
          </button>
        </div>
      </div>

      {/* BOTTOM-LEFT: Chat Log & Mobile Joystick */}
      <div className="absolute bottom-3 left-3 z-20 flex flex-col items-start gap-2 pointer-events-auto">
        {showMobileHud && (
          <MobileJoystick
            onChange={(x, y) => {
              engineRef.current?.setJoystick(x, y);
            }}
          />
        )}

        <div className="ro-panel rounded-xl w-[260px] sm:w-[320px] overflow-hidden hidden sm:block">
          <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900/90 border-b border-slate-700/60 text-[11px]">
            <span className="font-bold text-slate-300">บันทึกการผจญภัย (Chat & System)</span>
            <button
              onClick={() => setChatCollapsed((c) => !c)}
              className="text-amber-300 hover:text-amber-200 cursor-pointer"
            >
              {chatCollapsed ? 'ขยาย' : 'ย่อ'}
            </button>
          </div>
          {!chatCollapsed && (
            <div className="p-2.5 h-28 overflow-y-auto flex flex-col gap-1 text-[11px]">
              {chatLog.map((c) => {
                const col =
                  c.type === 'mvp'
                    ? 'text-amber-300 font-semibold'
                    : c.type === 'loot'
                      ? 'text-emerald-300'
                      : c.type === 'party'
                        ? 'text-sky-300'
                        : 'text-slate-300';
                return (
                  <div key={c.id} className={col}>
                    <span className="font-mono-num text-slate-500 mr-1">[{c.timestamp}]</span>
                    <span className="font-bold mr-1">{c.sender}:</span>
                    <span>{c.text}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM-CENTER: Skill & Potion Hotbar (1–9) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 ro-panel rounded-2xl px-2.5 py-2 flex items-center gap-1.5 pointer-events-auto max-w-[96vw] overflow-x-auto">
        {skills.map((sk) => {
          const cd = hud?.skillCooldowns[sk.id] || 0;
          return (
            <button
              key={sk.id}
              onClick={() => engineRef.current?.triggerSkill(sk.hotkey)}
              title={`${sk.thaiName} (SP ${sk.spCost})`}
              className="relative w-12 h-12 rounded-xl bg-slate-900 border border-amber-400/50 hover:border-amber-300 flex flex-col items-center justify-center shrink-0 cursor-pointer overflow-hidden"
            >
              <span className="absolute top-0.5 left-1 font-mono-num text-[10px] text-slate-400">
                {sk.hotkey}
              </span>
              <Zap className="w-5 h-5" style={{ color: sk.color }} />
              <span className="text-[9px] font-bold text-slate-200 truncate max-w-[44px]">
                {sk.name.split(' ')[0]}
              </span>
              {cd > 0 && (
                <div className="absolute inset-0 bg-black/75 flex items-center justify-center font-mono-num text-xs font-bold text-amber-300">
                  {cd.toFixed(1)}
                </div>
              )}
            </button>
          );
        })}

        <div className="w-px h-8 bg-slate-700 mx-0.5 shrink-0" />

        {/* Slots 4–8: Potions */}
        {(
          [
            ['red_potion', '4', 'HP+', '#ef4444'],
            ['orange_potion', '5', 'HP++', '#f97316'],
            ['blue_potion', '6', 'SP+', '#38bdf8'],
            ['apple', '7', 'Apple', '#f43f5e'],
            ['yggdrasil_berry', '8', 'Ygg', '#fbbf24'],
          ] as const
        ).map(([itemId, keyNum, label, col]) => {
          const qty = getQty(itemId);
          return (
            <button
              key={itemId}
              onClick={() => handleUseItem(itemId)}
              className={`relative w-11 h-12 rounded-xl border flex flex-col items-center justify-center shrink-0 cursor-pointer ${
                qty > 0
                  ? 'bg-slate-900 border-slate-600 hover:border-amber-300'
                  : 'bg-slate-950/60 border-slate-800 opacity-50'
              }`}
            >
              <span className="absolute top-0.5 left-1 font-mono-num text-[10px] text-slate-400">
                {keyNum}
              </span>
              <span className="text-[11px] font-bold" style={{ color: col }}>
                {label}
              </span>
              <span className="font-mono-num text-[10px] text-slate-300">x{qty}</span>
            </button>
          );
        })}

        {/* Slot 9: Auto-Battle Toggle */}
        <button
          onClick={() => handleUpdateSettings({ autoBattle: !saveState.settings.autoBattle })}
          className={`relative w-12 h-12 rounded-xl border flex flex-col items-center justify-center shrink-0 cursor-pointer ${
            saveState.settings.autoBattle
              ? 'bg-emerald-600/30 border-emerald-400 text-emerald-200'
              : 'bg-slate-900 border-slate-700 text-slate-300'
          }`}
          title="เปิด/ปิดบอทฟาร์มอัตโนมัติ (9)"
        >
          <span className="absolute top-0.5 left-1 font-mono-num text-[10px] text-slate-400">9</span>
          <Bot className="w-5 h-5" />
          <span className="text-[9px] font-bold">AUTO</span>
        </button>
      </div>

      {/* BOTTOM-RIGHT: Ragnarok Mobile Attack/Skill Cluster & System Menu Buttons */}
      <div className="absolute bottom-3 right-3 z-20 flex flex-col items-end gap-2.5 pointer-events-auto">
        {/* Compact Menu Strip */}
        <div className="ro-panel rounded-xl p-1.5 flex flex-wrap justify-end gap-1 max-w-[270px]">
          <button
            onClick={() => setModal('status')}
            className="relative p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="สเตตัส (C)"
          >
            <UserCheck className="w-4 h-4 text-amber-300" />
            {(hud?.statPoints ?? saveState.statPoints) > 0 && (
              <span className="absolute -top-1 -right-1 px-1 rounded bg-rose-600 text-[9px] font-mono-num font-bold text-white">
                {hud?.statPoints ?? saveState.statPoints}
              </span>
            )}
          </button>
          <button
            onClick={() => setModal('inventory')}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="กระเป๋า (I)"
          >
            <Backpack className="w-4 h-4 text-emerald-300" />
          </button>
          <button
            onClick={() => setModal('fashion')}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="แต่งตัว (V)"
          >
            <Shirt className="w-4 h-4 text-pink-300" />
          </button>
          <button
            onClick={() => setModal('dungeon')}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="ดันเจี้ยนพิเศษ"
          >
            <Skull className="w-4 h-4 text-purple-300" />
          </button>
          <button
            onClick={() => setModal('worldmap')}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="แผนที่โลก (M)"
          >
            <Compass className="w-4 h-4 text-sky-300" />
          </button>
          <button
            onClick={() => setModal('guide')}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="คู่มือเกม"
          >
            <BookOpen className="w-4 h-4 text-amber-200" />
          </button>
          <button
            onClick={() =>
              handleUpdateSettings({
                bgmEnabled: !saveState.settings.bgmEnabled,
                sfxEnabled: !saveState.settings.bgmEnabled,
              })
            }
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="เปิด/ปิดเสียง"
          >
            {saveState.settings.bgmEnabled ? (
              <Volume2 className="w-4 h-4 text-emerald-300" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-500" />
            )}
          </button>
          <button
            onClick={() => setModal('settings')}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="ตั้งค่ากราฟิก"
          >
            <Settings className="w-4 h-4 text-slate-300" />
          </button>
        </div>

        {/* Circular Dodge, Attack & Skill Cluster (Ragnarok Mobile style) */}
        <div className="flex items-end gap-2">
          <div className="flex gap-1.5 mb-1">
            <button
              onClick={() => engineRef.current?.triggerDodge()}
              className="relative w-11 h-11 rounded-full ro-panel border-2 border-sky-400/80 flex flex-col items-center justify-center cursor-pointer overflow-hidden active:scale-95"
              title="พุ่งหลบสกิลบอส (Shift)"
            >
              <Wind className="w-4 h-4 text-sky-300" />
              <span className="text-[8px] font-bold text-sky-200 leading-none">Shift</span>
              {(hud?.dodgeCooldown ?? 0) > 0 && (
                <div className="absolute inset-0 bg-black/75 flex items-center justify-center font-mono-num text-[11px] font-bold text-sky-300">
                  {(hud?.dodgeCooldown ?? 0).toFixed(1)}
                </div>
              )}
            </button>
            {skills.map((sk) => {
              const cd = hud?.skillCooldowns[sk.id] || 0;
              return (
                <button
                  key={sk.id}
                  onClick={() => engineRef.current?.triggerSkill(sk.hotkey)}
                  className="relative w-11 h-11 rounded-full ro-panel border-2 border-amber-400/70 flex items-center justify-center cursor-pointer overflow-hidden active:scale-95"
                  title={sk.thaiName}
                >
                  <Zap className="w-5 h-5" style={{ color: sk.color }} />
                  {cd > 0 && (
                    <div className="absolute inset-0 bg-black/75 flex items-center justify-center font-mono-num text-[11px] font-bold text-amber-300">
                      {Math.ceil(cd)}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
          <button
            onClick={() => engineRef.current?.triggerBasicAttack()}
            className="w-16 h-16 rounded-full ro-btn-gold flex flex-col items-center justify-center cursor-pointer active:scale-95"
            title="โจมตี (Space)"
          >
            <Sword className="w-7 h-7" />
            <span className="text-[10px] font-extrabold">โจมตี</span>
          </button>
        </div>
      </div>

      {/* All Modals */}
      <GameModals
        modal={modal}
        onClose={() => setModal(null)}
        saveState={saveState}
        activeNpcId={activeNpcId}
        partyMembers={hud?.partyMembers || []}
        aiPartyEnabled={aiPartyEnabled}
        roomCode={roomCode}
        onTeleportMap={(mId: MapId) => {
          engineRef.current?.loadMap(mId, 0, 0);
        }}
        onUseItem={handleUseItem}
        onEquipItem={handleEquipItem}
        onSellItem={handleSellItem}
        onBuyItem={handleBuyItem}
        onRefineWeapon={handleRefineWeapon}
        onAddStat={handleAddStat}
        onUpdateCustomization={handleUpdateCustomization}
        onToggleAiParty={(enabled) => {
          setAiPartyEnabled(enabled);
          engineRef.current?.setAiPartyEnabled(enabled);
        }}
        onJoinRoom={(code) => {
          setRoomCode(code);
          engineRef.current?.joinP2PRoom(code);
        }}
        onAcceptQuest={handleAcceptQuest}
        onTurnInQuest={handleTurnInQuest}
        onUpdateSettings={handleUpdateSettings}
        onResetSave={() => {
          localStorage.removeItem(SAVE_STORAGE_KEY);
          onResetToCreator();
        }}
      />
    </div>
  );
};
