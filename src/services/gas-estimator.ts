import {
  BASE_FEE_RANGES,
  BASE_PRIORITY_FEES,
  PRIORITY_FEE_MULTIPLIERS,
  MAX_FEE_MULTIPLIERS,
  GAS_LIMITS,
  ETH_PRICE_USD,
} from "../config.js";
import type { Chain, Urgency, TxType } from "../config.js";

export interface GasEstimate {
  baseFee: number;
  priorityFee: number;
  recommendedMaxFee: number;
  estimatedCostUsd: number;
  gasUnits: number;
}

export function simulateBaseFee(chain: Chain, seed?: number): number {
  const range = BASE_FEE_RANGES[chain];
  const variation = seed !== undefined
    ? Math.abs(Math.sin(seed * 9301 + 49297) % 1)
    : Math.random();
  const baseFee = range.typical + (variation - 0.5) * (range.max - range.min) * 0.3;
  return Math.round(Math.max(range.min, Math.min(range.max, baseFee)) * 1000) / 1000;
}

export function calculatePriorityFee(chain: Chain, urgency: Urgency): number {
  const basePriority = BASE_PRIORITY_FEES[chain];
  const multiplier = PRIORITY_FEE_MULTIPLIERS[urgency];
  return Math.round(basePriority * multiplier * 1000) / 1000;
}

export function calculateMaxFee(baseFee: number, priorityFee: number, urgency: Urgency): number {
  const multiplier = MAX_FEE_MULTIPLIERS[urgency];
  return Math.round((baseFee * multiplier + priorityFee) * 1000) / 1000;
}

export function getGasUnits(txType: TxType): number {
  return GAS_LIMITS[txType];
}

export function calculateCostUsd(
  maxFeeGwei: number,
  gasUnits: number,
  ethPriceUsd: number = ETH_PRICE_USD,
): number {
  const costEth = (maxFeeGwei * gasUnits) / 1e9;
  return Math.round(costEth * ethPriceUsd * 100) / 100;
}

export function estimateGas(chain: Chain, urgency: Urgency, txType: TxType, seed?: number): GasEstimate {
  const baseFee = simulateBaseFee(chain, seed);
  const priorityFee = calculatePriorityFee(chain, urgency);
  const recommendedMaxFee = calculateMaxFee(baseFee, priorityFee, urgency);
  const gasUnits = getGasUnits(txType);
  const estimatedCostUsd = calculateCostUsd(recommendedMaxFee, gasUnits);

  return {
    baseFee,
    priorityFee,
    recommendedMaxFee,
    estimatedCostUsd,
    gasUnits,
  };
}
