import React, { useRef, useState } from 'react';

interface MobileJoystickProps {
  onChange: (x: number, y: number) => void;
}

export const MobileJoystick: React.FC<MobileJoystickProps> = ({ onChange }) => {
  const baseRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activeRef = useRef(false);

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width / 2 - 18;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR && dist > 0) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onChange(dx / maxR, dy / maxR);
  };

  const reset = () => {
    activeRef.current = false;
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div
      ref={baseRef}
      onPointerDown={(e) => {
        e.stopPropagation();
        activeRef.current = true;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        updateStick(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (!activeRef.current) return;
        updateStick(e.clientX, e.clientY);
      }}
      onPointerUp={reset}
      onPointerCancel={reset}
      className="w-28 h-28 rounded-full bg-slate-900/75 border-2 border-amber-400/50 relative flex items-center justify-center touch-none select-none shadow-lg"
    >
      <div className="w-10 h-10 rounded-full border border-white/15 pointer-events-none" />
      <div
        className="w-11 h-11 rounded-full bg-amber-400 border-2 border-amber-100 shadow-md absolute pointer-events-none"
        style={{
          transform: `translate(${knob.x}px, ${knob.y}px)`,
        }}
      />
    </div>
  );
};
