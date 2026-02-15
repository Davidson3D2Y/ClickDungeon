import { Hero, Monster } from '../entities/Entity';
import { Synergy } from '../systems/SynergySystem';

const TILE_SIZE = 32;

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private width: number;
  private height: number;
  private particles: Particle[] = [];
  private damageNumbers: DamageNumber[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.width = canvas.width;
    this.height = canvas.height;
  }

  clear(): void {
    // Dark dungeon background
    this.ctx.fillStyle = '#0f0f23';
    this.ctx.fillRect(0, 0, this.width, this.height);

    // Draw stone floor pattern
    this.ctx.fillStyle = '#1a1a30';
    for (let x = 0; x < this.width; x += TILE_SIZE) {
      for (let y = 0; y < this.height; y += TILE_SIZE) {
        this.ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      }
    }

    // Dungeon walls (top and bottom)
    this.ctx.fillStyle = '#2a2a4a';
    this.ctx.fillRect(0, 0, this.width, TILE_SIZE * 2);
    this.ctx.fillRect(0, this.height - TILE_SIZE * 2, this.width, TILE_SIZE * 2);
    // Side walls
    this.ctx.fillRect(0, 0, TILE_SIZE, this.height);
    this.ctx.fillRect(this.width - TILE_SIZE, 0, TILE_SIZE, this.height);

    // Wall detail
    this.ctx.fillStyle = '#353560';
    for (let x = 0; x < this.width; x += TILE_SIZE) {
      this.ctx.fillRect(x + 2, 2, TILE_SIZE - 4, TILE_SIZE * 2 - 4);
      this.ctx.fillRect(x + 2, this.height - TILE_SIZE * 2 + 2, TILE_SIZE - 4, TILE_SIZE * 2 - 4);
    }
  }

  positionEntities(heroes: Hero[], monsters: Monster[]): void {
    const areaLeft = TILE_SIZE * 2;
    const areaRight = this.width - TILE_SIZE * 2;
    const areaTop = TILE_SIZE * 3;
    const areaBottom = this.height - TILE_SIZE * 3;
    const areaHeight = areaBottom - areaTop;

    // Heroes on the left
    const heroSpacing = areaHeight / (heroes.length + 1);
    heroes.forEach((hero, i) => {
      hero.targetX = areaLeft + 40;
      hero.targetY = areaTop + heroSpacing * (i + 1);
    });

    // Monsters on the right
    const monsterSpacing = areaHeight / (monsters.length + 1);
    monsters.forEach((monster, i) => {
      monster.targetX = areaRight - 40;
      monster.targetY = areaTop + monsterSpacing * (i + 1);
    });

    // Smooth movement
    [...heroes, ...monsters].forEach(entity => {
      entity.x += (entity.targetX - entity.x) * 0.1;
      entity.y += (entity.targetY - entity.y) * 0.1;
    });
  }

  drawEntity(entity: Hero | Monster, isHero: boolean): void {
    const { x, y, color, stats, name } = entity;
    const isDead = stats.hp <= 0;
    const size = isHero ? 18 : 16;

    this.ctx.save();

    if (isDead) {
      this.ctx.globalAlpha = 0.3;
    }

    // Body
    this.ctx.fillStyle = color;
    if (isHero) {
      // Heroes: rounded rectangle shape
      this.roundRect(x - size, y - size, size * 2, size * 2, 6);
      this.ctx.fill();

      // Border glow
      this.ctx.strokeStyle = this.lightenColor(color, 40);
      this.ctx.lineWidth = 2;
      this.roundRect(x - size, y - size, size * 2, size * 2, 6);
      this.ctx.stroke();
    } else {
      // Monsters: diamond/circle shape
      this.ctx.beginPath();
      this.ctx.arc(x, y, size, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.strokeStyle = this.lightenColor(color, 30);
      this.ctx.lineWidth = 2;
      this.ctx.stroke();
    }

    // Eyes
    if (!isDead) {
      this.ctx.fillStyle = '#fff';
      const eyeOffset = isHero ? -5 : -4;
      this.ctx.beginPath();
      this.ctx.arc(x + eyeOffset, y - 4, 3, 0, Math.PI * 2);
      this.ctx.arc(x - eyeOffset - (isHero ? -10 : 0), y - 4, 3, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.fillStyle = '#111';
      this.ctx.beginPath();
      this.ctx.arc(x + eyeOffset + 1, y - 4, 1.5, 0, Math.PI * 2);
      this.ctx.arc(x - eyeOffset + 1 - (isHero ? -10 : 0), y - 4, 1.5, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Name
    this.ctx.fillStyle = isDead ? '#555' : '#fff';
    this.ctx.font = 'bold 10px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(name, x, y - size - 14);

    // Level
    this.ctx.fillStyle = '#888';
    this.ctx.font = '9px monospace';
    this.ctx.fillText(`Lv.${stats.level}`, x, y - size - 4);

    // HP bar
    if (!isDead) {
      this.drawHpBar(x, y + size + 4, stats.hp, stats.maxHp, 36, 4);
    } else {
      this.ctx.fillStyle = '#e74c3c';
      this.ctx.font = '9px monospace';
      this.ctx.fillText('STUNNED', x, y + size + 12);
    }

    // Spirit bar (heroes only)
    if (isHero && !isDead && stats.maxSpirit > 0) {
      this.drawSpiritBar(x, y + size + 10, stats.spirit, stats.maxSpirit, 36, 3);
    }

    this.ctx.restore();
  }

  private drawHpBar(x: number, y: number, hp: number, maxHp: number, width: number, height: number): void {
    const ratio = Math.max(0, hp / maxHp);
    const barX = x - width / 2;

    // Background
    this.ctx.fillStyle = '#333';
    this.ctx.fillRect(barX, y, width, height);

    // Fill
    const color = ratio > 0.6 ? '#2ecc71' : ratio > 0.3 ? '#f39c12' : '#e74c3c';
    this.ctx.fillStyle = color;
    this.ctx.fillRect(barX, y, width * ratio, height);

    // Border
    this.ctx.strokeStyle = '#555';
    this.ctx.lineWidth = 0.5;
    this.ctx.strokeRect(barX, y, width, height);
  }

  private drawSpiritBar(x: number, y: number, spirit: number, maxSpirit: number, width: number, height: number): void {
    const ratio = Math.max(0, spirit / maxSpirit);
    const barX = x - width / 2;

    this.ctx.fillStyle = '#222';
    this.ctx.fillRect(barX, y, width, height);
    this.ctx.fillStyle = '#3498db';
    this.ctx.fillRect(barX, y, width * ratio, height);
  }

  drawSynergyBanner(synergies: Synergy[]): void {
    if (synergies.length === 0) return;

    const bannerY = this.height - TILE_SIZE * 2 - 30;
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    this.ctx.fillRect(TILE_SIZE + 10, bannerY, this.width - TILE_SIZE * 2 - 20, 24);

    this.ctx.font = 'bold 10px monospace';
    this.ctx.textAlign = 'left';

    let xPos = TILE_SIZE + 16;
    synergies.forEach(syn => {
      this.ctx.fillStyle = syn.color;
      this.ctx.fillText(`★ ${syn.name}`, xPos, bannerY + 16);
      xPos += this.ctx.measureText(`★ ${syn.name}`).width + 16;
    });
  }

  drawFloorInfo(floor: number, room: string, isBoss: boolean): void {
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    this.ctx.fillRect(TILE_SIZE + 4, TILE_SIZE + 4, 180, 24);

    this.ctx.font = 'bold 11px monospace';
    this.ctx.textAlign = 'left';
    this.ctx.fillStyle = isBoss ? '#e74c3c' : '#f0c040';
    const text = isBoss ? `Floor ${floor} - Room ${room} [BOSS]` : `Floor ${floor} - Room ${room}`;
    this.ctx.fillText(text, TILE_SIZE + 10, TILE_SIZE + 20);
  }

  addDamageNumber(x: number, y: number, amount: number, type: 'damage' | 'heal' | 'crit'): void {
    this.damageNumbers.push({
      x: x + (Math.random() - 0.5) * 20,
      y: y - 20,
      amount,
      type,
      life: 40,
      maxLife: 40,
    });
  }

  addParticle(x: number, y: number, color: string): void {
    for (let i = 0; i < 5; i++) {
      this.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        life: 20 + Math.random() * 20,
        maxLife: 40,
        color,
        size: 2 + Math.random() * 3,
      });
    }
  }

  updateAndDrawParticles(): void {
    this.particles = this.particles.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      p.vy += 0.1;

      const alpha = p.life / p.maxLife;
      this.ctx.globalAlpha = alpha;
      this.ctx.fillStyle = p.color;
      this.ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      this.ctx.globalAlpha = 1;

      return p.life > 0;
    });

    this.damageNumbers = this.damageNumbers.filter(d => {
      d.y -= 0.8;
      d.life--;

      const alpha = d.life / d.maxLife;
      this.ctx.globalAlpha = alpha;
      this.ctx.font = d.type === 'crit' ? 'bold 14px monospace' : 'bold 11px monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillStyle = d.type === 'heal' ? '#2ecc71' : d.type === 'crit' ? '#ff4444' : '#fff';
      this.ctx.fillText(`${d.type === 'heal' ? '+' : '-'}${d.amount}`, d.x, d.y);
      this.ctx.globalAlpha = 1;

      return d.life > 0;
    });
  }

  private roundRect(x: number, y: number, w: number, h: number, r: number): void {
    this.ctx.beginPath();
    this.ctx.moveTo(x + r, y);
    this.ctx.lineTo(x + w - r, y);
    this.ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    this.ctx.lineTo(x + w, y + h - r);
    this.ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    this.ctx.lineTo(x + r, y + h);
    this.ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    this.ctx.lineTo(x, y + r);
    this.ctx.quadraticCurveTo(x, y, x + r, y);
    this.ctx.closePath();
  }

  private lightenColor(hex: string, amount: number): string {
    const r = Math.min(255, parseInt(hex.slice(1, 3), 16) + amount);
    const g = Math.min(255, parseInt(hex.slice(3, 5), 16) + amount);
    const b = Math.min(255, parseInt(hex.slice(5, 7), 16) + amount);
    return `rgb(${r},${g},${b})`;
  }
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface DamageNumber {
  x: number;
  y: number;
  amount: number;
  type: 'damage' | 'heal' | 'crit';
  life: number;
  maxLife: number;
}
