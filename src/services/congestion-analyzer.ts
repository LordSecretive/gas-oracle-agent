import { CONGESTION_THRESHOLDS, BASE_FEE_RANGES } from "../config.js";
import type { Chain, Urgency } from "../config.js";
import type { CongestionStateEnum, TrendEnum } from "../schemas/common.js";

export interface CongestionData {
  congestionState: CongestionStateEnum;
  mempoolDepth: number;
  utilizationPct: number;
  baseFeeGwei: number;
  baseFeeTrend: TrendEnum;
  estimatedWaitBlocks: Record<Urgency, number>;
}

export function simulateMempoolDepth(chain: Chain, seed?: number): number {
  const baseDepths: Record<Chain, number> = {
    ethereum: 5000,
    base: 2000,
    arbitrum: 1500,
    polygon: 3000,
    optimism: 1000,
  };
  const base = baseDepths[chain];
  const variation = seed !== undefined
    ? Math.abs(Math.sin(seed * 7919 + 104729) % 1)
    : Math.random();
  return Math.round(base * (0.5 + variation));
}

export function simulateUtilization(chain: Chain, seed?: number): number {
  const variation = seed !== undefined
    ? Math.abs(Math.sin(seed * 6271 + 87811) % 1)
    : Math.random();
  return Math.round(Math.min(100, Math.max(0, variation * 100)) * 100) / 100;
}

export function categorizeCongestion(utilizationPct: number): CongestionStateEnum {
  if (utilizationPct < CONGESTION_THRESHOLDS.low) return "low";
  if (utilizationPct < CONGESTION_THRESHOLDS.moderate) return "moderate";
  if (utilizationPct < CONGESTION_THRESHOLDS.high) return "high";
  return "critical";
}

export function getBaseFeeTrend(recentFees: number[]): TrendEnum {
  if (recentFees.length < 2) return "stable";

  const mid = Math.floor(recentFees.length / 2);
  const firstHalf = recentFees.slice(0, mid);
  const secondHalf = recentFees.slice(mid);

  const avgFirst = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
  const avgSecond = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;

  const changePct = ((avgSecond - avgFirst) / avgFirst) * 100;

  if (changePct > 5) return "rising";
  if (changePct < -5) return "falling";
  return "stable";
}

export function estimateWaitBlocks(
  congestionState: CongestionStateEnum,
): Record<Urgency, number> {
  const baseWaits: Record<CongestionStateEnum, Record<Urgency, number>> = {
    low: { low: 5, medium: 2, high: 1, urgent: 1 },
    moderate: { low: 12, medium: 6, high: 3, urgent: 1 },
    high: { low: 25, medium: 12, high: 5, urgent: 2 },
    critical: { low: 50, medium: 25, high: 10, urgent: 3 },
  };

  return baseWaits[congestionState];
}

export function analyzeCongestion(chain: Chain, seed?: number): CongestionData {
  const range = BASE_FEE_RANGES[chain];
  const utilizationPct = simulateUtilization(chain, seed);
  const congestionState = categorizeCongestion(utilizationPct);
  const mempoolDepth = simulateMempoolDepth(chain, seed);

  const congestionFactor = utilizationPct / 100;
  const baseFeeGwei = Math.round(
    (range.typical + (range.max - range.typical) * congestionFactor) * 1000
  ) / 1000;

  const recentFees = Array.from({ length: 5 }, (_, i) => {
    const s = seed !== undefined ? seed + i : undefined;
    const v = s !== undefined
      ? Math.abs(Math.sin(s * 3571 + 22741) % 1)
      : Math.random();
    return range.typical + (v - 0.5) * range.typical * 0.3;
  });
  const baseFeeTrend = getBaseFeeTrend(recentFees);
  const estimatedWaitBlocksMap = estimateWaitBlocks(congestionState);

  return {
    congestionState,
    mempoolDepth,
    utilizationPct,
    baseFeeGwei,
    baseFeeTrend,
    estimatedWaitBlocks: estimatedWaitBlocksMap,
  };
}
