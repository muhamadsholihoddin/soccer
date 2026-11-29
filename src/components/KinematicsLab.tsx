import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  OctagonAlert,
  Play,
  Pause,
  RotateCcw,
  StepForward
} from 'lucide-react';
import { PROJECTILE_PRESETS, ProjectilePreset } from '../data/stemContent';

type LabMode = 'projectile' | 'pursuit';

const GRAVITY = 9.81;
const BALL_MASS_KG = 0.43;

interface TrajectoryPoint {
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

function simulateProjectile(
  angleDeg: number,
  v0: number,
  spinLevel: number
): TrajectoryPoint[] {
  const rad = (angleDeg * Math.PI) / 180;
  let x = 0;
  let y = 0.11; // Ball radius above turf
  let vx = v0 * Math.cos(rad);
  let vy = v0 * Math.sin(rad);
  const dt = 0.02;
  const dragCoeff = 0.0085; // Air resistance factor
  const magnusCoeff = 0.018 * spinLevel; // Backspin / curve lift
  const points: TrajectoryPoint[] = [{ t: 0, x, y, vx, vy }];

  for (let step = 1; step <= 450; step++) {
    const t = step * dt;
    const speed = Math.hypot(vx, vy);
    const ax = -dragCoeff * speed * vx;
    const ay = -GRAVITY - dragCoeff * speed * vy + magnusCoeff * vx * 0.12;

    vx += ax * dt;
    vy += ay * dt;
    x += vx * dt;
    y += vy * dt;

    if (y <= 0.11) {
      y = 0.11;
      points.push({ t, x, y, vx, vy });
      break;
    }
    points.push({ t, x, y, vx, vy });
  }
  return points;
}

export const KinematicsLab: React.FC = () => {
  const [mode, setMode] = useState<LabMode>('projectile');

  // Projectile parameters
  const [angleDeg, setAngleDeg] = useState<number>(35);
  const [velocityMs, setVelocityMs] = useState<number>(24);
  const [spinLevel, setSpinLevel] = useState<number>(2);
  const [targetDistM, setTargetDistM] = useState<number>(45);
  const [activePresetId, setActivePresetId] = useState<string>('optimal-shot');
  const [projPlaying, setProjPlaying] = useState<boolean>(true);
  const [projTime, setProjTime] = useState<number>(0);

  // Pursuit parameters (Mobil Sport vs Polisi)
  const [sportSpeed, setSportSpeed] = useState<number>(24);
  const [policeAccel, setPoliceAccel] = useState<number>(2.0);
  const [initialGap, setInitialGap] = useState<number>(60);
  const [turboBoost, setTurboBoost] = useState<number>(6);
  const [pursuitPlaying, setPursuitPlaying] = useState<boolean>(true);
  const [pursuitTime, setPursuitTime] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [canvasSize, setCanvasSize] = useState<{ w: number; h: number }>({
    w: 760,
    h: 420
  });

  // Compute projectile points & analytical metrics
  const trajectory = useMemo(
    () => simulateProjectile(angleDeg, velocityMs, spinLevel),
    [angleDeg, velocityMs, spinLevel]
  );

  const projMetrics = useMemo(() => {
    const rad = (angleDeg * Math.PI) / 180;
    const idealRange = (velocityMs * velocityMs * Math.sin(2 * rad)) / GRAVITY;
    const idealMaxHeight =
      (velocityMs * velocityMs * Math.sin(rad) * Math.sin(rad)) / (2 * GRAVITY);
    const kineticEnergy = 0.5 * BALL_MASS_KG * velocityMs * velocityMs;

    let actualMaxH = 0;
    let heightAtTarget: number | null = null;
    for (let i = 0; i < trajectory.length; i++) {
      if (trajectory[i].y > actualMaxH) actualMaxH = trajectory[i].y;
      if (
        i > 0 &&
        trajectory[i - 1].x <= targetDistM &&
        trajectory[i].x >= targetDistM
      ) {
        const ratio =
          (targetDistM - trajectory[i - 1].x) /
          Math.max(0.0001, trajectory[i].x - trajectory[i - 1].x);
        heightAtTarget =
          trajectory[i - 1].y + ratio * (trajectory[i].y - trajectory[i - 1].y);
      }
    }
    const finalPoint = trajectory[trajectory.length - 1];
    const actualRange = finalPoint ? finalPoint.x : 0;
    const flightTime = finalPoint ? finalPoint.t : 0;

    let outcome: 'goal' | 'over' | 'short' = 'short';
    if (heightAtTarget !== null) {
      if (heightAtTarget <= 2.44 && heightAtTarget >= 0.1) {
        outcome = 'goal';
      } else if (heightAtTarget > 2.44) {
        outcome = 'over';
      }
    }

    return {
      idealRange,
      idealMaxHeight,
      actualMaxH,
      actualRange,
      flightTime,
      kineticEnergy,
      heightAtTarget,
      outcome
    };
  }, [angleDeg, velocityMs, trajectory, targetDistM]);

  // Compute pursuit catch-up mathematics:
  // Sport car starts at s_sport(0) = initialGap, moves at v_eff = sportSpeed + turboBoost (from t=2s onward or active boost)
  // Police starts at s_police(0) = 0, initial v_p0 = 14 m/s, accelerates at policeAccel up to cap 42 m/s
  const pursuitMetrics = useMemo(() => {
    const policeV0 = 14;
    const effectiveSportV = sportSpeed + turboBoost * 0.65;
    const maxTime = 16;
    const dt = 0.05;
    let catchTime: number | null = null;
    let minGap = initialGap;

    const samples: { t: number; sSport: number; sPolice: number }[] = [];
    for (let t = 0; t <= maxTime; t += dt) {
      const sSport = initialGap + effectiveSportV * t;
      // Police velocity capped at 42 m/s
      const accelTime = (42 - policeV0) / Math.max(0.1, policeAccel);
      let sPolice = 0;
      if (t <= accelTime) {
        sPolice = policeV0 * t + 0.5 * policeAccel * t * t;
      } else {
        const sAccel = policeV0 * accelTime + 0.5 * policeAccel * accelTime * accelTime;
        sPolice = sAccel + 42 * (t - accelTime);
      }
      const gap = sSport - sPolice;
      if (gap < minGap) minGap = gap;
      if (catchTime === null && gap <= 0) {
        catchTime = t;
      }
      samples.push({ t, sSport, sPolice });
    }

    const status: 'safe' | 'warning' | 'caught' =
      catchTime !== null ? 'caught' : minGap < 25 ? 'warning' : 'safe';

    return {
      effectiveSportV,
      policeV0,
      catchTime,
      minGap: Math.max(0, minGap),
      samples,
      maxTime,
      status
    };
  }, [sportSpeed, policeAccel, initialGap, turboBoost]);

  // Observe container resize for crisp canvas DPI
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const width = Math.max(320, Math.floor(entry.contentRect.width));
        const height = width < 520 ? 340 : 420;
        setCanvasSize({ w: width, h: height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Animation loop
  useEffect(() => {
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (mode === 'projectile' && projPlaying) {
        setProjTime((prev) => {
          const maxT = Math.max(0.4, projMetrics.flightTime);
          const next = prev + dt;
          return next > maxT + 0.6 ? 0 : next;
        });
      }

      if (mode === 'pursuit' && pursuitPlaying) {
        setPursuitTime((prev) => {
          const next = prev + dt * 1.4;
          return next > pursuitMetrics.maxTime ? 0 : next;
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mode, projPlaying, pursuitPlaying, projMetrics.flightTime, pursuitMetrics.maxTime]);

  // Draw Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = canvasSize.w * dpr;
    canvas.height = canvasSize.h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = canvasSize.w;
    const h = canvasSize.h;
    ctx.clearRect(0, 0, w, h);

    if (mode === 'projectile') {
      drawProjectileScene(ctx, w, h);
    } else {
      drawPursuitScene(ctx, w, h);
    }
  });

  function drawProjectileScene(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number
  ) {
    // Background sky & turf
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);

    const padLeft = 48;
    const padRight = 24;
    const padTop = 26;
    const padBottom = 42;
    const plotW = w - padLeft - padRight;
    const plotH = h - padTop - padBottom;

    const maxX = 72;
    const maxY = 26;
    const toPxX = (xm: number) => padLeft + (xm / maxX) * plotW;
    const toPxY = (ym: number) => padTop + plotH - (ym / maxY) * plotH;

    // Coordinate grid
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#64748b';

    for (let xm = 0; xm <= maxX; xm += 10) {
      const px = toPxX(xm);
      ctx.beginPath();
      ctx.moveTo(px, padTop);
      ctx.lineTo(px, padTop + plotH);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillText(`${xm}m`, px, padTop + plotH + 18);
    }

    for (let ym = 0; ym <= maxY; ym += 5) {
      const py = toPxY(ym);
      ctx.beginPath();
      ctx.moveTo(padLeft, py);
      ctx.lineTo(padLeft + plotW, py);
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.fillText(`${ym}m`, padLeft - 8, py + 4);
    }

    // Turf floor strip
    ctx.fillStyle = '#dcfce7';
    ctx.fillRect(padLeft, toPxY(0), plotW, 10);
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padLeft, toPxY(0));
    ctx.lineTo(padLeft + plotW, toPxY(0));
    ctx.stroke();

    // Ideal vacuum curve (dashed slate)
    const rad = (angleDeg * Math.PI) / 180;
    ctx.save();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    for (let t = 0; t <= 6; t += 0.04) {
      const xi = velocityMs * Math.cos(rad) * t;
      const yi = 0.11 + velocityMs * Math.sin(rad) * t - 0.5 * GRAVITY * t * t;
      if (yi < 0 && t > 0.05) break;
      const px = toPxX(xi);
      const py = toPxY(Math.max(0, yi));
      if (t === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();

    // Actual air-drag + Magnus trajectory curve
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    trajectory.forEach((pt, idx) => {
      const px = toPxX(pt.x);
      const py = toPxY(pt.y);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Goal post at targetDistM (FIFA crossbar height 2.44 m)
    const goalX = toPxX(targetDistM);
    const goalTopY = toPxY(2.44);
    const goalBaseY = toPxY(0);

    ctx.fillStyle = 'rgba(2, 132, 199, 0.08)';
    ctx.fillRect(goalX, goalTopY, 16, goalBaseY - goalTopY);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(goalX, goalBaseY);
    ctx.lineTo(goalX, goalTopY);
    ctx.lineTo(goalX + 16, goalTopY);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Gawang (${targetDistM}m)`, goalX + 4, goalTopY - 8);

    // Animated ball position at projTime
    const clampedT = Math.min(projTime, projMetrics.flightTime);
    let currentPt = trajectory[0];
    for (let i = 0; i < trajectory.length; i++) {
      if (trajectory[i].t >= clampedT) {
        currentPt = trajectory[i];
        break;
      }
      currentPt = trajectory[i];
    }

    if (currentPt) {
      const bx = toPxX(currentPt.x);
      const by = toPxY(currentPt.y);

      // Velocity component vectors
      const vScale = 1.6;
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + currentPt.vx * vScale, by);
      ctx.stroke();

      ctx.strokeStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, by - currentPt.vy * vScale);
      ctx.stroke();

      // Football sphere
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Legend top-right
    ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(padLeft + 10, padTop + 8, 16, 3);
    ctx.fillStyle = '#334155';
    ctx.fillText('Lintasan Aktual (Drag + Spin)', padLeft + 32, padTop + 13);

    ctx.strokeStyle = '#94a3b8';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(padLeft + 10, padTop + 26);
    ctx.lineTo(padLeft + 26, padTop + 26);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#64748b';
    ctx.fillText('Vakum Ideal', padLeft + 32, padTop + 30);
  }

  function drawPursuitScene(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number
  ) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);

    // Top zone: live road track strip
    const trackX = 48;
    const trackW = w - 72;
    const trackY = 24;
    const trackH = 74;

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(trackX, trackY, trackW, trackH, 10);
    ctx.fill();

    // Dashed lane divider
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 14]);
    ctx.beginPath();
    ctx.moveTo(trackX + 12, trackY + trackH / 2);
    ctx.lineTo(trackX + trackW - 12, trackY + trackH / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Find current sample
    const sample =
      pursuitMetrics.samples.find((s) => s.t >= pursuitTime) ||
      pursuitMetrics.samples[pursuitMetrics.samples.length - 1];

    const maxTrackDist = Math.max(
      520,
      pursuitMetrics.samples[pursuitMetrics.samples.length - 1]?.sSport || 550
    );

    const mapDistX = (dist: number) =>
      trackX + 24 + (Math.min(dist, maxTrackDist) / maxTrackDist) * (trackW - 52);

    const sportX = mapDistX(sample.sSport);
    const policeX = mapDistX(sample.sPolice);

    // Draw Police Car
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(policeX - 18, trackY + 25, 36, 22);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(policeX - 8, trackY + 25, 16, 22);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(policeX - 3, trackY + 28, 6, 6);

    // Draw Sports Car
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(sportX - 18, trackY + 25, 36, 22);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(sportX - 2, trackY + 28, 10, 16);

    // Gap line indicator
    if (sportX > policeX + 38) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(policeX + 20, trackY + 14);
      ctx.lineTo(sportX - 20, trackY + 14);
      ctx.stroke();
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      `t = ${sample.t.toFixed(1)}s  |  Jarak Celah = ${Math.max(0, sample.sSport - sample.sPolice).toFixed(1)} m`,
      trackX + 12,
      trackY + 16
    );

    // Bottom zone: s-t Coordinate Graph
    const padLeft = 52;
    const padRight = 24;
    const graphTop = 126;
    const padBottom = 38;
    const plotW = w - padLeft - padRight;
    const plotH = h - graphTop - padBottom;

    const maxT = pursuitMetrics.maxTime;
    const maxS = maxTrackDist;
    const gx = (t: number) => padLeft + (t / maxT) * plotW;
    const gy = (s: number) => graphTop + plotH - (s / maxS) * plotH;

    // Grid
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#64748b';

    for (let t = 0; t <= maxT; t += 2) {
      const px = gx(t);
      ctx.beginPath();
      ctx.moveTo(px, graphTop);
      ctx.lineTo(px, graphTop + plotH);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillText(`${t}s`, px, graphTop + plotH + 16);
    }

    for (let s = 0; s <= maxS; s += 120) {
      const py = gy(s);
      ctx.beginPath();
      ctx.moveTo(padLeft, py);
      ctx.lineTo(padLeft + plotW, py);
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.fillText(`${s}m`, padLeft - 8, py + 4);
    }

    // Sports car s-t line
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    pursuitMetrics.samples.forEach((pt, idx) => {
      const px = gx(pt.t);
      const py = gy(pt.sSport);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Police s-t curve
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    pursuitMetrics.samples.forEach((pt, idx) => {
      const px = gx(pt.t);
      const py = gy(pt.sPolice);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Catch-up intersection point
    if (pursuitMetrics.catchTime !== null) {
      const catchSample = pursuitMetrics.samples.find(
        (s) => s.t >= (pursuitMetrics.catchTime ?? 0)
      );
      if (catchSample) {
        const cx = gx(catchSample.t);
        const cy = gy(catchSample.sSport);
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`Titik Temu (${catchSample.t.toFixed(1)}s)`, Math.min(cx + 8, w - 130), cy - 8);
      }
    }

    // Current time marker
    const curX = gx(sample.t);
    ctx.strokeStyle = '#64748b';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(curX, graphTop);
    ctx.lineTo(curX, graphTop + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    // Legend
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(padLeft + 12, graphTop + 8, 14, 3);
    ctx.fillStyle = '#0f172a';
    ctx.fillText('Mobil Sport (GLB + Boost)', padLeft + 32, graphTop + 13);

    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(padLeft + 12, graphTop + 26, 14, 3);
    ctx.fillStyle = '#0f172a';
    ctx.fillText('Mobil Polisi (GLBB)', padLeft + 32, graphTop + 31);
  }

  const applyPreset = (preset: ProjectilePreset) => {
    setActivePresetId(preset.id);
    setAngleDeg(preset.angleDeg);
    setVelocityMs(preset.velocityMs);
    setSpinLevel(preset.spinLevel);
    setTargetDistM(preset.targetDistM);
    setProjTime(0);
    setProjPlaying(true);
  };

  return (
    <section id="kinematika" className="py-12 border-t border-slate-200 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold text-sky-700 tracking-wide">
              01. Laboratorium Kinematika &amp; Proyektil
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 mt-1 text-balance">
              Simulasi Gerak Parabola Bola &amp; Kejaran GLBB
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Pilih mode simulasi"
            className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200 self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'projectile'}
              onClick={() => setMode('projectile')}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'projectile'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Proyektil Tendangan
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'pursuit'}
              onClick={() => setMode('pursuit')}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'pursuit'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kejaran Mobil Sport vs Polisi
            </button>
          </div>
        </div>

        {/* Two-Zone Sandbox Layout: Left/Top Interactive Canvas (7/12) + Right Control Deck (5/12) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                {mode === 'projectile' ? (
                  projMetrics.outcome === 'goal' ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      TEPAT SASARAN GAWANG ({projMetrics.heightAtTarget?.toFixed(2)} m)
                    </span>
                  ) : projMetrics.outcome === 'over' ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                      <AlertTriangle className="w-4 h-4" />
                      MELAMBUNG DI ATAS MISTAR ({projMetrics.heightAtTarget?.toFixed(2)} m)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                      <OctagonAlert className="w-4 h-4" />
                      JATUH SEBELUM GAWANG ({projMetrics.actualRange.toFixed(1)} m)
                    </span>
                  )
                ) : pursuitMetrics.status === 'safe' ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    ZONA AMAN · Celah Min {pursuitMetrics.minGap.toFixed(1)} m
                  </span>
                ) : pursuitMetrics.status === 'warning' ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                    <AlertTriangle className="w-4 h-4" />
                    WASPADA · Polisi Mendekat ({pursuitMetrics.minGap.toFixed(1)} m)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                    <OctagonAlert className="w-4 h-4" />
                    TERKEJAR PADA t = {pursuitMetrics.catchTime?.toFixed(1)} s
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    mode === 'projectile'
                      ? setProjPlaying((p) => !p)
                      : setPursuitPlaying((p) => !p)
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {(mode === 'projectile' ? projPlaying : pursuitPlaying) ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      Jeda
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      Putar
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (mode === 'projectile') {
                      setProjPlaying(false);
                      setProjTime((t) =>
                        t + 0.1 > projMetrics.flightTime ? 0 : t + 0.1
                      );
                    } else {
                      setPursuitPlaying(false);
                      setPursuitTime((t) =>
                        t + 0.4 > pursuitMetrics.maxTime ? 0 : t + 0.4
                      );
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <StepForward className="w-3.5 h-3.5" />
                  Langkah
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (mode === 'projectile') {
                      setProjTime(0);
                      setProjPlaying(true);
                    } else {
                      setPursuitTime(0);
                      setPursuitPlaying(true);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Ulang
                </button>
              </div>
            </div>

            <div
              ref={containerRef}
              className="w-full rounded-lg overflow-hidden border border-slate-200 bg-white"
            >
              <canvas
                ref={canvasRef}
                style={{ width: canvasSize.w, height: canvasSize.h }}
                className="block w-full"
              />
            </div>

            {/* Live Physics Metrics Strip */}
            <div className="mt-4 pt-3 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4">
              {mode === 'projectile' ? (
                <>
                  <div>
                    <div className="text-xs text-slate-500">Jangkauan Aktual</div>
                    <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                      {projMetrics.actualRange.toFixed(1)} m
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Tinggi Puncak</div>
                    <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                      {projMetrics.actualMaxH.toFixed(2)} m
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Waktu Melayang</div>
                    <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                      {projMetrics.flightTime.toFixed(2)} s
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Energi Kinetik (Ek)</div>
                    <div className="font-mono tabular-nums text-base font-semibold text-sky-700 mt-0.5">
                      {projMetrics.kineticEnergy.toFixed(1)} J
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <div className="text-xs text-slate-500">Kecepatan Efektif Sport</div>
                    <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                      {pursuitMetrics.effectiveSportV.toFixed(1)} m/s
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Percepatan Polisi</div>
                    <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                      {policeAccel.toFixed(1)} m/s²
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Celah Minimum</div>
                    <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                      {pursuitMetrics.minGap.toFixed(1)} m
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Prediksi Titik Temu</div>
                    <div className="font-mono tabular-nums text-base font-semibold text-sky-700 mt-0.5">
                      {pursuitMetrics.catchTime !== null
                        ? `${pursuitMetrics.catchTime.toFixed(1)} s`
                        : 'Tidak Terkejar'}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right Control & Concept Deck */}
          <div className="lg:col-span-5 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            {mode === 'projectile' ? (
              <div className="space-y-5">
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900">
                    Parameter Tendangan Bola
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Atur sudut elevasi, kecepatan awal, dan efek putaran (Magnus) untuk menembus mistar gawang setinggi 2,44 m.
                  </p>
                </div>

                {/* Preset Scenarios */}
                <div>
                  <div className="text-xs font-semibold text-slate-700 mb-2">
                    Skenario Teknik Sepak Bola
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {PROJECTILE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyPreset(preset)}
                        className={`px-3 py-2 text-xs font-semibold rounded-lg border text-left transition-colors cursor-pointer ${
                          activePresetId === preset.id
                            ? 'bg-sky-50 border-sky-600 text-sky-900'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sliders with explicit numeric values and units */}
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                      <label htmlFor="slider-angle">Sudut Elevasi (θ)</label>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {angleDeg}°
                      </span>
                    </div>
                    <input
                      id="slider-angle"
                      type="range"
                      min={10}
                      max={75}
                      step={1}
                      value={angleDeg}
                      onChange={(e) => {
                        setAngleDeg(Number(e.target.value));
                        setActivePresetId('');
                        setProjTime(0);
                      }}
                      className="w-full accent-sky-700 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                      <label htmlFor="slider-velocity">Kecepatan Awal (v₀)</label>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {velocityMs} m/s
                      </span>
                    </div>
                    <input
                      id="slider-velocity"
                      type="range"
                      min={10}
                      max={34}
                      step={1}
                      value={velocityMs}
                      onChange={(e) => {
                        setVelocityMs(Number(e.target.value));
                        setActivePresetId('');
                        setProjTime(0);
                      }}
                      className="w-full accent-sky-700 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                      <label htmlFor="slider-spin">Putaran Efek Magnus</label>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {spinLevel} put/s
                      </span>
                    </div>
                    <input
                      id="slider-spin"
                      type="range"
                      min={0}
                      max={10}
                      step={1}
                      value={spinLevel}
                      onChange={(e) => {
                        setSpinLevel(Number(e.target.value));
                        setActivePresetId('');
                        setProjTime(0);
                      }}
                      className="w-full accent-sky-700 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                      <label htmlFor="slider-target">Jarak Target Gawang</label>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {targetDistM} m
                      </span>
                    </div>
                    <input
                      id="slider-target"
                      type="range"
                      min={12}
                      max={65}
                      step={1}
                      value={targetDistM}
                      onChange={(e) => {
                        setTargetDistM(Number(e.target.value));
                        setActivePresetId('');
                      }}
                      className="w-full accent-sky-700 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Live Formula Box */}
                <div className="pt-4 border-t border-slate-200">
                  <div className="text-xs font-semibold text-slate-700">
                    Model Matematis Proyektil (vakum vs aktual)
                  </div>
                  <div className="mt-2 font-mono tabular-nums text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                    <div>
                      R_ideal = ({velocityMs}² · sin {2 * angleDeg}°) / 9.81 ={' '}
                      <strong>{projMetrics.idealRange.toFixed(1)} m</strong>
                    </div>
                    <div>
                      h_ideal = ({velocityMs}² · sin² {angleDeg}°) / 19.62 ={' '}
                      <strong>{projMetrics.idealMaxHeight.toFixed(2)} m</strong>
                    </div>
                    <div className="text-slate-500 pt-1">
                      Hambatan udara menurunkan jangkauan sebesar{' '}
                      {(projMetrics.idealRange - projMetrics.actualRange).toFixed(1)} m.
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900">
                    Model Kejaran Mobil Sport vs Polisi
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Amati kurva linear (GLB) mobil sport melawan kurva kuadratik percepatan (GLBB) mobil polisi seperti pada Turbo Pitch Chase.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                      <label htmlFor="slider-sport-v">Kecepatan Mobil Sport (v₀)</label>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {sportSpeed} m/s
                      </span>
                    </div>
                    <input
                      id="slider-sport-v"
                      type="range"
                      min={16}
                      max={38}
                      step={1}
                      value={sportSpeed}
                      onChange={(e) => {
                        setSportSpeed(Number(e.target.value));
                        setPursuitTime(0);
                      }}
                      className="w-full accent-sky-700 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                      <label htmlFor="slider-police-a">Percepatan Polisi (a)</label>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {policeAccel.toFixed(1)} m/s²
                      </span>
                    </div>
                    <input
                      id="slider-police-a"
                      type="range"
                      min={0.5}
                      max={4.5}
                      step={0.1}
                      value={policeAccel}
                      onChange={(e) => {
                        setPoliceAccel(Number(e.target.value));
                        setPursuitTime(0);
                      }}
                      className="w-full accent-sky-700 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                      <label htmlFor="slider-gap">Jarak Awal (d₀)</label>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {initialGap} m
                      </span>
                    </div>
                    <input
                      id="slider-gap"
                      type="range"
                      min={20}
                      max={100}
                      step={5}
                      value={initialGap}
                      onChange={(e) => {
                        setInitialGap(Number(e.target.value));
                        setPursuitTime(0);
                      }}
                      className="w-full accent-sky-700 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                      <label htmlFor="slider-boost">Boost Turbo dari Kuis Bola (+Δv)</label>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        +{turboBoost} m/s
                      </span>
                    </div>
                    <input
                      id="slider-boost"
                      type="range"
                      min={0}
                      max={14}
                      step={1}
                      value={turboBoost}
                      onChange={(e) => {
                        setTurboBoost(Number(e.target.value));
                        setPursuitTime(0);
                      }}
                      className="w-full accent-sky-700 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200">
                  <div className="text-xs font-semibold text-slate-700">
                    Persamaan Posisi Terhadap Waktu (s-t)
                  </div>
                  <div className="mt-2 font-mono tabular-nums text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                    <div>
                      s_sport(t) = {initialGap} + {pursuitMetrics.effectiveSportV.toFixed(1)}·t
                    </div>
                    <div>
                      s_polisi(t) = 14·t + ½·({policeAccel.toFixed(1)})·t²
                    </div>
                    <div className="text-slate-500 pt-1">
                      Polisi menyusul saat s_polisi(t) = s_sport(t). Tingkatkan boost dengan menjawab kuis teknik sepak bola agar kurva tidak berpotongan.
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
