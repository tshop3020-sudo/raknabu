import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpCircle,
  Backpack,
  BookOpen,
  Bot,
  Castle,
  Compass,
  Crosshair,
  Crown,
  Flame,
  Gift,
  Heart,
  Layers,
  Map as MapIcon,
  Navigation,
  Settings,
  Shield,
  Shirt,
  Skull,
  Sparkles,
  Sword,
  Swords,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import {
  calcMaxExp,
  calcMaxJobExp,
  computeDerivedStats,
  DAILY_QUESTS,
  ELEMENT_INFO,
  ELEMENT_ORDER,
  ENCHANT_POOL,
  GACHA_POOL,
  getJobDisplayTitle,
  getRefineConfig,
  getSkillKeyLabel,
  getTodayDateKey,
  GUILD_WAR_SHOP,
  ITEM_CATALOG,
  JOB_INFO,
  MAPS,
  MOUNTS,
  NPCS,
  PETS,
  QUESTS,
  SAVE_STORAGE_KEY,
  SKILLS_BY_JOB,
} from '../game/data';
import { GameEngine, HudSnapshot } from '../game/GameEngine';
import {
  ChatMessage,
  CoreStats,
  DailyQuestDef,
  FloatingDamage,
  GameItem,
  GameSettings,
  GuildWarSummary,
  HandbookState,
  HeadgearId,
  ItemCategory,
  JobClass,
  MapId,
  MountId,
  MvpResultSummary,
  PetId,
  SaveState,
  WingId,
} from '../game/types';
import { ActiveModal, GameModals } from './GameModals';
import { MobileJoystick } from './MobileJoystick';

interface GameViewProps {
  initialSave: SaveState;
  onResetToCreator: () => void;
}

function advanceDailyQuestProgress(
  cur: SaveState,
  type: DailyQuestDef['type'],
  amount = 1
): SaveState {
  const today = getTodayDateKey();
  const baseDaily =
    cur.dailyQuests?.dateKey === today
      ? cur.dailyQuests
      : { dateKey: today, progress: {}, claimed: {} };
  const nextProg = { ...(baseDaily.progress || {}) };
  let changed = false;
  DAILY_QUESTS.forEach((dq) => {
    if (dq.type === type) {
      nextProg[dq.id] = Math.min(dq.requiredCount, (nextProg[dq.id] ?? 0) + amount);
      changed = true;
    }
  });
  if (!changed && cur.dailyQuests?.dateKey === today) return cur;
  return {
    ...cur,
    dailyQuests: {
      dateKey: today,
      progress: nextProg,
      claimed: { ...(baseDaily.claimed || {}) },
    },
  };
}

function recordHandbookItem(
  hb: HandbookState | undefined,
  itemId: string,
  category?: ItemCategory
): HandbookState {
  const base: HandbookState = hb || {
    monstersKilled: {},
    itemsCollected: [],
    cardsCollected: [],
  };
  const itemsCollected = base.itemsCollected.includes(itemId)
    ? base.itemsCollected
    : [...base.itemsCollected, itemId];
  const cardsCollected =
    category === 'card' && !base.cardsCollected.includes(itemId)
      ? [...base.cardsCollected, itemId]
      : base.cardsCollected;
  return {
    ...base,
    itemsCollected,
    cardsCollected,
  };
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
  const [mvpResult, setMvpResult] = useState<MvpResultSummary | null>(null);
  const [guildWarResult, setGuildWarResult] = useState<GuildWarSummary | null>(null);
  const [lastGachaReward, setLastGachaReward] = useState<{
    item: Omit<GameItem, 'quantity'>;
    label: string;
  } | null>(null);
  const [chatLog, setChatLog] = useState<ChatMessage[]>([
    {
      id: 1,
      sender: 'Midgard',
      text: 'ยินดีต้อนรับสู่ RAGNAROK: CHRONICLES OF MIDGARD! กด WASD/คลิกพื้น/คลิกมินิแมพเพื่อเดิน หรือกด [Guide] เพื่อดูวิธีเล่น',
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
        false,
        cur.equippedCardIds || [],
        {
          jobTier: cur.jobTier ?? 1,
          rebirthCount: cur.rebirthCount ?? 0,
          equippedArmorId: cur.equippedArmorId ?? null,
          equippedWingId: cur.equippedWingId ?? 'none',
          equippedPetId: cur.equippedPetId ?? 'none',
          isMounted: cur.isMounted,
          inCombat: false,
          weaponCardSlots: cur.weaponCardSlots || [],
          armorCardSlots: cur.armorCardSlots || [],
          handbook: cur.handbook,
          isCastleLord: cur.isCastleLord,
        }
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
      if (itemId === 'yggdrasil_berry') {
        engineRef.current?.cleanseDebuffs();
      }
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
      onMvpResult: (summary) => {
        setMvpResult(summary);
        setModal('mvp_result');
      },
      onGuildWarResult: (summary) => {
        setGuildWarResult(summary);
        setModal('guild_war_result');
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

        // Auto-sell junk immediately if enabled
        if (cur.settings.autoSellJunk && tpl.isJunk) {
          const sellZeny = Math.round(tpl.price * 0.5);
          const updated: SaveState = {
            ...cur,
            zeny: cur.zeny + sellZeny,
            handbook: recordHandbookItem(cur.handbook, itemId, tpl.category),
          };
          saveRef.current = updated;
          setSaveState(updated);
          engineRef.current?.updateSaveState(updated);
          pushChat({
            sender: 'AutoSell',
            text: `ขาย ${tpl.thaiName} อัตโนมัติรับ +${sellZeny}z`,
            type: 'loot',
          });
          return;
        }

        const existing = cur.inventory.find((i) => i.id === itemId);
        let nextInv: GameItem[];
        if (existing) {
          nextInv = cur.inventory.map((i) =>
            i.id === itemId ? { ...i, quantity: i.quantity + 1 } : i
          );
        } else {
          nextInv = [...cur.inventory, { ...tpl, quantity: 1 }];
        }
        const updated: SaveState = {
          ...cur,
          inventory: nextInv,
          handbook: recordHandbookItem(cur.handbook, itemId, tpl.category),
        };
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
      onTrackMonsterKill: (templateId, isMvp) => {
        const cur = engineRef.current?.getSaveState() || saveRef.current;
        const hb = cur.handbook || { monstersKilled: {}, itemsCollected: [], cardsCollected: [] };
        let updated: SaveState = {
          ...cur,
          handbook: {
            ...hb,
            monstersKilled: {
              ...hb.monstersKilled,
              [templateId]: (hb.monstersKilled?.[templateId] ?? 0) + 1,
            },
          },
        };
        updated = advanceDailyQuestProgress(updated, 'kill_any', 1);
        if (isMvp) {
          updated = advanceDailyQuestProgress(updated, 'kill_mvp', 1);
        }
        saveRef.current = updated;
        setSaveState(updated);
        engineRef.current?.updateSaveState(updated);
      },
      onTowerFloorCleared: (floor) => {
        const cur = engineRef.current?.getSaveState() || saveRef.current;
        let updated: SaveState = {
          ...cur,
          bestTowerFloor: Math.max(cur.bestTowerFloor ?? 1, floor),
        };
        updated = advanceDailyQuestProgress(updated, 'tower_floor', 1);
        saveRef.current = updated;
        setSaveState(updated);
        engineRef.current?.updateSaveState(updated);
      },
      onAutoSellJunk: () => {
        const cur = engineRef.current?.getSaveState() || saveRef.current;
        let gained = 0;
        let soldCount = 0;
        const nextInv = cur.inventory.filter((it) => {
          if (it.isJunk && it.quantity > 0) {
            gained += Math.round(it.price * 0.5) * it.quantity;
            soldCount += it.quantity;
            return false;
          }
          return true;
        });
        if (soldCount > 0) {
          const updated = { ...cur, zeny: cur.zeny + gained, inventory: nextInv };
          saveRef.current = updated;
          setSaveState(updated);
          engineRef.current?.updateSaveState(updated);
          pushChat({
            sender: 'AutoSell',
            text: `ขายขยะอัตโนมัติ ${soldCount} ชิ้น รับ +${gained.toLocaleString()}z`,
            type: 'loot',
          });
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
      } else if (e.code === 'KeyK') {
        setModal((m) => (m === 'skills' ? null : 'skills'));
      } else if (e.code === 'KeyV') {
        setModal((m) => (m === 'fashion' ? null : 'fashion'));
      } else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') {
        const idx = Number(e.code.replace('Digit', ''));
        engineRef.current?.triggerSkill(idx);
      } else if (e.code === 'KeyQ') {
        engineRef.current?.triggerSkill(4);
      } else if (e.code === 'KeyE') {
        engineRef.current?.triggerSkill(5);
      } else if (e.code === 'KeyR') {
        engineRef.current?.triggerSkill(6);
      } else if (e.code === 'KeyF') {
        engineRef.current?.triggerSkill(7);
      } else if (e.code === 'KeyG') {
        engineRef.current?.toggleMount();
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
        return { ...prev, equippedWeaponId: item.id };
      }
      if (item.category === 'armor') {
        return { ...prev, equippedArmorId: item.id };
      }
      if (item.category === 'headgear' && item.headgearId) {
        const nextHg: HeadgearId =
          prev.equippedHeadgearId === item.headgearId ? 'none' : item.headgearId;
        return {
          ...prev,
          equippedHeadgearId: nextHg,
          customization: { ...prev.customization, headgear: nextHg },
        };
      }
      if (item.category === 'wing' && item.wingId) {
        const nextWing: WingId =
          prev.equippedWingId === item.wingId ? 'none' : item.wingId;
        return {
          ...prev,
          equippedWingId: nextWing,
          customization: { ...prev.customization, wings: nextWing },
        };
      }
      if (item.category === 'card') {
        const wSlots = [...(prev.weaponCardSlots || [])];
        const aSlots = [...(prev.armorCardSlots || [])];
        if (wSlots.includes(item.id)) {
          const nextW = wSlots.filter((id) => id !== item.id);
          return { ...prev, weaponCardSlots: nextW, equippedCardIds: [...nextW, ...aSlots] };
        }
        if (aSlots.includes(item.id)) {
          const nextA = aSlots.filter((id) => id !== item.id);
          return { ...prev, armorCardSlots: nextA, equippedCardIds: [...wSlots, ...nextA] };
        }
        const preferArmor = item.cardTarget === 'armor';
        if (preferArmor && aSlots.length < 2) {
          const nextA = [...aSlots, item.id];
          return { ...prev, armorCardSlots: nextA, equippedCardIds: [...wSlots, ...nextA] };
        }
        if (!preferArmor && wSlots.length < 2) {
          const nextW = [...wSlots, item.id];
          return { ...prev, weaponCardSlots: nextW, equippedCardIds: [...nextW, ...aSlots] };
        }
        if (aSlots.length < 2) {
          const nextA = [...aSlots, item.id];
          return { ...prev, armorCardSlots: nextA, equippedCardIds: [...wSlots, ...nextA] };
        }
        if (wSlots.length < 2) {
          const nextW = [...wSlots, item.id];
          return { ...prev, weaponCardSlots: nextW, equippedCardIds: [...nextW, ...aSlots] };
        }
        pushChat({
          sender: 'System',
          text: 'ช่องการ์ดอาวุธ (2) และเกราะ (2) เต็มแล้ว กรุณาถอดการ์ดใบเก่าออกก่อน',
          type: 'system',
        });
        return prev;
      }
      return prev;
    });
    soundEngine.playClick();
  };

  const handleSocketCard = (slotType: 'weapon' | 'armor', cardId: string) => {
    updateSaveAndEngine((prev) => {
      const wSlots = [...(prev.weaponCardSlots || [])];
      const aSlots = [...(prev.armorCardSlots || [])];
      if (slotType === 'weapon') {
        if (wSlots.length >= 2) {
          pushChat({ sender: 'Refiner', text: 'ช่องการ์ดอาวุธเต็ม 2 ช่องแล้ว', type: 'system' });
          return prev;
        }
        wSlots.push(cardId);
      } else {
        if (aSlots.length >= 2) {
          pushChat({ sender: 'Refiner', text: 'ช่องการ์ดเกราะเต็ม 2 ช่องแล้ว', type: 'system' });
          return prev;
        }
        aSlots.push(cardId);
      }
      return {
        ...prev,
        weaponCardSlots: wSlots,
        armorCardSlots: aSlots,
        equippedCardIds: [...wSlots, ...aSlots],
      };
    });
    soundEngine.playClick();
  };

  const handleUnsocketCard = (slotType: 'weapon' | 'armor', index: number) => {
    updateSaveAndEngine((prev) => {
      const wSlots = [...(prev.weaponCardSlots || [])];
      const aSlots = [...(prev.armorCardSlots || [])];
      if (slotType === 'weapon') {
        wSlots.splice(index, 1);
      } else {
        aSlots.splice(index, 1);
      }
      return {
        ...prev,
        weaponCardSlots: wSlots,
        armorCardSlots: aSlots,
        equippedCardIds: [...wSlots, ...aSlots],
      };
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

  const handleSellAllJunk = () => {
    updateSaveAndEngine((prev) => {
      let gained = 0;
      let count = 0;
      const nextInv = prev.inventory.filter((it) => {
        if (it.isJunk && it.quantity > 0) {
          gained += Math.round(it.price * 0.5) * it.quantity;
          count += it.quantity;
          return false;
        }
        return true;
      });
      if (count === 0) return prev;
      pushChat({
        sender: 'Shop',
        text: `ขายไอเทมขยะทั้งหมด ${count} ชิ้น รับ +${gained.toLocaleString()} Zeny`,
        type: 'loot',
      });
      return { ...prev, zeny: prev.zeny + gained, inventory: nextInv };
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
      return {
        ...prev,
        zeny: prev.zeny - tpl.price,
        inventory: nextInv,
        handbook: recordHandbookItem(prev.handbook, itemId, tpl.category),
      };
    });
    soundEngine.playLoot();
  };

  const handleRefineItem = (
    slot: 'weapon' | 'armor'
  ): { outcome: 'success' | 'fail'; oldRefine: number; newRefine: number; itemName: string } | null => {
    const cur = engineRef.current?.getSaveState() || saveRef.current;
    const target =
      slot === 'weapon'
        ? cur.inventory.find((i) => i.id === cur.equippedWeaponId)
        : cur.inventory.find((i) => i.id === cur.equippedArmorId) ??
          cur.inventory.find((i) => i.category === 'armor');
    if (!target) return null;

    const curRef = target.refine ?? 0;
    if (curRef >= 15) return null;

    const cfg = getRefineConfig(curRef);
    const oreId = slot === 'weapon' ? 'oridecon' : 'elunium';
    const oreQty = cur.inventory.find((i) => i.id === oreId)?.quantity ?? 0;
    if (cur.zeny < cfg.zenyCost || oreQty < cfg.oreCost) return null;

    const success = Math.random() < cfg.successRate;
    let newRef = curRef;
    if (success) {
      newRef = curRef + 1;
    } else if (cfg.downgradeChance > 0 && Math.random() < cfg.downgradeChance) {
      const drop =
        cfg.maxDropLevels === 2 ? (Math.random() < 0.45 ? 2 : 1) : cfg.maxDropLevels;
      newRef = Math.max(0, curRef - drop);
    }

    let nextInv = cur.inventory.map((i) =>
      i.id === target.id ? { ...i, refine: newRef } : i
    );
    if (cfg.oreCost > 0) {
      nextInv = nextInv
        .map((i) => (i.id === oreId ? { ...i, quantity: i.quantity - cfg.oreCost } : i))
        .filter((i) => i.quantity > 0);
    }

    let nextState: SaveState = {
      ...cur,
      zeny: cur.zeny - cfg.zenyCost,
      inventory: nextInv,
      equippedArmorId: slot === 'armor' ? target.id : cur.equippedArmorId,
    };

    if (success) {
      pushChat({
        sender: 'Refiner',
        text: `🔨 ตีบวกสำเร็จ! ${target.thaiName} เลื่อนเป็น +${newRef}!`,
        type: 'mvp',
      });
      soundEngine.playLevelUp();
      nextState = advanceDailyQuestProgress(nextState, 'refine_or_enchant', 1);
    } else {
      pushChat({
        sender: 'Refiner',
        text: `💥 ตีบวกพลาด! ${target.thaiName} ลดระดับจาก +${curRef} เหลือ +${newRef}`,
        type: 'system',
      });
      soundEngine.playHitImpact(false);
    }

    saveRef.current = nextState;
    setSaveState(nextState);
    engineRef.current?.updateSaveState(nextState);
    persistSave(nextState);

    return {
      outcome: success ? 'success' : 'fail',
      oldRefine: curRef,
      newRefine: newRef,
      itemName: target.thaiName,
    };
  };

  const handleEnchantItem = (slot: 'weapon' | 'armor' | 'headgear') => {
    updateSaveAndEngine((prev) => {
      const oreId = slot === 'weapon' ? 'oridecon' : 'elunium';
      const ore = prev.inventory.find((i) => i.id === oreId);
      if (!ore || ore.quantity < 1 || prev.zeny < 800) return prev;
      const rolled = ENCHANT_POOL[Math.floor(Math.random() * ENCHANT_POOL.length)];
      let nextInv = prev.inventory
        .map((i) => (i.id === oreId ? { ...i, quantity: i.quantity - 1 } : i))
        .filter((i) => i.quantity > 0);

      if (slot === 'weapon') {
        const w = nextInv.find((i) => i.id === prev.equippedWeaponId);
        if (!w) return prev;
        nextInv = nextInv.map((i) => (i.id === w.id ? { ...i, enchant: rolled } : i));
        pushChat({
          sender: 'Refiner',
          text: `✨ สุ่มออฟชั่นอาวุธสำเร็จ: ${rolled.label}`,
          type: 'mvp',
        });
      } else if (slot === 'armor') {
        const arm =
          nextInv.find((i) => i.id === prev.equippedArmorId) ??
          nextInv.find((i) => i.category === 'armor');
        if (!arm) return prev;
        nextInv = nextInv.map((i) => (i.id === arm.id ? { ...i, enchant: rolled } : i));
        pushChat({
          sender: 'Refiner',
          text: `✨ สุ่มออฟชั่นชุดเกราะสำเร็จ: ${rolled.label}`,
          type: 'mvp',
        });
      } else {
        if (prev.equippedHeadgearId === 'none') return prev;
        const hg = nextInv.find((i) => i.headgearId === prev.equippedHeadgearId);
        if (hg) {
          nextInv = nextInv.map((i) => (i.id === hg.id ? { ...i, enchant: rolled } : i));
        } else {
          const catalogHg = Object.values(ITEM_CATALOG).find(
            (t) => t.headgearId === prev.equippedHeadgearId
          );
          if (catalogHg) {
            nextInv = [...nextInv, { ...catalogHg, quantity: 1, enchant: rolled }];
          } else {
            return prev;
          }
        }
        pushChat({
          sender: 'Refiner',
          text: `✨ สุ่มออฟชั่นหมวกสำเร็จ: ${rolled.label}`,
          type: 'mvp',
        });
      }
      soundEngine.playLevelUp();
      return advanceDailyQuestProgress(
        { ...prev, zeny: prev.zeny - 800, inventory: nextInv },
        'refine_or_enchant',
        1
      );
    });
  };

  const handleAddStat = (key: keyof CoreStats, amount: number | 'max' = 1) => {
    updateSaveAndEngine((prev) => {
      if (prev.statPoints <= 0) return prev;
      const spend =
        amount === 'max' ? prev.statPoints : Math.min(prev.statPoints, Math.max(1, amount));
      if (spend <= 0) return prev;
      return {
        ...prev,
        statPoints: prev.statPoints - spend,
        stats: { ...prev.stats, [key]: prev.stats[key] + spend },
      };
    });
    soundEngine.playClick();
  };

  const handleUpgradeSkill = (skillId: string) => {
    updateSaveAndEngine((prev) => {
      const spPts = prev.skillPoints ?? 0;
      const curLv = prev.skillLevels?.[skillId] ?? 1;
      if (spPts <= 0 || curLv >= 10) return prev;
      return {
        ...prev,
        skillPoints: spPts - 1,
        skillLevels: {
          ...(prev.skillLevels || {}),
          [skillId]: curLv + 1,
        },
      };
    });
    soundEngine.playLevelUp();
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

  const handleEquipWing = (wingId: WingId) => {
    updateSaveAndEngine((prev) => ({
      ...prev,
      equippedWingId: wingId,
      customization: { ...prev.customization, wings: wingId },
    }));
    soundEngine.playClick();
  };

  const handleClassChange = () => {
    updateSaveAndEngine((prev) => {
      if ((prev.jobTier ?? 1) !== 1 || prev.baseLv < 30 || prev.jobLv < 20) return prev;
      const nextMaxJob = calcMaxJobExp(prev.jobLv, 2);
      const nextDerived = computeDerivedStats(
        prev.customization.job,
        prev.baseLv,
        prev.stats,
        prev.inventory,
        prev.equippedWeaponId,
        prev.equippedHeadgearId,
        false,
        prev.equippedCardIds || [],
        {
          jobTier: 2,
          rebirthCount: prev.rebirthCount ?? 0,
          equippedArmorId: prev.equippedArmorId ?? null,
          equippedWingId: prev.equippedWingId ?? 'none',
          equippedPetId: prev.equippedPetId ?? 'none',
          weaponCardSlots: prev.weaponCardSlots || [],
          armorCardSlots: prev.armorCardSlots || [],
          handbook: prev.handbook,
          isCastleLord: prev.isCastleLord,
        }
      );
      const title = getJobDisplayTitle(prev.customization.job, 2);
      pushChat({
        sender: 'Valkyrie',
        text: `👑 ยินดีด้วย! คุณเปลี่ยนอาชีพเป็นคลาส 2 "${title}" สำเร็จ! รับ +20 Stat Points และปลดล็อกสกิล [Q]!`,
        type: 'mvp',
      });
      soundEngine.playLevelUp();
      return {
        ...prev,
        jobTier: 2,
        customization: { ...prev.customization, jobTier: 2 },
        statPoints: prev.statPoints + 20,
        maxJobExp: nextMaxJob,
        hp: nextDerived.maxHp,
        sp: nextDerived.maxSp,
      };
    });
  };

  const handleRebirth = () => {
    updateSaveAndEngine((prev) => {
      if ((prev.jobTier ?? 1) < 2 || prev.baseLv < 60 || prev.jobLv < 30) return prev;
      const nextRebirth = (prev.rebirthCount ?? 0) + 1;
      const resetStats = { ...JOB_INFO[prev.customization.job].baseStats };
      const bonusStatPoints = 35 * nextRebirth + 10;
      const nextDerived = computeDerivedStats(
        prev.customization.job,
        1,
        resetStats,
        prev.inventory,
        prev.equippedWeaponId,
        prev.equippedHeadgearId,
        false,
        prev.equippedCardIds || [],
        {
          jobTier: 3,
          rebirthCount: nextRebirth,
          equippedArmorId: prev.equippedArmorId ?? null,
          equippedWingId: prev.equippedWingId ?? 'none',
          equippedPetId: prev.equippedPetId ?? 'none',
          weaponCardSlots: prev.weaponCardSlots || [],
          armorCardSlots: prev.armorCardSlots || [],
          handbook: prev.handbook,
          isCastleLord: prev.isCastleLord,
        }
      );
      const title = getJobDisplayTitle(prev.customization.job, 3);
      pushChat({
        sender: 'Valkyrie',
        text: `✨ จุติสำเร็จ! คุณเกิดใหม่เป็น High Class "${title}" (Rebirth #${nextRebirth}) พร้อมออร่าทองและปลดล็อกท่าไม้ตาย [E]!`,
        type: 'mvp',
      });
      soundEngine.playLevelUp();
      return {
        ...prev,
        jobTier: 3,
        rebirthCount: nextRebirth,
        customization: { ...prev.customization, jobTier: 3 },
        baseLv: 1,
        jobLv: 1,
        exp: 0,
        maxExp: calcMaxExp(1, nextRebirth),
        jobExp: 0,
        maxJobExp: calcMaxJobExp(1, 3),
        stats: resetStats,
        statPoints: bonusStatPoints,
        hp: nextDerived.maxHp,
        sp: nextDerived.maxSp,
      };
    });
  };

  const handleSwitchJobClass = (newJob: JobClass) => {
    const updated = engineRef.current?.switchJobClass(newJob);
    if (updated) {
      saveRef.current = updated;
      setSaveState(updated);
      persistSave(updated);
      soundEngine.playLevelUp();
    }
  };

  const handleBuyPet = (petId: PetId) => {
    const def = PETS.find((p) => p.id === petId);
    if (!def || def.id === 'none') return;
    updateSaveAndEngine((prev) => {
      const owned = prev.unlockedPets || [];
      if (owned.includes(petId) || prev.zeny < def.price) return prev;
      pushChat({ sender: 'Pet', text: `🐾 รับเลี้ยง ${def.thaiName} สำเร็จ!`, type: 'loot' });
      return {
        ...prev,
        zeny: prev.zeny - def.price,
        unlockedPets: [...owned, petId],
        equippedPetId: petId,
      };
    });
    soundEngine.playLevelUp();
  };

  const handleEquipPet = (petId: PetId) => {
    updateSaveAndEngine((prev) => ({ ...prev, equippedPetId: petId }));
    soundEngine.playClick();
  };

  const handleBuyMount = (mountId: MountId) => {
    const def = MOUNTS.find((m) => m.id === mountId);
    if (!def || def.id === 'none') return;
    updateSaveAndEngine((prev) => {
      const owned = prev.unlockedMounts || [];
      if (owned.includes(mountId) || prev.zeny < def.price) return prev;
      pushChat({ sender: 'Mount', text: `🐎 ปลดล็อกสัตว์ขี่ ${def.thaiName} สำเร็จ! กด [G] เพื่อขี่`, type: 'loot' });
      return {
        ...prev,
        zeny: prev.zeny - def.price,
        unlockedMounts: [...owned, mountId],
        equippedMountId: mountId,
        isMounted: true,
      };
    });
    soundEngine.playLevelUp();
  };

  const handleEquipMount = (mountId: MountId) => {
    updateSaveAndEngine((prev) => ({ ...prev, equippedMountId: mountId, isMounted: true }));
    soundEngine.playClick();
  };

  const handleClaimDailyQuest = (dqId: string) => {
    const dq = DAILY_QUESTS.find((d) => d.id === dqId);
    if (!dq) return;
    updateSaveAndEngine((prev) => {
      const today = getTodayDateKey();
      const dqState =
        prev.dailyQuests?.dateKey === today
          ? prev.dailyQuests
          : { dateKey: today, progress: {}, claimed: {} };
      if ((dqState.progress?.[dqId] ?? 0) < dq.requiredCount || dqState.claimed?.[dqId]) {
        return prev;
      }
      let nextExp = prev.exp + dq.rewardExp;
      let nextLv = prev.baseLv;
      let nextMaxExp = calcMaxExp(nextLv, prev.rebirthCount ?? 0);
      let nextStatPts = prev.statPoints;
      while (nextExp >= nextMaxExp) {
        nextExp -= nextMaxExp;
        nextLv++;
        nextStatPts += 5;
        nextMaxExp = calcMaxExp(nextLv, prev.rebirthCount ?? 0);
      }
      pushChat({
        sender: 'Daily',
        text: `🎁 รับรางวัลภารกิจรายวัน: +${dq.rewardTickets} ตั๋วกาชา, +${dq.rewardZeny}z, +${dq.rewardExp} EXP`,
        type: 'mvp',
      });
      return {
        ...prev,
        exp: nextExp,
        baseLv: nextLv,
        maxExp: nextMaxExp,
        statPoints: nextStatPts,
        zeny: prev.zeny + dq.rewardZeny,
        gachaTickets: (prev.gachaTickets ?? 0) + dq.rewardTickets,
        dailyQuests: {
          ...dqState,
          claimed: { ...dqState.claimed, [dqId]: true },
        },
      };
    });
    soundEngine.playLevelUp();
  };

  const handlePullGacha = (useTicket: boolean) => {
    const totalWeight = GACHA_POOL.reduce((acc, g) => acc + g.weight, 0);
    let roll = Math.random() * totalWeight;
    let picked = GACHA_POOL[0];
    for (const g of GACHA_POOL) {
      roll -= g.weight;
      if (roll <= 0) {
        picked = g;
        break;
      }
    }
    const tpl = ITEM_CATALOG[picked.itemId];
    if (!tpl) return;

    updateSaveAndEngine((prev) => {
      if (useTicket && (prev.gachaTickets ?? 0) <= 0) return prev;
      if (!useTicket && prev.zeny < 1500) return prev;
      const existing = prev.inventory.find((i) => i.id === tpl.id);
      const nextInv = existing
        ? prev.inventory.map((i) => (i.id === tpl.id ? { ...i, quantity: i.quantity + 1 } : i))
        : [...prev.inventory, { ...tpl, quantity: 1 }];
      setLastGachaReward({ item: tpl, label: picked.label });
      pushChat({
        sender: 'Gacha',
        text: `🎰 สุ่มตู้แฟชั่นได้รับ: ${tpl.thaiName}!`,
        type: 'mvp',
      });
      soundEngine.playLevelUp();
      return {
        ...prev,
        gachaTickets: useTicket ? (prev.gachaTickets ?? 1) - 1 : prev.gachaTickets ?? 0,
        zeny: useTicket ? prev.zeny : prev.zeny - 1500,
        inventory: nextInv,
        handbook: recordHandbookItem(prev.handbook, tpl.id, tpl.category),
      };
    });
  };

  const handleBuyGuildWarItem = (shopId: string) => {
    const entry = GUILD_WAR_SHOP.find((e) => e.id === shopId);
    if (!entry) return;
    const tpl = ITEM_CATALOG[entry.itemId];
    if (!tpl) return;
    updateSaveAndEngine((prev) => {
      const curCoins = prev.guildWarCoins ?? 0;
      if (curCoins < entry.costCoins) return prev;
      const existing = prev.inventory.find((i) => i.id === tpl.id);
      const nextInv = existing
        ? prev.inventory.map((i) => (i.id === tpl.id ? { ...i, quantity: i.quantity + 1 } : i))
        : [...prev.inventory, { ...tpl, quantity: 1 }];
      pushChat({
        sender: 'GuildWar',
        text: `🏰 แลกเปลี่ยน ${tpl.thaiName} สำเร็จ (-${entry.costCoins} เหรียญกิลด์วอร์)`,
        type: 'mvp',
      });
      return {
        ...prev,
        guildWarCoins: curCoins - entry.costCoins,
        inventory: nextInv,
        handbook: recordHandbookItem(prev.handbook, tpl.id, tpl.category),
      };
    });
    soundEngine.playLoot();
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
      let nextHb = prev.handbook;
      if (qDef.rewardItemId && ITEM_CATALOG[qDef.rewardItemId]) {
        const rewardTpl = ITEM_CATALOG[qDef.rewardItemId];
        const exists = nextInv.find((i) => i.id === rewardTpl.id);
        nextInv = exists
          ? nextInv.map((i) => (i.id === rewardTpl.id ? { ...i, quantity: i.quantity + 1 } : i))
          : [...nextInv, { ...rewardTpl, quantity: 1 }];
        nextHb = recordHandbookItem(nextHb, rewardTpl.id, rewardTpl.category);
      }
      let nextExp = prev.exp + qDef.rewardExp;
      let nextLv = prev.baseLv;
      let nextMaxExp = calcMaxExp(nextLv, prev.rebirthCount ?? 0);
      let nextStatPts = prev.statPoints;
      while (nextExp >= nextMaxExp) {
        nextExp -= nextMaxExp;
        nextLv++;
        nextStatPts += 5;
        nextMaxExp = calcMaxExp(nextLv, prev.rebirthCount ?? 0);
      }
      return {
        ...prev,
        exp: nextExp,
        baseLv: nextLv,
        maxExp: nextMaxExp,
        statPoints: nextStatPts,
        zeny: prev.zeny + qDef.rewardZeny,
        inventory: nextInv,
        handbook: nextHb,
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
    if (patch.autoBattleMode) {
      engineRef.current?.setAutoBattleMode(patch.autoBattleMode);
    }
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

        {hud?.monsterBars.map((mb) => {
          const elInfo = ELEMENT_INFO[mb.element || 'neutral'];
          return (
            <div
              key={mb.uid}
              style={{ left: mb.x, top: mb.y }}
              className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center"
            >
              <div className="flex items-center gap-1 whitespace-nowrap">
                <span
                  className="px-1 rounded text-[9px] font-bold"
                  style={{ color: elInfo.color, backgroundColor: elInfo.bg }}
                >
                  {elInfo.shortLabel}
                </span>
                <span
                  className={`text-[11px] font-bold drop-shadow ${
                    mb.isMvp ? 'text-amber-300 text-xs' : 'text-white'
                  }`}
                >
                  {mb.name}
                </span>
              </div>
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
          );
        })}

        {/* Floating Damage Numbers (Normal, Elemental +150%, & Classic RO Crit Starburst) */}
        {damages.map((d) => {
          const isRoCrit = d.isCrit && !d.isHeal;
          return (
            <div
              key={d.id}
              style={{ left: d.x, top: d.y }}
              className={`absolute pointer-events-none select-none text-center ${
                isRoCrit ? 'animate-dmg-crit z-20' : 'animate-dmg-normal z-10'
              }`}
            >
              {isRoCrit ? (
                <div className="relative inline-flex items-center justify-center px-4 py-1.5">
                  <svg
                    viewBox="0 0 180 94"
                    className="absolute inset-0 w-full h-full scale-[1.45] pointer-events-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id={`critBurst-${d.id}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#fb923c" />
                        <stop offset="48%" stopColor="#ef4444" />
                        <stop offset="100%" stopColor="#b91c1c" />
                      </linearGradient>
                    </defs>
                    <polygon
                      points="90,2 106,25 139,6 132,33 176,28 145,48 178,66 136,66 149,91 108,73 90,92 72,73 31,91 44,66 2,66 35,48 4,28 48,33 41,6 74,25"
                      fill={`url(#critBurst-${d.id})`}
                      stroke="#180402"
                      strokeWidth="3.2"
                      strokeLinejoin="miter"
                    />
                  </svg>
                  <div className="relative z-10 flex flex-col items-center leading-none">
                    {(d.isElementAdv || d.skillLabel) && (
                      <span className="text-[9px] font-extrabold tracking-wide text-amber-100 uppercase drop-shadow-[0_1px_1px_#000] mb-0.5">
                        {d.isElementAdv ? 'WEAKNESS +150%' : d.skillLabel}
                      </span>
                    )}
                    <span className="font-mono-num font-extrabold text-2xl sm:text-3xl crit-ro-number tracking-tight">
                      {d.amount.toLocaleString()}
                    </span>
                  </div>
                </div>
              ) : (
                <>
                  {d.isElementAdv && !d.isHeal && (
                    <div className="text-[9px] font-extrabold tracking-wide text-orange-300 uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                      WEAKNESS +150%!
                    </div>
                  )}
                  <div
                    className={`font-mono-num font-extrabold leading-none ${
                      d.isHeal && d.amount === 0
                        ? 'text-base sm:text-lg text-sky-300 drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]'
                        : d.isHeal
                          ? 'text-lg heal-text-gradient'
                          : d.isElementAdv
                            ? 'text-lg sm:text-xl text-orange-300 drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)]'
                            : 'text-sm sm:text-base normal-dmg-text'
                    }`}
                  >
                    {d.isHeal && d.amount === 0
                      ? d.skillLabel || 'EVADED!'
                      : d.isHeal
                        ? `+${d.amount.toLocaleString()}`
                        : d.amount.toLocaleString()}
                  </div>
                </>
              )}
            </div>
          );
        })}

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

      {/* TOP-LEFT HUD: Compact Profile, HP/SP/EXP & 3-Player Party Bars */}
      <div className="absolute top-2.5 left-2.5 z-20 flex flex-col gap-1.5 w-[205px] sm:w-[224px] pointer-events-auto">
        <div className="ro-panel rounded-xl p-2">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-400/70 flex items-center justify-center shrink-0">
                {saveState.customization.job === 'swordsman' ? (
                  <Shield className="w-4 h-4 text-rose-400" />
                ) : saveState.customization.job === 'archer' ? (
                  <Crosshair className="w-4 h-4 text-emerald-400" />
                ) : saveState.customization.job === 'mage' ? (
                  <Sparkles className="w-4 h-4 text-sky-400" />
                ) : saveState.customization.job === 'monk' ? (
                  <Flame className="w-4 h-4 text-orange-400" />
                ) : saveState.customization.job === 'assassin' ? (
                  <Swords className="w-4 h-4 text-purple-400" />
                ) : (
                  <Crown className="w-4 h-4 text-amber-300" />
                )}
              </div>
              <div className="min-w-0">
                <div className="font-bold text-xs text-white truncate flex items-center gap-1 leading-tight">
                  <span className="truncate">{saveState.customization.name}</span>
                  {(saveState.rebirthCount ?? 0) > 0 && (
                    <span className="px-1 rounded bg-amber-400/25 text-amber-300 text-[9px] font-bold shrink-0">
                      R{saveState.rebirthCount}
                    </span>
                  )}
                  {saveState.isCastleLord && (
                    <span title="เจ้าปราสาท" className="inline-flex shrink-0">
                      <Crown className="w-3 h-3 text-amber-300" />
                    </span>
                  )}
                </div>
                <div className="text-[9px] text-sky-300 font-semibold truncate leading-tight">
                  {getJobDisplayTitle(saveState.customization.job, saveState.jobTier ?? 1)}
                </div>
                <div className="text-[10px] text-amber-300 font-mono-num leading-tight">
                  Lv.{hud?.baseLv ?? saveState.baseLv} · Job {hud?.jobLv ?? saveState.jobLv}
                </div>
              </div>
            </div>
            <div className="text-right font-mono-num text-[10px] text-amber-300 font-bold shrink-0">
              {(hud?.zeny ?? saveState.zeny).toLocaleString()}z
            </div>
          </div>

          {/* HP / SP / EXP */}
          <div className="mt-1.5 flex flex-col gap-1">
            <div>
              <div className="flex justify-between text-[9px] font-mono-num text-slate-300 leading-none mb-0.5">
                <span className="font-bold text-emerald-300">HP</span>
                <span>
                  {hud?.hp ?? Math.round(saveState.hp)} / {hud?.maxHp ?? 1000}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-950/95 overflow-hidden border border-emerald-400/35">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-green-400 to-lime-300"
                  style={{ width: `${hpPct}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[9px] font-mono-num text-slate-300 leading-none mb-0.5">
                <span className="font-bold text-sky-300">SP</span>
                <span>
                  {hud?.sp ?? Math.round(saveState.sp)} / {hud?.maxSp ?? 200}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-950/95 overflow-hidden border border-sky-400/35">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-600 via-cyan-400 to-sky-300"
                  style={{ width: `${spPct}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[9px] font-mono-num text-slate-400 leading-none mb-0.5">
                <span className="font-bold text-amber-300">EXP</span>
                <span>{expPct.toFixed(1)}%</span>
              </div>
              <div className="h-1 rounded-full bg-slate-950/95 overflow-hidden border border-amber-400/20">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300"
                  style={{ width: `${expPct}%` }}
                />
              </div>
            </div>
          </div>

          {hud && (hud.activeBuffs.length > 0 || hud.debuffs.length > 0) && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {hud.activeBuffs.map((bf) => (
                <span
                  key={bf.id}
                  className="px-1.5 py-0.5 rounded bg-slate-900/90 border border-amber-400/40 text-[9px] font-bold font-mono-num leading-none"
                  style={{ color: bf.color }}
                >
                  {bf.label} {Math.ceil(bf.remainingSec)}s
                </span>
              ))}
              {hud.debuffs.map((deb) => (
                <span
                  key={deb.id}
                  title={deb.desc}
                  className="px-1.5 py-0.5 rounded bg-rose-950/90 border border-rose-500/70 text-[9px] font-extrabold font-mono-num leading-none"
                  style={{ color: deb.color }}
                >
                  ⚠ {deb.label} {Math.ceil(deb.remainingSec)}s
                </span>
              ))}
            </div>
          )}
        </div>

        {/* 3-Player Party HUD */}
        <div className="ro-panel rounded-xl p-2 flex flex-col gap-1">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-bold text-slate-200 flex items-center gap-1">
              <Users className="w-3 h-3 text-amber-300" />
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
              <div key={pm.id} className="bg-slate-900/80 rounded-lg px-2 py-1">
                <div className="flex justify-between text-[10px]">
                  <span className="font-semibold text-white truncate">{pm.name}</span>
                  <span className="font-mono-num text-slate-400">Lv.{pm.lv}</span>
                </div>
                <div className="h-1 rounded-full bg-slate-950 mt-0.5 overflow-hidden">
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
              className="w-full py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] text-amber-300 font-semibold cursor-pointer"
            >
              + เรียกเพื่อน AI 2 อาชีพเข้าปาร์ตี้
            </button>
          )}
        </div>

        {/* Smart Clickable Quest Tracker */}
        {(() => {
          const tracked = QUESTS.filter((q) => {
            const st = saveState.quests[q.id]?.status;
            return st === 'active' || st === 'completed' || st === 'available';
          }).slice(0, 2);
          if (tracked.length === 0 && !hud?.navLabel) return null;
          return (
            <div className="ro-panel rounded-xl p-2 flex flex-col gap-1">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-bold text-emerald-300 flex items-center gap-1">
                  <Navigation className="w-3 h-3" />
                  ภารกิจ
                </span>
                {hud?.navLabel && (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.clearAutoPath()}
                    className="text-[9px] text-rose-300 hover:text-rose-200 cursor-pointer"
                  >
                    หยุดนำทาง
                  </button>
                )}
              </div>
              {hud?.navLabel && (
                <div className="text-[9px] text-sky-300 font-semibold truncate">
                  นำทาง: {hud.navLabel}
                </div>
              )}
              {tracked.map((q) => {
                const qp = saveState.quests[q.id];
                const npc = NPCS.find((n) => n.id === q.npcId);
                const status = qp?.status || 'available';
                const targetMap =
                  status === 'active' && q.targetMapId
                    ? q.targetMapId
                    : npc?.mapId || 'prontera';
                const tx = status === 'active' ? 0 : npc?.x ?? 0;
                const tz = status === 'active' ? 0 : npc?.z ?? 0;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() =>
                      engineRef.current?.startAutoPath(targetMap, tx, tz, q.thaiTitle)
                    }
                    className="text-left bg-slate-900/80 hover:bg-slate-800 border border-slate-700/70 rounded-lg px-2 py-1 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px]">
                      <span className="font-bold text-white truncate">{q.thaiTitle}</span>
                      <span className="font-mono-num text-amber-300 shrink-0">
                        {status === 'completed'
                          ? 'ส่ง!'
                          : status === 'available'
                            ? 'รับเควส'
                            : `${qp?.progress ?? 0}/${q.requiredCount}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          );
        })()}
      </div>

      {/* TOP-CENTER: MVP Raid Boss Bar, Skill Danger Alert, Target Monster HP & Tower/Dungeon */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-none">
        {hud && hud.instanceWave > 0 && (
          <div className="ro-panel px-4 py-1.5 rounded-xl text-xs font-bold text-amber-300">
            ดันเจี้ยนพิเศษ · Wave {hud.instanceWave}/{hud.instanceMaxWaves}
          </div>
        )}

        {hud?.mapId === 'endless_tower' && (
          <div className="ro-panel px-4 py-1.5 rounded-xl flex items-center gap-3 pointer-events-auto border border-purple-400/60">
            <span className="text-xs font-bold text-purple-200 font-mono-num">
              หอคอยร้อยชั้น · Floor {hud.towerFloor ?? saveState.towerFloor ?? 1} / 100
            </span>
            {hud.towerCleared && (
              <button
                type="button"
                onClick={() => engineRef.current?.nextTowerFloor()}
                className="ro-btn-gold px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer flex items-center gap-1"
              >
                <ArrowUpCircle className="w-3.5 h-3.5" />
                ขึ้นชั้นถัดไป (Floor {Math.min(100, (hud.towerFloor ?? 1) + 1)})
              </button>
            )}
          </div>
        )}

        {hud?.mapId === 'guild_war' && hud.guildWar && (
          <div className="ro-panel rounded-xl px-4 py-2.5 w-[310px] sm:w-[400px] border border-rose-400/70 bg-slate-950/90 pointer-events-auto">
            <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
              <div className="flex items-center gap-1.5 text-amber-300">
                <Castle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>War of Emperium</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] ${
                    hud.guildWar.gatesRemaining === 0
                      ? 'bg-emerald-500/25 text-emerald-300'
                      : 'bg-rose-500/25 text-rose-200'
                  }`}
                >
                  {hud.guildWar.gatesRemaining === 0
                    ? 'ปลดโล่หินกิลด์แล้ว!'
                    : `ป้อมด่าน ${hud.guildWar.gatesRemaining}/${hud.guildWar.totalGates}`}
                </span>
              </div>
              <span className="font-mono-num text-amber-200">
                ⏳ {formatCountdown(hud.guildWar.timeRemainingSec)}
              </span>
            </div>

            <div className="mt-1.5">
              <div className="flex justify-between text-[10px] font-mono-num text-slate-300 mb-0.5">
                <span className="font-bold text-amber-200">หินกิลด์ Emperium</span>
                <span>
                  {hud.guildWar.emperiumHp.toLocaleString()} /{' '}
                  {hud.guildWar.emperiumMaxHp.toLocaleString()}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-900 overflow-hidden border border-amber-400/50">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-rose-400"
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(
                        100,
                        (hud.guildWar.emperiumHp / Math.max(1, hud.guildWar.emperiumMaxHp)) * 100
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 mt-2 text-[10px]">
              <span className="text-slate-300 font-mono-num">
                ฝ่ายรับคงเหลือ: <strong className="text-rose-300">{hud.guildWar.defendersAlive}</strong> ·
                กำจัดแล้ว: <strong className="text-emerald-300">{hud.guildWar.defendersDefeated}</strong>
              </span>
              <button
                type="button"
                onClick={() => engineRef.current?.loadMap('prontera', 0, 8)}
                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold cursor-pointer"
              >
                ถอนทัพกลับเมือง
              </button>
            </div>
          </div>
        )}

        {hud?.mvpBossHud && (
          <div className="ro-panel rounded-xl px-4 py-2.5 w-[290px] sm:w-[360px] border border-amber-400/70">
            <div className="flex items-center justify-between gap-2 text-xs font-bold">
              <div className="flex items-center gap-1.5 min-w-0">
                <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                <span
                  className="px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0"
                  style={{
                    color: ELEMENT_INFO[hud.mvpBossHud.element].color,
                    backgroundColor: ELEMENT_INFO[hud.mvpBossHud.element].bg,
                  }}
                >
                  {ELEMENT_INFO[hud.mvpBossHud.element].thaiName}
                </span>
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
          <div className="ro-panel rounded-xl px-4 py-2 min-w-[230px]">
            <div className="flex items-center justify-between gap-2 text-xs font-bold">
              <div className="flex items-center gap-1.5">
                <span
                  className="px-1.5 py-0.5 rounded text-[10px]"
                  style={{
                    color: ELEMENT_INFO[hud.targetInfo.element].color,
                    backgroundColor: ELEMENT_INFO[hud.targetInfo.element].bg,
                  }}
                >
                  {ELEMENT_INFO[hud.targetInfo.element].thaiName}
                </span>
                <span className="text-white">{hud.targetInfo.name}</span>
              </div>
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

      {/* TOP-RIGHT HUD: Compact Mini-Map, MVP Countdown & Quick Feature Buttons */}
      <div className="absolute top-2.5 right-2.5 z-20 flex flex-col items-end gap-1.5 pointer-events-auto">
        <div className="ro-panel rounded-xl p-2 w-[160px] sm:w-[178px]">
          <div className="flex items-center justify-between gap-1 text-[10px] mb-1">
            <span className="font-bold text-amber-300 truncate">{curMap.thaiName}</span>
            <button
              onClick={() => setModal('worldmap')}
              className="p-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 cursor-pointer"
              title="แผนที่โลก (M)"
            >
              <MapIcon className="w-3 h-3" />
            </button>
          </div>

          {/* Clickable Radar Mini-Map */}
          <div
            onPointerDown={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const nx = (e.clientX - rect.left) / rect.width - 0.5;
              const nz = (e.clientY - rect.top) / rect.height - 0.5;
              const wx = (nx / 0.46) * curMap.bounds;
              const wz = (nz / 0.46) * curMap.bounds;
              engineRef.current?.moveToWorldPoint(wx, wz);
            }}
            title="คลิกบนมินิแมพเพื่อสั่งเดินอัตโนมัติ"
            className="w-full h-20 sm:h-24 rounded-lg bg-slate-950/90 border border-slate-700/80 relative overflow-hidden cursor-crosshair"
          >
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#94a3b8_1px,transparent_1px)] [background-size:12px_12px]" />
            {hud?.minimapBlips.map((b, i) => {
              const leftPct = Math.max(4, Math.min(96, 50 + b.x * 46));
              const topPct = Math.max(4, Math.min(96, 50 + b.z * 46));
              const color =
                b.type === 'player'
                  ? 'bg-emerald-400 w-2 h-2 z-10 border border-white'
                  : b.type === 'mvp'
                    ? 'bg-amber-400 w-2 h-2 z-10'
                    : b.type === 'portal'
                      ? 'bg-sky-400 w-1.5 h-1.5'
                      : b.type === 'npc'
                        ? 'bg-lime-300 w-1.5 h-1.5'
                        : b.type === 'ally'
                          ? 'bg-cyan-300 w-1.5 h-1.5'
                          : 'bg-rose-500 w-1.5 h-1.5';
              return (
                <div
                  key={i}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none ${color}`}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[9px] text-slate-400 mt-1">
            <span>{hud?.timeOfDayLabel || 'กลางวัน'}</span>
            <span className="font-mono-num">{curMap.levelRange}</span>
          </div>
        </div>

        {/* MVP Boss 5-Minute Countdown Widget */}
        <div className="ro-panel rounded-xl px-2.5 py-1.5 w-[160px] sm:w-[178px] flex flex-col gap-1">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-bold text-amber-300 flex items-center gap-1">
              <Flame className="w-3 h-3 text-orange-400" />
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
            className="w-full py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-200 text-[10px] font-bold cursor-pointer truncate px-1"
          >
            {hud?.mvpAliveName ? `สู้: ${hud.mvpAliveName}` : 'วาร์ปล่าบอส MVP ทันที'}
          </button>
        </div>

        {/* Compact Quick Feature Grid */}
        <div className="ro-panel rounded-xl p-1 w-[160px] sm:w-[178px] grid grid-cols-3 gap-1 text-[9px]">
          <button
            type="button"
            onClick={() => setModal('class_change')}
            className="relative py-1 px-0.5 rounded-lg bg-slate-900/75 hover:bg-slate-800/90 border border-amber-400/35 text-amber-200 font-bold flex flex-col items-center gap-0.5 cursor-pointer"
            title="เปลี่ยนอาชีพคลาส 2 & จุติ Rebirth"
          >
            <span className="w-5 h-5 rounded-full bg-amber-500/20 border border-amber-400/60 flex items-center justify-center">
              <Crown className="w-3 h-3 text-amber-300" />
            </span>
            <span>อาชีพ/จุติ</span>
            {(((saveState.jobTier ?? 1) === 1 && saveState.baseLv >= 30 && saveState.jobLv >= 20) ||
              ((saveState.jobTier ?? 1) >= 2 && saveState.baseLv >= 60 && saveState.jobLv >= 30)) && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-rose-500 border border-white" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setModal('tower')}
            className="py-1 px-0.5 rounded-lg bg-slate-900/75 hover:bg-slate-800/90 border border-purple-400/35 text-purple-200 font-bold flex flex-col items-center gap-0.5 cursor-pointer"
            title="หอคอยร้อยชั้น 100F"
          >
            <span className="w-5 h-5 rounded-full bg-purple-500/20 border border-purple-400/60 flex items-center justify-center">
              <Layers className="w-3 h-3 text-purple-300" />
            </span>
            <span>หอคอย</span>
          </button>
          <button
            type="button"
            onClick={() => setModal('daily_gacha')}
            className="relative py-1 px-0.5 rounded-lg bg-slate-900/75 hover:bg-slate-800/90 border border-pink-400/35 text-pink-200 font-bold flex flex-col items-center gap-0.5 cursor-pointer"
            title="ภารกิจรายวัน & ตู้กาชา"
          >
            <span className="w-5 h-5 rounded-full bg-pink-500/20 border border-pink-400/60 flex items-center justify-center">
              <Gift className="w-3 h-3 text-pink-300" />
            </span>
            <span>รายวัน/กาชา</span>
            {(saveState.gachaTickets ?? 0) > 0 && (
              <span className="absolute -top-0.5 -right-0.5 px-1 rounded bg-pink-500 text-[8px] font-mono-num text-white">
                {saveState.gachaTickets}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setModal('pets_mounts')}
            className="py-1 px-0.5 rounded-lg bg-slate-900/75 hover:bg-slate-800/90 border border-emerald-400/35 text-emerald-200 font-bold flex flex-col items-center gap-0.5 cursor-pointer"
            title="สัตว์เลี้ยง & สัตว์ขี่"
          >
            <span className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-400/60 flex items-center justify-center">
              <Heart className="w-3 h-3 text-emerald-300" />
            </span>
            <span>สัตว์เลี้ยง</span>
          </button>
          <button
            type="button"
            onClick={() => setModal('leveling_guide')}
            className="py-1 px-0.5 rounded-lg bg-slate-900/75 hover:bg-slate-800/90 border border-sky-400/35 text-sky-200 font-bold flex flex-col items-center gap-0.5 cursor-pointer"
            title="คู่มือแนะนำจุดเก็บเลเวล"
          >
            <span className="w-5 h-5 rounded-full bg-sky-500/20 border border-sky-400/60 flex items-center justify-center">
              <Compass className="w-3 h-3 text-sky-300" />
            </span>
            <span>เก็บเวล</span>
          </button>
          <button
            type="button"
            onClick={() => setModal('handbook')}
            className="py-1 px-0.5 rounded-lg bg-slate-900/75 hover:bg-slate-800/90 border border-slate-500/45 text-slate-200 font-bold flex flex-col items-center gap-0.5 cursor-pointer"
            title="สมุดสะสมผจญภัย"
          >
            <span className="w-5 h-5 rounded-full bg-amber-500/15 border border-amber-300/45 flex items-center justify-center">
              <BookOpen className="w-3 h-3 text-amber-200" />
            </span>
            <span>สมุดสะสม</span>
          </button>
          <button
            type="button"
            onClick={() => setModal('guild_war')}
            className="col-span-3 relative py-1 px-2 rounded-lg bg-gradient-to-r from-rose-950/90 via-red-900/75 to-amber-900/75 hover:brightness-110 border border-amber-400/55 text-amber-200 font-extrabold flex items-center justify-center gap-1 cursor-pointer text-[10px]"
            title="กิลด์วอร์ชิงปราสาท 3 vs 50 (War of Emperium)"
          >
            <Swords className="w-3 h-3 text-rose-300" />
            <span>กิลด์วอร์ 3v50 (WoE)</span>
            {(saveState.guildWarCoins ?? 0) > 0 && (
              <span className="px-1 rounded bg-amber-400/25 border border-amber-300/60 text-[8px] font-mono-num text-amber-200">
                {saveState.guildWarCoins}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* BOTTOM-LEFT: Compact Chat Log & Mobile Joystick */}
      <div className="absolute bottom-2.5 left-2.5 z-20 flex flex-col items-start gap-1.5 pointer-events-auto">
        {showMobileHud && (
          <MobileJoystick
            onChange={(x, y) => {
              engineRef.current?.setJoystick(x, y);
            }}
          />
        )}

        <div className="ro-panel rounded-xl w-[210px] sm:w-[250px] overflow-hidden hidden sm:block">
          <div className="flex items-center justify-between px-2.5 py-1 bg-slate-900/90 border-b border-slate-700/60 text-[10px]">
            <span className="font-bold text-slate-300">บันทึกการผจญภัย</span>
            <button
              onClick={() => setChatCollapsed((c) => !c)}
              className="text-amber-300 hover:text-amber-200 cursor-pointer"
            >
              {chatCollapsed ? 'ขยาย' : 'ย่อ'}
            </button>
          </div>
          {!chatCollapsed && (
            <div className="p-2 h-20 overflow-y-auto flex flex-col gap-0.5 text-[10px] leading-snug">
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

      {/* BOTTOM-CENTER: Slim Stacked Utility Bar + Compact Skill/Potion Hotbar (Zero Overlap) */}
      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1 pointer-events-auto max-w-[96vw]">
        <div className="flex flex-wrap items-center justify-center gap-1">
          <div className="ro-panel rounded-lg px-2 py-0.5 flex items-center gap-0.5 text-[9px]">
            <span className="text-slate-300 font-bold mr-0.5">เคลือบธาตุ:</span>
            {ELEMENT_ORDER.map((el) => {
              const info = ELEMENT_INFO[el];
              const active = (saveState.activeArrowElement ?? 'neutral') === el;
              return (
                <button
                  key={el}
                  type="button"
                  title={`เคลือบธาตุ${info.thaiName} (ตีชนะทาง +150%)`}
                  onClick={() => updateSaveAndEngine((p) => ({ ...p, activeArrowElement: el }))}
                  className={`px-1.5 py-0.5 rounded font-bold cursor-pointer border ${
                    active ? 'border-white scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                  style={{ color: info.color, backgroundColor: info.bg }}
                >
                  {info.shortLabel}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setModal('element_table')}
              title="ดูตารางธาตุแพ้-ชนะ และจุดอ่อนบอส MVP"
              className="ml-0.5 px-1.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-200 font-bold cursor-pointer"
            >
              ตารางธาตุ
            </button>
          </div>

          {/* Slim Auto Utility Toggles */}
          <div className="ro-panel rounded-lg px-1.5 py-0.5 flex items-center gap-1 text-[9px]">
            <button
              type="button"
              onClick={() =>
                handleUpdateSettings({
                  autoBattleMode:
                    (saveState.settings.autoBattleMode ?? 'roam') === 'roam' ? 'stay' : 'roam',
                })
              }
              title="สลับโหมดบอท: เดินทั่วแมพ vs อยู่กับที่"
              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 font-bold text-slate-200 cursor-pointer"
            >
              {(saveState.settings.autoBattleMode ?? 'roam') === 'roam' ? 'ทั่วแมพ' : 'อยู่กับที่'}
            </button>
            <button
              type="button"
              onClick={() => handleUpdateSettings({ autoHealHp: !saveState.settings.autoHealHp })}
              className={`px-1.5 py-0.5 rounded font-bold cursor-pointer flex items-center gap-0.5 ${
                saveState.settings.autoHealHp
                  ? 'bg-rose-600/35 text-rose-200 border border-rose-400/50'
                  : 'bg-slate-900 text-slate-500'
              }`}
              title={`ออโต้ฮีล HP เมื่อต่ำกว่า ${saveState.settings.autoHealHpPct ?? 65}%`}
            >
              <Heart className="w-2.5 h-2.5" />
              AutoHP
            </button>
            <button
              type="button"
              onClick={() => handleUpdateSettings({ autoHealSp: !saveState.settings.autoHealSp })}
              className={`px-1.5 py-0.5 rounded font-bold cursor-pointer flex items-center gap-0.5 ${
                saveState.settings.autoHealSp
                  ? 'bg-sky-600/35 text-sky-200 border border-sky-400/50'
                  : 'bg-slate-900 text-slate-500'
              }`}
              title={`ออโต้เติม SP เมื่อต่ำกว่า ${saveState.settings.autoHealSpPct ?? 40}%`}
            >
              <Zap className="w-2.5 h-2.5" />
              AutoSP
            </button>
            <button
              type="button"
              onClick={() => handleUpdateSettings({ autoSellJunk: !saveState.settings.autoSellJunk })}
              className={`px-1.5 py-0.5 rounded font-bold cursor-pointer flex items-center gap-0.5 ${
                saveState.settings.autoSellJunk
                  ? 'bg-amber-600/35 text-amber-200 border border-amber-400/50'
                  : 'bg-slate-900 text-slate-500'
              }`}
              title="ขายขยะอัตโนมัติ (Auto-Sell Junk)"
            >
              <Backpack className="w-2.5 h-2.5" />
              AutoSell
            </button>
          </div>
        </div>

        <div className="ro-panel rounded-xl px-2 py-1.5 flex items-center gap-1 max-w-[96vw] overflow-x-auto">
          {skills.map((sk) => {
            const cd = hud?.skillCooldowns[sk.id] || 0;
            const locked = (sk.requiredTier ?? 1) > (saveState.jobTier ?? 1);
            const keyLabel = getSkillKeyLabel(sk.hotkey);
            return (
              <button
                key={sk.id}
                disabled={locked}
                onClick={() => engineRef.current?.triggerSkill(sk.hotkey)}
                title={
                  locked
                    ? `${sk.thaiName} (ปลดล็อก Class ${sk.requiredTier})`
                    : `${sk.thaiName} (SP ${sk.spCost})`
                }
                className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-lg border flex flex-col items-center justify-center shrink-0 overflow-hidden ${
                  locked
                    ? 'bg-slate-950/70 border-slate-800 opacity-45 cursor-not-allowed'
                    : 'bg-slate-900 border-amber-400/50 hover:border-amber-300 cursor-pointer'
                }`}
              >
                <span className="absolute top-0.5 left-1 font-mono-num text-[8px] text-slate-400 leading-none">
                  {keyLabel}
                </span>
                <Zap className="w-4 h-4" style={{ color: sk.color }} />
                <span className="text-[8px] font-bold text-slate-200 truncate max-w-[34px] leading-none mt-0.5">
                  {locked ? `C${sk.requiredTier}` : sk.name.split(' ')[0]}
                </span>
                {cd > 0 && !locked && (
                  <div className="absolute inset-0 bg-black/75 flex items-center justify-center font-mono-num text-[10px] font-bold text-amber-300">
                    {cd.toFixed(1)}
                  </div>
                )}
              </button>
            );
          })}

          <div className="w-px h-7 bg-slate-700 mx-0.5 shrink-0" />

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
                className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-lg border flex flex-col items-center justify-center shrink-0 cursor-pointer ${
                  qty > 0
                    ? 'bg-slate-900 border-slate-600 hover:border-amber-300'
                    : 'bg-slate-950/60 border-slate-800 opacity-50'
                }`}
              >
                <span className="absolute top-0.5 left-1 font-mono-num text-[8px] text-slate-400 leading-none">
                  {keyNum}
                </span>
                <span className="text-[9px] font-bold leading-none mt-1" style={{ color: col }}>
                  {label}
                </span>
                <span className="font-mono-num text-[9px] text-slate-300 leading-none mt-0.5">
                  x{qty}
                </span>
              </button>
            );
          })}

          {/* Mount Toggle (G) */}
          <button
            type="button"
            onClick={() => {
              if ((saveState.equippedMountId ?? 'none') === 'none') {
                setModal('pets_mounts');
              } else {
                engineRef.current?.toggleMount();
              }
            }}
            className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-lg border flex flex-col items-center justify-center shrink-0 cursor-pointer ${
              hud?.isMounted || saveState.isMounted
                ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                : 'bg-slate-900 border-slate-700 text-slate-300'
            }`}
            title="ขี่/ลงสัตว์ขี่ (+40% ความเร็ว) [G]"
          >
            <span className="absolute top-0.5 left-1 font-mono-num text-[8px] text-slate-400 leading-none">
              G
            </span>
            <Wind className="w-3.5 h-3.5 mt-0.5" />
            <span className="text-[8px] font-bold leading-none mt-0.5">ขี่</span>
          </button>

          {/* Slot 9: Auto-Battle Toggle */}
          <button
            onClick={() => handleUpdateSettings({ autoBattle: !saveState.settings.autoBattle })}
            className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-lg border flex flex-col items-center justify-center shrink-0 cursor-pointer ${
              saveState.settings.autoBattle
                ? 'bg-emerald-600/30 border-emerald-400 text-emerald-200'
                : 'bg-slate-900 border-slate-700 text-slate-300'
            }`}
            title="เปิด/ปิดบอทฟาร์ม + ใช้สกิลอัตโนมัติ (9)"
          >
            <span className="absolute top-0.5 left-1 font-mono-num text-[8px] text-slate-400 leading-none">
              9
            </span>
            <Bot className="w-4 h-4 mt-0.5" />
            <span className="text-[8px] font-bold leading-none mt-0.5">AUTO</span>
          </button>
        </div>
      </div>

      {/* BOTTOM-RIGHT: Compact Attack/Skill Cluster & System Menu Buttons */}
      <div className="absolute bottom-2.5 right-2.5 z-20 flex flex-col items-end gap-2 pointer-events-auto">
        {/* Compact Menu Strip */}
        <div className="ro-panel rounded-xl p-1 flex flex-wrap justify-end gap-0.5 max-w-[235px]">
          <button
            onClick={() => setModal('status')}
            className="relative p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="สเตตัส (C)"
          >
            <UserCheck className="w-3.5 h-3.5 text-amber-300" />
            {(hud?.statPoints ?? saveState.statPoints) > 0 && (
              <span className="absolute -top-1 -right-1 px-1 rounded bg-rose-600 text-[8px] font-mono-num font-bold text-white">
                {hud?.statPoints ?? saveState.statPoints}
              </span>
            )}
          </button>
          <button
            onClick={() => setModal('skills')}
            className="relative p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="อัพเลเวลสกิล Job (K)"
          >
            <Zap className="w-3.5 h-3.5 text-yellow-300" />
            {(hud?.skillPoints ?? saveState.skillPoints ?? 0) > 0 && (
              <span className="absolute -top-1 -right-1 px-1 rounded bg-sky-500 text-[8px] font-mono-num font-bold text-white">
                {hud?.skillPoints ?? saveState.skillPoints ?? 0}
              </span>
            )}
          </button>
          <button
            onClick={() => setModal('inventory')}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="กระเป๋า (I)"
          >
            <Backpack className="w-3.5 h-3.5 text-emerald-300" />
          </button>
          <button
            onClick={() => setModal('fashion')}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="แต่งตัว (V)"
          >
            <Shirt className="w-3.5 h-3.5 text-pink-300" />
          </button>
          <button
            onClick={() => setModal('dungeon')}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="ดันเจี้ยนพิเศษ"
          >
            <Skull className="w-3.5 h-3.5 text-purple-300" />
          </button>
          <button
            onClick={() => setModal('worldmap')}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="แผนที่โลก (M)"
          >
            <Compass className="w-3.5 h-3.5 text-sky-300" />
          </button>
          <button
            onClick={() => setModal('element_table')}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="ตารางธาตุแพ้-ชนะ"
          >
            <Flame className="w-3.5 h-3.5 text-orange-400" />
          </button>
          <button
            onClick={() => setModal('guide')}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="คู่มือเกม"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-200" />
          </button>
          <button
            onClick={() =>
              handleUpdateSettings({
                bgmEnabled: !saveState.settings.bgmEnabled,
                sfxEnabled: !saveState.settings.bgmEnabled,
              })
            }
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="เปิด/ปิดเสียง"
          >
            {saveState.settings.bgmEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-slate-500" />
            )}
          </button>
          <button
            onClick={() => setModal('settings')}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="ตั้งค่ากราฟิก"
          >
            <Settings className="w-3.5 h-3.5 text-slate-300" />
          </button>
        </div>

        {/* Circular Dodge, Attack & Skill Cluster */}
        <div className="flex items-end gap-1.5">
          <div className="flex gap-1 mb-0.5">
            <button
              onClick={() => engineRef.current?.triggerDodge()}
              className="relative w-10 h-10 rounded-full ro-panel border-2 border-sky-400/85 flex flex-col items-center justify-center cursor-pointer overflow-hidden active:scale-95 shadow-lg"
              title="พุ่งหลบสกิลบอส (Shift)"
            >
              <Wind className="w-3.5 h-3.5 text-sky-300" />
              <span className="text-[7px] font-bold text-sky-200 leading-none">Shift</span>
              {(hud?.dodgeCooldown ?? 0) > 0 && (
                <div className="absolute inset-0 bg-black/75 flex items-center justify-center font-mono-num text-[10px] font-bold text-sky-300">
                  {(hud?.dodgeCooldown ?? 0).toFixed(1)}
                </div>
              )}
            </button>
            {skills
              .filter((sk) => (sk.requiredTier ?? 1) <= (saveState.jobTier ?? 1))
              .slice(0, 3)
              .map((sk) => {
                const cd = hud?.skillCooldowns[sk.id] || 0;
                return (
                  <button
                    key={sk.id}
                    onClick={() => engineRef.current?.triggerSkill(sk.hotkey)}
                    className="relative w-10 h-10 rounded-full ro-panel border-2 border-amber-400/75 flex items-center justify-center cursor-pointer overflow-hidden active:scale-95 shadow-lg"
                    title={sk.thaiName}
                  >
                    <Zap className="w-4 h-4" style={{ color: sk.color }} />
                    {cd > 0 && (
                      <div className="absolute inset-0 bg-black/75 flex items-center justify-center font-mono-num text-[10px] font-bold text-amber-300">
                        {Math.ceil(cd)}
                      </div>
                    )}
                  </button>
                );
              })}
          </div>
          <button
            onClick={() => engineRef.current?.triggerBasicAttack()}
            className="w-[58px] h-[58px] rounded-full ro-btn-gold border-2 border-amber-200 flex flex-col items-center justify-center cursor-pointer active:scale-95"
            title="โจมตี (Space)"
          >
            <Sword className="w-6 h-6" />
            <span className="text-[9px] font-extrabold leading-none">โจมตี</span>
          </button>
        </div>
      </div>

      {/* All Modals */}
      <GameModals
        modal={modal}
        onClose={() => setModal(null)}
        saveState={saveState}
        activeNpcId={activeNpcId}
        mvpResult={mvpResult}
        partyMembers={hud?.partyMembers || []}
        aiPartyEnabled={aiPartyEnabled}
        roomCode={roomCode}
        onTeleportMap={(mId: MapId) => {
          const spawnZ = mId === 'prontera' ? 8 : 0;
          engineRef.current?.loadMap(mId, 0, spawnZ);
          const live = engineRef.current?.getSaveState();
          if (live) {
            const updated: SaveState = { ...live, mapId: mId };
            saveRef.current = updated;
            setSaveState(updated);
            persistSave(updated);
          }
        }}
        onStartAutoPath={(mapId, x, z, label) => {
          engineRef.current?.startAutoPath(mapId, x, z, label);
        }}
        onUseItem={handleUseItem}
        onEquipItem={handleEquipItem}
        onSellItem={handleSellItem}
        onSellAllJunk={handleSellAllJunk}
        onBuyItem={handleBuyItem}
        onRefineItem={handleRefineItem}
        onEnchantItem={handleEnchantItem}
        onSocketCard={handleSocketCard}
        onUnsocketCard={handleUnsocketCard}
        onAddStat={handleAddStat}
        onUpgradeSkill={handleUpgradeSkill}
        onOpenSkills={() => setModal('skills')}
        onOpenClassChange={() => setModal('class_change')}
        onOpenTower={() => setModal('tower')}
        onUpdateCustomization={handleUpdateCustomization}
        onEquipWing={handleEquipWing}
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
        onClassChange={handleClassChange}
        onRebirth={handleRebirth}
        onNextTowerFloor={() => engineRef.current?.nextTowerFloor()}
        onBuyPet={handleBuyPet}
        onEquipPet={handleEquipPet}
        onBuyMount={handleBuyMount}
        onEquipMount={handleEquipMount}
        onToggleMount={() => engineRef.current?.toggleMount()}
        onClaimDailyQuest={handleClaimDailyQuest}
        onPullGacha={handlePullGacha}
        lastGachaReward={lastGachaReward}
        guildWarResult={guildWarResult}
        onEnterGuildWar={() => engineRef.current?.enterGuildWar()}
        onBuyGuildWarItem={handleBuyGuildWarItem}
        onExitGuildWarToTown={() => engineRef.current?.loadMap('prontera', 0, 8)}
        onSwitchJob={handleSwitchJobClass}
        onSelectElement={(el) => updateSaveAndEngine((p) => ({ ...p, activeArrowElement: el }))}
      />
    </div>
  );
};
