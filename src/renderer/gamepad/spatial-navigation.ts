export type Direction = 'up' | 'down' | 'left' | 'right';

export type Bounds = Pick<DOMRectReadOnly, 'top' | 'right' | 'bottom' | 'left'>;

const OVERLAP_TOLERANCE_IN_PIXELS = 4;
const SIDEWAYS_GAP_WEIGHT = 2;
const CENTER_OFFSET_WEIGHT = 0.1;

interface Extent {
  start: number;
  end: number;
}

interface DirectedBounds {
  forward: Extent;
  sideways: Extent;
}

// Turned so that every direction moves toward larger numbers.
function boundsFacing(direction: Direction, bounds: Bounds): DirectedBounds {
  const horizontal = {start: bounds.left, end: bounds.right};
  const vertical = {start: bounds.top, end: bounds.bottom};
  switch (direction) {
    case 'right':
      return {forward: horizontal, sideways: vertical};
    case 'left':
      return {forward: {start: -bounds.right, end: -bounds.left}, sideways: vertical};
    case 'down':
      return {forward: vertical, sideways: horizontal};
    case 'up':
      return {forward: {start: -bounds.bottom, end: -bounds.top}, sideways: horizontal};
  }
}

function centerOf({start, end}: Extent): number {
  return (start + end) / 2;
}

function sidewaysGapBetween(origin: DirectedBounds, candidate: DirectedBounds): number {
  return Math.max(
    0,
    candidate.sideways.start - origin.sideways.end,
    origin.sideways.start - candidate.sideways.end,
  );
}

function distanceBetween(origin: DirectedBounds, candidate: DirectedBounds): number {
  const forwardGap = Math.max(0, candidate.forward.start - origin.forward.end);
  const centerOffset = Math.abs(centerOf(candidate.sideways) - centerOf(origin.sideways));
  return (
    forwardGap +
    sidewaysGapBetween(origin, candidate) * SIDEWAYS_GAP_WEIGHT +
    centerOffset * CENTER_OFFSET_WEIGHT
  );
}

export function closestInDirection<Candidate>(
  origin: Bounds,
  direction: Direction,
  candidates: readonly Candidate[],
  boundsOf: (candidate: Candidate) => Bounds,
): Candidate | undefined {
  const directedOrigin = boundsFacing(direction, origin);
  const candidatesAhead = candidates
    .map(candidate => {
      const directedBounds = boundsFacing(direction, boundsOf(candidate));
      return {
        candidate,
        directedBounds,
        distance: distanceBetween(directedOrigin, directedBounds),
      };
    })
    .filter(
      ({directedBounds}) =>
        directedBounds.forward.start >= directedOrigin.forward.end - OVERLAP_TOLERANCE_IN_PIXELS,
    )
    .toSorted((first, second) => first.distance - second.distance);
  // What lies straight ahead wins over something nearer but off to the side.
  const closest =
    candidatesAhead.find(
      ({directedBounds}) => sidewaysGapBetween(directedOrigin, directedBounds) === 0,
    ) ?? candidatesAhead.at(0);
  return closest?.candidate;
}
