import { BASE_FEE_RANGES } from "../config.js";
import type { Chain } from "../config.js";
import type { CongestionStateEnum, TrendEnum } from "../schemas/common.js";
import type { ForecastPoint } from "../schemas/forecast.js";
import { categorizeCongestion } from "./congestion-analyzer.js";

export interface ForecastData {
  currentBlock: number;
  forecasts: ForecastPoint[];
  trend: TrendEnum;
}

export function simulateCurrentBlock(chain: Chain): number {
  const baseBlocks: Record<Chain, number> = {
    ethereum: 19_500_000,
    base: 12_000_000,
    arbitrum: 200_000_000,
    polygon: 55_000_000,
    optimism: 18_000_000,
  };
  return baseBlocks[chain] + Math.floor(Date.now() / 12000);
}

export function getBlockTimeSeconds(chain: Chain): number {
  const blockTimes: Record<Chain, number> = {
    ethereum: 12,
    base: 2,
    arbitrum: 0.25,
    polygon: 2,
    optimism: 2,
  };
  return blockTimes[chain];
}

export function extrapolateFees(
  currentBaseFee: number,
  trend: TrendEnum,
  blocksAhead: number,
  chain: Chain,
): number {
  const range = BASE_FEE_RANGES[chain];
  let trendFactor: number;

  switch (trend) {
    case "rising":
      trendFactor = 1 + blocksAhead * 0.005;
      break;
    case "falling":
      trendFactor = 1 - blocksAhead * 0.003;
      break;
    default:
      trendFactor = 1 + (Math.sin(blocksAhead * 0.5) * 0.02);
  }

  const projected = currentBaseFee * trendFactor;
  return Math.round(Math.max(range.min, Math.min(range.max, projected)) * 1000) / 1000;
}

export function determineTrend(forecasts: ForecastPoint[]): TrendEnum {
  if (forecasts.length < 2) return "stable";

  const first = forecasts[0].base_fee_gwei;
  const last = forecasts[forecasts.length - 1].base_fee_gwei;
  const changePct = ((last - first) / first) * 100;

  if (changePct > 3) return "rising";
  if (changePct < -3) return "falling";
  return "stable";
}

export function generateForecast(
  chain: Chain,
  blocks: number,
  currentBaseFee: number,
  currentPriorityFee: number,
  trend: TrendEnum,
): ForecastData {
  const currentBlock = simulateCurrentBlock(chain);
  const blockTime = getBlockTimeSeconds(chain);
  const now = Math.floor(Date.now() / 1000);

  const forecasts: ForecastPoint[] = [];

  for (let i = 1; i <= blocks; i++) {
    const blockNumber = currentBlock + i;
    const timestampEst = now + i * blockTime;
    const baseFeeGwei = extrapolateFees(currentBaseFee, trend, i, chain);
    const priorityFeeGwei = Math.round(currentPriorityFee * (1 + (Math.sin(i * 0.3) * 0.1)) * 1000) / 1000;
    const utilizationEst = Math.min(100, Math.max(0,
      50 + (baseFeeGwei / currentBaseFee - 1) * 100
    ));
    const congestionLevel: CongestionStateEnum = categorizeCongestion(utilizationEst);

    forecasts.push({
      block_number: blockNumber,
      timestamp_est: timestampEst,
      base_fee_gwei: baseFeeGwei,
      priority_fee_gwei: priorityFeeGwei,
      congestion_level: congestionLevel,
    });
  }

  const finalTrend = determineTrend(forecasts);

  return {
    currentBlock,
    forecasts,
    trend: finalTrend,
  };
}
