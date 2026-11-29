import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  TECHNIQUE_BIOMECHANICS,
  TechniqueBiomechanics
} from '../data/stemContent';

export const BiomechanicsLab: React.FC = () => {
  const [selectedId, setSelectedId] =
    useState<TechniqueBiomechanics['id']>('stopping');
  const activeTech = useMemo(
    () =>
      TECHNIQUE_BIOMECHANICS.find((t) => t.id === selectedId) ||
      TECHNIQUE_BIOMECHANICS[0],
    [selectedId]
  );

  const [contactTimeMs, setContactTimeMs] = useState<number>(
    activeTech.defaultContactTimeMs
  );
  const [deltaVMs, setDeltaVMs] = useState<number>(activeTech.deltaVMs);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [canvasW, setCanvasW] = useState<number>(640);

  const handleSelectTech = (tech: TechniqueBiomechanics) => {
    setSelectedId(tech.id);
    setContactTimeMs(tech.defaultContactTimeMs);
    setDeltaVMs(tech.deltaVMs);
  };

  const metrics = useMemo(() => {
    const dtSec = contactTimeMs / 1000;
    const impulseNs = activeTech.massKg * deltaVMs;
    const avgForceN = impulseNs / Math.max(0.005, dtSec);
    // Half-sine pulse peak F_peak = (pi / 2) * F_avg
    const peakForceN = (Math.PI / 2) * avgForceN;
    const kineticEnergyJ = 0.5 * activeTech.massKg * deltaVMs * deltaVMs;

    const [optMin, optMax] = activeTech.optimalContactRangeMs;
    const inOptimalRange =
      contactTimeMs >= optMin && contactTimeMs <= optMax;

    return {
      impulseNs,
      avgForceN,
      peakForceN,
      kineticEnergyJ,
      inOptimalRange,
      optMin,
      optMax
    };
  }, [activeTech, contactTimeMs, deltaVMs]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setCanvasW(Math.max(300, Math.floor(entry.contentRect.width)));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const h = 280;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = canvasW * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, canvasW, h);

    const padLeft = 56;
    const padRight = 24;
    const padTop = 24;
    const padBottom = 40;
    const plotW = canvasW - padLeft - padRight;
    const plotH = h - padTop - padBottom;

    const maxTms = 260;
    const maxForceScale = 1200;

    const gx = (tMs: number) => padLeft + (tMs / maxTms) * plotW;
    const gy = (fN: number) =>
      padTop + plotH - (Math.min(fN, maxForceScale) / maxForceScale) * plotH;

    // Gridlines
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#64748b';

    for (let t = 0; t <= maxTms; t += 50) {
      const px = gx(t);
      ctx.beginPath();
      ctx.moveTo(px, padTop);
      ctx.lineTo(px, padTop + plotH);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillText(`${t}ms`, px, padTop + plotH + 18);
    }

    for (let f = 0; f <= maxForceScale; f += 300) {
      const py = gy(f);
      ctx.beginPath();
      ctx.moveTo(padLeft, py);
      ctx.lineTo(padLeft + plotW, py);
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.fillText(`${f}N`, padLeft - 8, py + 4);
    }

    // Optimal contact window shading
    const optStartX = gx(metrics.optMin);
    const optEndX = gx(metrics.optMax);
    ctx.fillStyle = 'rgba(5, 150, 105, 0.08)';
    ctx.fillRect(optStartX, padTop, optEndX - optStartX, plotH);

    // Impulse curve: half-sine pulse centered slightly after t=20ms
    const tStart = 20;
    const tEnd = tStart + contactTimeMs;
    const steps = 120;

    ctx.beginPath();
    ctx.moveTo(gx(tStart), gy(0));
    for (let i = 0; i <= steps; i++) {
      const ratio = i / steps;
      const tCur = tStart + ratio * contactTimeMs;
      const fCur = metrics.peakForceN * Math.sin(Math.PI * ratio);
      ctx.lineTo(gx(Math.min(tCur, maxTms)), gy(fCur));
    }
    ctx.lineTo(gx(Math.min(tEnd, maxTms)), gy(0));
    ctx.closePath();

    ctx.fillStyle = metrics.inOptimalRange
      ? 'rgba(2, 132, 199, 0.18)'
      : 'rgba(217, 119, 6, 0.2)';
    ctx.fill();

    ctx.strokeStyle = metrics.inOptimalRange ? '#0284c7' : '#d97706';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Average force horizontal reference across pulse
    const avgY = gy(metrics.avgForceN);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(gx(tStart), avgY);
    ctx.lineTo(gx(Math.min(tEnd, maxTms)), avgY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Label peak force
    const peakX = gx(Math.min(tStart + contactTimeMs / 2, maxTms - 30));
    const peakY = gy(metrics.peakForceN);
    ctx.fillStyle = '#0f172a';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `F_puncak ≈ ${metrics.peakForceN.toFixed(0)} N`,
      Math.max(padLeft + 65, Math.min(peakX, canvasW - 75)),
      Math.max(padTop + 14, peakY - 8)
    );

    ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#059669';
    ctx.fillText(
      `Zona Δt ideal: ${metrics.optMin}–${metrics.optMax} ms`,
      padLeft + 10,
      padTop + 14
    );
  }, [canvasW, contactTimeMs, metrics]);

  return (
    <section
      id="biomekanika"
      className="py-12 border-t border-slate-200 bg-slate-50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-6">
          <p className="text-xs font-semibold text-sky-700 tracking-wide">
            02. Biomekanika &amp; Rekayasa Olahraga
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 mt-1 text-balance">
            Eksperimen Impuls &amp; Gaya Kontak pada 5 Teknik Dasar Sepak Bola
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2">
            Bandingkan bagaimana perubahan durasi sentuhan (Δt) mengendalikan besar gaya kejut (F) pada Passing, Dribbling, Shooting, Stopping, dan Heading.
          </p>
        </div>

        {/* Technique Selector Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl mb-6 w-fit">
          {TECHNIQUE_BIOMECHANICS.map((tech) => (
            <button
              key={tech.id}
              type="button"
              onClick={() => handleSelectTech(tech)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tech.id === activeTech.id
                  ? 'bg-sky-700 text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {tech.name.split(' (')[0]}
            </button>
          ))}
        </div>

        {/* Two-Column Lab Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Stage: Impulse-Time Curve + Interactive Sliders */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <div className="text-xs text-slate-500">
                    {activeTech.stemDomain}
                  </div>
                  <h3 className="font-display text-xl font-semibold text-slate-900">
                    {activeTech.name}
                  </h3>
                </div>

                {metrics.inOptimalRange ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    DURASI KONTAK OPTIMAL
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                    <AlertTriangle className="w-4 h-4" />
                    DI LUAR RENTANG IDEAL ({metrics.optMin}–{metrics.optMax} ms)
                  </span>
                )}
              </div>

              <div
                ref={containerRef}
                className="w-full rounded-lg overflow-hidden border border-slate-200"
              >
                <canvas
                  ref={canvasRef}
                  style={{ width: canvasW, height: 280 }}
                  className="block w-full"
                />
              </div>

              {/* Interactive Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-5">
                <div>
                  <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                    <label htmlFor="slider-dt">Waktu Kontak (Δt)</label>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {contactTimeMs} ms ({(contactTimeMs / 1000).toFixed(3)} s)
                    </span>
                  </div>
                  <input
                    id="slider-dt"
                    type="range"
                    min={10}
                    max={230}
                    step={2}
                    value={contactTimeMs}
                    onChange={(e) => setContactTimeMs(Number(e.target.value))}
                    className="w-full accent-sky-700 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                    <label htmlFor="slider-dv">Perubahan Kecepatan (Δv)</label>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {deltaVMs.toFixed(1)} m/s
                    </span>
                  </div>
                  <input
                    id="slider-dv"
                    type="range"
                    min={3}
                    max={32}
                    step={0.5}
                    value={deltaVMs}
                    onChange={(e) => setDeltaVMs(Number(e.target.value))}
                    className="w-full accent-sky-700 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Calculated Physics Strip */}
            <div className="mt-6 pt-4 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <div className="text-xs text-slate-500">Impuls (I = m·Δv)</div>
                <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                  {metrics.impulseNs.toFixed(2)} N·s
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Gaya Rata-Rata</div>
                <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                  {metrics.avgForceN.toFixed(0)} N
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Gaya Puncak</div>
                <div className="font-mono tabular-nums text-base font-semibold text-sky-700 mt-0.5">
                  {metrics.peakForceN.toFixed(0)} N
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Koef. Restitusi</div>
                <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                  e = {activeTech.restitution}
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel: Engineering & Biomechanics Explanation */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div>
                <div className="text-xs font-semibold text-sky-700">
                  Prinsip Fisika Utama
                </div>
                <p className="text-sm text-slate-700 leading-relaxed mt-1">
                  {activeTech.physicsConcept}
                </p>
                <div className="mt-2 font-mono tabular-nums text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900">
                  {activeTech.formula}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <div className="text-xs font-semibold text-slate-900">
                  Rekayasa Material &amp; Peralatan
                </div>
                <p className="text-sm text-slate-600 leading-relaxed mt-1">
                  {activeTech.engineeringDesign}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <div className="text-xs font-semibold text-slate-900">
                  Analisis Biomekanika Tubuh
                </div>
                <p className="text-sm text-slate-600 leading-relaxed mt-1">
                  {activeTech.biomechanicsNote}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <div className="text-xs font-semibold text-slate-900 mb-2">
                Daftar Periksa Gerak (PJOK)
              </div>
              <ol className="space-y-2 text-sm text-slate-700 list-decimal list-inside">
                {activeTech.keyChecklist.map((step, i) => (
                  <li key={i} className="leading-snug">
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
