import { Monster, createMonster, MONSTER_TYPES, MonsterDef } from '../entities/Entity';

export interface Room {
  monsters: Monster[];
  cleared: boolean;
  isBoss: boolean;
}

export interface Floor {
  rooms: Room[];
  currentRoom: number;
  level: number;
  cleared: boolean;
}

export class DungeonSystem {
  currentFloor: Floor;
  floorNumber = 1;
  totalKills = 0;
  totalGold = 0;

  constructor() {
    this.currentFloor = this.generateFloor(1);
  }

  generateFloor(floorNum: number): Floor {
    const numRooms = 3 + Math.floor(floorNum / 3); // more rooms on higher floors
    const rooms: Room[] = [];

    for (let i = 0; i < numRooms; i++) {
      const isBoss = i === numRooms - 1;
      const monsters = this.generateRoom(floorNum, isBoss);
      rooms.push({ monsters, cleared: false, isBoss });
    }

    return { rooms, currentRoom: 0, level: floorNum, cleared: false };
  }

  private generateRoom(level: number, isBoss: boolean): Monster[] {
    const count = isBoss ? 1 : 2 + Math.floor(Math.random() * 3); // 2-4 normal, 1 boss
    const monsters: Monster[] = [];

    for (let i = 0; i < count; i++) {
      const def = this.pickMonsterType(level, isBoss);
      const monsterLevel = isBoss ? level + 2 : level;
      const monster = createMonster(def, monsterLevel);

      if (isBoss) {
        // Boss: scale up significantly
        monster.name = `${def.name} Boss`;
        monster.stats.maxHp = Math.floor(monster.stats.maxHp * 3);
        monster.stats.hp = monster.stats.maxHp;
        monster.stats.attack = Math.floor(monster.stats.attack * 1.5);
        monster.stats.defense = Math.floor(monster.stats.defense * 1.5);
        monster.xpReward = Math.floor(monster.xpReward * 3);
        monster.goldReward = Math.floor(monster.goldReward * 5);
      }

      monsters.push(monster);
    }

    return monsters;
  }

  private pickMonsterType(level: number, isBoss: boolean): MonsterDef {
    // Higher floors unlock tougher monsters
    const available = MONSTER_TYPES.filter((_, i) => {
      const unlockFloor = Math.floor(i / 2) * 3 + 1;
      return level >= unlockFloor;
    });

    if (isBoss) {
      // Pick from the stronger monsters
      const strong = available.filter(m => m.baseHp >= 40);
      if (strong.length > 0) {
        return strong[Math.floor(Math.random() * strong.length)];
      }
    }

    return available[Math.floor(Math.random() * available.length)];
  }

  getCurrentRoom(): Room {
    return this.currentFloor.rooms[this.currentFloor.currentRoom];
  }

  isRoomCleared(): boolean {
    const room = this.getCurrentRoom();
    return room.monsters.every(m => m.stats.hp <= 0);
  }

  advanceRoom(): boolean {
    const room = this.getCurrentRoom();
    room.cleared = true;

    if (this.currentFloor.currentRoom < this.currentFloor.rooms.length - 1) {
      this.currentFloor.currentRoom++;
      return true; // moved to next room
    }

    // Floor cleared
    this.currentFloor.cleared = true;
    return false; // need new floor
  }

  nextFloor(): void {
    this.floorNumber++;
    this.currentFloor = this.generateFloor(this.floorNumber);
  }

  getRoomProgress(): string {
    return `${this.currentFloor.currentRoom + 1}/${this.currentFloor.rooms.length}`;
  }
}
