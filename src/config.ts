export const SUPPORTED_CHAINS = ["ethereum", "base", "arbitrum", "polygon", "optimism"] as const;
export type Chain = (typeof SUPPORTED_CHAINS)[number];

export const CHAIN_IDS: Record<Chain, number> = {
  ethereum: 1,
  base: 8453,
  arbitrum: 42161,
  polygon: 137,
  optimism: 10,
};

export const URGENCY_LEVELS = ["low", "medium", "high", "urgent"] as const;
export type Urgency = (typeof URGENCY_LEVELS)[number];

export const TX_TYPES = ["transfer", "swap", "contract_deploy", "nft_mint"] as const;
export type TxType = (typeof TX_TYPES)[number];

export const DEFAULT_TARGET_BLOCKS: Record<Urgency, number> = {
  low: 20,
  medium: 10,
  high: 5,
  urgent: 1,
};

export const GAS_LIMITS: Record<TxType, number> = {
  transfer: 21_000,
  swap: 150_000,
  contract_deploy: 1_500_000,
  nft_mint: 120_000,
};

export const PRIORITY_FEE_MULTIPLIERS: Record<Urgency, number> = {
  low: 0.8,
  medium: 1.0,
  high: 1.5,
  urgent: 2.5,
};

export const MAX_FEE_MULTIPLIERS: Record<Urgency, number> = {
  low: 1.2,
  medium: 1.5,
  high: 2.0,
  urgent: 3.0,
};

export const CONGESTION_THRESHOLDS = {
  low: 30,
  moderate: 60,
  high: 85,
  critical: 100,
} as const;

export const ENDPOINT_PRICES = {
  quote: 50_000,      // $0.05 in USDC (6 decimals)
  forecast: 100_000,  // $0.10
  congestion: 50_000, // $0.05
} as const;

export const CACHE_TTL_MS = parseInt(process.env.CACHE_TTL_MS ?? "15000", 10);
export const PORT = parseInt(process.env.PORT ?? "3000", 10);

export const BASE_FEE_RANGES: Record<Chain, { min: number; max: number; typical: number }> = {
  ethereum: { min: 5, max: 300, typical: 25 },
  base: { min: 0.001, max: 0.5, typical: 0.01 },
  arbitrum: { min: 0.01, max: 1.0, typical: 0.1 },
  polygon: { min: 25, max: 500, typical: 50 },
  optimism: { min: 0.001, max: 0.5, typical: 0.01 },
};

export const BASE_PRIORITY_FEES: Record<Chain, number> = {
  ethereum: 2.0,
  base: 0.001,
  arbitrum: 0.01,
  polygon: 30,
  optimism: 0.001,
};

export const ETH_PRICE_USD = 2500;
