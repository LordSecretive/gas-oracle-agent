import { z } from "zod";
import { ChainEnum, UrgencyEnum, TxTypeEnum, FreshnessMeta, ConfidenceScore } from "./common.js";

export const InclusionPoint = z.object({
  blocks: z.number().int().positive(),
  probability: z.number().min(0).max(1),
});
export type InclusionPoint = z.infer<typeof InclusionPoint>;

export const QuoteInput = z.object({
  chain: ChainEnum,
  urgency: UrgencyEnum.optional().default("medium"),
  txType: TxTypeEnum.optional().default("transfer"),
  targetBlocks: z.coerce.number().int().positive().optional(),
  recentFailureTolerance: z.coerce.number().min(0).max(1).optional().default(0.05),
});
export type QuoteInput = z.infer<typeof QuoteInput>;

export const QuoteOutput = z.object({
  chain: ChainEnum,
  txType: TxTypeEnum,
  urgency: UrgencyEnum,
  recommended_max_fee: z.number().nonnegative(),
  priority_fee: z.number().nonnegative(),
  base_fee: z.number().nonnegative(),
  inclusion_probability_curve: z.array(InclusionPoint).min(1),
  estimated_cost_usd: z.number().nonnegative(),
  estimated_gas_units: z.number().int().positive(),
  confidence: ConfidenceScore,
  freshness: FreshnessMeta,
});
export type QuoteOutput = z.infer<typeof QuoteOutput>;
