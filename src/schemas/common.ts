import { z } from "zod";

export const ChainEnum = z.enum(["ethereum", "base", "arbitrum", "polygon", "optimism"]);
export type ChainEnum = z.infer<typeof ChainEnum>;

export const UrgencyEnum = z.enum(["low", "medium", "high", "urgent"]);
export type UrgencyEnum = z.infer<typeof UrgencyEnum>;

export const TxTypeEnum = z.enum(["transfer", "swap", "contract_deploy", "nft_mint"]);
export type TxTypeEnum = z.infer<typeof TxTypeEnum>;

export const CongestionStateEnum = z.enum(["low", "moderate", "high", "critical"]);
export type CongestionStateEnum = z.infer<typeof CongestionStateEnum>;

export const TrendEnum = z.enum(["rising", "falling", "stable"]);
export type TrendEnum = z.infer<typeof TrendEnum>;

export const FreshnessMeta = z.object({
  timestampMs: z.number().int().nonnegative(),
  ageMs: z.number().int().nonnegative(),
  source: z.string().min(1),
});
export type FreshnessMeta = z.infer<typeof FreshnessMeta>;

export const ConfidenceScore = z.number().min(0).max(1);
export type ConfidenceScore = z.infer<typeof ConfidenceScore>;
