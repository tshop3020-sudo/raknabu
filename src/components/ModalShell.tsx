import React from 'react';
import { X } from 'lucide-react';

export type ActiveModal =
  | null
  | 'worldmap'
  | 'inventory'
  | 'status'
  | 'skills'
  | 'fashion'
  | 'party'
  | 'dungeon'
  | 'settings'
  | 'guide'
  | 'npc'
  | 'mvp_result'
  | 'class_change'
  | 'tower'
  | 'pets_mounts'
  | 'daily_gacha'
  | 'leveling_guide'
  | 'handbook'
  | 'guild_war'
  | 'guild_war_result'
  | 'element_table';

interface ModalShellProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: string;
  onClose: () => void;
}

export const ModalShell: React.FC<ModalShellProps> = ({
  title,
  icon,
  children,
  maxWidth = 'max-w-3xl',
  onClose,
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
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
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
