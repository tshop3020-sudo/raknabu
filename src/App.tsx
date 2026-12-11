/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Component, ErrorInfo, ReactNode, useEffect, useState } from 'react';
import { CharacterCreator } from './components/CharacterCreator';
import { GameView } from './components/GameView';
import {
  calcMaxExp,
  calcMaxJobExp,
  createInitialSaveState,
  getTodayDateKey,
  ITEM_CATALOG,
  SAVE_STORAGE_KEY,
  SKILLS_BY_JOB,
} from './game/data';
import { CharacterCustomization, SaveState } from './game/types';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class GameErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Unknown rendering error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Game runtime error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-[#0b1020] text-slate-100 p-6">
          <div className="ro-panel max-w-md rounded-2xl p-6 text-center flex flex-col gap-3">
            <h2 className="font-display text-xl font-bold text-amber-300">
              เกิดข้อผิดพลาดในการแสดงผล 3D
            </h2>
            <p className="text-xs text-slate-300">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="ro-btn-gold py-2.5 px-5 rounded-xl font-bold text-sm cursor-pointer"
            >
              โหลดเกมใหม่อีกครั้ง
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [savedGame, setSavedGame] = useState<SaveState | null>(null);
  const [activeGame, setActiveGame] = useState<SaveState | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SaveState;
        if (parsed?.customization?.job && parsed?.stats) {
          const defaultLevels: Record<string, number> = {};
          SKILLS_BY_JOB[parsed.customization.job].forEach((sk) => {
            defaultLevels[sk.id] = parsed.skillLevels?.[sk.id] ?? 1;
          });
          const todayKey = getTodayDateKey();
          const sameDay = parsed.dailyQuests?.dateKey === todayKey;
          const jobTier = parsed.jobTier ?? 1;
          const rebirthCount = parsed.rebirthCount ?? 0;

          const baseInv = Array.isArray(parsed.inventory) ? [...parsed.inventory] : [];
          const hasArmor = baseInv.some((it) => it.category === 'armor');
          if (!hasArmor && ITEM_CATALOG.cotton_shirt) {
            baseInv.push({ ...ITEM_CATALOG.cotton_shirt, quantity: 1, refine: 0 });
          }
          const firstArmor = baseInv.find((it) => it.category === 'armor');
          const equippedArmorId = parsed.equippedArmorId ?? firstArmor?.id ?? 'cotton_shirt';

          setSavedGame({
            ...parsed,
            inventory: baseInv,
            equippedArmorId,
            jobTier,
            rebirthCount,
            maxExp: calcMaxExp(parsed.baseLv || 1, rebirthCount),
            maxJobExp: calcMaxJobExp(parsed.jobLv || 1, jobTier),
            skillPoints: parsed.skillPoints ?? Math.max(2, (parsed.jobLv || 1) * 2),
            skillLevels: defaultLevels,
            equippedWingId: parsed.equippedWingId ?? 'none',
            equippedCardIds: Array.isArray(parsed.equippedCardIds) ? parsed.equippedCardIds : [],
            weaponCardSlots: Array.isArray(parsed.weaponCardSlots) ? parsed.weaponCardSlots : [],
            armorCardSlots: Array.isArray(parsed.armorCardSlots) ? parsed.armorCardSlots : [],
            activeArrowElement: parsed.activeArrowElement ?? 'neutral',
            equippedPetId: parsed.equippedPetId ?? 'none',
            unlockedPets: Array.isArray(parsed.unlockedPets) ? parsed.unlockedPets : [],
            equippedMountId: parsed.equippedMountId ?? 'none',
            unlockedMounts: Array.isArray(parsed.unlockedMounts) ? parsed.unlockedMounts : [],
            isMounted: Boolean(parsed.isMounted),
            towerFloor: parsed.towerFloor ?? 1,
            bestTowerFloor: parsed.bestTowerFloor ?? 1,
            gachaTickets: parsed.gachaTickets ?? 2,
            guildWarCoins: parsed.guildWarCoins ?? 0,
            guildWarWins: parsed.guildWarWins ?? 0,
            isCastleLord: Boolean(parsed.isCastleLord),
            dailyQuests: sameDay
              ? parsed.dailyQuests
              : { dateKey: todayKey, progress: {}, claimed: {} },
            handbook: {
              monstersKilled: parsed.handbook?.monstersKilled ?? {},
              itemsCollected: Array.isArray(parsed.handbook?.itemsCollected)
                ? parsed.handbook.itemsCollected
                : [],
              cardsCollected: Array.isArray(parsed.handbook?.cardsCollected)
                ? parsed.handbook.cardsCollected
                : [],
            },
            settings: {
              ...parsed.settings,
              autoBattleMode: parsed.settings?.autoBattleMode ?? 'roam',
              autoHealHp: parsed.settings?.autoHealHp ?? true,
              autoHealHpPct: parsed.settings?.autoHealHpPct ?? 65,
              autoHealSp: parsed.settings?.autoHealSp ?? true,
              autoHealSpPct: parsed.settings?.autoHealSpPct ?? 40,
              autoSellJunk: parsed.settings?.autoSellJunk ?? false,
            },
          });
        }
      }
    } catch {
      // Ignore corrupt save
    }
  }, []);

  const handleStartNew = (custom: CharacterCustomization) => {
    const fresh = createInitialSaveState(custom);
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore storage error
    }
    setSavedGame(fresh);
    setActiveGame(fresh);
  };

  const handleContinue = () => {
    if (savedGame) {
      setActiveGame(savedGame);
    }
  };

  return (
    <GameErrorBoundary>
      {activeGame ? (
        <GameView
          initialSave={activeGame}
          onResetToCreator={() => {
            setSavedGame(null);
            setActiveGame(null);
          }}
        />
      ) : (
        <CharacterCreator
          existingSave={savedGame}
          onStartNew={handleStartNew}
          onContinueSave={handleContinue}
        />
      )}
    </GameErrorBoundary>
  );
}
