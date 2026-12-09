/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Component, ErrorInfo, ReactNode, useEffect, useState } from 'react';
import { CharacterCreator } from './components/CharacterCreator';
import { GameView } from './components/GameView';
import { createInitialSaveState, SAVE_STORAGE_KEY } from './game/data';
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
          setSavedGame(parsed);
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
