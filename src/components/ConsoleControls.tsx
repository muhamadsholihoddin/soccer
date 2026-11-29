import React, { useEffect, useRef, useState } from 'react';
import { HelpCircle, X } from 'lucide-react';
import { ControlAction, VirtualInputState } from '../types/game';
import { soundEngine } from '../utils/audioEngine';

interface ConsoleControlsProps {
  visible: boolean;
  showTouchPad: 'auto' | 'always' | 'off';
  onInputChange: (partial: Partial<VirtualInputState>) => void;
  onAction: (action: ControlAction, power?: number) => void;
  shotPowerPct: number;
}

export const ConsoleControls: React.FC<ConsoleControlsProps> = ({
  visible,
  showTouchPad,
  onInputChange,
  onAction,
  shotPowerPct,
}) => {
  const [stickPos, setStickPos] = useState({ x: 0, y: 0 });
  const [activeKeyHint, setActiveKeyHint] = useState<string | null>(null);
  const [showTutorial, setShowTutorial] = useState(false);

  const stickOriginRef = useRef<{ x: number; y: number } | null>(null);
  const keysPressedRef = useRef<Record<string, boolean>>({});
  const shotChargeStartRef = useRef<number | null>(null);
  const shotChargeRafRef = useRef<number>(0);

  // Sync keyboard WASD/Arrows + Action keys
  useEffect(() => {
    if (!visible) return;

    const recomputeMovement = () => {
      const k = keysPressedRef.current;
      let mx = 0;
      let my = 0;
      if (k['KeyA'] || k['ArrowLeft']) mx -= 1;
      if (k['KeyD'] || k['ArrowRight']) mx += 1;
      if (k['KeyW'] || k['ArrowUp']) my -= 1;
      if (k['KeyS'] || k['ArrowDown']) my += 1;
      const sprint = Boolean(k['ShiftLeft'] || k['ShiftRight']);
      onInputChange({ moveX: mx, moveY: my, sprint });
      setStickPos({ x: mx * 24, y: my * 24 });
    };

    const updateShotCharge = () => {
      if (shotChargeStartRef.current === null) return;
      const elapsed = (performance.now() - shotChargeStartRef.current) / 700;
      const pwr = Math.min(1, Math.max(0.25, elapsed));
      onInputChange({ chargingShot: true, shotPower: pwr });
      shotChargeRafRef.current = requestAnimationFrame(updateShotCharge);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const code = e.code;

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)) {
        e.preventDefault();
      }

      if (!keysPressedRef.current[code]) {
        keysPressedRef.current[code] = true;
        recomputeMovement();

        if (code === 'Space' || code === 'KeyJ') {
          setActiveKeyHint('X · Passing');
          onAction('pass');
        } else if (code === 'KeyE' || code === 'KeyI') {
          setActiveKeyHint('△ · Through Pass');
          onAction('through');
        } else if (code === 'KeyQ' || code === 'KeyL') {
          setActiveKeyHint('○ · Umpan Lambung');
          onAction('lob');
        } else if (code === 'Tab' || code === 'KeyC') {
          setActiveKeyHint('L1 · Ganti Pemain');
          onAction('switch');
        } else if ((code === 'KeyK' || code === 'KeyF') && shotChargeStartRef.current === null) {
          setActiveKeyHint('□ · Mengisi Tenaga Tendangan');
          shotChargeStartRef.current = performance.now();
          shotChargeRafRef.current = requestAnimationFrame(updateShotCharge);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      keysPressedRef.current[code] = false;
      recomputeMovement();

      if ((code === 'KeyK' || code === 'KeyF') && shotChargeStartRef.current !== null) {
        const elapsed = (performance.now() - shotChargeStartRef.current) / 700;
        const pwr = Math.min(1, Math.max(0.3, elapsed));
        shotChargeStartRef.current = null;
        cancelAnimationFrame(shotChargeRafRef.current);
        onInputChange({ chargingShot: false, shotPower: 0 });
        onAction('shoot', pwr);
      }
    };

    const resetAllInputs = () => {
      keysPressedRef.current = {};
      shotChargeStartRef.current = null;
      cancelAnimationFrame(shotChargeRafRef.current);
      setStickPos({ x: 0, y: 0 });
      onInputChange({ moveX: 0, moveY: 0, sprint: false, chargingShot: false, shotPower: 0 });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', resetAllInputs);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', resetAllInputs);
      resetAllInputs();
    };
  }, [visible, onAction, onInputChange]);

  if (!visible) return null;

  const handleStickStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    stickOriginRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    updateStickPointer(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stickOriginRef.current) return;
    updateStickPointer(e.clientX, e.clientY);
  };

  const handleStickEnd = () => {
    stickOriginRef.current = null;
    setStickPos({ x: 0, y: 0 });
    onInputChange({ moveX: 0, moveY: 0 });
  };

  const updateStickPointer = (cx: number, cy: number) => {
    if (!stickOriginRef.current) return;
    const dx = cx - stickOriginRef.current.x;
    const dy = cy - stickOriginRef.current.y;
    const maxR = 36;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const ang = Math.atan2(dy, dx);
    const sx = Math.cos(ang) * clamped;
    const sy = Math.sin(ang) * clamped;
    setStickPos({ x: sx, y: sy });
    onInputChange({ moveX: sx / maxR, moveY: sy / maxR });
  };

  const startTouchShot = (e: React.PointerEvent<HTMLButtonElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if pointer capture unavailable
    }
    shotChargeStartRef.current = performance.now();
    const tickCharge = () => {
      if (shotChargeStartRef.current === null) return;
      const elapsed = (performance.now() - shotChargeStartRef.current) / 700;
      onInputChange({ chargingShot: true, shotPower: Math.min(1, Math.max(0.25, elapsed)) });
      shotChargeRafRef.current = requestAnimationFrame(tickCharge);
    };
    shotChargeRafRef.current = requestAnimationFrame(tickCharge);
  };

  const releaseTouchShot = () => {
    if (shotChargeStartRef.current === null) return;
    const elapsed = (performance.now() - shotChargeStartRef.current) / 700;
    const pwr = Math.min(1, Math.max(0.35, elapsed));
    shotChargeStartRef.current = null;
    cancelAnimationFrame(shotChargeRafRef.current);
    onInputChange({ chargingShot: false, shotPower: 0 });
    onAction('shoot', pwr);
  };

  const showPad = showTouchPad !== 'off';

  return (
    <>
      {showPad && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-4 sm:px-7 sm:pb-6">
          {/* Left Side: L1 + Virtual Analog Stick */}
          <div className="pointer-events-auto flex flex-col items-start gap-2.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onAction('switch');
              }}
              className="px-3.5 py-2 rounded-lg bg-slate-950/90 border border-slate-700 text-xs font-bold text-slate-100 hover:bg-slate-800 active:scale-95 transition-transform cursor-pointer"
            >
              L1 · Ganti Pemain <span className="hidden md:inline text-slate-400 font-normal">(Tab)</span>
            </button>

            <div
              onPointerDown={handleStickStart}
              onPointerMove={handleStickMove}
              onPointerUp={handleStickEnd}
              onPointerCancel={handleStickEnd}
              className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-slate-950/85 border-2 border-slate-600/80 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
              aria-label="Analog Kiri"
            >
              <div className="w-16 h-16 rounded-full border border-slate-700/80" />
              <div
                style={{ transform: `translate(${stickPos.x}px, ${stickPos.y}px)` }}
                className="absolute w-12 h-12 rounded-full bg-gradient-to-b from-slate-600 to-slate-800 border-2 border-sky-400 shadow-lg flex items-center justify-center text-[10px] font-bold text-slate-100"
              >
                L3
              </div>
            </div>
            <span className="text-[11px] font-medium text-slate-300 bg-slate-950/85 px-2.5 py-1 rounded border border-slate-800">
              Gerak: Analog / WASD
            </span>
          </div>

          {/* Center bottom compact power gauge + tutorial button */}
          <div className="pointer-events-auto hidden sm:flex flex-col items-center gap-2 mb-1">
            {shotPowerPct > 0 && (
              <div className="w-48 bg-slate-950/95 border border-slate-700 rounded-lg p-2">
                <div className="flex justify-between text-[11px] font-semibold text-slate-200 mb-1">
                  <span>Power Tendangan</span>
                  <span className="font-mono tabular-nums text-emerald-400">{shotPowerPct}%</span>
                </div>
                <div className="h-2 w-full bg-slate-800 rounded overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 transition-all duration-75"
                    style={{ width: `${shotPowerPct}%` }}
                  />
                </div>
              </div>
            )}
            <div className="flex items-center gap-2 bg-slate-950/90 border border-slate-800 px-3 py-1.5 rounded-lg text-[11px] text-slate-300">
              <span>{activeKeyHint || 'Kontrol PS3: WASD + X/K/E/Q + Shift'}</span>
              <span className="text-slate-600">|</span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setShowTutorial(true);
                }}
                className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300 font-semibold cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                Panduan Kontrol
              </button>
            </div>
          </div>

          {/* Right Side: R1 Sprint + PlayStation Action Diamond */}
          <div className="pointer-events-auto flex flex-col items-end gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setShowTutorial(true);
                }}
                className="sm:hidden p-2.5 rounded-lg bg-slate-950/90 border border-slate-700 text-sky-400 cursor-pointer"
                aria-label="Panduan Kontrol"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
              <button
                type="button"
                onPointerDown={() => onInputChange({ sprint: true })}
                onPointerUp={() => onInputChange({ sprint: false })}
                onPointerLeave={() => onInputChange({ sprint: false })}
                className="px-4 py-2 rounded-lg bg-slate-950/90 border border-slate-700 text-xs font-bold text-amber-300 hover:bg-slate-800 active:scale-95 transition-transform cursor-pointer"
              >
                R1 · Sprint <span className="hidden md:inline text-slate-400 font-normal">(Shift)</span>
              </button>
            </div>

            {/* Authentic PS3 Diamond Cluster */}
            <div className="relative w-36 h-36 sm:w-40 sm:h-40">
              {/* Triangle (Top) - Through Pass */}
              <button
                type="button"
                onClick={() => onAction('through')}
                className="absolute top-0 left-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-slate-950/95 border-2 border-emerald-400 text-emerald-400 font-bold flex flex-col items-center justify-center shadow-md active:scale-90 transition-transform cursor-pointer"
                title="Segitiga: Through Pass (E)"
              >
                <span className="text-sm leading-none">△</span>
                <span className="text-[9px] text-slate-200 leading-none mt-0.5">Terobos</span>
              </button>

              {/* Square (Left) - Shooting (Hold for Power) */}
              <button
                type="button"
                onPointerDown={startTouchShot}
                onPointerUp={releaseTouchShot}
                onPointerCancel={releaseTouchShot}
                className="absolute left-0 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-slate-950/95 border-2 border-fuchsia-400 text-fuchsia-400 font-bold flex flex-col items-center justify-center shadow-md active:scale-90 transition-transform cursor-pointer"
                title="Kotak: Shooting (K / F)"
              >
                <span className="text-sm leading-none">□</span>
                <span className="text-[9px] text-slate-200 leading-none mt-0.5">Shoot</span>
              </button>

              {/* Circle (Right) - Lob Pass */}
              <button
                type="button"
                onClick={() => onAction('lob')}
                className="absolute right-0 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-slate-950/95 border-2 border-rose-400 text-rose-400 font-bold flex flex-col items-center justify-center shadow-md active:scale-90 transition-transform cursor-pointer"
                title="Lingkaran: Umpan Lambung (Q)"
              >
                <span className="text-sm leading-none">○</span>
                <span className="text-[9px] text-slate-200 leading-none mt-0.5">Lambung</span>
              </button>

              {/* Cross X (Bottom) - Passing */}
              <button
                type="button"
                onClick={() => onAction('pass')}
                className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-slate-950/95 border-2 border-sky-400 text-sky-400 font-bold flex flex-col items-center justify-center shadow-md active:scale-90 transition-transform cursor-pointer"
                title="X: Passing (Spasi / J)"
              >
                <span className="text-sm leading-none">×</span>
                <span className="text-[9px] text-slate-200 leading-none mt-0.5">Passing</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Control Tutorial Modal */}
      {showTutorial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-xl p-6 text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <h3 className="font-display text-lg font-bold text-white">
                Panduan Kontrol Konsol PS3 &amp; Keyboard
              </h3>
              <button
                type="button"
                onClick={() => setShowTutorial(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <div className="font-bold text-sky-400">Analog Kiri / WASD / Panah</div>
                <p className="text-slate-300 mt-1">Menggerakkan pemain, menggiring bola, dan mengarahkan operan atau tembakan.</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <div className="font-bold text-sky-400">× (Silang) / Spasi / J</div>
                <p className="text-slate-300 mt-1">Passing mendatar akurat menggunakan kaki bagian dalam.</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <div className="font-bold text-fuchsia-400">□ (Kotak) / K / F (Tahan)</div>
                <p className="text-slate-300 mt-1">Shooting ke gawang. Tahan lebih lama untuk menambah energi kinetik tendangan.</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <div className="font-bold text-emerald-400">△ (Segitiga) / E / I</div>
                <p className="text-slate-300 mt-1">Through Pass (umpan terobosan) ke ruang kosong di depan rekan bergerak.</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <div className="font-bold text-rose-400">○ (Lingkaran) / Q / L</div>
                <p className="text-slate-300 mt-1">Umpan lambung melengkung untuk melewati rintangan atau menyilang ke kotak penalti.</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <div className="font-bold text-amber-300">R1 (Shift) &amp; L1 (Tab/C)</div>
                <p className="text-slate-300 mt-1">R1 untuk berlari cepat (Sprint) dan L1 untuk mengganti pemain aktif saat Match.</p>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowTutorial(false)}
                className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white cursor-pointer"
              >
                Mengerti &amp; Lanjutkan
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
