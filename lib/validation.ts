import type { Block, Day } from "./types";
import { MIN_HOUR, MAX_HOUR, SNAP_INCREMENT, MIN_BLOCK_DURATION } from "./types";

export interface BlockRange {
  day: Day;
  startHour: number;
  endHour: number;
}

export function snapToQuarter(value: number): number {
  const clamped = Math.max(MIN_HOUR, Math.min(MAX_HOUR, value));
  return Math.round(clamped / SNAP_INCREMENT) * SNAP_INCREMENT;
}

export function validateBlock(range: BlockRange): boolean {
  if (range.startHour < MIN_HOUR || range.endHour > MAX_HOUR) return false;
  if (range.endHour - range.startHour < MIN_BLOCK_DURATION) return false;
  return true;
}

export function hasOverlap(
  blocks: Block[],
  range: BlockRange,
  excludeId?: string,
): boolean {
  return blocks.some(
    (b) =>
      b.day === range.day &&
      b.id !== excludeId &&
      b.startHour < range.endHour &&
      b.endHour > range.startHour,
  );
}

export function clampBlock(
  blocks: Block[],
  range: BlockRange,
): BlockRange | null {
  const sameDay = blocks.filter((b) => b.day === range.day);
  let { startHour, endHour } = range;
  let clampedStart = false;
  let clampedEnd = false;

  for (const b of sameDay) {
    if (b.startHour < endHour && b.endHour > startHour) {
      if (b.startHour > startHour && b.startHour < endHour) {
        endHour = b.startHour;
        clampedEnd = true;
      }
      if (b.endHour > startHour && b.endHour < endHour) {
        startHour = b.endHour;
        clampedStart = true;
      }
    }
  }

  // If clamped on both sides, the block straddles two existing blocks — reject
  if (clampedStart && clampedEnd) return null;

  startHour = snapToQuarter(startHour);
  endHour = snapToQuarter(endHour);

  if (endHour - startHour < MIN_BLOCK_DURATION) return null;
  return { day: range.day, startHour, endHour };
}
