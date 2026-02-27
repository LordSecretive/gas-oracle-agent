import { DEFAULT_TARGET_BLOCKS } from "../config.js";
import type { Urgency } from "../config.js";
import type { InclusionPoint } from "../schemas/quote.js";

export function getTargetBlocksForUrgency(urgency: Urgency): number {
  return DEFAULT_TARGET_BLOCKS[urgency];
}

export function calculateInclusionProbability(
  maxFee: number,
  baseFee: number,
  priorityFee: number,
  targetBlocks: number,
): InclusionPoint[] {
  const feeRatio = maxFee / (baseFee + priorityFee);
  const points: InclusionPoint[] = [];

  for (let blocks = 1; blocks <= Math.max(targetBlocks, 20); blocks++) {
    const blockFactor = 1 - Math.exp(-blocks * 0.3);
    const feeFactor = Math.min(1, feeRatio * 0.8);
    const probability = Math.round(Math.min(1, blockFactor * feeFactor) * 10000) / 10000;
    points.push({ blocks, probability });
  }

  return points;
}

export function findBlocksForProbability(
  curve: InclusionPoint[],
  targetProbability: number,
): number | null {
  for (const point of curve) {
    if (point.probability >= targetProbability) {
      return point.blocks;
    }
  }
  return null;
}

export function meetsFailureTolerance(
  curve: InclusionPoint[],
  targetBlocks: number,
  failureTolerance: number,
): boolean {
  const point = curve.find((p) => p.blocks === targetBlocks);
  if (!point) return false;
  return point.probability >= (1 - failureTolerance);
}
