import { Hero } from '../entities/Entity';
import { HeroClassId } from '../entities/HeroClass';

export interface Synergy {
  id: string;
  name: string;
  description: string;
  requiredClasses: HeroClassId[];
  color: string;
  apply: (heroes: Hero[]) => void;
  applied: boolean;
}

function findHeroesOfClass(heroes: Hero[], classId: HeroClassId): Hero[] {
  return heroes.filter(h => h.classId === classId);
}

export function createSynergies(): Synergy[] {
  return [
    {
      id: 'fire_and_ice',
      name: 'Arcane Fury',
      description: 'Pyromancer + Priest: Spell damage +20%, Spirit regen +30%',
      requiredClasses: ['pyromancer', 'priest'],
      color: '#ff6b35',
      applied: false,
      apply: (heroes) => {
        findHeroesOfClass(heroes, 'pyromancer').forEach(h => {
          h.stats.attack = Math.floor(h.stats.attack * 1.2);
        });
        findHeroesOfClass(heroes, 'priest').forEach(h => {
          h.stats.maxSpirit = Math.floor(h.stats.maxSpirit * 1.3);
          h.stats.spirit = Math.min(h.stats.spirit, h.stats.maxSpirit);
        });
      },
    },
    {
      id: 'shadow_network',
      name: 'Shadow Network',
      description: 'Rogue + Ranger: Crit chance +15% for both',
      requiredClasses: ['rogue', 'ranger'],
      color: '#8b5cf6',
      applied: false,
      apply: (heroes) => {
        [...findHeroesOfClass(heroes, 'rogue'), ...findHeroesOfClass(heroes, 'ranger')].forEach(h => {
          h.stats.critChance += 0.15;
        });
      },
    },
    {
      id: 'natures_wrath',
      name: "Nature's Wrath",
      description: 'Druid + Ranger: Attack +25% for both, HP regen doubled',
      requiredClasses: ['druid', 'ranger'],
      color: '#22c55e',
      applied: false,
      apply: (heroes) => {
        [...findHeroesOfClass(heroes, 'druid'), ...findHeroesOfClass(heroes, 'ranger')].forEach(h => {
          h.stats.attack = Math.floor(h.stats.attack * 1.25);
        });
      },
    },
    {
      id: 'iron_wall',
      name: 'Iron Wall',
      description: 'Fighter + Priest: Defense +30%, Heals +40% stronger',
      requiredClasses: ['fighter', 'priest'],
      color: '#f59e0b',
      applied: false,
      apply: (heroes) => {
        findHeroesOfClass(heroes, 'fighter').forEach(h => {
          h.stats.defense = Math.floor(h.stats.defense * 1.3);
        });
        findHeroesOfClass(heroes, 'priest').forEach(h => {
          h.stats.attack = Math.floor(h.stats.attack * 1.4); // heal scales with attack
        });
      },
    },
    {
      id: 'blaze_assault',
      name: 'Blaze Assault',
      description: 'Fighter + Pyromancer: Fighter gains fire damage, +20% attack speed',
      requiredClasses: ['fighter', 'pyromancer'],
      color: '#ef4444',
      applied: false,
      apply: (heroes) => {
        findHeroesOfClass(heroes, 'fighter').forEach(h => {
          h.stats.attack = Math.floor(h.stats.attack * 1.15);
          h.stats.speed = Math.max(3, h.stats.speed - 2);
        });
      },
    },
    {
      id: 'wild_pack',
      name: 'Wild Pack',
      description: 'Druid + Fighter: Both gain +20% max HP and +10% attack',
      requiredClasses: ['druid', 'fighter'],
      color: '#16a34a',
      applied: false,
      apply: (heroes) => {
        [...findHeroesOfClass(heroes, 'druid'), ...findHeroesOfClass(heroes, 'fighter')].forEach(h => {
          h.stats.maxHp = Math.floor(h.stats.maxHp * 1.2);
          h.stats.hp = Math.min(h.stats.hp, h.stats.maxHp);
          h.stats.attack = Math.floor(h.stats.attack * 1.1);
        });
      },
    },
    {
      id: 'poison_blade',
      name: 'Poison Blade',
      description: 'Rogue + Druid: Rogue gains poison (extra damage over time), Crit +10%',
      requiredClasses: ['rogue', 'druid'],
      color: '#84cc16',
      applied: false,
      apply: (heroes) => {
        findHeroesOfClass(heroes, 'rogue').forEach(h => {
          h.stats.attack = Math.floor(h.stats.attack * 1.15);
          h.stats.critChance += 0.1;
        });
      },
    },
    {
      id: 'divine_flames',
      name: 'Divine Flames',
      description: 'Priest + Pyromancer + Fighter: All party members +10% all stats',
      requiredClasses: ['priest', 'pyromancer', 'fighter'],
      color: '#fbbf24',
      applied: false,
      apply: (heroes) => {
        heroes.forEach(h => {
          h.stats.attack = Math.floor(h.stats.attack * 1.1);
          h.stats.defense = Math.floor(h.stats.defense * 1.1);
          h.stats.maxHp = Math.floor(h.stats.maxHp * 1.1);
        });
      },
    },
  ];
}

export class SynergySystem {
  private synergies: Synergy[];
  private activeSynergies: Synergy[] = [];

  constructor() {
    this.synergies = createSynergies();
  }

  evaluateParty(heroes: Hero[]): Synergy[] {
    this.activeSynergies = [];

    const classSet = new Set(heroes.map(h => h.classId));

    for (const synergy of this.synergies) {
      if (synergy.applied) continue;

      const allPresent = synergy.requiredClasses.every(c => classSet.has(c));
      if (allPresent) {
        synergy.apply(heroes);
        synergy.applied = true;
        this.activeSynergies.push(synergy);
      }
    }

    return this.activeSynergies;
  }

  getActiveSynergies(): Synergy[] {
    return this.activeSynergies;
  }

  reset(): void {
    this.synergies = createSynergies();
    this.activeSynergies = [];
  }
}
