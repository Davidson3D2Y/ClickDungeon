import { BaseStats } from './Stats';

export type HeroClassId =
  | 'fighter'
  | 'priest'
  | 'ranger'
  | 'pyromancer'
  | 'rogue'
  | 'druid';

export interface SkillDef {
  id: string;
  name: string;
  description: string;
  spiritCost: number;
  cooldown: number; // ticks
  apply: (caster: { stats: import('./Stats').CombatStats }, targets: { stats: import('./Stats').CombatStats }[]) => string;
}

export interface HeroClassDef {
  id: HeroClassId;
  name: string;
  color: string;
  icon: string;
  baseStats: BaseStats;
  skills: SkillDef[];
}

export const HERO_CLASSES: Record<HeroClassId, HeroClassDef> = {
  fighter: {
    id: 'fighter',
    name: 'Fighter',
    color: '#e74c3c',
    icon: '🗡️',
    baseStats: {
      maxHp: 120,
      maxSpirit: 20,
      attack: 14,
      defense: 12,
      speed: 8,
      critChance: 0.05,
      critMultiplier: 1.5,
    },
    skills: [
      {
        id: 'taunt',
        name: 'Taunt',
        description: 'Draw enemy attacks for 12 ticks',
        spiritCost: 8,
        cooldown: 40,
        apply: (caster, _targets) => {
          caster.stats.defense += 4;
          return `${caster.stats.level > 0 ? 'Fighter' : 'Fighter'} taunts enemies!`;
        },
      },
    ],
  },

  priest: {
    id: 'priest',
    name: 'Priest',
    color: '#f1c40f',
    icon: '✝️',
    baseStats: {
      maxHp: 80,
      maxSpirit: 60,
      attack: 8,
      defense: 8,
      speed: 10,
      critChance: 0.03,
      critMultiplier: 1.3,
    },
    skills: [
      {
        id: 'heal',
        name: 'Heal',
        description: 'Restore HP to the most wounded ally',
        spiritCost: 12,
        cooldown: 20,
        apply: (caster, targets) => {
          const wounded = targets
            .filter(t => t.stats.hp > 0)
            .sort((a, b) => a.stats.hp / a.stats.maxHp - b.stats.hp / b.stats.maxHp)[0];
          if (wounded) {
            const healAmount = Math.floor(caster.stats.attack * 2.5);
            wounded.stats.hp = Math.min(wounded.stats.maxHp, wounded.stats.hp + healAmount);
            return `Priest heals for ${healAmount} HP!`;
          }
          return 'No target to heal.';
        },
      },
    ],
  },

  ranger: {
    id: 'ranger',
    name: 'Ranger',
    color: '#2ecc71',
    icon: '🏹',
    baseStats: {
      maxHp: 90,
      maxSpirit: 35,
      attack: 13,
      defense: 7,
      speed: 6,
      critChance: 0.1,
      critMultiplier: 1.8,
    },
    skills: [
      {
        id: 'multishot',
        name: 'Multishot',
        description: 'Hit up to 3 enemies',
        spiritCost: 10,
        cooldown: 24,
        apply: (caster, targets) => {
          const alive = targets.filter(t => t.stats.hp > 0).slice(0, 3);
          const dmg = Math.floor(caster.stats.attack * 0.7);
          alive.forEach(t => {
            const actualDmg = Math.max(1, dmg - t.stats.defense);
            t.stats.hp -= actualDmg;
          });
          return `Ranger hits ${alive.length} enemies with Multishot!`;
        },
      },
    ],
  },

  pyromancer: {
    id: 'pyromancer',
    name: 'Pyromancer',
    color: '#e67e22',
    icon: '🔥',
    baseStats: {
      maxHp: 70,
      maxSpirit: 55,
      attack: 16,
      defense: 5,
      speed: 10,
      critChance: 0.08,
      critMultiplier: 2.0,
    },
    skills: [
      {
        id: 'fireball',
        name: 'Fireball',
        description: 'AOE fire damage to all enemies',
        spiritCost: 15,
        cooldown: 30,
        apply: (caster, targets) => {
          const dmg = Math.floor(caster.stats.attack * 1.2);
          const alive = targets.filter(t => t.stats.hp > 0);
          alive.forEach(t => {
            const actualDmg = Math.max(1, dmg - Math.floor(t.stats.defense * 0.5));
            t.stats.hp -= actualDmg;
          });
          return `Pyromancer launches a Fireball hitting ${alive.length} enemies!`;
        },
      },
    ],
  },

  rogue: {
    id: 'rogue',
    name: 'Rogue',
    color: '#9b59b6',
    icon: '🗡️',
    baseStats: {
      maxHp: 85,
      maxSpirit: 30,
      attack: 15,
      defense: 6,
      speed: 5,
      critChance: 0.2,
      critMultiplier: 2.2,
    },
    skills: [
      {
        id: 'backstab',
        name: 'Backstab',
        description: 'High damage attack with guaranteed crit',
        spiritCost: 12,
        cooldown: 28,
        apply: (caster, targets) => {
          const target = targets.filter(t => t.stats.hp > 0)[0];
          if (target) {
            const dmg = Math.floor(caster.stats.attack * caster.stats.critMultiplier);
            const actualDmg = Math.max(1, dmg - target.stats.defense);
            target.stats.hp -= actualDmg;
            return `Rogue backstabs for ${actualDmg} damage!`;
          }
          return 'No target for Backstab.';
        },
      },
    ],
  },

  druid: {
    id: 'druid',
    name: 'Druid',
    color: '#27ae60',
    icon: '🌿',
    baseStats: {
      maxHp: 85,
      maxSpirit: 50,
      attack: 10,
      defense: 9,
      speed: 9,
      critChance: 0.05,
      critMultiplier: 1.5,
    },
    skills: [
      {
        id: 'summon_wolf',
        name: 'Summon Wolf',
        description: 'Summon a wolf companion to fight',
        spiritCost: 18,
        cooldown: 50,
        apply: (caster, _targets) => {
          caster.stats.attack += 5;
          return 'Druid summons a wolf!';
        },
      },
    ],
  },
};
