/**
 * Mirrors Postgres `app_private.calc_level_from_xp`:
 * Advancing past level L requires `50 * L^2 + 100 * L` cumulative XP.
 */
export function xpThresholdForLevel(level: number): number {
  if (level <= 0) return 0;
  return 50 * level * level + 100 * level;
}

export interface LevelProgressInfo {
  level: number;
  currentLevelFloorXp: number;
  nextLevelXp: number;
  xpInCurrentLevel: number;
  xpNeededInLevel: number;
  xpRemaining: number;
  progressPercent: number;
}

export function getLevelProgress(totalXp: number, currentLevel?: number): LevelProgressInfo {
  const safeXp = Math.max(0, Math.floor(totalXp || 0));
  let level = currentLevel && currentLevel >= 1 ? currentLevel : 1;

  if (!currentLevel) {
    while (xpThresholdForLevel(level) <= safeXp && level < 100) {
      level += 1;
    }
  }

  const currentLevelFloorXp = level <= 1 ? 0 : xpThresholdForLevel(level - 1);
  const nextLevelXp = xpThresholdForLevel(level);
  const xpNeededInLevel = Math.max(1, nextLevelXp - currentLevelFloorXp);
  const xpInCurrentLevel = Math.max(0, safeXp - currentLevelFloorXp);
  const xpRemaining = Math.max(0, nextLevelXp - safeXp);
  const progressPercent = Math.min(100, Math.round((xpInCurrentLevel / xpNeededInLevel) * 100));

  return {
    level,
    currentLevelFloorXp,
    nextLevelXp,
    xpInCurrentLevel,
    xpNeededInLevel,
    xpRemaining,
    progressPercent,
  };
}
