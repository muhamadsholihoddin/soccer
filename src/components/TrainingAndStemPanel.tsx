import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Play,
  ShieldAlert,
  Star,
  Target,
  X,
} from 'lucide-react';
import {
  PlayerProfile,
  StemCategoryId,
  StemLabParams,
  TechniqueId,
  TrainingMissionSpec,
} from '../types/game';
import { STEM_LEARNING_TOPICS, TRAINING_MISSIONS } from '../data/curriculumData';
import { soundEngine } from '../utils/audioEngine';

interface TrainingHubProps {
  profile: PlayerProfile;
  selectedTechnique: TechniqueId;
  selectedLevel: 1 | 2 | 3 | 4;
  onSelectMission: (tech: TechniqueId, level: 1 | 2 | 3 | 4) => void;
  onStartPlay: () => void;
  onOpenQuiz: (tech: TechniqueId) => void;
  onBack: () => void;
}

export const TrainingHubModal: React.FC<TrainingHubProps> = ({
  profile,
  selectedTechnique,
  selectedLevel,
  onSelectMission,
  onStartPlay,
  onOpenQuiz,
  onBack,
}) => {
  const mission: TrainingMissionSpec =
    TRAINING_MISSIONS.find((m) => m.id === selectedTechnique) || TRAINING_MISSIONS[0];
  const progress = profile.missions[mission.id];

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/88 overflow-y-auto p-4 sm:p-6">
      <div className="max-w-6xl mx-auto bg-slate-900 border border-slate-800 rounded-xl p-5 sm:p-7 text-slate-100">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onBack();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Menu</span>
            </button>
            <div>
              <div className="text-xs font-bold text-emerald-400">TRAINING MODE · PJOK × STEM</div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                Pusat Latihan 4 Teknik Dasar Sepak Bola
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onOpenQuiz(mission.id);
              }}
              className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white cursor-pointer"
            >
              Kuis {mission.id.toUpperCase()} (5 Soal)
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiConfirm();
                soundEngine.playWhistle('short');
                onStartPlay();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs sm:text-sm font-bold text-white shadow-lg cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Mulai Latihan 3D (Lv.{selectedLevel})</span>
            </button>
          </div>
        </div>

        {/* 4 Mission Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-5">
          {TRAINING_MISSIONS.map((m) => {
            const p = profile.missions[m.id];
            const active = m.id === selectedTechnique;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onSelectMission(m.id, 1);
                }}
                className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-950/80 border-sky-400 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-sky-400 font-bold">{m.code}</span>
                  <span className="flex items-center gap-0.5 text-amber-400">
                    <Star className="w-3 h-3 fill-current" />
                    {p.stars}/3
                  </span>
                </div>
                <div className="font-display text-sm font-bold mt-1">{m.title}</div>
              </button>
            );
          })}
        </div>

        {/* Content Grid: Materials & Levels + STEM Integration */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
          {/* Left: Materials + Safety */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-xs font-bold text-sky-400">{mission.subtitle}</div>
              <p className="text-xs sm:text-sm text-slate-200 mt-1.5 leading-relaxed">
                <strong>Tujuan Pembelajaran:</strong> {mission.goal}
              </p>
              {mission.safetyNote && (
                <div className="mt-3 p-3 rounded-lg bg-amber-950/50 border border-amber-500/40 flex items-start gap-2.5 text-xs text-amber-200">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>{mission.safetyNote}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {mission.materials.map((sec, i) => (
                <div key={i} className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                  <h4 className="font-display text-sm font-bold text-white">{sec.heading}</h4>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{sec.body}</p>
                </div>
              ))}
            </div>

            {/* STEM 4-Pillar Integration */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-xs font-bold text-emerald-400 mb-3">
                INTEGRASI STEM PADA {mission.title}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="font-bold text-sky-400">SCIENCE:</span>{' '}
                  <span className="text-slate-300">{mission.stem.science}</span>
                </div>
                <div>
                  <span className="font-bold text-emerald-400">TECHNOLOGY:</span>{' '}
                  <span className="text-slate-300">{mission.stem.technology}</span>
                </div>
                <div>
                  <span className="font-bold text-amber-400">ENGINEERING:</span>{' '}
                  <span className="text-slate-300">{mission.stem.engineering}</span>
                </div>
                <div>
                  <span className="font-bold text-rose-400">MATHEMATICS:</span>{' '}
                  <span className="text-slate-300">{mission.stem.mathematics}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: 4 Challenge Levels + Progress */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className="flex items-center justify-between text-xs mb-3">
                <span className="font-bold text-white">Pilih Level Tantangan (1–4)</span>
                <span className="font-mono tabular-nums text-slate-400">
                  Skor Terbaik: {progress.bestScore} · Akurasi {progress.accuracy}%
                </span>
              </div>

              <div className="space-y-2.5">
                {mission.levels.map((lvl) => {
                  const done = progress.levelsCompleted.includes(lvl.level);
                  const isSel = lvl.level === selectedLevel;
                  return (
                    <button
                      key={lvl.level}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onSelectMission(mission.id, lvl.level);
                      }}
                      className={`w-full text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                        isSel
                          ? 'bg-emerald-950/60 border-emerald-400'
                          : 'bg-slate-900 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">{lvl.title}</span>
                        {done && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Lulus
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-300 mt-1">{lvl.objective}</p>
                      <p className="text-[11px] text-sky-300 mt-1.5">Tips: {lvl.hint}</p>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiConfirm();
                  soundEngine.playWhistle('short');
                  onStartPlay();
                }}
                className="w-full mt-4 py-3 rounded-lg bg-gradient-to-r from-emerald-500 to-sky-600 hover:from-emerald-400 hover:to-sky-500 text-sm font-bold text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <Target className="w-4 h-4" />
                <span>Masuk Lapangan 3D — Level {selectedLevel}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface StemLearningDockProps {
  params: StemLabParams;
  onChangeParams: (p: StemLabParams) => void;
  onLaunchDemo: () => void;
  onBack: () => void;
}

export const StemLearningDock: React.FC<StemLearningDockProps> = ({
  params,
  onChangeParams,
  onLaunchDemo,
  onBack,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const topic =
    STEM_LEARNING_TOPICS.find((t) => t.id === params.category) || STEM_LEARNING_TOPICS[0];

  const handleCategorySwitch = (cat: StemCategoryId) => {
    soundEngine.playUiClick();
    setSelectedOpt(null);
    onChangeParams({ ...params, category: cat });
  };

  return (
    <>
      {/* Top Minimal Header */}
      <div className="fixed inset-x-0 top-0 z-20 p-3 sm:p-4 flex items-center justify-between pointer-events-none">
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            onBack();
          }}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-950/90 border border-slate-700 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Menu Utama</span>
        </button>

        <div className="pointer-events-auto flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-950/95 border border-slate-700">
          <FlaskConical className="w-4 h-4 text-sky-400" />
          <span className="text-xs font-bold text-white">STEM LEARNING MODE · LAB 3D</span>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playUiConfirm();
            onLaunchDemo();
          }}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-lg cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>Uji Simulasi 3D</span>
        </button>
      </div>

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(960px,95vw)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-t-lg bg-slate-950/95 border border-b-0 border-slate-700 text-[11px] font-semibold text-slate-200 hover:text-white cursor-pointer"
        >
          {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{collapsed ? 'Tampilkan Panel STEM' : 'Sembunyikan Panel'}</span>
        </button>

        {!collapsed && (
          <div className="w-full bg-slate-950/95 border border-slate-700 rounded-xl p-4 sm:p-5 shadow-2xl text-slate-100 max-h-[55vh] overflow-y-auto">
            {/* 4 STEM Tabs */}
            <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-900 rounded-lg border border-slate-800 mb-4">
              {STEM_LEARNING_TOPICS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleCategorySwitch(t.id)}
                  className={`py-2 px-2 rounded-md text-xs font-bold uppercase transition-colors cursor-pointer ${
                    t.id === params.category
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {t.id}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
              {/* Explanation + Formula */}
              <div className="md:col-span-5 space-y-2.5">
                <div>
                  <h3 className="font-display text-base font-bold text-white">{topic.title}</h3>
                  <div className="text-[11px] text-sky-400">{topic.subtitle}</div>
                </div>
                <p className="text-slate-300 leading-relaxed">{topic.explanation}</p>
                <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                  <div className="text-[11px] text-slate-400">{topic.formulaLabel}</div>
                  <div className="font-mono tabular-nums font-semibold text-emerald-400 mt-0.5">
                    {topic.formula}
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  <strong>Contoh Sepak Bola:</strong> {topic.footballExample}
                </p>
              </div>

              {/* Interactive 3D Parameter Sliders */}
              <div className="md:col-span-3 p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-3">
                <div className="font-bold text-white">Kontrol Simulasi 3D</div>

                {params.category === 'science' && (
                  <>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>Gaya Tendang</span>
                        <span className="font-mono text-sky-400">{params.kickForceN} N</span>
                      </div>
                      <input
                        type="range"
                        min={250}
                        max={850}
                        step={25}
                        value={params.kickForceN}
                        onChange={(e) =>
                          onChangeParams({ ...params, kickForceN: Number(e.target.value) })
                        }
                        className="w-full accent-sky-500 cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>Sudut Elevasi</span>
                        <span className="font-mono text-emerald-400">{params.launchAngleDeg}°</span>
                      </div>
                      <input
                        type="range"
                        min={8}
                        max={45}
                        step={1}
                        value={params.launchAngleDeg}
                        onChange={(e) =>
                          onChangeParams({ ...params, launchAngleDeg: Number(e.target.value) })
                        }
                        className="w-full accent-emerald-500 cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>Koef. Gesek Rumput</span>
                        <span className="font-mono text-amber-400">{params.turfFriction}</span>
                      </div>
                      <input
                        type="range"
                        min={0.1}
                        max={0.8}
                        step={0.05}
                        value={params.turfFriction}
                        onChange={(e) =>
                          onChangeParams({ ...params, turfFriction: Number(e.target.value) })
                        }
                        className="w-full accent-amber-500 cursor-pointer"
                      />
                    </div>
                  </>
                )}

                {params.category === 'technology' && (
                  <p className="text-slate-300 leading-relaxed">
                    Panel hijau di gawang menampilkan bidang sensor <strong>Goal-Line Technology (GLT)</strong>. Tekan tombol di bawah untuk menguji bola melintasi garis!
                  </p>
                )}

                {params.category === 'engineering' && (
                  <div className="space-y-2">
                    <div className="text-slate-300">Pilih Rute Rekayasa Taktik:</div>
                    {(
                      [
                        { id: 'direct', label: 'Lurus (Terhalang Bek)' },
                        { id: 'wing_curling', label: 'Sayap Kanan Melengkung' },
                        { id: 'tiki_taka', label: 'Segitiga Sayap Kiri' },
                      ] as const
                    ).map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => onChangeParams({ ...params, engineeringPath: r.id })}
                        className={`w-full text-left px-2.5 py-1.5 rounded border text-[11px] font-semibold cursor-pointer ${
                          params.engineeringPath === r.id
                            ? 'bg-emerald-600 border-emerald-400 text-white'
                            : 'bg-slate-950 border-slate-700 text-slate-300'
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                )}

                {params.category === 'mathematics' && (
                  <>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>Jarak ke Gawang</span>
                        <span className="font-mono text-sky-400">{params.mathDistanceM} m</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={30}
                        step={1}
                        value={params.mathDistanceM}
                        onChange={(e) =>
                          onChangeParams({ ...params, mathDistanceM: Number(e.target.value) })
                        }
                        className="w-full accent-sky-500 cursor-pointer"
                      />
                    </div>
                    <div className="p-2 rounded bg-slate-950 border border-slate-800 font-mono text-[11px]">
                      Sudut Gawang:{' '}
                      <strong className="text-emerald-400">
                        {(
                          (2 *
                            Math.atan(params.mathTargetWidthM / (2 * params.mathDistanceM)) *
                            180) /
                          Math.PI
                        ).toFixed(1)}
                        °
                      </strong>
                    </div>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiConfirm();
                    onLaunchDemo();
                  }}
                  className="w-full py-2 rounded-lg bg-sky-600 hover:bg-sky-500 font-bold text-white cursor-pointer"
                >
                  Jalankan Bola 3D
                </button>
              </div>

              {/* Mini Challenge */}
              <div className="md:col-span-4 p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-2">
                <div className="font-bold text-amber-300">Tantangan Mini STEM</div>
                <p className="text-slate-200">{topic.miniChallenge.question}</p>
                <div className="space-y-1.5">
                  {topic.miniChallenge.options.map((opt, idx) => {
                    const isPicked = selectedOpt === idx;
                    const isCorrect = idx === topic.miniChallenge.correctIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setSelectedOpt(idx);
                          if (isCorrect) soundEngine.playSuccessFanfare();
                          else soundEngine.playErrorCue();
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded border text-[11px] transition-colors cursor-pointer ${
                          isPicked
                            ? isCorrect
                              ? 'bg-emerald-950 border-emerald-400 text-emerald-200'
                              : 'bg-rose-950 border-rose-400 text-rose-200'
                            : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {selectedOpt !== null && (
                  <p
                    className={`text-[11px] font-medium ${
                      selectedOpt === topic.miniChallenge.correctIndex
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {selectedOpt === topic.miniChallenge.correctIndex
                      ? topic.miniChallenge.feedbackCorrect
                      : topic.miniChallenge.feedbackWrong}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

interface MissionQuickDrawerProps {
  mission: TrainingMissionSpec;
  currentLevel: 1 | 2 | 3 | 4;
  onSelectLevel: (lvl: 1 | 2 | 3 | 4) => void;
  onClose: () => void;
}

export const MissionQuickDrawer: React.FC<MissionQuickDrawerProps> = ({
  mission,
  currentLevel,
  onSelectLevel,
  onClose,
}) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
    <div className="max-w-2xl w-full bg-slate-900 border border-slate-700 rounded-xl p-5 sm:p-6 text-slate-100 max-h-[85vh] overflow-y-auto">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
        <div>
          <div className="text-xs font-bold text-emerald-400">{mission.code} · MATERI &amp; STEM</div>
          <h3 className="font-display text-lg font-bold text-white">{mission.title}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {mission.safetyNote && (
        <div className="mb-4 p-3 rounded-lg bg-amber-950/60 border border-amber-500/40 text-xs text-amber-200">
          {mission.safetyNote}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs mb-4">
        {mission.materials.map((m, idx) => (
          <div key={idx} className="p-3 rounded-lg bg-slate-950 border border-slate-800">
            <div className="font-bold text-white">{m.heading}</div>
            <p className="text-slate-300 mt-1 leading-relaxed">{m.body}</p>
          </div>
        ))}
      </div>

      <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs space-y-1 mb-4">
        <div className="font-bold text-sky-400">Integrasi STEM:</div>
        <p className="text-slate-300"><strong>S:</strong> {mission.stem.science}</p>
        <p className="text-slate-300"><strong>T:</strong> {mission.stem.technology}</p>
        <p className="text-slate-300"><strong>E:</strong> {mission.stem.engineering}</p>
        <p className="text-slate-300"><strong>M:</strong> {mission.stem.mathematics}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {([1, 2, 3, 4] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => {
                onSelectLevel(lvl);
                onClose();
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                lvl === currentLevel
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              Lv.{lvl}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer"
        >
          Lanjut Bermain
        </button>
      </div>
    </div>
  </div>
);
