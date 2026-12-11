import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Crosshair, Flame, Shield, Sparkles, HeartHandshake, Play, RotateCw, Swords } from 'lucide-react';
import {
  getSkillKeyLabel,
  HAIR_COLORS,
  HEADGEARS,
  JOB_INFO,
  OUTFIT_COLORS,
  SKILLS_BY_JOB,
  SKIN_TONES,
} from '../game/data';
import { buildCharacterMesh, ArticulatedCharacter } from '../game/models';
import { disposeObject3D } from '../game/vfx';
import { soundEngine } from '../game/audio';
import {
  CharacterCustomization,
  HairStyle,
  JobClass,
  SaveState,
} from '../game/types';

interface CharacterCreatorProps {
  existingSave: SaveState | null;
  onStartNew: (custom: CharacterCustomization) => void;
  onContinueSave: () => void;
}

const HAIR_STYLES: { id: HairStyle; label: string }[] = [
  { id: 'short', label: 'ผมสั้น (Short)' },
  { id: 'spiky', label: 'ผมตั้ง (Spiky)' },
  { id: 'long', label: 'ผมยาว (Long)' },
  { id: 'twintail', label: 'ทวินเทล (Twintail)' },
];

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({
  existingSave,
  onStartNew,
  onContinueSave,
}) => {
  const [custom, setCustom] = useState<CharacterCustomization>({
    name: 'Adventurer',
    job: 'swordsman',
    hairStyle: 'spiky',
    hairColor: HAIR_COLORS[0].hex,
    outfitColor: OUTFIT_COLORS[0].hex,
    skinTone: SKIN_TONES[0].hex,
    headgear: 'poring_hat',
  });

  const mountRef = useRef<HTMLDivElement>(null);
  const charRef = useRef<ArticulatedCharacter | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const yawRef = useRef(0.35);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const attackPreviewRef = useRef(0);

  // Mount 3D Preview Renderer once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || 420, container.clientHeight || 480);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      36,
      (container.clientWidth || 420) / (container.clientHeight || 480),
      0.5,
      50
    );
    camera.position.set(0, 1.65, 4.4);
    camera.lookAt(0, 1.05, 0);

    // 3-Point Lighting
    scene.add(new THREE.HemisphereLight('#bae6fd', '#1e293b', 0.9));
    const key = new THREE.DirectionalLight('#fff5db', 1.6);
    key.position.set(3, 5, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight('#60a5fa', 0.7);
    rim.position.set(-3, 3, -3);
    scene.add(rim);

    // Pedestal
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.32, 0.24, 32),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.7 })
    );
    pedestal.position.y = -0.12;
    const pedRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.17, 0.035, 10, 48),
      new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.2, metalness: 0.9 })
    );
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 0.01;
    scene.add(pedestal, pedRing);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.08, clock.getDelta());
      const t = clock.elapsedTime;
      if (charRef.current) {
        if (!draggingRef.current) {
          yawRef.current += dt * 0.38;
        }
        charRef.current.root.rotation.y = yawRef.current;
        charRef.current.bodyPivot.position.y = Math.sin(t * 2.8) * 0.035;
        if (attackPreviewRef.current > 0) {
          attackPreviewRef.current = Math.max(0, attackPreviewRef.current - dt);
          charRef.current.rightArm.rotation.x = -2.2 + Math.sin(t * 24) * 0.9;
        } else {
          charRef.current.rightArm.rotation.x = Math.sin(t * 2) * 0.08;
        }
      }
      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };
    tick();

    const onResize = () => {
      if (disposed || !container) return;
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      disposeObject3D(scene);
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Rebuild 3D Character mesh whenever customization changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (charRef.current) {
      scene.remove(charRef.current.root);
      disposeObject3D(charRef.current.root);
    }
    const mesh = buildCharacterMesh(custom, 2);
    charRef.current = mesh;
    scene.add(mesh.root);
    attackPreviewRef.current = 0.45;
  }, [custom]);

  const jobInfo = JOB_INFO[custom.job];
  const skills = SKILLS_BY_JOB[custom.job];

  const handleStart = () => {
    soundEngine.unlock();
    soundEngine.playLevelUp();
    onStartNew({
      ...custom,
      name: custom.name.trim() || 'Adventurer',
    });
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-[radial-gradient(ellipse_at_top,_#1e294b_0%,_#0b1020_70%)] text-slate-100 p-4 lg:p-6">
      <div className="max-w-7xl mx-auto flex flex-col gap-5">
        {/* Header Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-amber-400/20 pb-4">
          <div>
            <h1 className="font-display text-2xl lg:text-4xl font-extrabold tracking-wide text-amber-300">
              RAGNAROK: CHRONICLES OF MIDGARD
            </h1>
            <p className="text-xs lg:text-sm text-slate-300 mt-1">
              สร้างตัวละคร 3D · เลือกสายอาชีพ · ออกผจญภัยในโลก Midgard และล่าบอส MVP
            </p>
          </div>

          {existingSave && (
            <button
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playClick();
                onContinueSave();
              }}
              className="ro-btn-gold px-5 py-2.5 rounded-lg text-sm font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4" />
              เล่นต่อ: {existingSave.customization.name} (Lv.{existingSave.baseLv})
            </button>
          )}
        </header>

        {/* Main 3-Column Studio Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Column 1: Live 3D Character Viewport */}
          <div className="lg:col-span-4 ro-panel rounded-xl p-4 flex flex-col justify-between relative min-h-[420px]">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>พรีวิวตัวละคร 3D แบบเรียลไทม์</span>
              <button
                onClick={() => {
                  attackPreviewRef.current = 0.65;
                  soundEngine.playSlash();
                }}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-300 flex items-center gap-1 cursor-pointer"
              >
                <Swords className="w-3.5 h-3.5" />
                ทดลองโจมตี
              </button>
            </div>

            <div
              ref={mountRef}
              onPointerDown={(e) => {
                draggingRef.current = true;
                lastXRef.current = e.clientX;
              }}
              onPointerMove={(e) => {
                if (!draggingRef.current) return;
                const dx = e.clientX - lastXRef.current;
                lastXRef.current = e.clientX;
                yawRef.current += dx * 0.015;
              }}
              onPointerUp={() => {
                draggingRef.current = false;
              }}
              onPointerLeave={() => {
                draggingRef.current = false;
              }}
              className="w-full h-[320px] lg:h-[380px] cursor-grab active:cursor-grabbing"
            />

            <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-700/60">
              <span className="flex items-center gap-1.5">
                <RotateCw className="w-3.5 h-3.5 text-amber-400" />
                ลากเมาส์เพื่อหมุนตัวละคร 360°
              </span>
              <span className="font-mono-num text-amber-300 font-semibold">
                {jobInfo.name}
              </span>
            </div>
          </div>

          {/* Column 2: Class Selection & Skill Details */}
          <div className="lg:col-span-4 ro-panel rounded-xl p-4 flex flex-col gap-4">
            <h2 className="text-base font-bold text-amber-300">1. เลือกสายอาชีพ (Class)</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(['swordsman', 'archer', 'mage', 'priest', 'monk', 'assassin'] as JobClass[]).map((jobKey) => {
                const info = JOB_INFO[jobKey];
                const active = custom.job === jobKey;
                const Icon =
                  jobKey === 'swordsman'
                    ? Shield
                    : jobKey === 'archer'
                      ? Crosshair
                      : jobKey === 'mage'
                        ? Sparkles
                        : jobKey === 'priest'
                          ? HeartHandshake
                          : jobKey === 'monk'
                            ? Flame
                            : Swords;
                return (
                  <button
                    key={jobKey}
                    onClick={() => {
                      soundEngine.playClick();
                      setCustom((prev) => ({ ...prev, job: jobKey }));
                    }}
                    className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/15 border-amber-400 text-white'
                        : 'bg-slate-900/70 border-slate-700/70 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm min-w-0">
                        <Icon className="w-4 h-4 shrink-0" style={{ color: info.accent }} />
                        <span className="truncate">{info.thaiName}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 shrink-0">{info.role}</span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1 leading-snug line-clamp-2">
                      {info.summary}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Active Class Skills */}
            <div className="border-t border-slate-700/70 pt-3 flex flex-col gap-2">
              <div className="text-xs font-bold text-slate-300">
                สกิลประจำอาชีพ {jobInfo.name} (7 สกิล: 1–3, Q, E, R, F)
              </div>
              <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto pr-1">
                {skills.map((sk) => (
                  <div
                    key={sk.id}
                    className="bg-slate-900/80 border border-slate-700/60 rounded-lg px-3 py-2"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold gap-2">
                      <span className="truncate" style={{ color: sk.color }}>
                        [{getSkillKeyLabel(sk.hotkey)}] {sk.thaiName}
                      </span>
                      <span className="font-mono-num text-sky-300 shrink-0">SP {sk.spCost} · CD {sk.cooldown}s</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">{sk.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Column 3: Customization & Start */}
          <div className="lg:col-span-4 ro-panel rounded-xl p-4 flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-3.5">
              <h2 className="text-base font-bold text-amber-300">
                2. แต่งตัวละคร (Customization)
              </h2>

              <div>
                <label className="block text-xs text-slate-300 mb-1">ชื่อตัวละคร</label>
                <input
                  type="text"
                  maxLength={16}
                  value={custom.name}
                  onChange={(e) => setCustom((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
                  placeholder="กรอกชื่อนักผจญภัย..."
                />
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1.5">ทรงผม</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {HAIR_STYLES.map((hs) => (
                    <button
                      key={hs.id}
                      onClick={() => setCustom((p) => ({ ...p, hairStyle: hs.id }))}
                      className={`px-2.5 py-1.5 rounded text-xs font-medium border cursor-pointer ${
                        custom.hairStyle === hs.id
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
                      }`}
                    >
                      {hs.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1.5">สีผม</label>
                <div className="flex flex-wrap gap-2">
                  {HAIR_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      title={c.label}
                      onClick={() => setCustom((p) => ({ ...p, hairColor: c.hex }))}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                        custom.hairColor === c.hex ? 'border-white scale-110' : 'border-slate-600'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1.5">สีชุด</label>
                <div className="flex flex-wrap gap-2">
                  {OUTFIT_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      title={c.label}
                      onClick={() => setCustom((p) => ({ ...p, outfitColor: c.hex }))}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                        custom.outfitColor === c.hex ? 'border-white scale-110' : 'border-slate-600'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1.5">สีผิว</label>
                <div className="flex flex-wrap gap-2">
                  {SKIN_TONES.map((c) => (
                    <button
                      key={c.hex}
                      title={c.label}
                      onClick={() => setCustom((p) => ({ ...p, skinTone: c.hex }))}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                        custom.skinTone === c.hex ? 'border-white scale-110' : 'border-slate-600'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1.5">หมวกแฟชั่น (Headgear)</label>
                <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-y-auto pr-1">
                  {HEADGEARS.map((hg) => (
                    <button
                      key={hg.id}
                      onClick={() => setCustom((p) => ({ ...p, headgear: hg.id }))}
                      className={`text-left px-2.5 py-1.5 rounded border text-xs cursor-pointer ${
                        custom.headgear === hg.id
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
                      }`}
                    >
                      <div className="font-semibold truncate">{hg.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{hg.bonusText}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={handleStart}
              className="ro-btn-gold w-full py-3 rounded-xl font-bold text-base flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              <Play className="w-5 h-5" />
              เริ่มต้นผจญภัยใน Midgard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
