export type GameScreen =
  | 'intro'
  | 'menu'
  | 'training'
  | 'stem'
  | 'skill_challenge'
  | 'match'
  | 'quiz'
  | 'profile'
  | 'result'
  | 'howto'
  | 'about'
  | 'settings';

export type TechniqueId = 'passing' | 'dribbling' | 'heading' | 'shooting';

export type StemCategoryId = 'science' | 'technology' | 'engineering' | 'mathematics';

export type DifficultyLevel = 'EASY' | 'MEDIUM' | 'HARD';

export type StadiumTheme = 'night' | 'afternoon' | 'dusk';

export type CameraPreset = 'broadcast' | 'action' | 'tactical' | 'closeup';

export type ControlAction =
  | 'pass'       // X (Cross)
  | 'shoot'      // Square
  | 'through'    // Triangle
  | 'lob'        // Circle
  | 'sprint'     // R1
  | 'switch';    // L1

export interface VirtualInputState {
  moveX: number; // -1 to 1
  moveY: number; // -1 to 1 (up = -1 or +1 normalized in world)
  sprint: boolean;
  chargingShot: boolean;
  shotPower: number; // 0 to 1
}

export interface MissionLevelSpec {
  level: 1 | 2 | 3 | 4;
  title: string;
  objective: string;
  targetScore: number;
  hint: string;
}

export interface TrainingMaterialSection {
  heading: string;
  body: string;
}

export interface TrainingMissionSpec {
  id: TechniqueId;
  code: string;
  title: string;
  subtitle: string;
  goal: string;
  safetyNote?: string;
  materials: TrainingMaterialSection[];
  levels: MissionLevelSpec[];
  stem: {
    science: string;
    technology: string;
    engineering: string;
    mathematics: string;
  };
  badgeId: BadgeId;
}

export interface StemLearningTopic {
  id: StemCategoryId;
  title: string;
  subtitle: string;
  explanation: string;
  formulaLabel: string;
  formula: string;
  footballExample: string;
  miniChallenge: {
    question: string;
    options: string[];
    correctIndex: number;
    feedbackCorrect: string;
    feedbackWrong: string;
  };
}

export interface QuizQuestion {
  id: string;
  topic: TechniqueId;
  stemAspect: 'Science' | 'Technology' | 'Engineering' | 'Mathematics' | 'Teknik';
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export type BadgeId =
  | 'passing_expert'
  | 'dribbling_master'
  | 'heading_specialist'
  | 'shooting_champion'
  | 'stem_football_master';

export interface BadgeInfo {
  id: BadgeId;
  name: string;
  description: string;
  color: string;
}

export interface MissionProgress {
  stars: 0 | 1 | 2 | 3;
  bestScore: number;
  levelsCompleted: number[]; // [1, 2, 3, 4]
  accuracy: number; // 0-100
  quizBestScore: number; // 0-100
  quizCompleted: boolean;
}

export interface PlayHistoryItem {
  id: string;
  dateIso: string;
  mode: string;
  title: string;
  score: number;
  stars?: number;
  detail: string;
}

export interface GameSettings {
  sfxEnabled: boolean;
  musicEnabled: boolean;
  volume: number; // 0 to 1
  cameraPreset: CameraPreset;
  showTouchControls: 'auto' | 'always' | 'off';
  graphicsQuality: 'high' | 'balanced';
}

export type DailyChallengeMetric = 'passes' | 'dribbles' | 'headers' | 'goals';

export interface DailyChallengeTask {
  metric: DailyChallengeMetric;
  label: string;
  target: number;
  recommendedScreen: 'training' | 'match' | 'skill_challenge';
  recommendedTechnique?: TechniqueId;
}

export interface DailyChallengeSpec {
  id: string;
  title: string;
  subtitle: string;
  bonusXp: number;
  tasks: DailyChallengeTask[];
}

export interface DailyChallengeProgress {
  dayKey: string;
  passes: number;
  dribbles: number;
  headers: number;
  goals: number;
  rewardClaimed: boolean;
}

export interface PlayerProfile {
  studentName: string;
  avatarId: number; // 0..3
  level: number;
  xp: number;
  totalScore: number;
  missions: Record<TechniqueId, MissionProgress>;
  finalExamBestScore: number; // 0-100
  finalExamCompleted: boolean;
  skillChallengeBestScore: number;
  matchesWon: number;
  matchesPlayed: number;
  badges: BadgeId[];
  history: PlayHistoryItem[];
  dailyChallenge: DailyChallengeProgress;
  settings: GameSettings;
}

export interface MatchConfig {
  format: '5v5' | '11v11';
  homeTeamId: string;
  awayTeamId: string;
  jerseyColor: string;
  awayColor: string;
  stadium: StadiumTheme;
  difficulty: DifficultyLevel;
}

export interface TeamPreset {
  id: string;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  styleNote: string;
}

export interface TacticalDecisionPrompt {
  id: string;
  situation: string;
  stemHint: string;
  options: {
    label: string;
    technique: TechniqueId;
    isOptimal: boolean;
    feedback: string;
  }[];
}

export interface WorldHudTelemetry {
  modeLabel: string;
  score: number;
  timeLeft: number; // seconds
  matchClockMin?: number;
  homeGoals?: number;
  awayGoals?: number;
  speedMs: number;
  ballControlPct: number;
  passAngleDeg: number;
  passDistanceM: number;
  shotPowerPct: number;
  kineticEnergyJ: number;
  momentumKgMs: number;
  accuracyPct: number;
  obstaclesCleared: number;
  obstaclesTotal: number;
  stageIndex?: number;
  stageLabel?: string;
  feedbackText: string;
  feedbackTone: 'neutral' | 'success' | 'warning' | 'goal';
  commentaryText?: string;
  staminaPct: number;
  activePlayerName: string;
  headingDecisionOptions?: {
    label: string;
    isSafeOptimal: boolean;
    reason: string;
  }[];
  tacticalPrompt?: TacticalDecisionPrompt | null;
}

export interface StemLabParams {
  category: StemCategoryId;
  kickForceN: number;      // 200 - 900 N
  launchAngleDeg: number;  // 5 - 45 deg
  turfFriction: number;    // 0.1 - 0.8
  engineeringPath: 'direct' | 'wing_curling' | 'tiki_taka';
  mathDistanceM: number;   // 10 - 30 m
  mathTargetWidthM: number;// 2 - 7.32 m
}
