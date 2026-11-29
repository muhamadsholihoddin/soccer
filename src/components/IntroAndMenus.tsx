import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Compass,
  Dumbbell,
  FlaskConical,
  Gamepad2,
  HelpCircle,
  Info,
  Play,
  Settings,
  ShieldCheck,
  Trophy,
  User,
  Volume2,
  Zap,
} from 'lucide-react';
import { CameraPreset, GameScreen, GameSettings, PlayerProfile, TechniqueId } from '../types/game';
import { soundEngine } from '../utils/audioEngine';
import { computeMasteryStats } from '../utils/storage';
import { getDailyChallengeForDate, getMsUntilNextReset } from '../data/curriculumData';

interface IntroScreenProps {
  onStartGame: () => void;
  onNavigate: (s: GameScreen) => void;
}

export const IntroScreen: React.FC<IntroScreenProps> = ({ onStartGame, onNavigate }) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/70">
      {/* Top Broadcast Header */}
      <div className="flex items-center justify-between">
        <div className="text-xs font-semibold tracking-wider text-sky-400">
          ESPERINO DIGITAL STADIUM · SMP PJOK × STEM
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-300">
          3D CONSOLE EXPERIENCE
        </div>
      </div>

      {/* Center Hero Title */}
      <div className="max-w-3xl my-auto">
        <div className="text-xs sm:text-sm font-bold tracking-widest text-emerald-400 uppercase mb-2">
          STEM-BASED INTERACTIVE LEARNING
        </div>
        <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white leading-[1.05] text-balance drop-shadow-lg">
          ESPERINO FOOTBALL ADVENTURE
        </h1>
        <p className="mt-3 text-base sm:text-xl font-medium text-sky-200 max-w-xl">
          &ldquo;Learn Football, Play Football, Become a Champion&rdquo;
        </p>
        <p className="mt-3 text-xs sm:text-sm text-slate-300 max-w-lg leading-relaxed">
          Kuasai teknik dasar passing, dribbling, heading, dan shooting di stadion 3D bergaya konsol sambil membedah sains, teknologi, rekayasa, dan matematika di balik setiap tendangan.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playUiConfirm();
              soundEngine.playWhistle('short');
              onStartGame();
            }}
            className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-sky-600 hover:from-emerald-400 hover:to-sky-500 text-sm sm:text-base font-bold text-white shadow-xl transition-transform active:scale-95 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>START GAME</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playUiClick();
              onNavigate('howto');
            }}
            className="inline-flex items-center gap-2 px-4 py-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs sm:text-sm font-semibold text-slate-100 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-sky-400" />
            <span>HOW TO PLAY</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playUiClick();
              onNavigate('about');
            }}
            className="inline-flex items-center gap-2 px-4 py-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs sm:text-sm font-semibold text-slate-100 cursor-pointer"
          >
            <Info className="w-4 h-4 text-emerald-400" />
            <span>ABOUT</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playUiClick();
              onNavigate('settings');
            }}
            className="inline-flex items-center gap-2 px-4 py-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs sm:text-sm font-semibold text-slate-100 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-300" />
            <span>SETTINGS</span>
          </button>
        </div>
      </div>

      {/* Bottom Prompt */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400 border-t border-slate-800/80 pt-4">
        <span>Passing · Dribbling · Heading · Shooting</span>
        <span>Kontrol Keyboard (WASD + X/K/E/Q) &amp; Joystick Virtual</span>
      </div>
    </div>
  );
};

interface MainMenuProps {
  profile: PlayerProfile;
  onSelectScreen: (s: GameScreen) => void;
  onLaunchDailyTask: (screen: GameScreen, technique?: TechniqueId) => void;
  onDailyRolloverCheck: () => void;
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const MainMenuScreen: React.FC<MainMenuProps> = ({
  profile,
  onSelectScreen,
  onLaunchDailyTask,
  onDailyRolloverCheck,
}) => {
  const stats = computeMasteryStats(profile);
  const [msLeft, setMsLeft] = useState<number>(() => getMsUntilNextReset());
  const rolloverRef = useRef(onDailyRolloverCheck);
  rolloverRef.current = onDailyRolloverCheck;

  useEffect(() => {
    const id = window.setInterval(() => {
      const remaining = getMsUntilNextReset();
      setMsLeft(remaining);
      if (remaining <= 1000) {
        rolloverRef.current();
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const dailySpec = getDailyChallengeForDate();
  const dailyProgress = profile.dailyChallenge;
  const nextIncompleteTask = dailySpec.tasks.find(
    (t) => dailyProgress[t.metric] < t.target
  );

  const menuCards: {
    id: GameScreen;
    title: string;
    subtitle: string;
    meta: string;
    icon: React.ReactNode;
    accent: string;
  }[] = [
    {
      id: 'training',
      title: 'TRAINING MODE',
      subtitle: 'Latihan 4 teknik dasar sepak bola (Passing, Dribbling, Heading, Shooting) dengan 4 level.',
      meta: `${stats.totalStars}/12 Bintang · ${stats.completedMissions}/4 Misi`,
      icon: <Dumbbell className="w-6 h-6 text-emerald-400" />,
      accent: 'hover:border-emerald-400',
    },
    {
      id: 'stem',
      title: 'STEM LEARNING MODE',
      subtitle: 'Eksplorasi 3D Science, Technology, Engineering & Mathematics di lapangan stadion.',
      meta: '4 Lab Simulasi Interaktif',
      icon: <FlaskConical className="w-6 h-6 text-sky-400" />,
      accent: 'hover:border-sky-400',
    },
    {
      id: 'skill_challenge',
      title: 'SKILL CHALLENGE',
      subtitle: 'Rangkaian tantangan gabungan Passing → Dribbling → Heading → Shooting berwaktu.',
      meta: `Rekor Terbaik: ${profile.skillChallengeBestScore} pts`,
      icon: <Zap className="w-6 h-6 text-amber-400" />,
      accent: 'hover:border-amber-400',
    },
    {
      id: 'match',
      title: 'MATCH MODE',
      subtitle: 'Pertandingan 3D 5v5 atau 11v11 bergaya konsol dengan keputusan taktis STEM.',
      meta: `${profile.matchesWon} Menang / ${profile.matchesPlayed} Laga`,
      icon: <Gamepad2 className="w-6 h-6 text-sky-400" />,
      accent: 'hover:border-sky-400',
    },
    {
      id: 'quiz',
      title: 'QUIZ MODE',
      subtitle: 'Kuis per teknik (5 soal) dan Evaluasi Akhir STEM (20 soal) lengkap dengan pembahasan.',
      meta: `Nilai Evaluasi: ${profile.finalExamBestScore}/100`,
      icon: <BookOpen className="w-6 h-6 text-emerald-400" />,
      accent: 'hover:border-emerald-400',
    },
    {
      id: 'profile',
      title: 'PLAYER PROFILE',
      subtitle: 'Lihat avatar, level, lencana, statistik penguasaan materi, dan riwayat latihan.',
      meta: `Level ${profile.level} · ${profile.badges.length}/5 Lencana`,
      icon: <User className="w-6 h-6 text-slate-200" />,
      accent: 'hover:border-slate-400',
    },
  ];

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-8 bg-slate-950/80 overflow-y-auto">
      {/* Header Bar */}
      <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="text-xs font-bold tracking-wider text-sky-400">
            ESPERINO FOOTBALL ADVENTURE
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Menu Utama Stadion
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-right">
            <div className="text-xs font-semibold text-white">{profile.studentName}</div>
            <div className="text-[11px] font-mono tabular-nums text-slate-400">
              Lv.{profile.level} · {profile.totalScore} pts · {stats.masteryPct}% Penguasaan
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiConfirm();
              onSelectScreen('result');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500/15 border border-amber-400/50 text-xs font-semibold text-amber-300 hover:bg-amber-500/25 cursor-pointer"
          >
            <Trophy className="w-4 h-4" />
            <span>Result &amp; Trofi</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onSelectScreen('settings');
            }}
            className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Pengaturan"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onSelectScreen('intro');
            }}
            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
          >
            Intro
          </button>
        </div>
      </div>

      {/* Daily Challenge 24h Card */}
      <div className="max-w-6xl w-full mx-auto mt-5 p-4 sm:p-5 rounded-xl bg-slate-900/95 border border-emerald-500/40 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-3.5">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
              <CalendarClock className="w-4 h-4" />
              <span>DAILY CHALLENGE · RESET TIAP 24 JAM</span>
              <span className="text-slate-600">·</span>
              <span className="font-mono tabular-nums text-amber-300">
                Reset {formatCountdown(msLeft)}
              </span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-white mt-0.5">
              {dailySpec.title}
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">{dailySpec.subtitle}</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-[11px] text-slate-400">Hadiah Harian</div>
              <div className="font-mono tabular-nums text-sm font-bold text-amber-400">
                +{dailySpec.bonusXp} XP Ekstra
              </div>
            </div>
            {dailyProgress.rewardClaimed ? (
              <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-500/15 border border-emerald-400/50 text-xs font-bold text-emerald-300">
                <CheckCircle2 className="w-4 h-4" />
                <span>Tuntas Hari Ini</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiConfirm();
                  const target = nextIncompleteTask || dailySpec.tasks[0];
                  onLaunchDailyTask(target.recommendedScreen, target.recommendedTechnique);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Kerjakan Sekarang</span>
              </button>
            )}
          </div>
        </div>

        <div
          className={`grid grid-cols-1 ${
            dailySpec.tasks.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
          } gap-3`}
        >
          {dailySpec.tasks.map((task) => {
            const currentVal = Math.min(task.target, dailyProgress[task.metric] || 0);
            const pct = Math.min(100, Math.round((currentVal / task.target) * 100));
            const done = currentVal >= task.target;
            return (
              <div
                key={task.metric}
                className={`p-3 rounded-lg border text-xs ${
                  done
                    ? 'bg-emerald-950/40 border-emerald-500/50'
                    : 'bg-slate-950 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-semibold text-white">{task.label}</span>
                  <span
                    className={`font-mono tabular-nums font-bold ${
                      done ? 'text-emerald-400' : 'text-sky-400'
                    }`}
                  >
                    {currentVal}/{task.target}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      done ? 'bg-emerald-400' : 'bg-sky-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 6 Console Menu Cards */}
      <div className="max-w-6xl w-full mx-auto my-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {menuCards.map((card, i) => (
          <button
            key={card.id}
            type="button"
            onClick={() => {
              soundEngine.playUiConfirm();
              onSelectScreen(card.id);
            }}
            className={`group text-left p-5 rounded-xl bg-slate-900/95 border border-slate-800 ${card.accent} transition-all duration-150 hover:-translate-y-0.5 flex flex-col justify-between gap-4 cursor-pointer shadow-lg`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                {card.icon}
              </div>
              <span className="font-mono text-xs text-slate-500">0{i + 1}</span>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white group-hover:text-sky-300 transition-colors">
                {card.title}
              </h3>
              <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                {card.subtitle}
              </p>
            </div>
            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
              <span>{card.meta}</span>
              <span className="text-sky-400 font-sans font-semibold">Pilih →</span>
            </div>
          </button>
        ))}
      </div>

      {/* Quick Footer */}
      <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400 border-t border-slate-800 pt-3">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onSelectScreen('howto');
            }}
            className="hover:text-white cursor-pointer"
          >
            Cara Bermain
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onSelectScreen('about');
            }}
            className="hover:text-white cursor-pointer"
          >
            Tentang Media
          </button>
        </div>
        <span>Progres belajar tersimpan otomatis di perangkat ini</span>
      </div>
    </div>
  );
};

export const HowToPlayScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/92 p-4 overflow-y-auto">
    <div className="max-w-3xl w-full bg-slate-900 border border-slate-800 rounded-xl p-6 sm:p-8 text-slate-100 my-auto">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
        <div className="flex items-center gap-2.5">
          <Compass className="w-5 h-5 text-sky-400" />
          <h2 className="font-display text-2xl font-bold text-white">Cara Bermain &amp; Kontrol</h2>
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            onBack();
          }}
          className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
        >
          Kembali
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
        <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
          <div className="font-bold text-emerald-400 text-sm">Alur Belajar Juara</div>
          <p className="text-slate-300">
            1. Mulai dari <strong>Training Mode</strong> untuk mempelajari materi PJOK + konsep STEM pada Passing, Dribbling, Heading, dan Shooting.
          </p>
          <p className="text-slate-300">
            2. Eksplorasi fisika &amp; matematika bola di <strong>STEM Learning Mode</strong>.
          </p>
          <p className="text-slate-300">
            3. Uji kelincahan kombinasi 4 teknik di <strong>Skill Challenge</strong> dan mainkan laga penuh di <strong>Match Mode</strong>.
          </p>
          <p className="text-slate-300">
            4. Selesaikan <strong>Quiz Mode</strong> &amp; Evaluasi Akhir 20 soal untuk meraih gelar <em>STEM Football Master</em>!
          </p>
        </div>

        <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
          <div className="font-bold text-sky-400 text-sm">Kontrol Konsol (Keyboard / Sentuh)</div>
          <ul className="space-y-1.5 text-slate-300">
            <li><strong>Analog Kiri / WASD / Panah:</strong> Menggerakkan &amp; mengarahkan pemain.</li>
            <li><strong>× (Silang) / Spasi / J:</strong> Passing mendatar akurat.</li>
            <li><strong>□ (Kotak) / K / F (Tahan):</strong> Shooting ke gawang dengan bar tenaga.</li>
            <li><strong>△ (Segitiga) / E / I:</strong> Through Pass (umpan terobosan).</li>
            <li><strong>○ (Lingkaran) / Q / L:</strong> Umpan lambung melengkung.</li>
            <li><strong>R1 (Shift) &amp; L1 (Tab/C):</strong> Sprint &amp; Ganti pemain aktif.</li>
          </ul>
        </div>
      </div>
    </div>
  </div>
);

export const AboutScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/92 p-4 overflow-y-auto">
    <div className="max-w-2xl w-full bg-slate-900 border border-slate-800 rounded-xl p-6 sm:p-8 text-slate-100 my-auto">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <h2 className="font-display text-2xl font-bold text-white">Tentang Esperino Football Adventure</h2>
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            onBack();
          }}
          className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
        >
          Kembali
        </button>
      </div>
      <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
        <p>
          <strong>ESPERINO FOOTBALL ADVENTURE – STEM SOCCER GAME</strong> adalah media pembelajaran interaktif 3D untuk siswa SMP pada mata pelajaran PJOK yang terintegrasi dengan pendekatan <strong>STEM (Science, Technology, Engineering, Mathematics)</strong>.
        </p>
        <p>
          Mengadaptasi nuansa pertandingan stadion konsol klasik, siswa tidak hanya membaca teori, tetapi langsung mengendalikan pemain 3D, mengatur sudut &amp; energi tendangan, merancang jalur operan, memahami keselamatan heading, hingga mengambil keputusan taktis di tengah pertandingan.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-xs">
          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
            <div className="font-bold text-sky-400">Science</div>
            <div className="text-slate-400 mt-1">Gaya, gesekan, parabola &amp; energi kinetik</div>
          </div>
          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
            <div className="font-bold text-emerald-400">Technology</div>
            <div className="text-slate-400 mt-1">Simulasi 3D &amp; Goal-Line Tech</div>
          </div>
          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
            <div className="font-bold text-amber-400">Engineering</div>
            <div className="text-slate-400 mt-1">Strategi jalur &amp; ruang bebas</div>
          </div>
          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
            <div className="font-bold text-rose-400">Mathematics</div>
            <div className="text-slate-400 mt-1">Sudut, jarak, kelajuan &amp; akurasi</div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

interface SettingsScreenProps {
  settings: GameSettings;
  onUpdate: (s: GameSettings) => void;
  onBack: () => void;
  onResetProgress: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  onUpdate,
  onBack,
  onResetProgress,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/92 p-4 overflow-y-auto">
      <div className="max-w-lg w-full bg-slate-900 border border-slate-800 rounded-xl p-6 text-slate-100 my-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
          <div className="flex items-center gap-2">
            <Volume2 className="w-5 h-5 text-sky-400" />
            <h2 className="font-display text-xl font-bold text-white">Pengaturan Game</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onBack();
            }}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
          >
            Selesai
          </button>
        </div>

        <div className="space-y-4 text-xs">
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-950 border border-slate-800">
            <div>
              <div className="font-semibold text-white">Efek Suara (Tendangan, Peluit, Penonton)</div>
              <div className="text-slate-400">Audio interaktif stadion 3D</div>
            </div>
            <button
              type="button"
              onClick={() => onUpdate({ ...settings, sfxEnabled: !settings.sfxEnabled })}
              className={`px-3.5 py-1.5 rounded-md font-bold cursor-pointer ${
                settings.sfxEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {settings.sfxEnabled ? 'AKTIF' : 'MATI'}
            </button>
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-950 border border-slate-800">
            <div>
              <div className="font-semibold text-white">Musik Pembuka Stadion</div>
              <div className="text-slate-400">Musik latar menu bergaya konsol</div>
            </div>
            <button
              type="button"
              onClick={() => onUpdate({ ...settings, musicEnabled: !settings.musicEnabled })}
              className={`px-3.5 py-1.5 rounded-md font-bold cursor-pointer ${
                settings.musicEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {settings.musicEnabled ? 'AKTIF' : 'MATI'}
            </button>
          </div>

          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
            <div className="flex justify-between font-semibold text-white mb-2">
              <span>Volume Audio Utama</span>
              <span className="font-mono tabular-nums text-sky-400">
                {Math.round(settings.volume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.volume}
              onChange={(e) => onUpdate({ ...settings, volume: Number(e.target.value) })}
              className="w-full accent-sky-500 cursor-pointer"
            />
          </div>

          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
            <div className="font-semibold text-white mb-2">Kamera Default Pertandingan</div>
            <div className="grid grid-cols-4 gap-1.5">
              {(['broadcast', 'action', 'tactical', 'closeup'] as CameraPreset[]).map((cam) => (
                <button
                  key={cam}
                  type="button"
                  onClick={() => onUpdate({ ...settings, cameraPreset: cam })}
                  className={`py-2 rounded-md font-semibold capitalize cursor-pointer ${
                    settings.cameraPreset === cam
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  {cam}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
            <div className="font-semibold text-white mb-2">Joystick &amp; Tombol Virtual di Layar</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['auto', 'always', 'off'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdate({ ...settings, showTouchControls: mode })}
                  className={`py-2 rounded-md font-semibold uppercase cursor-pointer ${
                    settings.showTouchControls === mode
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  {mode === 'auto' ? 'Otomatis' : mode === 'always' ? 'Selalu' : 'Keyboard'}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
            <span className="text-slate-400">Reset semua bintang &amp; skor?</span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playErrorCue();
                onResetProgress();
              }}
              className="px-3 py-1.5 rounded-lg bg-rose-950 hover:bg-rose-900 border border-rose-700 text-rose-200 font-semibold cursor-pointer"
            >
              Reset Progres
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
