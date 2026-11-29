import { useCallback, useEffect, useRef, useState } from 'react';
import { Award, CalendarClock, CheckCircle2, RotateCcw, Star, Trophy } from 'lucide-react';
import {
  CameraPreset,
  ControlAction,
  DifficultyLevel,
  GameScreen,
  GameSettings,
  MatchConfig,
  PlayerProfile,
  StemLabParams,
  TechniqueId,
  VirtualInputState,
  WorldHudTelemetry,
} from './types/game';
import { FootballWorld } from './engine/FootballWorld';
import {
  appendHistory,
  checkAndUnlockBadges,
  createDefaultProfile,
  ensureCurrentDailyChallenge,
  loadProfile,
  recordDailyTechniqueProgress,
  saveProfile,
} from './utils/storage';
import { soundEngine } from './utils/audioEngine';
import {
  BADGES,
  TEAM_PRESETS,
  TRAINING_MISSIONS,
  getDailyChallengeForDate,
} from './data/curriculumData';
import {
  AboutScreen,
  HowToPlayScreen,
  IntroScreen,
  MainMenuScreen,
  SettingsScreen,
} from './components/IntroAndMenus';
import {
  MissionQuickDrawer,
  StemLearningDock,
  TrainingHubModal,
} from './components/TrainingAndStemPanel';
import {
  MatchSetupModal,
  PlayerProfileScreen,
  QuizCenterScreen,
  ResultScreenOverlay,
  SkillChallengeSetupModal,
} from './components/QuizAndProfileScreens';
import { GameHud } from './components/GameHud';
import { ConsoleControls } from './components/ConsoleControls';

const INITIAL_TELEMETRY: WorldHudTelemetry = {
  modeLabel: 'STADION ESPERINO',
  score: 0,
  timeLeft: 90,
  speedMs: 0,
  ballControlPct: 100,
  passAngleDeg: 0,
  passDistanceM: 12,
  shotPowerPct: 0,
  kineticEnergyJ: 0,
  momentumKgMs: 0,
  accuracyPct: 100,
  obstaclesCleared: 0,
  obstaclesTotal: 0,
  feedbackText: 'Selamat datang di Esperino Football Adventure!',
  feedbackTone: 'neutral',
  staminaPct: 100,
  activePlayerName: 'Kapten Esperino',
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<FootballWorld | null>(null);

  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [screen, setScreen] = useState<GameScreen>('intro');
  const [previousScreen, setPreviousScreen] = useState<GameScreen>('intro');
  const [transitioning, setTransitioning] = useState(false);

  // Active gameplay states
  const [isPlaying3D, setIsPlaying3D] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [showMaterialDrawer, setShowMaterialDrawer] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>(profile.settings.cameraPreset);
  const [telemetry, setTelemetry] = useState<WorldHudTelemetry>(INITIAL_TELEMETRY);

  // Sub-configurations
  const [selectedTechnique, setSelectedTechnique] = useState<TechniqueId>('passing');
  const [selectedLevel, setSelectedLevel] = useState<1 | 2 | 3 | 4>(1);
  const [quizTopic, setQuizTopic] = useState<TechniqueId | 'final' | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [skillDifficulty, setSkillDifficulty] = useState<DifficultyLevel>('EASY');
  const [matchConfig, setMatchConfig] = useState<MatchConfig>({
    format: '5v5',
    homeTeamId: 'esperino',
    awayTeamId: 'garuda',
    jerseyColor: '#0EA5E9',
    awayColor: '#DC2626',
    stadium: 'night',
    difficulty: 'MEDIUM',
  });
  const [stemParams, setStemParams] = useState<StemLabParams>({
    category: 'science',
    kickForceN: 550,
    launchAngleDeg: 22,
    turfFriction: 0.35,
    engineeringPath: 'wing_curling',
    mathDistanceM: 18,
    mathTargetWidthM: 7.32,
  });

  // Completion modals
  const [missionOutcome, setMissionOutcome] = useState<{
    technique: TechniqueId;
    level: 1 | 2 | 3 | 4;
    score: number;
    accuracy: number;
    stars: 1 | 2 | 3;
    detail: string;
  } | null>(null);

  const [matchOutcome, setMatchOutcome] = useState<{
    homeGoals: number;
    awayGoals: number;
    score: number;
  } | null>(null);

  const [skillOutcome, setSkillOutcome] = useState<{
    score: number;
    timeUsed: number;
    success: boolean;
  } | null>(null);

  const [dailyRewardBanner, setDailyRewardBanner] = useState<{
    title: string;
    bonusXp: number;
  } | null>(null);

  // Mutable refs for stable Three.js callbacks & daily reward detection
  const selectedTechRef = useRef(selectedTechnique);
  const selectedLevelRef = useRef(selectedLevel);
  const dailyBannerTimerRef = useRef<number | null>(null);
  const prevDailyClaimedRef = useRef<string | null>(
    profile.dailyChallenge.rewardClaimed ? profile.dailyChallenge.dayKey : null
  );
  selectedTechRef.current = selectedTechnique;
  selectedLevelRef.current = selectedLevel;

  const updateAndSaveProfile = useCallback((updater: (prev: PlayerProfile) => PlayerProfile) => {
    setProfile((prev) => {
      const next = updater(prev);
      next.badges = checkAndUnlockBadges(next);
      saveProfile(next);
      return next;
    });
  }, []);

  // Celebrate newly completed Daily Challenge
  useEffect(() => {
    const dc = profile.dailyChallenge;
    if (dc.rewardClaimed && prevDailyClaimedRef.current !== dc.dayKey) {
      prevDailyClaimedRef.current = dc.dayKey;
      const spec = getDailyChallengeForDate();
      soundEngine.playSuccessFanfare();
      setDailyRewardBanner({ title: spec.title, bonusXp: spec.bonusXp });
      if (dailyBannerTimerRef.current) {
        window.clearTimeout(dailyBannerTimerRef.current);
      }
      dailyBannerTimerRef.current = window.setTimeout(() => {
        setDailyRewardBanner(null);
      }, 4500);
    } else if (!dc.rewardClaimed && prevDailyClaimedRef.current === dc.dayKey) {
      prevDailyClaimedRef.current = null;
    }
  }, [profile.dailyChallenge]);

  // Keep 24h Daily Challenge synchronized across midnight / tab focus
  useEffect(() => {
    const checkRollover = () => {
      updateAndSaveProfile((prev) => ensureCurrentDailyChallenge(prev));
    };
    const intervalId = window.setInterval(checkRollover, 60000);
    window.addEventListener('focus', checkRollover);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', checkRollover);
      if (dailyBannerTimerRef.current) {
        window.clearTimeout(dailyBannerTimerRef.current);
      }
    };
  }, [updateAndSaveProfile]);

  // Sync Audio settings
  useEffect(() => {
    soundEngine.setConfig(
      profile.settings.sfxEnabled,
      profile.settings.musicEnabled,
      profile.settings.volume
    );
    if ((screen === 'intro' || screen === 'menu') && profile.settings.musicEnabled) {
      soundEngine.startIntroMusic();
    } else {
      soundEngine.stopIntroMusic();
    }
  }, [profile.settings, screen]);

  // Mount Three.js FootballWorld once
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    let world: FootballWorld | null = null;
    try {
      world = new FootballWorld(container, {
        onTelemetry: (t) => setTelemetry(t),
        onMissionComplete: (res) => {
          const tech = selectedTechRef.current;
          const lvl = selectedLevelRef.current;
          setIsPaused(true);
          setMissionOutcome({ technique: tech, level: lvl, ...res });
          updateAndSaveProfile((prev) => {
            const cur = prev.missions[tech];
            const nextLevels = Array.from(new Set([...cur.levelsCompleted, lvl])).sort();
            const updated: PlayerProfile = {
              ...prev,
              xp: prev.xp + res.score,
              totalScore: prev.totalScore + res.score,
              missions: {
                ...prev.missions,
                [tech]: {
                  ...cur,
                  stars: Math.max(cur.stars, res.stars) as 0 | 1 | 2 | 3,
                  bestScore: Math.max(cur.bestScore, res.score),
                  accuracy: Math.max(cur.accuracy, res.accuracy),
                  levelsCompleted: nextLevels,
                },
              },
            };
            return appendHistory(updated, {
              mode: 'TRAINING',
              title: `${tech.toUpperCase()} Lv.${lvl}`,
              score: res.score,
              stars: res.stars,
              detail: res.detail,
            });
          });
        },
        onMatchEnd: (res) => {
          setMatchOutcome(res);
          updateAndSaveProfile((prev) => {
            const won = res.homeGoals > res.awayGoals;
            const updated: PlayerProfile = {
              ...prev,
              xp: prev.xp + res.score,
              totalScore: prev.totalScore + res.score,
              matchesPlayed: prev.matchesPlayed + 1,
              matchesWon: prev.matchesWon + (won ? 1 : 0),
            };
            return appendHistory(updated, {
              mode: 'MATCH',
              title: `Skor ${res.homeGoals} - ${res.awayGoals}`,
              score: res.score,
              detail: won ? 'Kemenangan gemilang di Stadion Esperino!' : 'Pertandingan selesai.',
            });
          });
        },
        onSkillChallengeEnd: (res) => {
          setSkillOutcome(res);
          updateAndSaveProfile((prev) => {
            const updated: PlayerProfile = {
              ...prev,
              xp: prev.xp + res.score,
              totalScore: prev.totalScore + res.score,
              skillChallengeBestScore: Math.max(prev.skillChallengeBestScore, res.score),
            };
            return appendHistory(updated, {
              mode: 'SKILL CHALLENGE',
              title: res.success ? 'Tantangan Berantai Lulus' : 'Waktu Habis',
              score: res.score,
              detail: `Waktu tempuh ${res.timeUsed.toFixed(1)} detik.`,
            });
          });
        },
        onTechniqueEvent: ({ metric, count }) => {
          updateAndSaveProfile(
            (prev) => recordDailyTechniqueProgress(prev, metric, count).nextProfile
          );
        },
      });
      worldRef.current = world;
      setWebglError(null);
    } catch {
      setWebglError(
        'Mode 3D WebGL tidak aktif di browser ini. Kamu tetap dapat menggunakan materi, kuis, dan profil.'
      );
    }

    return () => {
      world?.dispose();
      worldRef.current = null;
    };
  }, [updateAndSaveProfile]);

  const navigateWithTransition = (target: GameScreen) => {
    setPreviousScreen(screen);
    if (target === 'menu' && screen === 'intro') {
      setTransitioning(true);
      window.setTimeout(() => {
        setScreen('menu');
        setIsPlaying3D(false);
        setTransitioning(false);
      }, 360);
      return;
    }

    setScreen(target);
    setIsPlaying3D(false);
    setMissionOutcome(null);
    setMatchOutcome(null);
    setSkillOutcome(null);

    if (target === 'intro' || target === 'menu') {
      worldRef.current?.configureMode({ kind: 'intro' });
    } else if (target === 'stem') {
      worldRef.current?.configureMode({ kind: 'stem', params: stemParams });
    } else if (target === 'result') {
      worldRef.current?.configureMode({ kind: 'result', jerseyColor: matchConfig.jerseyColor });
    }
  };

  const startTraining3D = (tech = selectedTechnique, lvl = selectedLevel) => {
    setSelectedTechnique(tech);
    setSelectedLevel(lvl);
    setMissionOutcome(null);
    setIsPaused(false);
    setShowMaterialDrawer(false);
    setIsPlaying3D(true);
    worldRef.current?.configureMode({ kind: 'training', technique: tech, level: lvl });
    worldRef.current?.setCameraPreset(cameraPreset);
  };

  const startMatch3D = (cfg: MatchConfig) => {
    setMatchConfig(cfg);
    setMatchOutcome(null);
    setIsPaused(false);
    setIsPlaying3D(true);
    worldRef.current?.configureMode({ kind: 'match', config: cfg });
    worldRef.current?.setCameraPreset(cameraPreset);
  };

  const startSkillChallenge3D = (diff: DifficultyLevel) => {
    setSkillDifficulty(diff);
    setSkillOutcome(null);
    setIsPaused(false);
    setIsPlaying3D(true);
    worldRef.current?.configureMode({ kind: 'skill_challenge', difficulty: diff });
    worldRef.current?.setCameraPreset(cameraPreset);
  };

  const handleInputChange = useCallback((partial: Partial<VirtualInputState>) => {
    worldRef.current?.setInput(partial);
  }, []);

  const handleAction = useCallback((action: ControlAction, power?: number) => {
    worldRef.current?.triggerAction(action, power);
  }, []);

  const handleChangeCamera = (preset: CameraPreset) => {
    setCameraPreset(preset);
    worldRef.current?.setCameraPreset(preset);
  };

  const handleStemParamsChange = (next: StemLabParams) => {
    setStemParams(next);
    worldRef.current?.updateStemVisuals(next);
  };

  const handleCompleteQuiz = (
    topic: TechniqueId | 'final',
    scorePct: number,
    correctCount: number,
    totalCount: number
  ) => {
    const pts = correctCount * 40;
    updateAndSaveProfile((prev) => {
      let updated: PlayerProfile = {
        ...prev,
        xp: prev.xp + pts,
        totalScore: prev.totalScore + pts,
      };
      if (topic === 'final') {
        updated.finalExamBestScore = Math.max(prev.finalExamBestScore, scorePct);
        updated.finalExamCompleted = true;
      } else {
        const cur = prev.missions[topic];
        updated = {
          ...updated,
          missions: {
            ...prev.missions,
            [topic]: {
              ...cur,
              quizBestScore: Math.max(cur.quizBestScore, scorePct),
              quizCompleted: true,
              stars: (scorePct >= 80 && cur.stars === 0 ? 1 : cur.stars) as 0 | 1 | 2 | 3,
            },
          },
        };
      }
      return appendHistory(updated, {
        mode: 'QUIZ',
        title: topic === 'final' ? 'Evaluasi Akhir 20 Soal' : `Kuis ${topic.toUpperCase()}`,
        score: pts,
        detail: `Skor ${scorePct}/100 (${correctCount}/${totalCount} benar).`,
      });
    });
  };

  const handleUpdateSettings = (s: GameSettings) => {
    setCameraPreset(s.cameraPreset);
    updateAndSaveProfile((prev) => ({ ...prev, settings: s }));
  };

  const handleDailyRolloverCheck = useCallback(() => {
    updateAndSaveProfile((prev) => ensureCurrentDailyChallenge(prev));
  }, [updateAndSaveProfile]);

  const currentMissionSpec =
    TRAINING_MISSIONS.find((m) => m.id === selectedTechnique) || TRAINING_MISSIONS[0];

  const homeTeamShort =
    TEAM_PRESETS.find((t) => t.id === matchConfig.homeTeamId)?.shortName || 'ESP';
  const awayTeamShort =
    TEAM_PRESETS.find((t) => t.id === matchConfig.awayTeamId)?.shortName || 'GAR';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#050912]">
      {/* Dedicated Isolated 3D Stadium WebGL Viewport */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {webglError && (
        <div className="fixed bottom-4 left-4 z-50 max-w-sm rounded-xl bg-slate-900/95 border border-amber-500/60 p-3 text-xs text-amber-200 shadow-xl">
          {webglError}
        </div>
      )}

      {/* Smooth Console Transition Curtain */}
      {transitioning && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center transition-opacity duration-300">
          <div className="text-center">
            <div className="font-display text-2xl font-bold text-sky-400 tracking-wider">
              MEMASUKI STADION ESPERINO...
            </div>
          </div>
        </div>
      )}

      {/* Daily Challenge Completion Toast */}
      {dailyRewardBanner && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 w-full max-w-md">
          <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-900/95 border border-emerald-400/70 shadow-2xl text-slate-100">
            <div className="p-2 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 shrink-0">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                Daily Challenge Tuntas!
              </div>
              <div className="text-xs font-semibold text-white truncate">
                {dailyRewardBanner.title}
              </div>
            </div>
            <div className="font-mono tabular-nums text-xs font-bold text-amber-300 bg-amber-500/15 border border-amber-400/40 px-2.5 py-1 rounded-lg shrink-0">
              +{dailyRewardBanner.bonusXp} XP
            </div>
          </div>
        </div>
      )}

      {/* INTRO */}
      {screen === 'intro' && (
        <IntroScreen
          onStartGame={() => navigateWithTransition('menu')}
          onNavigate={(target) => navigateWithTransition(target)}
        />
      )}

      {/* MAIN MENU */}
      {screen === 'menu' && (
        <MainMenuScreen
          profile={profile}
          onSelectScreen={(target) => {
            if (target === 'quiz') setQuizTopic(null);
            navigateWithTransition(target);
          }}
          onLaunchDailyTask={(targetScreen, technique) => {
            if (targetScreen === 'training' && technique) {
              setSelectedTechnique(technique);
              setSelectedLevel(1);
            }
            navigateWithTransition(targetScreen);
          }}
          onDailyRolloverCheck={handleDailyRolloverCheck}
        />
      )}

      {/* HOW TO PLAY / ABOUT / SETTINGS */}
      {screen === 'howto' && (
        <HowToPlayScreen onBack={() => navigateWithTransition(previousScreen === 'menu' ? 'menu' : 'intro')} />
      )}
      {screen === 'about' && (
        <AboutScreen onBack={() => navigateWithTransition(previousScreen === 'menu' ? 'menu' : 'intro')} />
      )}
      {screen === 'settings' && (
        <SettingsScreen
          settings={profile.settings}
          onUpdate={handleUpdateSettings}
          onBack={() => navigateWithTransition(previousScreen === 'menu' ? 'menu' : 'intro')}
          onResetProgress={() => {
            const def = createDefaultProfile();
            saveProfile(def);
            setProfile(def);
          }}
        />
      )}

      {/* TRAINING HUB (Before jumping onto 3D pitch) */}
      {screen === 'training' && !isPlaying3D && (
        <TrainingHubModal
          profile={profile}
          selectedTechnique={selectedTechnique}
          selectedLevel={selectedLevel}
          onSelectMission={(tech, lvl) => {
            setSelectedTechnique(tech);
            setSelectedLevel(lvl);
          }}
          onStartPlay={() => startTraining3D(selectedTechnique, selectedLevel)}
          onOpenQuiz={(tech) => {
            setQuizTopic(tech);
            navigateWithTransition('quiz');
          }}
          onBack={() => navigateWithTransition('menu')}
        />
      )}

      {/* STEM LEARNING 3D MODE */}
      {screen === 'stem' && (
        <StemLearningDock
          params={stemParams}
          onChangeParams={handleStemParamsChange}
          onLaunchDemo={() => worldRef.current?.launchStemBallDemo(stemParams)}
          onBack={() => navigateWithTransition('menu')}
        />
      )}

      {/* SKILL CHALLENGE SETUP */}
      {screen === 'skill_challenge' && !isPlaying3D && (
        <SkillChallengeSetupModal
          onStart={(diff) => startSkillChallenge3D(diff)}
          onBack={() => navigateWithTransition('menu')}
        />
      )}

      {/* MATCH MODE SETUP */}
      {screen === 'match' && !isPlaying3D && (
        <MatchSetupModal
          config={matchConfig}
          onStartMatch={(cfg) => startMatch3D(cfg)}
          onBack={() => navigateWithTransition('menu')}
        />
      )}

      {/* QUIZ MODE */}
      {screen === 'quiz' && (
        <QuizCenterScreen
          initialTopic={quizTopic}
          profile={profile}
          onCompleteQuiz={handleCompleteQuiz}
          onBack={() => navigateWithTransition('menu')}
        />
      )}

      {/* PLAYER PROFILE */}
      {screen === 'profile' && (
        <PlayerProfileScreen
          profile={profile}
          onUpdateProfile={(p) => {
            saveProfile(p);
            setProfile(p);
          }}
          onBack={() => navigateWithTransition('menu')}
        />
      )}

      {/* RESULT PODIUM SCREEN */}
      {screen === 'result' && (
        <ResultScreenOverlay
          profile={profile}
          onPlayAgain={() => navigateWithTransition('training')}
          onBackToMenu={() => navigateWithTransition('menu')}
        />
      )}

      {/* LIVE 3D GAMEPLAY HUD + PS3 CONTROLS */}
      {isPlaying3D && (screen === 'training' || screen === 'skill_challenge' || screen === 'match') && (
        <>
          <GameHud
            telemetry={telemetry}
            cameraPreset={cameraPreset}
            isPaused={isPaused}
            showMaterialToggle={screen === 'training'}
            onToggleMaterial={() => {
              const next = !showMaterialDrawer;
              setShowMaterialDrawer(next);
              setIsPaused(next);
              worldRef.current?.setPaused(next);
            }}
            onTogglePause={() => {
              const next = !isPaused;
              setIsPaused(next);
              worldRef.current?.setPaused(next);
            }}
            onChangeCamera={handleChangeCamera}
            onBack={() => {
              setIsPlaying3D(false);
              setIsPaused(false);
              navigateWithTransition('menu');
            }}
            onResolveHeadingDecision={(ok, reason) =>
              worldRef.current?.resolveHeadingDecision(ok, reason)
            }
            onResolveTacticalPrompt={(ok, fb) =>
              worldRef.current?.resolveTacticalPrompt(ok, fb)
            }
            matchTeams={
              screen === 'match'
                ? { homeShort: homeTeamShort, awayShort: awayTeamShort }
                : undefined
            }
          />

          <ConsoleControls
            visible={!isPaused && !telemetry.headingDecisionOptions && !telemetry.tacticalPrompt}
            showTouchPad={profile.settings.showTouchControls}
            onInputChange={handleInputChange}
            onAction={handleAction}
            shotPowerPct={telemetry.shotPowerPct}
          />
        </>
      )}

      {/* QUICK MATERIALS DRAWER DURING TRAINING */}
      {isPlaying3D && screen === 'training' && showMaterialDrawer && (
        <MissionQuickDrawer
          mission={currentMissionSpec}
          currentLevel={selectedLevel}
          onSelectLevel={(lvl) => startTraining3D(selectedTechnique, lvl)}
          onClose={() => {
            setShowMaterialDrawer(false);
            setIsPaused(false);
            worldRef.current?.setPaused(false);
          }}
        />
      )}

      {/* TRAINING MISSION COMPLETE MODAL */}
      {missionOutcome && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
          <div className="max-w-md w-full bg-slate-900 border border-emerald-500/60 rounded-xl p-6 text-center text-slate-100 space-y-4 shadow-2xl">
            <div className="flex justify-center gap-2 text-amber-400">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-9 h-9 ${s <= missionOutcome.stars ? 'fill-current' : 'text-slate-700'}`}
                />
              ))}
            </div>
            <h3 className="font-display text-2xl font-bold text-white">
              Misi {missionOutcome.technique.toUpperCase()} Level {missionOutcome.level} Selesai!
            </h3>
            <p className="text-xs text-slate-300">{missionOutcome.detail}</p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-slate-400">Skor Didapat</div>
                <div className="font-mono text-xl font-bold text-emerald-400">
                  +{missionOutcome.score}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-slate-400">Akurasi</div>
                <div className="font-mono text-xl font-bold text-sky-400">
                  {missionOutcome.accuracy}%
                </div>
              </div>
            </div>
            {profile.badges.includes(currentMissionSpec.badgeId) && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/50 text-xs font-semibold text-amber-300">
                <Award className="w-4 h-4" />
                <span>Lencana Terbuka: {BADGES[currentMissionSpec.badgeId].name}</span>
              </div>
            )}
            <div className="flex flex-col gap-2 pt-2">
              {missionOutcome.level < 4 && (
                <button
                  type="button"
                  onClick={() =>
                    startTraining3D(
                      missionOutcome.technique,
                      (missionOutcome.level + 1) as 1 | 2 | 3 | 4
                    )
                  }
                  className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
                >
                  Lanjut ke Level {missionOutcome.level + 1} →
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setQuizTopic(missionOutcome.technique);
                  navigateWithTransition('quiz');
                }}
                className="w-full py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer"
              >
                Kerjakan Evaluasi Kuis {missionOutcome.technique.toUpperCase()} (5 Soal)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMissionOutcome(null);
                  setIsPlaying3D(false);
                }}
                className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Kembali ke Pusat Latihan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MATCH END MODAL */}
      {matchOutcome && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
          <div className="max-w-md w-full bg-slate-900 border border-sky-500/60 rounded-xl p-6 text-center text-slate-100 space-y-4 shadow-2xl">
            <Trophy className="w-12 h-12 text-amber-400 mx-auto" />
            <h3 className="font-display text-2xl font-bold text-white">Peluit Panjang!</h3>
            <div className="font-mono tabular-nums text-4xl font-bold text-white">
              {homeTeamShort} {matchOutcome.homeGoals} - {matchOutcome.awayGoals} {awayTeamShort}
            </div>
            <p className="text-xs text-slate-300">
              {matchOutcome.homeGoals > matchOutcome.awayGoals
                ? 'Kemenangan luar biasa! Kamu berhasil memadukan teknik dasar dan keputusan taktis STEM.'
                : 'Pertandingan selesai! Terus latih passing dan shooting untuk hasil lebih tajam.'}
            </p>
            <div className="text-xs font-mono text-emerald-400 font-bold">
              Skor Pertandingan: +{matchOutcome.score} pts
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => startMatch3D(matchConfig)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Main Lagi</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMatchOutcome(null);
                  setIsPlaying3D(false);
                  navigateWithTransition('result');
                }}
                className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-bold text-slate-950 cursor-pointer"
              >
                Lihat Trofi &amp; Hasil
              </button>
              <button
                type="button"
                onClick={() => {
                  setMatchOutcome(null);
                  setIsPlaying3D(false);
                  navigateWithTransition('menu');
                }}
                className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
              >
                Menu Utama
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SKILL CHALLENGE END MODAL */}
      {skillOutcome && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
          <div className="max-w-md w-full bg-slate-900 border border-amber-500/60 rounded-xl p-6 text-center text-slate-100 space-y-4 shadow-2xl">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <h3 className="font-display text-2xl font-bold text-white">
              {skillOutcome.success ? 'Skill Challenge Tuntas!' : 'Waktu Tantangan Habis'}
            </h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-slate-400">Skor Total</div>
                <div className="font-mono text-xl font-bold text-amber-400">
                  {skillOutcome.score}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-slate-400">Waktu</div>
                <div className="font-mono text-xl font-bold text-sky-400">
                  {skillOutcome.timeUsed.toFixed(1)}s
                </div>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => startSkillChallenge3D(skillDifficulty)}
                className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-bold text-slate-950 cursor-pointer"
              >
                Coba Lagi
              </button>
              <button
                type="button"
                onClick={() => {
                  setSkillOutcome(null);
                  setIsPlaying3D(false);
                  navigateWithTransition('menu');
                }}
                className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
              >
                Menu Utama
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
