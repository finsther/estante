import {prefersReducedMotion} from '../../components/prefers-reduced-motion';
import {
  advanceBubble,
  advanceTank,
  createBubbleMotion,
  createTankMotion,
  finishBubble,
  finishTank,
  isBubbleStill,
  isTankStill,
  pour,
  touch,
  type BubbleMotion,
  type LiquidLevels,
  type TankMotion,
} from './liquid-motion';
import type {PeriodKind} from './play-periods';

interface LiquidDay extends LiquidLevels {
  readonly isFuture: boolean;
}

export interface LiquidChart {
  readonly kind: PeriodKind;
  // Tells one period from another, whose days fill one after the other.
  readonly periodStart: number;
  readonly days: readonly LiquidDay[];
  readonly pointedDayIndex: number | undefined;
  readonly selectedDayIndex: number | undefined;
  readonly bubbleDayIndex: number;
}

interface TankShape {
  readonly width: number;
  readonly pointedWidth: number;
  readonly gap: number;
  readonly pointedGap: number;
  // How far a pointed tank pushes its neighbors.
  readonly push: number;
  readonly cornerRadius: number;
  readonly restingWave: number;
  readonly highestWave: number;
  readonly pouringStagger: number;
}

const tankShapes: Record<PeriodKind, TankShape> = {
  week: {
    width: 76,
    pointedWidth: 100,
    gap: 12,
    pointedGap: 8,
    push: 0,
    cornerRadius: 20,
    restingWave: 2,
    highestWave: 10,
    pouringStagger: 0.04,
  },
  month: {
    width: Infinity,
    pointedWidth: Infinity,
    gap: 4,
    pointedGap: 4,
    push: 4,
    cornerRadius: 8,
    restingWave: 1,
    highestWave: 4,
    pouringStagger: 0.012,
  },
};

// After a stutter the movement goes on from where it was instead of jumping ahead.
const LONGEST_FRAME_IN_SECONDS = 0.05;
const surfaceStepInPixels = 3;
const bubbleGap = 16;
const glassOpacity = 0.07;
const futureOpacity = 0.4;
const unselectedOpacity = 0.3;

interface LiquidColors {
  readonly glass: string;
  readonly dayTotal: string;
  readonly shownTime: string;
}

interface Tank {
  readonly left: number;
  readonly right: number;
}

function between(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

/*
 * Draws every tank and its liquid as single shapes on one canvas. Built from separate elements, the wave and the
 * liquid under it rounded their sides to different pixels, which showed as a notch sliding along the tank.
 */
export class LiquidCanvas {
  private readonly rootObserver = new MutationObserver(() => {
    this.wake();
  });
  private readonly sizeObserver = new ResizeObserver(entries => {
    this.resize(entries);
  });
  private readonly style: CSSStyleDeclaration;
  private chart: LiquidChart | undefined;
  private tanks: TankMotion[] = [];
  private bubbleMotion: BubbleMotion | undefined;
  private bubbleWidth = 0;
  private width = 0;
  private height = 0;
  private pixelRatio = 1;
  private frame: number | undefined;
  private lastFrameAt: number | undefined;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly context: CanvasRenderingContext2D,
    private readonly bubble: HTMLElement,
  ) {
    this.style = getComputedStyle(canvas);
    this.sizeObserver.observe(canvas, {box: 'device-pixel-content-box'});
    // A new color scheme is written on the root element.
    this.rootObserver.observe(document.documentElement, {attributeFilter: ['style']});
  }

  show(chart: LiquidChart): void {
    const previous = this.chart;
    this.chart = chart;
    if (previous?.kind !== chart.kind) {
      this.tanks = [];
    }
    this.tanks = [...chart.days.keys()].map(index => this.tanks[index] ?? createTankMotion());
    const isNewPeriod = previous?.periodStart !== chart.periodStart || previous.kind !== chart.kind;
    const {pouringStagger} = tankShapes[chart.kind];
    for (const [index, tank] of this.tanks.entries()) {
      const day = chart.days[index];
      if (day !== undefined) {
        pour(tank, day, isNewPeriod ? index * pouringStagger : 0);
      }
      const isPointed = index === chart.pointedDayIndex;
      if (isPointed && index !== previous?.pointedDayIndex) {
        touch(tank);
      }
      tank.pointing.target = isPointed ? 1 : 0;
      tank.opacity.target =
        chart.selectedDayIndex === undefined || index === chart.selectedDayIndex
          ? 1
          : unselectedOpacity;
    }
    this.bubbleWidth = this.bubble.offsetWidth;
    this.wake();
  }

  destroy(): void {
    this.rootObserver.disconnect();
    this.sizeObserver.disconnect();
    if (this.frame !== undefined) {
      cancelAnimationFrame(this.frame);
    }
  }

  private resize(entries: readonly ResizeObserverEntry[]): void {
    const entry = entries.at(-1);
    const pixels = entry?.devicePixelContentBoxSize[0];
    if (entry === undefined || pixels === undefined || entry.contentRect.width === 0) {
      return;
    }
    this.width = entry.contentRect.width;
    this.height = entry.contentRect.height;
    this.pixelRatio = pixels.inlineSize / this.width;
    this.canvas.width = pixels.inlineSize;
    this.canvas.height = pixels.blockSize;
    // Changing its size clears the canvas, and this still runs before the frame is shown.
    this.bubbleMotion = undefined;
    this.draw();
    this.wake();
  }

  private wake(): void {
    this.frame ??= requestAnimationFrame(now => {
      this.lastFrameAt = undefined;
      this.showFrame(now);
    });
  }

  private showFrame(now: number): void {
    const seconds = Math.min(
      LONGEST_FRAME_IN_SECONDS,
      Math.max(0, now - (this.lastFrameAt ?? now)) / 1000,
    );
    this.lastFrameAt = now;
    this.advance(seconds);
    this.draw();
    this.frame = this.isStill()
      ? undefined
      : requestAnimationFrame(next => {
          this.showFrame(next);
        });
  }

  private advance(seconds: number): void {
    const hasNoMotion = prefersReducedMotion();
    for (const tank of this.tanks) {
      if (hasNoMotion) {
        finishTank(tank);
      } else {
        advanceTank(tank, seconds);
      }
    }
    this.advanceBubble(seconds, hasNoMotion);
  }

  private advanceBubble(seconds: number, hasNoMotion: boolean): void {
    const bubbleDayIndex = this.chart?.bubbleDayIndex ?? 0;
    const shownLevel = this.tanks[bubbleDayIndex]?.shown.value;
    if (shownLevel === undefined || this.width === 0) {
      return;
    }
    const {left, right} = this.tankAt(bubbleDayIndex);
    const halfBubble = this.bubbleWidth / 2;
    const center = Math.min(this.width - halfBubble, Math.max(halfBubble, (left + right) / 2));
    const level = Math.max(0, shownLevel);
    this.bubbleMotion ??= createBubbleMotion(center / this.width, level);
    this.bubbleMotion.center.target = center / this.width;
    this.bubbleMotion.level.target = level;
    if (hasNoMotion) {
      finishBubble(this.bubbleMotion);
    } else {
      advanceBubble(this.bubbleMotion, seconds);
    }
  }

  private isStill(): boolean {
    return (
      this.tanks.every(isTankStill) &&
      (this.bubbleMotion === undefined || isBubbleStill(this.bubbleMotion))
    );
  }

  private colors(): LiquidColors {
    const role = (name: string): string => this.style.getPropertyValue(`--md-sys-color-${name}`);
    return {
      glass: role('on-surface'),
      dayTotal: `color-mix(in srgb, ${role('primary-container')} 55%, ${role('surface-container-high')})`,
      shownTime: role('primary'),
    };
  }

  // The side between two slots, moved by the neighbor being pointed at.
  private slotSide(index: number, push: number): number {
    const before = this.tanks[index - 1]?.pointing.value ?? 0;
    const after = this.tanks[index]?.pointing.value ?? 0;
    return (index * this.width) / this.tanks.length + push * (before - after);
  }

  private tankAt(index: number): Tank {
    const shape = tankShapes[this.chart?.kind ?? 'week'];
    const pointing = this.tanks[index]?.pointing.value ?? 0;
    const start = this.slotSide(index, shape.push);
    const end = this.slotSide(index + 1, shape.push);
    const width = between(
      Math.min(shape.width, end - start - shape.gap),
      Math.min(shape.pointedWidth, end - start - shape.pointedGap),
      pointing,
    );
    const left = (start + end - width) / 2;
    return {left: this.onPixel(left), right: this.onPixel(left + width)};
  }

  private onPixel(position: number): number {
    return Math.round(position * this.pixelRatio) / this.pixelRatio;
  }

  private draw(): void {
    if (this.chart === undefined || this.width === 0) {
      return;
    }
    const {context} = this;
    const colors = this.colors();
    context.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
    context.clearRect(0, 0, this.width, this.height);
    for (const [index, tank] of this.tanks.entries()) {
      this.drawTank(tank, this.tankAt(index), colors, this.chart.days[index]?.isFuture ?? false);
    }
    this.placeBubble();
  }

  private drawTank(
    motion: TankMotion,
    tank: Tank,
    {glass, dayTotal, shownTime}: LiquidColors,
    isFuture: boolean,
  ): void {
    const {context} = this;
    const shape = tankShapes[this.chart?.kind ?? 'week'];
    const wave = between(shape.restingWave, shape.highestWave, motion.swell);
    context.save();
    context.beginPath();
    context.roundRect(tank.left, 0, tank.right - tank.left, this.height, shape.cornerRadius);
    context.clip();
    context.globalAlpha = glassOpacity * (isFuture ? futureOpacity : 1);
    context.fillStyle = glass;
    context.fillRect(tank.left, 0, tank.right - tank.left, this.height);
    context.globalAlpha = Math.min(1, Math.max(0, motion.opacity.value));
    this.fillLiquid(tank, motion.total.value, wave, Math.PI - motion.phase * 0.7, dayTotal);
    this.fillLiquid(tank, motion.shown.value, wave, motion.phase, shownTime);
    context.restore();
  }

  private fillLiquid(
    {left, right}: Tank,
    level: number,
    wave: number,
    phase: number,
    color: string,
  ): void {
    const {context} = this;
    const surface = (1 - level) * this.height;
    if (surface - wave > this.height) {
      return;
    }
    const heightAt = (x: number): number => {
      const angle = ((x - left) / (right - left)) * 2 * Math.PI;
      return surface + wave * (0.8 * Math.sin(angle + phase) + 0.2 * Math.sin(2 * angle - phase));
    };
    context.beginPath();
    context.moveTo(left, this.height);
    for (let x = left; x < right; x += surfaceStepInPixels) {
      context.lineTo(x, heightAt(x));
    }
    context.lineTo(right, heightAt(right));
    context.lineTo(right, this.height);
    context.closePath();
    context.fillStyle = color;
    context.fill();
  }

  private placeBubble(): void {
    if (this.bubbleMotion === undefined) {
      return;
    }
    const {center, level} = this.bubbleMotion;
    const x = center.value * this.width;
    const y = (1 - level.value) * this.height - bubbleGap;
    this.bubble.style.transform = `translate(${String(x)}px, ${String(y)}px) translate(-50%, -100%)`;
  }
}
