import {
  BadgeId,
  DailyChallengeMetric,
  DailyChallengeProgress,
  PlayerProfile,
  PlayHistoryItem,
  TechniqueId,
} from '../types/game';
import { getDailyChallengeForDate, getLocalDayKey } from '../data/curriculumData';

const STORAGE_KEY = 'esperino_football_adventure_profile_v1';

export function createDefaultDailyProgress(dayKey = getLocalDayKey()): DailyChallengeProgress {
  return {
    dayKey,
    passes: 0,
    dribbles: 0,
    headers: 0,
    goals: 0,
    rewardClaimed: false,
  };
}

export function createDefaultProfile(): PlayerProfile {
  return {
    studentName: 'Pemain Esperino',
    avatarId: 0,
    level: 1,
    xp: 0,
    totalScore: 0,
    missions: {
      passing: {
        stars: 0,
        bestScore: 0,
        levelsCompleted: [],
        accuracy: 0,
        quizBestScore: 0,
        quizCompleted: false,
      },
      dribbling: {
        stars: 0,
        bestScore: 0,
        levelsCompleted: [],
        accuracy: 0,
        quizBestScore: 0,
        quizCompleted: false,
      },
      heading: {
        stars: 0,
        bestScore: 0,
        levelsCompleted: [],
        accuracy: 0,
        quizBestScore: 0,
        quizCompleted: false,
      },
      shooting: {
        stars: 0,
        bestScore: 0,
        levelsCompleted: [],
        accuracy: 0,
        quizBestScore: 0,
        quizCompleted: false,
      },
    },
    finalExamBestScore: 0,
    finalExamCompleted: false,
    skillChallengeBestScore: 0,
    matchesWon: 0,
    matchesPlayed: 0,
    badges: [],
    history: [],
    dailyChallenge: createDefaultDailyProgress(),
    settings: {
      sfxEnabled: true,
      musicEnabled: true,
      volume: 0.7,
      cameraPreset: 'broadcast',
      showTouchControls: 'auto',
      graphicsQuality: 'high',
    },
  };
}

export function ensureCurrentDailyChallenge(profile: PlayerProfile): PlayerProfile {
  const todayKey = getLocalDayKey();
  if (profile.dailyChallenge && profile.dailyChallenge.dayKey === todayKey) {
    return profile;
  }
  return {
    ...profile,
    dailyChallenge: createDefaultDailyProgress(todayKey),
  };
}

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProfile();
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const def = createDefaultProfile();
    const rawMissions = (parsed?.missions || {}) as Partial<PlayerProfile['missions']>;
    const merged: PlayerProfile = {
      ...def,
      ...(parsed || {}),
      missions: {
        passing: { ...def.missions.passing, ...(rawMissions.passing || {}) },
        dribbling: { ...def.missions.dribbling, ...(rawMissions.dribbling || {}) },
        heading: { ...def.missions.heading, ...(rawMissions.heading || {}) },
        shooting: { ...def.missions.shooting, ...(rawMissions.shooting || {}) },
      },
      settings: {
        ...def.settings,
        ...(parsed?.settings || {}),
      },
      dailyChallenge: {
        ...def.dailyChallenge,
        ...(parsed?.dailyChallenge || {}),
      },
      badges: Array.isArray(parsed?.badges) ? parsed.badges : [],
      history: Array.isArray(parsed?.history) ? parsed.history : [],
    };
    return ensureCurrentDailyChallenge(merged);
  } catch {
    return createDefaultProfile();
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function computeMasteryStats(profile: PlayerProfile) {
  const techniques: TechniqueId[] = ['passing', 'dribbling', 'heading', 'shooting'];
  const totalStars = techniques.reduce((acc, t) => acc + profile.missions[t].stars, 0);
  const completedMissions = techniques.filter((t) => profile.missions[t].stars >= 1).length;
  const completedQuizzes = techniques.filter((t) => profile.missions[t].quizCompleted).length;

  const avgMissionScore = Math.round(
    techniques.reduce((acc, t) => acc + Math.min(100, profile.missions[t].accuracy || 0), 0) / 4
  );

  const masteryPct = Math.min(
    100,
    Math.round(
      ((totalStars / 12) * 45) +
        ((completedQuizzes / 4) * 25) +
        ((profile.finalExamBestScore / 100) * 30)
    )
  );

  const stemScore = Math.round(
    (avgMissionScore * 0.4) +
      (profile.finalExamBestScore * 0.4) +
      (Math.min(100, profile.skillChallengeBestScore / 10) * 0.2)
  );

  return {
    totalStars,
    maxStars: 12,
    completedMissions,
    completedQuizzes,
    avgMissionScore,
    masteryPct,
    stemScore,
  };
}

export function checkAndUnlockBadges(profile: PlayerProfile): BadgeId[] {
  const badges = new Set<BadgeId>(profile.badges);
  if (profile.missions.passing.stars >= 2 || profile.missions.passing.levelsCompleted.length >= 3) {
    badges.add('passing_expert');
  }
  if (profile.missions.dribbling.stars >= 2 || profile.missions.dribbling.levelsCompleted.length >= 3) {
    badges.add('dribbling_master');
  }
  if (profile.missions.heading.stars >= 2 || profile.missions.heading.levelsCompleted.length >= 3) {
    badges.add('heading_specialist');
  }
  if (profile.missions.shooting.stars >= 2 || profile.missions.shooting.levelsCompleted.length >= 3) {
    badges.add('shooting_champion');
  }
  const allFourDone =
    profile.missions.passing.stars >= 1 &&
    profile.missions.dribbling.stars >= 1 &&
    profile.missions.heading.stars >= 1 &&
    profile.missions.shooting.stars >= 1;
  if (allFourDone && profile.finalExamBestScore >= 70) {
    badges.add('stem_football_master');
  }
  return Array.from(badges);
}

export function appendHistory(
  profile: PlayerProfile,
  entry: Omit<PlayHistoryItem, 'id' | 'dateIso'>
): PlayerProfile {
  const item: PlayHistoryItem = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    dateIso: new Date().toISOString(),
  };
  const updated: PlayerProfile = {
    ...profile,
    history: [item, ...profile.history].slice(0, 25),
  };
  updated.badges = checkAndUnlockBadges(updated);
  updated.level = Math.max(1, 1 + Math.floor(updated.xp / 300));
  return updated;
}

export function recordDailyTechniqueProgress(
  profile: PlayerProfile,
  metric: DailyChallengeMetric,
  amount = 1
): { nextProfile: PlayerProfile; justCompletedBonusXp: number | null; challengeTitle: string } {
  const synced = ensureCurrentDailyChallenge(profile);
  const spec = getDailyChallengeForDate();
  const prevDaily = synced.dailyChallenge;
  const nextDaily: DailyChallengeProgress = {
    ...prevDaily,
    [metric]: prevDaily[metric] + amount,
  };

  let nextProfile: PlayerProfile = {
    ...synced,
    dailyChallenge: nextDaily,
  };

  const allMet = spec.tasks.every((t) => nextDaily[t.metric] >= t.target);
  if (allMet && !nextDaily.rewardClaimed) {
    nextDaily.rewardClaimed = true;
    nextProfile = {
      ...nextProfile,
      xp: nextProfile.xp + spec.bonusXp,
      totalScore: nextProfile.totalScore + spec.bonusXp,
      dailyChallenge: nextDaily,
    };
    nextProfile = appendHistory(nextProfile, {
      mode: 'DAILY CHALLENGE',
      title: spec.title,
      score: spec.bonusXp,
      detail: `Tantangan harian tuntas! Bonus +${spec.bonusXp} XP.`,
    });
    return { nextProfile, justCompletedBonusXp: spec.bonusXp, challengeTitle: spec.title };
  }

  return { nextProfile, justCompletedBonusXp: null, challengeTitle: spec.title };
}
