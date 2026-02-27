import { z } from "zod";
import { ChainEnum, TrendEnum, CongestionStateEnum, FreshnessMeta, ConfidenceScore } from "./common.js";

export const ForecastPoint = z.object({
  block_number: z.number().int().positive(),
  timestamp_est: z.number().int().positive(),
  base_fee_gwei: z.number().nonnegative(),
  priority_fee_gwei: z.number().nonnegative(),
  congestion_level: CongestionStateEnum,
});
export type ForecastPoint = z.infer<typeof ForecastPoint>;

export const ForecastInput = z.object({
  chain: ChainEnum,
  blocks: z.coerce.number().int().positive().min(1).max(100).optional().default(10),
  granularity: z.enum(["block", "minute"]).optional().default("block"),
});
export type ForecastInput = z.infer<typeof ForecastInput>;

export const ForecastOutput = z.object({
  chain: ChainEnum,
  current_block: z.number().int().positive(),
  forecasts: z.array(ForecastPoint).min(1),
  trend: TrendEnum,
  confidence: ConfidenceScore,
  freshness: FreshnessMeta,
});
export type ForecastOutput = z.infer<typeof ForecastOutput>;
