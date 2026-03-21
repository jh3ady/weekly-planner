import type { Block } from "./types";

export interface LayoutInfo {
  column: number;    // 0-indexed column within the overlap group
  totalColumns: number; // total columns in the overlap group
}

/**
 * Compute side-by-side column layout for overlapping blocks on the same day.
 * Returns a Map from block.id to its layout info.
 */
export function computeOverlapLayout(blocks: Block[]): Map<string, LayoutInfo> {
  const result = new Map<string, LayoutInfo>();
  if (blocks.length === 0) return result;

  // Sort by start hour, then by end hour descending (longer blocks first)
  const sorted = [...blocks].sort((a, b) => {
    if (a.startHour !== b.startHour) return a.startHour - b.startHour;
    return b.endHour - a.endHour;
  });

  // Find connected groups of overlapping blocks
  const groups: Block[][] = [];
  let currentGroup: Block[] = [sorted[0]];
  let groupEnd = sorted[0].endHour;

  for (let i = 1; i < sorted.length; i++) {
    const block = sorted[i];
    if (block.startHour < groupEnd) {
      // Overlaps with current group
      currentGroup.push(block);
      groupEnd = Math.max(groupEnd, block.endHour);
    } else {
      // New group
      groups.push(currentGroup);
      currentGroup = [block];
      groupEnd = block.endHour;
    }
  }
  groups.push(currentGroup);

  // Assign columns within each group
  for (const group of groups) {
    // Greedy column assignment
    const columns: Block[][] = [];

    for (const block of group) {
      let placed = false;
      for (let col = 0; col < columns.length; col++) {
        const lastInCol = columns[col][columns[col].length - 1];
        if (lastInCol.endHour <= block.startHour) {
          columns[col].push(block);
          placed = true;
          break;
        }
      }
      if (!placed) {
        columns.push([block]);
      }
    }

    const totalColumns = columns.length;
    for (let col = 0; col < columns.length; col++) {
      for (const block of columns[col]) {
        result.set(block.id, { column: col, totalColumns });
      }
    }
  }

  return result;
}
