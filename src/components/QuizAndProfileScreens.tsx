import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  FileText,
  Gamepad2,
  Play,
  RotateCcw,
  Star,
  Trophy,
  User,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  DifficultyLevel,
  MatchConfig,
  PlayerProfile,
  QuizQuestion,
  StadiumTheme,
  TechniqueId,
} from '../types/game';
import {
  BADGES,
  FINAL_EVALUATION_QUESTIONS,
  TEAM_PRESETS,
  TECHNIQUE_QUIZ_BANK,
} from '../data/curriculumData';
import { computeMasteryStats } from '../utils/storage';
import { soundEngine } from '../utils/audioEngine';

interface QuizScreenProps {
  initialTopic: TechniqueId | 'final' | null;
  profile: PlayerProfile;
  onCompleteQuiz: (
    topic: TechniqueId | 'final',
    scorePct: number,
    correctCount: number,
    totalCount: number
  ) => void;
  onBack: () => void;
}

export const QuizCenterScreen: React.FC<QuizScreenProps> = ({
  initialTopic,
  profile,
  onCompleteQuiz,
  onBack,
}) => {
  const [selectedTopic, setSelectedTopic] = useState<TechniqueId | 'final' | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [finished, setFinished] = useState(false);

  const startQuiz = (topic: TechniqueId | 'final') => {
    soundEngine.playUiConfirm();
    const list =
      topic === 'final' ? FINAL_EVALUATION_QUESTIONS : TECHNIQUE_QUIZ_BANK[topic];
    setSelectedTopic(topic);
    setQuestions(list);
    setQIdx(0);
    setPicked(null);
    setCorrectCount(0);
    setTimeLeft(topic === 'final' ? 600 : 180);
    setFinished(false);
  };

  useEffect(() => {
    if (initialTopic) {
      startQuiz(initialTopic);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedTopic || finished) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [selectedTopic, finished]);

  useEffect(() => {
    if (selectedTopic && !finished && questions.length > 0 && timeLeft === 0) {
      setFinished(true);
      const pct = Math.round((correctCount / questions.length) * 100);
      onCompleteQuiz(selectedTopic, pct, correctCount, questions.length);
    }
  }, [timeLeft, selectedTopic, finished, questions.length, correctCount, onCompleteQuiz]);

  const handleAnswer = (optIdx: number) => {
    if (picked !== null || finished) return;
    setPicked(optIdx);
    const current = questions[qIdx];
    const isRight = optIdx === current.correctIndex;
    if (isRight) {
      setCorrectCount((c) => c + 1);
      soundEngine.playSuccessFanfare();
    } else {
      soundEngine.playErrorCue();
    }
  };

  const handleNext = () => {
    if (qIdx + 1 < questions.length) {
      setQIdx((i) => i + 1);
      setPicked(null);
    } else {
      setFinished(true);
      const pct = Math.round((correctCount / questions.length) * 100);
      if (selectedTopic) {
        onCompleteQuiz(selectedTopic, pct, correctCount, questions.length);
      }
    }
  };

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (!selectedTopic) {
    const cards: { id: TechniqueId | 'final'; title: string; count: number; best: number }[] = [
      { id: 'passing', title: 'Kuis Teknik Passing', count: 5, best: profile.missions.passing.quizBestScore },
      { id: 'dribbling', title: 'Kuis Teknik Dribbling', count: 5, best: profile.missions.dribbling.quizBestScore },
      { id: 'heading', title: 'Kuis Teknik Heading', count: 5, best: profile.missions.heading.quizBestScore },
      { id: 'shooting', title: 'Kuis Teknik Shooting', count: 5, best: profile.missions.shooting.quizBestScore },
      { id: 'final', title: 'Evaluasi Akhir STEM (Gabungan)', count: 20, best: profile.finalExamBestScore },
    ];

    return (
      <div className="fixed inset-0 z-30 bg-slate-950/92 overflow-y-auto p-4 sm:p-8">
        <div className="max-w-4xl mx-auto bg-slate-900 border border-slate-800 rounded-xl p-6 text-slate-100">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
            <div>
              <div className="text-xs font-bold text-emerald-400">QUIZ MODE &amp; EVALUASI STEM</div>
              <h2 className="font-display text-2xl font-bold text-white">Pilih Paket Evaluasi</h2>
            </div>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Menu Utama</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {cards.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => startQuiz(c.id)}
                className={`p-5 rounded-xl border text-left transition-colors cursor-pointer ${
                  c.id === 'final'
                    ? 'sm:col-span-2 bg-gradient-to-r from-sky-950 to-emerald-950 border-sky-500/60 hover:border-sky-400'
                    : 'bg-slate-950 border-slate-800 hover:border-emerald-400'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                  <span>{c.count} Soal Pilihan Ganda</span>
                  <span className="text-emerald-400 font-semibold">Nilai Terbaik: {c.best}/100</span>
                </div>
                <div className="font-display text-lg font-bold text-white mt-1.5">{c.title}</div>
                <div className="text-xs text-sky-400 mt-2 font-semibold">Mulai Kuis →</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const current = questions[qIdx];

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/92 overflow-y-auto p-4 sm:p-8 flex items-center justify-center">
      <div className="max-w-2xl w-full bg-slate-900 border border-slate-800 rounded-xl p-6 text-slate-100 my-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
          <div>
            <div className="text-xs font-bold text-sky-400 uppercase">
              {selectedTopic === 'final'
                ? 'EVALUASI AKHIR STEM (20 SOAL)'
                : `EVALUASI MISI ${selectedTopic.toUpperCase()}`}
            </div>
            <div className="text-xs text-slate-400 mt-0.5 font-mono tabular-nums">
              {finished ? 'Hasil Evaluasi' : `Soal ${qIdx + 1} dari ${questions.length}`}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {!finished && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 font-mono tabular-nums text-xs text-amber-300">
                <Clock className="w-3.5 h-3.5" />
                <span>{formatClock(timeLeft)}</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setSelectedTopic(null)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
            >
              Daftar Kuis
            </button>
          </div>
        </div>

        {finished ? (
          <div className="text-center py-4 space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/15 border border-emerald-400 flex items-center justify-center text-emerald-400">
              <Trophy className="w-8 h-8" />
            </div>
            <h3 className="font-display text-2xl font-bold text-white">Evaluasi Selesai!</h3>
            <div className="font-mono tabular-nums text-4xl font-bold text-sky-400">
              {Math.round((correctCount / Math.max(1, questions.length)) * 100)}
              <span className="text-lg text-slate-400">/100</span>
            </div>
            <p className="text-sm text-slate-300">
              Kamu menjawab benar <strong>{correctCount}</strong> dari{' '}
              <strong>{questions.length}</strong> soal. Nilai telah disimpan ke Profil Pemain!
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => startQuiz(selectedTopic)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Ulangi Kuis</span>
              </button>
              <button
                type="button"
                onClick={onBack}
                className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
              >
                Kembali ke Menu Utama
              </button>
            </div>
          </div>
        ) : current ? (
          <div className="space-y-4">
            <div className="text-xs font-semibold text-emerald-400">
              Aspek: {current.stemAspect} · Topik: {current.topic.toUpperCase()}
            </div>
            <h3 className="font-display text-base sm:text-lg font-bold text-white leading-snug">
              {current.question}
            </h3>

            <div className="space-y-2.5">
              {current.options.map((opt, idx) => {
                const letters = ['A', 'B', 'C', 'D'];
                const isSelected = picked === idx;
                const isCorrect = idx === current.correctIndex;
                let style = 'bg-slate-950 border-slate-800 text-slate-200 hover:border-sky-400';
                if (picked !== null) {
                  if (isCorrect) style = 'bg-emerald-950/80 border-emerald-400 text-emerald-200';
                  else if (isSelected) style = 'bg-rose-950/80 border-rose-400 text-rose-200';
                  else style = 'bg-slate-950 border-slate-800 text-slate-500';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={picked !== null}
                    onClick={() => handleAnswer(idx)}
                    className={`w-full text-left p-3.5 rounded-lg border text-xs sm:text-sm flex items-start gap-3 transition-colors cursor-pointer ${style}`}
                  >
                    <span className="font-mono font-bold text-sky-400 shrink-0">
                      {letters[idx]}.
                    </span>
                    <span className="flex-1">{opt}</span>
                    {picked !== null && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    )}
                    {picked !== null && isSelected && !isCorrect && (
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>

            {picked !== null && (
              <div className="p-4 rounded-lg bg-slate-950 border border-slate-700 text-xs space-y-2">
                <div
                  className={`font-bold ${
                    picked === current.correctIndex ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {picked === current.correctIndex ? 'Jawaban Benar!' : 'Jawaban Kurang Tepat'}
                </div>
                <p className="text-slate-300 leading-relaxed">
                  <strong>Pembahasan:</strong> {current.explanation}
                </p>
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 font-bold text-white cursor-pointer"
                  >
                    {qIdx + 1 < questions.length ? 'Soal Berikutnya →' : 'Lihat Nilai Akhir'}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};

interface PlayerProfileScreenProps {
  profile: PlayerProfile;
  onUpdateProfile: (p: PlayerProfile) => void;
  onBack: () => void;
}

const AVATAR_COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ec4899'];

export const PlayerProfileScreen: React.FC<PlayerProfileScreenProps> = ({
  profile,
  onUpdateProfile,
  onBack,
}) => {
  const [nameInput, setNameInput] = useState(profile.studentName);
  const stats = computeMasteryStats(profile);

  const saveName = () => {
    const clean = nameInput.trim() || 'Pemain Esperino';
    soundEngine.playUiConfirm();
    onUpdateProfile({ ...profile, studentName: clean });
  };

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/92 overflow-y-auto p-4 sm:p-8">
      <div className="max-w-5xl mx-auto bg-slate-900 border border-slate-800 rounded-xl p-6 text-slate-100 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <User className="w-6 h-6 text-sky-400" />
            <div>
              <div className="text-xs font-bold text-sky-400">PLAYER PROFILE &amp; RAPOR STEM</div>
              <h2 className="font-display text-2xl font-bold text-white">{profile.studentName}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Menu Utama</span>
          </button>
        </div>

        {/* Top Summary: Avatar + Name + KPI */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-5 p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
            <div className="flex items-center gap-3">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center border-2 border-white/20 text-white font-display text-2xl font-bold shrink-0"
                style={{ backgroundColor: AVATAR_COLORS[profile.avatarId % AVATAR_COLORS.length] }}
              >
                {profile.studentName.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1">
                <label className="text-[11px] text-slate-400 block mb-1">Nama Siswa</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={saveName}
                    className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    Simpan
                  </button>
                </div>
              </div>
            </div>

            <div>
              <div className="text-[11px] text-slate-400 mb-1.5">Pilih Warna Avatar Pemain</div>
              <div className="flex gap-2">
                {AVATAR_COLORS.map((c, i) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => onUpdateProfile({ ...profile, avatarId: i })}
                    className={`w-9 h-9 rounded-full border-2 cursor-pointer ${
                      profile.avatarId === i ? 'border-white scale-110' : 'border-transparent opacity-70'
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Avatar ${i + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-xs text-slate-400">Level Pemain</div>
              <div className="font-mono tabular-nums text-2xl font-bold text-white mt-1">
                Lv.{profile.level}
              </div>
              <div className="text-[11px] text-sky-400 mt-1">{profile.xp} XP</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-xs text-slate-400">Total Skor</div>
              <div className="font-mono tabular-nums text-2xl font-bold text-emerald-400 mt-1">
                {profile.totalScore}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Akumulasi</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-xs text-slate-400">Total Bintang</div>
              <div className="font-mono tabular-nums text-2xl font-bold text-amber-400 mt-1">
                {stats.totalStars}/12
              </div>
              <div className="text-[11px] text-slate-400 mt-1">4 Misi Dasar</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-xs text-slate-400">Penguasaan</div>
              <div className="font-mono tabular-nums text-2xl font-bold text-sky-400 mt-1">
                {stats.masteryPct}%
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Materi &amp; Kuis</div>
            </div>
          </div>
        </div>

        {/* Mission Scores + Badges */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="text-xs font-bold text-white">Nilai Misi &amp; Kuis Teknik Dasar</div>
            {(['passing', 'dribbling', 'heading', 'shooting'] as TechniqueId[]).map((t) => {
              const m = profile.missions[t];
              return (
                <div
                  key={t}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs"
                >
                  <div>
                    <div className="font-bold uppercase text-white">{t}</div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      Skor {m.bestScore} · Kuis {m.quizBestScore}/100
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-amber-400 font-mono">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${s <= m.stars ? 'fill-current' : 'text-slate-700'}`}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-sky-950/40 border border-sky-800 text-xs">
              <span className="font-bold text-sky-300">Evaluasi Akhir (20 Soal)</span>
              <span className="font-mono font-bold text-white">{profile.finalExamBestScore}/100</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="text-xs font-bold text-white">Lencana (Badges)</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {Object.values(BADGES).map((b) => {
                const unlocked = profile.badges.includes(b.id);
                return (
                  <div
                    key={b.id}
                    className={`p-3 rounded-lg border text-xs ${
                      unlocked
                        ? 'bg-slate-900 border-amber-400/60 text-white'
                        : 'bg-slate-900/40 border-slate-800 text-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold">
                      <Award
                        className="w-4 h-4 shrink-0"
                        style={{ color: unlocked ? b.color : '#475569' }}
                      />
                      <span>{b.name}</span>
                    </div>
                    <p className="text-[11px] mt-1 leading-snug">{b.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Play History */}
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
          <div className="text-xs font-bold text-white mb-3">Riwayat Permainan Terbaru</div>
          {profile.history.length === 0 ? (
            <p className="text-xs text-slate-500">Belum ada riwayat permainan. Selesaikan misi latihan atau pertandingan pertamamu!</p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto text-xs">
              {profile.history.map((h) => (
                <div
                  key={h.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-900 border border-slate-800"
                >
                  <div>
                    <span className="font-bold text-sky-400">{h.mode}</span> ·{' '}
                    <span className="font-semibold text-white">{h.title}</span>
                    <div className="text-[11px] text-slate-400">{h.detail}</div>
                  </div>
                  <div className="font-mono tabular-nums text-emerald-400 font-bold">
                    +{h.score} pts
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface MatchSetupModalProps {
  config: MatchConfig;
  onStartMatch: (cfg: MatchConfig) => void;
  onBack: () => void;
}

export const MatchSetupModal: React.FC<MatchSetupModalProps> = ({
  config,
  onStartMatch,
  onBack,
}) => {
  const [cfg, setCfg] = useState<MatchConfig>(config);

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/90 overflow-y-auto p-4 flex items-center justify-center">
      <div className="max-w-3xl w-full bg-slate-900 border border-slate-800 rounded-xl p-6 text-slate-100 my-auto space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <Gamepad2 className="w-6 h-6 text-sky-400" />
            <div>
              <div className="text-xs font-bold text-sky-400">MATCH MODE · KICK-OFF 3D</div>
              <h2 className="font-display text-2xl font-bold text-white">Pengaturan Pertandingan</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
          >
            Kembali
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Format & Difficulty */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div>
              <div className="font-bold text-white mb-1.5">Format Pertandingan</div>
              <div className="grid grid-cols-2 gap-2">
                {(['5v5', '11v11'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setCfg({ ...cfg, format: fmt })}
                    className={`py-2.5 rounded-lg font-bold border cursor-pointer ${
                      cfg.format === fmt
                        ? 'bg-sky-600 border-sky-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    {fmt === '5v5' ? '5 Lawan 5 (Cepat)' : '11 Lawan 11 (Penuh)'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="font-bold text-white mb-1.5">Tingkat Kesulitan AI</div>
              <div className="grid grid-cols-3 gap-2">
                {(['EASY', 'MEDIUM', 'HARD'] as DifficultyLevel[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setCfg({ ...cfg, difficulty: d })}
                    className={`py-2 rounded-lg font-bold border cursor-pointer ${
                      cfg.difficulty === d
                        ? 'bg-emerald-600 border-emerald-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="font-bold text-white mb-1.5">Stadion &amp; Waktu</div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'night', label: 'Malam Lampu' },
                    { id: 'afternoon', label: 'Sore Cerah' },
                    { id: 'dusk', label: 'Senja Derby' },
                  ] as { id: StadiumTheme; label: string }[]
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setCfg({ ...cfg, stadium: st.id })}
                    className={`py-2 rounded-lg font-semibold border cursor-pointer ${
                      cfg.stadium === st.id
                        ? 'bg-sky-600 border-sky-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Team & Jersey selection */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div>
              <div className="font-bold text-white mb-1.5">Pilih Tim Kamu</div>
              <div className="grid grid-cols-2 gap-2">
                {TEAM_PRESETS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      setCfg({ ...cfg, homeTeamId: t.id, jerseyColor: t.primaryColor })
                    }
                    className={`p-2.5 rounded-lg border text-left cursor-pointer ${
                      cfg.homeTeamId === t.id
                        ? 'bg-slate-800 border-sky-400'
                        : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold text-white">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: t.primaryColor }}
                      />
                      <span>{t.name}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="font-bold text-white mb-1.5">Warna Jersey Tim Kamu</div>
              <div className="flex items-center gap-2">
                {['#0EA5E9', '#10B981', '#DC2626', '#2563EB', '#F59E0B', '#F8FAFC'].map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setCfg({ ...cfg, jerseyColor: hex })}
                    className={`w-8 h-8 rounded-full border-2 cursor-pointer ${
                      cfg.jerseyColor === hex ? 'border-white scale-110' : 'border-slate-700'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="font-bold text-white mb-1.5">Tim Lawan</div>
              <div className="grid grid-cols-2 gap-2">
                {TEAM_PRESETS.filter((t) => t.id !== cfg.homeTeamId)
                  .slice(0, 2)
                  .map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        setCfg({ ...cfg, awayTeamId: t.id, awayColor: t.primaryColor })
                      }
                      className={`p-2 rounded-lg border text-left cursor-pointer ${
                        cfg.awayTeamId === t.id
                          ? 'bg-slate-800 border-rose-400'
                          : 'bg-slate-900 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold text-white">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: t.primaryColor }}
                        />
                        <span>{t.name}</span>
                      </div>
                    </button>
                  ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiConfirm();
              soundEngine.playWhistle('short');
              onStartMatch(cfg);
            }}
            className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-sky-600 hover:from-emerald-400 hover:to-sky-500 text-sm font-bold text-white shadow-lg cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>KICK-OFF PERTANDINGAN!</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const SkillChallengeSetupModal: React.FC<{
  onStart: (diff: DifficultyLevel) => void;
  onBack: () => void;
}> = ({ onStart, onBack }) => {
  const [diff, setDiff] = useState<DifficultyLevel>('EASY');

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/90 p-4 flex items-center justify-center">
      <div className="max-w-xl w-full bg-slate-900 border border-slate-800 rounded-xl p-6 text-slate-100 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <Zap className="w-6 h-6 text-amber-400" />
            <div>
              <div className="text-xs font-bold text-amber-400">SKILL CHALLENGE MODE</div>
              <h2 className="font-display text-xl font-bold text-white">
                Tantangan 4 Teknik Berantai
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
          >
            Kembali
          </button>
        </div>

        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2 text-slate-300">
          <div className="font-bold text-white">Skenario Rangkaian Permainan:</div>
          <p>1. <strong>Passing:</strong> Kirim umpan akurat ke rekan di sayap.</p>
          <p>2. <strong>Dribbling:</strong> Giring bola melewati deretan cone menuju kotak penalti.</p>
          <p>3. <strong>Heading:</strong> Ambil keputusan aman &amp; presisi saat menerima bola lambung.</p>
          <p>4. <strong>Shooting:</strong> Selesaikan peluang dengan tendangan ke gawang!</p>
        </div>

        <div>
          <div className="text-xs font-bold text-white mb-2">Pilih Tingkat Kesulitan</div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            {(
              [
                { id: 'EASY', desc: '95 detik · 3 Cone' },
                { id: 'MEDIUM', desc: '75 detik · 4 Cone + Bek' },
                { id: 'HARD', desc: '60 detik · 5 Cone + Bek Cepat' },
              ] as { id: DifficultyLevel; desc: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setDiff(item.id)}
                className={`p-3 rounded-lg border text-left cursor-pointer ${
                  diff === item.id
                    ? 'bg-amber-950/60 border-amber-400 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-300'
                }`}
              >
                <div className="font-bold">{item.id}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{item.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playUiConfirm();
            soundEngine.playWhistle('short');
            onStart(diff);
          }}
          className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
        >
          MULAI SKILL CHALLENGE ({diff})
        </button>
      </div>
    </div>
  );
};

interface ResultScreenProps {
  profile: PlayerProfile;
  onPlayAgain: () => void;
  onBackToMenu: () => void;
}

export const ResultScreenOverlay: React.FC<ResultScreenProps> = ({
  profile,
  onPlayAgain,
  onBackToMenu,
}) => {
  const [showReport, setShowReport] = useState(false);
  const stats = computeMasteryStats(profile);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-8 bg-gradient-to-t from-slate-950/90 via-transparent to-slate-950/80">
      <div className="text-center max-w-2xl mx-auto">
        <div className="text-xs font-bold tracking-widest text-amber-400 uppercase">
          ESPERINO CHAMPIONSHIP PODIUM
        </div>
        <h2 className="font-display text-3xl sm:text-5xl font-bold text-white mt-1 drop-shadow-lg">
          CONGRATULATIONS!
        </h2>
        <p className="font-display text-base sm:text-xl font-bold text-emerald-400 mt-1">
          YOU ARE A STEM FOOTBALL MASTER!
        </p>
      </div>

      {/* Bottom Stats Card (keeps center 3D trophy lift visible!) */}
      <div className="pointer-events-auto max-w-4xl w-full mx-auto bg-slate-950/92 border border-slate-700 rounded-xl p-4 sm:p-6 shadow-2xl space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
            <div className="text-slate-400">Nilai Passing</div>
            <div className="font-mono tabular-nums text-lg font-bold text-sky-400">
              {profile.missions.passing.accuracy || profile.missions.passing.quizBestScore}/100
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
            <div className="text-slate-400">Nilai Dribbling</div>
            <div className="font-mono tabular-nums text-lg font-bold text-emerald-400">
              {profile.missions.dribbling.accuracy || profile.missions.dribbling.quizBestScore}/100
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
            <div className="text-slate-400">Nilai Heading</div>
            <div className="font-mono tabular-nums text-lg font-bold text-sky-300">
              {profile.missions.heading.accuracy || profile.missions.heading.quizBestScore}/100
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
            <div className="text-slate-400">Nilai Shooting</div>
            <div className="font-mono tabular-nums text-lg font-bold text-emerald-300">
              {profile.missions.shooting.accuracy || profile.missions.shooting.quizBestScore}/100
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
            <div className="text-slate-400">Nilai STEM</div>
            <div className="font-mono tabular-nums text-lg font-bold text-amber-400">
              {stats.stemScore}/100
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
            <div className="text-slate-400">Evaluasi Akhir</div>
            <div className="font-mono tabular-nums text-lg font-bold text-white">
              {profile.finalExamBestScore}/100
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
            <div className="text-slate-400">Total Skor</div>
            <div className="font-mono tabular-nums text-lg font-bold text-emerald-400">
              {profile.totalScore}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
            <div className="text-slate-400">Total Bintang</div>
            <div className="font-mono tabular-nums text-lg font-bold text-amber-400">
              {stats.totalStars} / 12 ★
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiConfirm();
              onPlayAgain();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs sm:text-sm font-bold text-white cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>PLAY AGAIN</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onBackToMenu();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs sm:text-sm font-bold text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>BACK TO MAIN MENU</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setShowReport(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs sm:text-sm font-bold text-white cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>VIEW LEARNING REPORT</span>
          </button>
        </div>
      </div>

      {/* Detailed Learning Report Modal */}
      {showReport && (
        <div className="pointer-events-auto fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-xl w-full bg-slate-900 border border-slate-700 rounded-xl p-6 text-slate-100 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display text-lg font-bold text-white">
                Laporan Hasil Belajar PJOK × STEM
              </h3>
              <button
                type="button"
                onClick={() => setShowReport(false)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs space-y-2 text-slate-300">
              <p><strong>Nama Siswa:</strong> {profile.studentName}</p>
              <p><strong>Level / XP:</strong> Level {profile.level} ({profile.xp} XP)</p>
              <p><strong>Persentase Penguasaan Materi:</strong> {stats.masteryPct}%</p>
              <p><strong>Lencana Diraih:</strong> {profile.badges.map((id) => BADGES[id]?.name).join(', ') || 'Belum ada'}</p>
            </div>
            <div className="border-t border-slate-800 pt-3 text-xs space-y-2">
              <div className="font-bold text-sky-400">Rekomendasi Pembelajaran:</div>
              <p className="text-slate-300 leading-relaxed">
                {stats.masteryPct >= 80
                  ? 'Luar biasa! Pemahaman teknik dasar sepak bola dan konsep fisika-matematika STEM kamu sangat baik. Pertahankan konsistensi di Match Mode!'
                  : 'Terus tingkatkan latihan pada misi yang bintangnya belum penuh serta kerjakan kuis per teknik dan Evaluasi Akhir 20 soal.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
