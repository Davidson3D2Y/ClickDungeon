import { GameLoop } from './core/GameLoop';
import { Renderer } from './rendering/Renderer';
import { CombatSystem, CombatLog } from './combat/CombatSystem';
import { SynergySystem } from './systems/SynergySystem';
import { DungeonSystem } from './systems/DungeonSystem';
import { createHero, Hero } from './entities/Entity';
import { HeroClassId } from './entities/HeroClass';

// --- Game State ---
const TICKS_PER_SECOND = 4;
const REGEN_INTERVAL = 12; // regen every 12 ticks
const ROOM_TRANSITION_TICKS = 8; // pause between rooms

let heroes: Hero[] = [];
let gold = 0;
let roomTransitionTimer = 0;

const combat = new CombatSystem();
const synergies = new SynergySystem();
const dungeon = new DungeonSystem();
const logMessages: CombatLog[] = [];

function addLog(log: CombatLog): void {
  logMessages.unshift(log);
  if (logMessages.length > 50) logMessages.pop();
}

// --- Initialize Party ---
function initParty(classIds: HeroClassId[]): void {
  heroes = classIds.map(id => createHero(id, 1));

  // Evaluate synergies
  const active = synergies.evaluateParty(heroes);
  active.forEach(s => {
    addLog({ message: `Synergy activated: ${s.name} — ${s.description}`, type: 'synergy' });
  });
}

// Default party
initParty(['fighter', 'priest', 'ranger', 'pyromancer']);

// --- Game Tick ---
function onTick(tick: number): void {
  // Room transition pause
  if (roomTransitionTimer > 0) {
    roomTransitionTimer--;
    return;
  }

  const room = dungeon.getCurrentRoom();
  const monsters = room.monsters;
  const aliveHeroes = heroes.filter(h => h.stats.hp > 0 && h.stunTicks === 0);
  const aliveMonsters = monsters.filter(m => m.stats.hp > 0);

  // Process cooldowns and stuns for everyone
  [...heroes, ...monsters].forEach(entity => {
    combat.tickCooldowns(entity);
    combat.processStun(entity);
  });

  // Regeneration
  if (tick % REGEN_INTERVAL === 0) {
    heroes.forEach(h => combat.regenerate(h, tick));
  }

  // Check if room is cleared
  if (aliveMonsters.length === 0) {
    onRoomCleared();
    return;
  }

  // Heroes act
  for (const hero of aliveHeroes) {
    if (hero.cooldownRemaining > 0) continue;

    // Try skill first
    const skillLog = combat.tryUseSkill(hero, heroes, monsters);
    if (skillLog) {
      addLog(skillLog);
      if (skillLog.type === 'damage') {
        renderer?.addParticle(hero.x + 100, hero.y, hero.color);
      }
      continue;
    }

    // Basic attack
    const target = combat.selectTarget(monsters);
    if (target) {
      const log = combat.resolveAttack(hero, target);
      if (log) {
        addLog(log);
        if (log.type === 'damage' && target.stats.hp > 0) {
          const dmgMatch = log.message.match(/for (\d+)/);
          if (dmgMatch) {
            const isCrit = log.message.includes('CRIT');
            renderer?.addDamageNumber(target.x, target.y, parseInt(dmgMatch[1]), isCrit ? 'crit' : 'damage');
          }
        }
        if (target.stats.hp <= 0) {
          onMonsterKilled(target);
        }
      }
    }
  }

  // Monsters act
  for (const monster of aliveMonsters) {
    if (monster.cooldownRemaining > 0 || monster.stunTicks > 0) continue;

    const target = combat.selectHeroTarget(heroes);
    if (target) {
      const log = combat.resolveAttack(monster, target);
      if (log) {
        addLog(log);
        if (log.type === 'damage') {
          const dmgMatch = log.message.match(/for (\d+)/);
          if (dmgMatch) {
            renderer?.addDamageNumber(target.x, target.y, parseInt(dmgMatch[1]), 'damage');
            renderer?.addParticle(target.x, target.y, '#e74c3c');
          }
        }
      }
    }
  }
}

function onMonsterKilled(monster: import('./entities/Entity').Monster): void {
  dungeon.totalKills++;
  const goldDrop = monster.goldReward;
  gold += goldDrop;
  dungeon.totalGold += goldDrop;
  addLog({ message: `${monster.name} defeated! +${goldDrop} gold`, type: 'loot' });

  renderer?.addParticle(monster.x, monster.y, monster.color);

  // XP distribution
  const xpEach = Math.floor(monster.xpReward / heroes.length);
  heroes.forEach(hero => {
    hero.stats.xp += xpEach;
    if (hero.stats.xp >= hero.stats.xpToNext) {
      hero.stats.xp -= hero.stats.xpToNext;
      hero.stats.level++;
      const scale = 1 + (hero.stats.level - 1) * 0.12;
      hero.stats.maxHp = Math.floor(hero.classDef.baseStats.maxHp * scale);
      hero.stats.maxSpirit = Math.floor(hero.classDef.baseStats.maxSpirit * scale);
      hero.stats.attack = Math.floor(hero.classDef.baseStats.attack * scale);
      hero.stats.defense = Math.floor(hero.classDef.baseStats.defense * scale);
      hero.stats.hp = hero.stats.maxHp;
      hero.stats.spirit = hero.stats.maxSpirit;
      hero.stats.xpToNext = Math.floor(50 * Math.pow(1.15, hero.stats.level - 1));
      addLog({ message: `${hero.name} reached level ${hero.stats.level}!`, type: 'info' });
    }
  });
}

function onRoomCleared(): void {
  const hadMore = dungeon.advanceRoom();
  if (hadMore) {
    addLog({ message: `Room cleared! Moving to next room...`, type: 'info' });
    roomTransitionTimer = ROOM_TRANSITION_TICKS;
  } else {
    // Floor cleared
    addLog({ message: `Floor ${dungeon.floorNumber} cleared!`, type: 'info' });
    dungeon.nextFloor();
    addLog({ message: `Entering Floor ${dungeon.floorNumber}...`, type: 'info' });
    roomTransitionTimer = ROOM_TRANSITION_TICKS * 2;
  }
}

// --- Rendering ---
let renderer: Renderer | null = null;

function onRender(_dt: number): void {
  if (!renderer) return;

  renderer.clear();

  const room = dungeon.getCurrentRoom();
  const monsters = room.monsters;

  // Position entities
  renderer.positionEntities(heroes, monsters);

  // Draw floor info
  renderer.drawFloorInfo(
    dungeon.floorNumber,
    dungeon.getRoomProgress(),
    room.isBoss,
  );

  // Draw entities
  heroes.forEach(h => renderer!.drawEntity(h, true));
  monsters.forEach(m => renderer!.drawEntity(m, false));

  // Draw synergy banner
  renderer.drawSynergyBanner(synergies.getActiveSynergies());

  // Particles and damage numbers
  renderer.updateAndDrawParticles();

  // Update UI
  updateUI();
}

function updateUI(): void {
  const floorEl = document.getElementById('floor-num');
  const roomEl = document.getElementById('room-num');
  const enemyEl = document.getElementById('enemy-count');
  const goldEl = document.getElementById('gold-count');
  const partyEl = document.getElementById('party-stats');
  const logEl = document.getElementById('log');

  if (floorEl) floorEl.textContent = String(dungeon.floorNumber);
  if (roomEl) roomEl.textContent = dungeon.getRoomProgress();
  if (enemyEl) {
    const alive = dungeon.getCurrentRoom().monsters.filter(m => m.stats.hp > 0).length;
    enemyEl.textContent = String(alive);
  }
  if (goldEl) goldEl.textContent = String(gold);

  if (partyEl) {
    partyEl.innerHTML = heroes.map(h => {
      const hpPercent = Math.max(0, Math.floor((h.stats.hp / h.stats.maxHp) * 100));
      const barClass = hpPercent < 30 ? 'low' : hpPercent < 60 ? 'medium' : '';
      return `
        <div class="hero-stat">
          <span class="hero-name" style="color:${h.color}">${h.name} Lv.${h.stats.level}</span>
          <div class="hp-bar-container">
            <div class="hp-bar ${barClass}" style="width:${hpPercent}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  if (logEl) {
    logEl.innerHTML = logMessages.slice(0, 20).map(log =>
      `<div class="${log.type}">${log.message}</div>`
    ).join('');
  }
}

// --- Bootstrap ---
function main(): void {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  if (!canvas) {
    console.error('Canvas not found');
    return;
  }

  renderer = new Renderer(canvas);

  const gameLoop = new GameLoop(TICKS_PER_SECOND, onTick, onRender);
  gameLoop.start();

  addLog({ message: 'Welcome to ClickDungeon!', type: 'info' });
  addLog({ message: 'Your party enters the dungeon...', type: 'info' });

  // Expose party selection for browser console
  (window as unknown as Record<string, unknown>)['setParty'] = (classes: HeroClassId[]) => {
    synergies.reset();
    initParty(classes);
    dungeon.floorNumber = 1;
    dungeon.currentFloor = dungeon.generateFloor(1);
    gold = 0;
    logMessages.length = 0;
    addLog({ message: 'New adventure begins!', type: 'info' });
  };
}

main();
