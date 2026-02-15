import { CombatStats, createCombatStats } from './Stats';
import { HeroClassDef, HeroClassId, HERO_CLASSES } from './HeroClass';

export interface Entity {
  id: string;
  name: string;
  stats: CombatStats;
  cooldownRemaining: number;
  skillCooldowns: Map<string, number>;
  stunTicks: number;
  color: string;
  // Position for rendering
  x: number;
  y: number;
  targetX: number;
  targetY: number;
}

export interface Hero extends Entity {
  classId: HeroClassId;
  classDef: HeroClassDef;
}

export interface Monster extends Entity {
  type: string;
  xpReward: number;
  goldReward: number;
}

let entityIdCounter = 0;

export function createHero(classId: HeroClassId, level = 1): Hero {
  const classDef = HERO_CLASSES[classId];
  const stats = createCombatStats(classDef.baseStats, level);
  const id = `hero_${entityIdCounter++}`;
  return {
    id,
    name: classDef.name,
    stats,
    cooldownRemaining: 0,
    skillCooldowns: new Map(),
    stunTicks: 0,
    color: classDef.color,
    classId,
    classDef,
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
  };
}

export interface MonsterDef {
  type: string;
  name: string;
  color: string;
  baseHp: number;
  baseAttack: number;
  baseDefense: number;
  speed: number;
  xpReward: number;
  goldReward: number;
}

export const MONSTER_TYPES: MonsterDef[] = [
  { type: 'goblin', name: 'Goblin', color: '#4a7', baseHp: 30, baseAttack: 6, baseDefense: 3, speed: 8, xpReward: 10, goldReward: 5 },
  { type: 'skeleton', name: 'Skeleton', color: '#ccc', baseHp: 40, baseAttack: 8, baseDefense: 5, speed: 10, xpReward: 15, goldReward: 8 },
  { type: 'orc', name: 'Orc', color: '#6a4', baseHp: 60, baseAttack: 10, baseDefense: 7, speed: 12, xpReward: 22, goldReward: 12 },
  { type: 'slime', name: 'Slime', color: '#5f5', baseHp: 25, baseAttack: 4, baseDefense: 2, speed: 14, xpReward: 8, goldReward: 3 },
  { type: 'bat', name: 'Bat', color: '#85a', baseHp: 20, baseAttack: 7, baseDefense: 2, speed: 5, xpReward: 8, goldReward: 4 },
  { type: 'wolf', name: 'Dire Wolf', color: '#888', baseHp: 45, baseAttack: 12, baseDefense: 4, speed: 7, xpReward: 18, goldReward: 9 },
  { type: 'troll', name: 'Troll', color: '#694', baseHp: 80, baseAttack: 14, baseDefense: 10, speed: 14, xpReward: 30, goldReward: 18 },
  { type: 'wraith', name: 'Wraith', color: '#a8f', baseHp: 50, baseAttack: 16, baseDefense: 3, speed: 9, xpReward: 25, goldReward: 15 },
];

export function createMonster(def: MonsterDef, level: number): Monster {
  const scale = 1 + (level - 1) * 0.15;
  const id = `monster_${entityIdCounter++}`;
  return {
    id,
    name: def.name,
    type: def.type,
    stats: {
      maxHp: Math.floor(def.baseHp * scale),
      hp: Math.floor(def.baseHp * scale),
      maxSpirit: 0,
      spirit: 0,
      attack: Math.floor(def.baseAttack * scale),
      defense: Math.floor(def.baseDefense * scale),
      speed: def.speed,
      critChance: 0.05,
      critMultiplier: 1.5,
      level,
      xp: 0,
      xpToNext: 0,
    },
    cooldownRemaining: 0,
    skillCooldowns: new Map(),
    stunTicks: 0,
    color: def.color,
    xpReward: Math.floor(def.xpReward * scale),
    goldReward: Math.floor(def.goldReward * scale),
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
  };
}
