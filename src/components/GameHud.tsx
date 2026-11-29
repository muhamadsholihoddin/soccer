import React from 'react';
import { ArrowLeft, BookOpen, Camera, Pause, Play } from 'lucide-react';
import { CameraPreset, WorldHudTelemetry } from '../types/game';

interface GameHudProps {
  telemetry: WorldHudTelemetry;
  cameraPreset: CameraPreset;
  isPaused: boolean;
  showMaterialToggle?: boolean;
  onToggleMaterial?: () => void;
  onTogglePause?: () => void;
  onChangeCamera: (preset: CameraPreset) => void;
  onBack: () => void;
  onResolveHeadingDecision?: (isSafeOptimal: boolean, reason: string) => void;
  onResolveTacticalPrompt?: (isOptimal: boolean, feedback: string) => void;
  matchTeams?: { homeShort: string; awayShort: string };
}

export const GameHud: React.FC<GameHudProps> = ({
  telemetry,
  cameraPreset,
  isPaused,
  showMaterialToggle,
  onToggleMaterial,
  onTogglePause,
  onChangeCamera,
  onBack,
  onResolveHeadingDecision,
  onResolveTacticalPrompt,
  matchTeams,
}) => {
  const toneBorder =
    telemetry.feedbackTone === 'goal'
      ? 'border-amber-400 bg-slate-950/95 text-amber-300'
      : telemetry.feedbackTone === 'success'
      ? 'border-emerald-500 bg-slate-950/95 text-emerald-300'
      : telemetry.feedbackTone === 'warning'
      ? 'border-rose-500 bg-slate-950/95 text-rose-300'
      : 'border-slate-700 bg-slate-950/90 text-slate-200';

  const cameras: { id: CameraPreset; label: string }[] = [
    { id: 'broadcast', label: 'Broadcast' },
    { id: 'action', label: 'Action' },
    { id: 'tactical', label: 'Taktis' },
    { id: 'closeup', label: 'Close-Up' },
  ];

  const formatSec = (s: number) => {
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 p-3 sm:p-4 flex flex-col gap-2.5">
      {/* Top Broadcast Scoreboard Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-950/90 border border-slate-700 text-xs font-semibold text-slate-100 hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Menu</span>
          </button>

          {showMaterialToggle && onToggleMaterial && (
            <button
              type="button"
              onClick={onToggleMaterial}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-700 hover:bg-sky-600 text-xs font-semibold text-white cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Materi &amp; STEM</span>
            </button>
          )}
        </div>

        {/* Center PES Broadcast Scoreboard */}
        <div className="pointer-events-auto flex items-center gap-3 px-4 py-1.5 rounded-lg bg-slate-950/95 border border-slate-700 shadow-lg">
          {matchTeams ? (
            <>
              <span className="text-xs font-bold text-sky-400">{matchTeams.homeShort}</span>
              <span className="font-mono tabular-nums text-base font-bold text-white bg-slate-900 px-2.5 py-0.5 rounded border border-slate-700">
                {telemetry.homeGoals ?? 0} - {telemetry.awayGoals ?? 0}
              </span>
              <span className="text-xs font-bold text-rose-400">{matchTeams.awayShort}</span>
              <span className="text-slate-600">|</span>
              <span className="font-mono tabular-nums text-xs font-semibold text-emerald-400">
                {telemetry.matchClockMin ?? 0}&apos;
              </span>
            </>
          ) : (
            <>
              <span className="text-xs font-bold text-sky-400 whitespace-nowrap">
                {telemetry.modeLabel}
              </span>
              <span className="text-slate-600">·</span>
              <span className="font-mono tabular-nums text-xs font-semibold text-white">
                Skor {telemetry.score}
              </span>
              <span className="text-slate-600">·</span>
              <span className="font-mono tabular-nums text-xs font-semibold text-amber-300">
                {formatSec(telemetry.timeLeft)}
              </span>
            </>
          )}
        </div>

        {/* Camera & Pause Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <div className="hidden md:flex items-center bg-slate-950/90 border border-slate-800 rounded-lg p-0.5">
            <Camera className="w-3.5 h-3.5 text-slate-400 mx-1.5" />
            {cameras.map((cam) => (
              <button
                key={cam.id}
                type="button"
                onClick={() => onChangeCamera(cam.id)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                  cameraPreset === cam.id
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {cam.label}
              </button>
            ))}
          </div>

          {onTogglePause && (
            <button
              type="button"
              onClick={onTogglePause}
              className="p-2 rounded-lg bg-slate-950/90 border border-slate-700 text-slate-100 hover:bg-slate-800 cursor-pointer"
              aria-label={isPaused ? 'Lanjutkan' : 'Jeda'}
            >
              {isPaused ? <Play className="w-4 h-4 text-emerald-400" /> : <Pause className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Compact Live STEM Telemetry Strip + Feedback Banner */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className={`px-3.5 py-1.5 rounded-lg border text-xs font-medium max-w-xl ${toneBorder}`}>
          {telemetry.feedbackText}
        </div>

        <div className="flex items-center gap-3 px-3.5 py-1.5 rounded-lg bg-slate-950/90 border border-slate-800 text-[11px] font-mono tabular-nums text-slate-300">
          <span>
            v: <strong className="text-white">{telemetry.speedMs} m/s</strong>
          </span>
          <span className="text-slate-600">·</span>
          <span>
            Sudut: <strong className="text-sky-400">{telemetry.passAngleDeg}°</strong>
          </span>
          <span className="text-slate-600">·</span>
          <span>
            Ek: <strong className="text-emerald-400">{telemetry.kineticEnergyJ} J</strong>
          </span>
          {telemetry.obstaclesTotal > 0 && (
            <>
              <span className="text-slate-600">·</span>
              <span>
                Target:{' '}
                <strong className="text-amber-300">
                  {telemetry.obstaclesCleared}/{telemetry.obstaclesTotal}
                </strong>
              </span>
            </>
          )}
        </div>
      </div>

      {/* Heading Safe Technique & Decision Overlay */}
      {telemetry.headingDecisionOptions && onResolveHeadingDecision && (
        <div className="pointer-events-auto mx-auto mt-2 max-w-xl w-full bg-slate-950/95 border border-sky-500 rounded-xl p-4 shadow-2xl">
          <div className="text-xs font-bold text-sky-400 mb-1">
            KEPUTUSAN TEKNIK &amp; KESELAMATAN HEADING
          </div>
          <p className="text-sm text-slate-100 font-medium mb-3">
            Bola lambung melengkung ke arahmu. Pilih tindakan yang paling tepat dan aman:
          </p>
          <div className="flex flex-col gap-2">
            {telemetry.headingDecisionOptions.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onResolveHeadingDecision(opt.isSafeOptimal, opt.reason)}
                className="text-left px-3.5 py-2.5 rounded-lg bg-slate-900 hover:bg-sky-900/60 border border-slate-700 hover:border-sky-400 text-xs font-medium text-slate-100 transition-colors cursor-pointer"
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Match Mode Tactical STEM Decision Modal */}
      {telemetry.tacticalPrompt && onResolveTacticalPrompt && (
        <div className="pointer-events-auto mx-auto mt-2 max-w-xl w-full bg-slate-950/95 border border-emerald-500 rounded-xl p-5 shadow-2xl">
          <div className="text-xs font-bold text-emerald-400 mb-1">
            MOMEN KEPUTUSAN TAKTIS STEM
          </div>
          <p className="text-sm font-semibold text-white">{telemetry.tacticalPrompt.situation}</p>
          <p className="text-xs text-slate-400 mt-1 mb-3">{telemetry.tacticalPrompt.stemHint}</p>
          <div className="flex flex-col gap-2">
            {telemetry.tacticalPrompt.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onResolveTacticalPrompt(opt.isOptimal, opt.feedback)}
                className="text-left px-3.5 py-2.5 rounded-lg bg-slate-900 hover:bg-emerald-900/50 border border-slate-700 hover:border-emerald-400 text-xs font-medium text-slate-100 transition-colors cursor-pointer"
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
