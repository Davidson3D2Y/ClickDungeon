export type TickCallback = (tick: number) => void;

export class GameLoop {
  private tickRate: number;
  private tickInterval: number;
  private currentTick = 0;
  private lastTime = 0;
  private accumulator = 0;
  private running = false;
  private animationFrameId = 0;
  private onTick: TickCallback;
  private onRender: (dt: number) => void;

  constructor(
    ticksPerSecond: number,
    onTick: TickCallback,
    onRender: (dt: number) => void,
  ) {
    this.tickRate = ticksPerSecond;
    this.tickInterval = 1000 / ticksPerSecond;
    this.onTick = onTick;
    this.onRender = onRender;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  stop(): void {
    this.running = false;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }

  get tick(): number {
    return this.currentTick;
  }

  get tps(): number {
    return this.tickRate;
  }

  private loop = (now: number): void => {
    if (!this.running) return;

    const delta = now - this.lastTime;
    this.lastTime = now;
    this.accumulator += delta;

    // Process game ticks at fixed rate
    while (this.accumulator >= this.tickInterval) {
      this.currentTick++;
      this.onTick(this.currentTick);
      this.accumulator -= this.tickInterval;
    }

    // Render at screen refresh rate with interpolation factor
    const dt = this.accumulator / this.tickInterval;
    this.onRender(dt);

    this.animationFrameId = requestAnimationFrame(this.loop);
  };
}
