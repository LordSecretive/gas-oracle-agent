import { z } from "zod";
import { ChainEnum, UrgencyEnum, CongestionStateEnum, TrendEnum, FreshnessMeta, ConfidenceScore } from "./common.js";

export const WaitBlocksMap = z.record(UrgencyEnum, z.number().int().nonnegative());
export type WaitBlocksMap = z.infer<typeof WaitBlocksMap>;

export const CongestionInput = z.object({
  chain: ChainEnum,
});
export type CongestionInput = z.infer<typeof CongestionInput>;

export const CongestionOutput = z.object({
  chain: ChainEnum,
  congestion_state: CongestionStateEnum,
  mempool_depth: z.number().int().nonnegative(),
  utilization_pct: z.number().min(0).max(100),
  base_fee_gwei: z.number().nonnegative(),
  base_fee_trend: TrendEnum,
  estimated_wait_blocks: WaitBlocksMap,
  confidence: ConfidenceScore,
  freshness: FreshnessMeta,
});
export type CongestionOutput = z.infer<typeof CongestionOutput>;
