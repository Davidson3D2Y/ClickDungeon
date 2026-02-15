import { Hero, Monster, Entity } from '../entities/Entity';

export interface CombatLog {
  message: string;
  type: 'damage' | 'heal' | 'info' | 'loot' | 'synergy';
}

export class CombatSystem {
  resolveAttack(attacker: Entity, defender: Entity): CombatLog | null {
    if (attacker.stats.hp <= 0 || defender.stats.hp <= 0) return null;
    if (attacker.cooldownRemaining > 0) return null;
    if (attacker.stunTicks > 0) return null;

    // Calculate hit chance based on attack vs defense
    const hitChance = Math.min(0.95, Math.max(0.3, 0.6 + (attacker.stats.attack - defender.stats.defense) * 0.03));
    const hits = Math.random() < hitChance;

    if (!hits) {
      attacker.cooldownRemaining = attacker.stats.speed;
      return { message: `${attacker.name} misses ${defender.name}!`, type: 'info' };
    }

    // Calculate damage
    let damage = Math.max(1, attacker.stats.attack - Math.floor(defender.stats.defense * 0.6));

    // Critical hit
    const isCrit = Math.random() < attacker.stats.critChance;
    if (isCrit) {
      damage = Math.floor(damage * attacker.stats.critMultiplier);
    }

    // Add some variance (+/- 15%)
    const variance = 0.85 + Math.random() * 0.3;
    damage = Math.max(1, Math.floor(damage * variance));

    defender.stats.hp -= damage;
    attacker.cooldownRemaining = attacker.stats.speed;

    const critText = isCrit ? ' (CRIT!)' : '';
    return {
      message: `${attacker.name} hits ${defender.name} for ${damage}${critText}`,
      type: 'damage',
    };
  }

  tryUseSkill(hero: Hero, allies: Hero[], enemies: Monster[]): CombatLog | null {
    if (hero.stats.hp <= 0 || hero.stunTicks > 0) return null;

    for (const skill of hero.classDef.skills) {
      const cd = hero.skillCooldowns.get(skill.id) ?? 0;
      if (cd > 0) continue;
      if (hero.stats.spirit < skill.spiritCost) continue;

      // AI decision: use heal if ally is below 50% HP
      if (skill.id === 'heal') {
        const needsHeal = allies.some(a => a.stats.hp > 0 && a.stats.hp / a.stats.maxHp < 0.5);
        if (!needsHeal) continue;
      }

      // Use AOE/damage skills if multiple enemies alive
      if (['fireball', 'multishot'].includes(skill.id)) {
        const aliveEnemies = enemies.filter(e => e.stats.hp > 0);
        if (aliveEnemies.length < 2 && Math.random() > 0.3) continue;
      }

      hero.stats.spirit -= skill.spiritCost;
      hero.skillCooldowns.set(skill.id, skill.cooldown);

      const targets = skill.id === 'heal' ? allies as unknown as { stats: import('../entities/Stats').CombatStats }[] : enemies as unknown as { stats: import('../entities/Stats').CombatStats }[];
      const msg = skill.apply(
        hero as unknown as { stats: import('../entities/Stats').CombatStats },
        targets,
      );
      return { message: msg, type: skill.id === 'heal' ? 'heal' : 'damage' };
    }
    return null;
  }

  selectTarget(enemies: Monster[]): Monster | null {
    const alive = enemies.filter(e => e.stats.hp > 0);
    if (alive.length === 0) return null;
    // Prefer lowest HP target
    alive.sort((a, b) => a.stats.hp - b.stats.hp);
    return alive[0];
  }

  selectHeroTarget(heroes: Hero[]): Hero | null {
    const alive = heroes.filter(h => h.stats.hp > 0 && h.stunTicks === 0);
    if (alive.length === 0) return null;
    // Monsters target randomly, weighted toward lower defense
    const weights = alive.map(h => 1 / (h.stats.defense + 1));
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let roll = Math.random() * totalWeight;
    for (let i = 0; i < alive.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return alive[i];
    }
    return alive[alive.length - 1];
  }

  regenerate(entity: Entity, _tick: number): void {
    if (entity.stats.hp <= 0) return;

    // Regenerate HP and Spirit every 12 ticks (~3 seconds)
    if (entity.stats.hp < entity.stats.maxHp) {
      entity.stats.hp = Math.min(entity.stats.maxHp, entity.stats.hp + Math.ceil(entity.stats.maxHp * 0.01));
    }
    if (entity.stats.spirit < entity.stats.maxSpirit) {
      entity.stats.spirit = Math.min(entity.stats.maxSpirit, entity.stats.spirit + Math.ceil(entity.stats.maxSpirit * 0.02));
    }
  }

  processStun(entity: Entity): void {
    // When HP drops to 0, entity is stunned
    if (entity.stats.hp <= 0) {
      if (entity.stunTicks === 0) {
        entity.stunTicks = 20; // stunned for 20 ticks (~5 seconds)
      }
    }

    if (entity.stunTicks > 0) {
      entity.stunTicks--;
      if (entity.stunTicks === 0 && entity.stats.hp <= 0) {
        // Recover to 50% HP after stun
        entity.stats.hp = Math.floor(entity.stats.maxHp * 0.5);
        entity.stats.spirit = Math.floor(entity.stats.maxSpirit * 0.3);
      }
    }
  }

  tickCooldowns(entity: Entity): void {
    if (entity.cooldownRemaining > 0) entity.cooldownRemaining--;
    for (const [skillId, cd] of entity.skillCooldowns) {
      if (cd > 0) entity.skillCooldowns.set(skillId, cd - 1);
    }
  }
}
