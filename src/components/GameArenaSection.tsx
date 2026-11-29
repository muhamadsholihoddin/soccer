import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  RotateCcw,
  CheckCircle2,
  RefreshCw,
  Download,
  Info
} from 'lucide-react';
import { TURBO_PITCH_CHASE_URL } from '../data/stemContent';

interface ObservationLog {
  studentName: string;
  distanceM: string;
  durationSec: string;
  correctQuizzes: string;
  totalQuizzes: string;
  reflection: string;
}

const STORAGE_KEY = 'stem_pitch_lab_lkpd_v1';

const DEFAULT_LOG: ObservationLog = {
  studentName: '',
  distanceM: '1500',
  durationSec: '65',
  correctQuizzes: '4',
  totalQuizzes: '5',
  reflection: ''
};

export const GameArenaSection: React.FC = () => {
  const [iframeKey, setIframeKey] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'info';
    text: string;
  } | null>(null);
  const [log, setLog] = useState<ObservationLog>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...DEFAULT_LOG, ...JSON.parse(raw) } : DEFAULT_LOG;
    } catch {
      return DEFAULT_LOG;
    }
  });

  const frameWrapperRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const playStartRef = useRef<number | null>(null);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const showNotice = (type: 'success' | 'info', text: string) => {
    setStatusMessage({ type, text });
    window.setTimeout(() => {
      setStatusMessage((curr) => (curr?.text === text ? null : curr));
    }, 3500);
  };

  const toggleFullscreen = async () => {
    const el = frameWrapperRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  };

  const handleIframeLoad = () => {
    playStartRef.current = Date.now();
  };

  const handleSyncFromGame = () => {
    try {
      const doc = iframeRef.current?.contentDocument;
      if (!doc) {
        showNotice('info', 'Arena game masih memuat, silakan coba sebentar lagi.');
        return;
      }

      const distText = doc.getElementById('hud-distance')?.textContent || '';
      const masteryText = doc.getElementById('hud-mastery')?.textContent || '';
      const finalText = doc.getElementById('final-stats')?.textContent || '';

      const distMatch = distText.match(/(\d+)\s*m/i);
      const parsedDist = distMatch ? Number(distMatch[1]) : 0;

      const quizMatch = finalText.match(/\((\d+)\s*\/\s*(\d+)\)/);
      const masteryMatch = masteryText.match(/(\d+)\s*\/\s*(\d+)/);

      let parsedCorrect = 0;
      let parsedTotal = 0;
      if (quizMatch) {
        parsedCorrect = Number(quizMatch[1]);
        parsedTotal = Number(quizMatch[2]);
      } else if (masteryMatch) {
        parsedCorrect = Number(masteryMatch[1]);
        parsedTotal = Math.max(1, Number(masteryMatch[1]));
      }

      if (parsedDist <= 0 && parsedTotal <= 0) {
        showNotice(
          'info',
          'Tekan "Gas Pol & Mulai Balapan!" di dalam game terlebih dahulu agar data jarak tercatat.'
        );
        return;
      }

      const elapsedSec = playStartRef.current
        ? Math.max(5, Math.round((Date.now() - playStartRef.current) / 1000))
        : Number(log.durationSec) || 60;

      setLog((prev) => ({
        ...prev,
        distanceM: String(parsedDist),
        durationSec: String(elapsedSec),
        correctQuizzes: String(parsedCorrect),
        totalQuizzes: String(Math.max(1, parsedTotal))
      }));

      showNotice(
        'success',
        `Data tersinkronkan: jarak ${parsedDist} m dan ${parsedCorrect}/${Math.max(1, parsedTotal)} kuis teknik benar.`
      );
    } catch {
      showNotice('info', 'Sinkronisasi otomatis tidak tersedia; silakan isi angka secara manual.');
    }
  };

  const computedMetrics = useMemo(() => {
    const dist = Math.max(0, Number(log.distanceM) || 0);
    const time = Math.max(0.1, Number(log.durationSec) || 0);
    const speedMs = dist / time;
    const speedKmh = speedMs * 3.6;

    const correct = Math.max(0, Number(log.correctQuizzes) || 0);
    const total = Math.max(1, Number(log.totalQuizzes) || 1);
    const accuracyPct = Math.min(100, (correct / total) * 100);

    return {
      speedMs,
      speedKmh,
      accuracyPct
    };
  }, [log]);

  const handleSaveLog = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(log));
    } catch {
      // Ignore storage quota errors
    }
    showNotice('success', 'Catatan observasi tersimpan di perangkat ini.');
  };

  const handleExportLkpdCsv = () => {
    const rows = [
      ['Lembar Observasi STEM - Turbo Pitch Chase'],
      ['Nama Siswa / Kelompok', `"${(log.studentName || 'Belum Diisi').replace(/"/g, '""')}"`],
      ['Jarak Tempuh (m)', log.distanceM],
      ['Durasi Sesi (detik)', log.durationSec],
      ['Kelajuan Rata-rata (m/s)', computedMetrics.speedMs.toFixed(2)],
      ['Kelajuan Rata-rata (km/jam)', computedMetrics.speedKmh.toFixed(1)],
      ['Kuis Teknik Benar', log.correctQuizzes],
      ['Total Bola Ditangkap', log.totalQuizzes],
      ['Akurasi Teknik (%)', `${computedMetrics.accuracyPct.toFixed(0)}%`],
      ['Kesimpulan STEM', `"${(log.reflection || '-').replace(/"/g, '""')}"`]
    ];

    const csvContent = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'lkpd-observasi-turbo-pitch-chase.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="arena-game"
      className="py-12 border-t border-slate-200 bg-white"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-sky-700 tracking-wide">
              03. Arena Praktikum &amp; Observasi Game
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 mt-1 text-balance">
              Turbo Pitch Chase: Terapkan Strategi Kinematika &amp; Teknik Sepak Bola
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Mainkan game interaktif di bawah ini, lalu tarik data telemetri atau catat jarak tempuh, waktu, dan akurasi kuis ke dalam Lembar Observasi STEM.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                playStartRef.current = Date.now();
                setIframeKey((k) => k + 1);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Muat Ulang Game
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-4 h-4" />
                  Keluar Layar Penuh
                </>
              ) : (
                <>
                  <Maximize2 className="w-4 h-4" />
                  Layar Penuh
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Embedded Game Frame */}
          <div
            ref={frameWrapperRef}
            className={`lg:col-span-8 bg-slate-900 border border-slate-200 rounded-xl overflow-hidden flex flex-col ${
              isFullscreen ? 'fixed inset-0 z-50 rounded-none' : 'min-h-[640px]'
            }`}
          >
            {isFullscreen && (
              <div className="bg-slate-900 text-white px-4 py-2 flex items-center justify-between border-b border-slate-800">
                <span className="text-sm font-semibold">
                  Turbo Pitch Chase — Mode Praktikum Layar Penuh
                </span>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 rounded-lg cursor-pointer"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  Tutup
                </button>
              </div>
            )}
            <iframe
              ref={iframeRef}
              key={iframeKey}
              src={TURBO_PITCH_CHASE_URL}
              onLoad={handleIframeLoad}
              title="Turbo Pitch Chase — Mobil Sport vs Polisi dan Teknik Sepak Bola"
              className="w-full flex-1 min-h-[640px] border-0 bg-slate-50"
            />
          </div>

          {/* Right Panel: Digital STEM Observation Worksheet (LKPD) */}
          <form
            onSubmit={handleSaveLog}
            className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-5"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-sky-700">
                    Lembar Kerja Peserta Didik (LKPD)
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 mt-0.5">
                    Catatan Observasi Eksperimen
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleSyncFromGame}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-sky-800 bg-sky-100/80 hover:bg-sky-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title="Tarik jarak dan jumlah kuis langsung dari game yang sedang berjalan"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Tarik Data
                </button>
              </div>

              <p className="text-xs text-slate-600">
                Mainkan sesi balapan lalu klik <strong>Tarik Data</strong> atau isi manual untuk menghitung kelajuan rata-rata serta akurasi teknik.
              </p>

              <div>
                <label
                  htmlFor="lkpd-name"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Nama Siswa / Kelompok
                </label>
                <input
                  id="lkpd-name"
                  type="text"
                  placeholder="Contoh: Kelompok 2 — Kelas VIII"
                  value={log.studentName}
                  onChange={(e) =>
                    setLog((prev) => ({ ...prev, studentName: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-2 focus:outline-sky-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="lkpd-dist"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Jarak Tempuh (m)
                  </label>
                  <input
                    id="lkpd-dist"
                    type="number"
                    min={0}
                    max={2000}
                    value={log.distanceM}
                    onChange={(e) =>
                      setLog((prev) => ({ ...prev, distanceM: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-2 focus:outline-sky-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="lkpd-time"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Durasi Sesi (detik)
                  </label>
                  <input
                    id="lkpd-time"
                    type="number"
                    min={1}
                    max={600}
                    value={log.durationSec}
                    onChange={(e) =>
                      setLog((prev) => ({ ...prev, durationSec: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-2 focus:outline-sky-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="lkpd-correct"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Kuis Teknik Benar
                  </label>
                  <input
                    id="lkpd-correct"
                    type="number"
                    min={0}
                    max={50}
                    value={log.correctQuizzes}
                    onChange={(e) =>
                      setLog((prev) => ({
                        ...prev,
                        correctQuizzes: e.target.value
                      }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-2 focus:outline-sky-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="lkpd-total"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Total Bola Ditangkap
                  </label>
                  <input
                    id="lkpd-total"
                    type="number"
                    min={1}
                    max={50}
                    value={log.totalQuizzes}
                    onChange={(e) =>
                      setLog((prev) => ({
                        ...prev,
                        totalQuizzes: e.target.value
                      }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-2 focus:outline-sky-600"
                  />
                </div>
              </div>

              {/* Automated STEM Calculations separated by hairline */}
              <div className="pt-3 border-t border-slate-200 space-y-2">
                <div className="text-xs font-semibold text-slate-700">
                  Kalkulasi Otomatis (Kinematika &amp; Rasio)
                </div>
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Kelajuan Rata-Rata (v = s/t)</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {computedMetrics.speedMs.toFixed(1)} m/s ({computedMetrics.speedKmh.toFixed(1)} km/j)
                  </span>
                </div>
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Akurasi Teknik Sepak Bola</span>
                  <span className="font-mono tabular-nums font-semibold text-emerald-700">
                    {computedMetrics.accuracyPct.toFixed(0)}%
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="lkpd-reflection"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Kesimpulan STEM (Hubungan Turbo &amp; Teknik Bola)
                </label>
                <textarea
                  id="lkpd-reflection"
                  rows={3}
                  placeholder="Tuliskan bagaimana percepatan turbo atau teknik stopping/passing memengaruhi hasil kejaran..."
                  value={log.reflection}
                  onChange={(e) =>
                    setLog((prev) => ({ ...prev, reflection: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-2 focus:outline-sky-600"
                />
              </div>
            </div>

            <div className="pt-2 space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="submit"
                  className="py-2.5 px-3 text-xs sm:text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Simpan LKPD
                </button>
                <button
                  type="button"
                  onClick={handleExportLkpdCsv}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs sm:text-sm font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  Unduh CSV
                </button>
              </div>

              {statusMessage && (
                <div
                  className={`flex items-start gap-1.5 text-xs font-semibold ${
                    statusMessage.type === 'success'
                      ? 'text-emerald-700'
                      : 'text-sky-700'
                  }`}
                >
                  {statusMessage.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{statusMessage.text}</span>
                </div>
              )}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};
