export interface BaseStats {
  maxHp: number;
  maxSpirit: number;
  attack: number;
  defense: number;
  speed: number; // ticks between attacks
  critChance: number; // 0-1
  critMultiplier: number;
}

export interface CombatStats extends BaseStats {
  hp: number;
  spirit: number;
  level: number;
  xp: number;
  xpToNext: number;
}

export function createCombatStats(base: BaseStats, level: number): CombatStats {
  const scale = 1 + (level - 1) * 0.12;
  return {
    maxHp: Math.floor(base.maxHp * scale),
    maxSpirit: Math.floor(base.maxSpirit * scale),
    attack: Math.floor(base.attack * scale),
    defense: Math.floor(base.defense * scale),
    speed: base.speed,
    critChance: base.critChance,
    critMultiplier: base.critMultiplier,
    hp: Math.floor(base.maxHp * scale),
    spirit: Math.floor(base.maxSpirit * scale),
    level,
    xp: 0,
    xpToNext: Math.floor(50 * Math.pow(1.15, level - 1)),
  };
}
