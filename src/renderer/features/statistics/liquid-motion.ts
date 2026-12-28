interface Spring {
  value: number;
  velocity: number;
  target: number;
}

interface SpringFeel {
  readonly stiffness: number;
  readonly damping: number;
}

// Heavy enough to overshoot a little, as a liquid being poured does.
const pouring: SpringFeel = {stiffness: 90, damping: 13};
const following: SpringFeel = {stiffness: 320, damping: 30};

const LONGEST_STEP_IN_SECONDS = 1 / 240;
const STILL = 0.001;

const energyPerSpeed = 0.5;
const energyOfTouch = 0.75;
const energyLossPerSecond = 1.5;
const swellGrowthPerSecond = 9;
const radiansPerSecond = 9;

export interface LiquidLevels {
  readonly total: number;
  readonly shown: number;
}

export interface TankMotion {
  // Both go from 0 for the bottom to 1 for the top.
  readonly total: Spring;
  readonly shown: Spring;
  readonly pointing: Spring;
  readonly opacity: Spring;
  // What moves the surface, and how much of it the surface already shows.
  energy: number;
  swell: number;
  phase: number;
  pouringDelay: number;
  delayedLevels: LiquidLevels | undefined;
}

export interface BubbleMotion {
  readonly center: Spring;
  readonly level: Spring;
}

// Below the bottom, where not even the crest of a wave shows.
export const EMPTY_LEVEL = -0.12;

function restingAt(value: number): Spring {
  return {value, velocity: 0, target: value};
}

export function createTankMotion(): TankMotion {
  return {
    total: restingAt(EMPTY_LEVEL),
    shown: restingAt(EMPTY_LEVEL),
    pointing: restingAt(0),
    opacity: restingAt(1),
    energy: 0,
    swell: 0,
    phase: 0,
    pouringDelay: 0,
    delayedLevels: undefined,
  };
}

export function createBubbleMotion(center: number, level: number): BubbleMotion {
  return {center: restingAt(center), level: restingAt(level)};
}

function setLevels(tank: TankMotion, {total, shown}: LiquidLevels): void {
  tank.total.target = total === 0 ? EMPTY_LEVEL : total;
  tank.shown.target = shown === 0 ? EMPTY_LEVEL : shown;
}

// The liquid keeps going to its previous level until the delay is over, so it never freezes halfway.
export function pour(tank: TankMotion, levels: LiquidLevels, delayInSeconds = 0): void {
  if (delayInSeconds > 0) {
    tank.pouringDelay = delayInSeconds;
    tank.delayedLevels = levels;
  } else if (tank.delayedLevels !== undefined) {
    tank.delayedLevels = levels;
  } else {
    setLevels(tank, levels);
  }
}

export function touch(tank: TankMotion): void {
  tank.energy = Math.max(tank.energy, energyOfTouch);
}

function advanceSpring(spring: Spring, {stiffness, damping}: SpringFeel, seconds: number): void {
  const force = stiffness * (spring.target - spring.value) - damping * spring.velocity;
  spring.velocity += force * seconds;
  spring.value += spring.velocity * seconds;
}

function isStill({value, velocity, target}: Spring): boolean {
  return Math.abs(target - value) < STILL && Math.abs(velocity) < STILL;
}

function advanceTankStep(tank: TankMotion, seconds: number): void {
  if (tank.delayedLevels !== undefined) {
    tank.pouringDelay -= seconds;
    if (tank.pouringDelay <= 0) {
      setLevels(tank, tank.delayedLevels);
      tank.delayedLevels = undefined;
    }
  }
  advanceSpring(tank.total, pouring, seconds);
  advanceSpring(tank.shown, pouring, seconds);
  advanceSpring(tank.pointing, following, seconds);
  advanceSpring(tank.opacity, following, seconds);

  const speed = Math.max(Math.abs(tank.total.velocity), Math.abs(tank.shown.velocity));
  tank.energy = Math.max(
    tank.energy * Math.exp(-energyLossPerSecond * seconds),
    Math.min(1, speed * energyPerSpeed),
  );
  tank.swell += (tank.energy - tank.swell) * (1 - Math.exp(-swellGrowthPerSecond * seconds));
  tank.phase += tank.swell * radiansPerSecond * seconds;
}

// Short steps give the same movement on a slow computer as on a fast one.
function inShortSteps(seconds: number, advance: (seconds: number) => void): void {
  const stepCount = Math.ceil(seconds / LONGEST_STEP_IN_SECONDS);
  for (let step = 0; step < stepCount; step += 1) {
    advance(seconds / stepCount);
  }
}

export function advanceTank(tank: TankMotion, seconds: number): void {
  inShortSteps(seconds, step => {
    advanceTankStep(tank, step);
  });
}

export function advanceBubble({center, level}: BubbleMotion, seconds: number): void {
  inShortSteps(seconds, step => {
    advanceSpring(center, following, step);
    advanceSpring(level, following, step);
  });
}

export function isTankStill(tank: TankMotion): boolean {
  return (
    tank.delayedLevels === undefined &&
    [tank.total, tank.shown, tank.pointing, tank.opacity].every(isStill) &&
    tank.swell < 0.01
  );
}

export function isBubbleStill({center, level}: BubbleMotion): boolean {
  return isStill(center) && isStill(level);
}

function finishSpring(spring: Spring): void {
  spring.value = spring.target;
  spring.velocity = 0;
}

// Takes everything to its place at once, for whoever asks for no motion.
export function finishTank(tank: TankMotion): void {
  if (tank.delayedLevels !== undefined) {
    setLevels(tank, tank.delayedLevels);
    tank.delayedLevels = undefined;
  }
  [tank.total, tank.shown, tank.pointing, tank.opacity].forEach(finishSpring);
  tank.energy = 0;
  tank.swell = 0;
}

export function finishBubble({center, level}: BubbleMotion): void {
  finishSpring(center);
  finishSpring(level);
}
