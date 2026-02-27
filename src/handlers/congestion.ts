import type { Context } from "hono";
import { CongestionInput, type CongestionOutput } from "../schemas/congestion.js";
import { Cache } from "../services/cache.js";
import { analyzeCongestion } from "../services/congestion-analyzer.js";
import { computeConfidence, makeFreshness } from "../services/confidence.js";
import { badRequest, serverError } from "../utils/errors.js";
import { CACHE_TTL_MS } from "../config.js";
import type { Chain } from "../config.js";

const cache = new Cache<CongestionOutput>(CACHE_TTL_MS);

export async function handleCongestion(c: Context): Promise<Response> {
  const raw = {
    chain: c.req.query("chain"),
  };

  const parsed = CongestionInput.safeParse(raw);
  if (!parsed.success) {
    return c.json(badRequest("Invalid parameters", parsed.error.issues), 400);
  }

  const { chain } = parsed.data;
  const cacheKey = Cache.makeKey("congestion", chain);

  const cached = cache.get(cacheKey);
  if (cached) {
    const result: CongestionOutput = {
      ...cached.value,
      freshness: { ...cached.value.freshness, ageMs: cached.ageMs },
    };
    return c.json(result);
  }

  try {
    const data = analyzeCongestion(chain as Chain);
    const fetchedAt = Date.now();

    const result: CongestionOutput = {
      chain: chain as any,
      congestion_state: data.congestionState,
      mempool_depth: data.mempoolDepth,
      utilization_pct: data.utilizationPct,
      base_fee_gwei: data.baseFeeGwei,
      base_fee_trend: data.baseFeeTrend,
      estimated_wait_blocks: data.estimatedWaitBlocks,
      confidence: computeConfidence(0, 5),
      freshness: makeFreshness(fetchedAt),
    };

    cache.set(cacheKey, result);
    return c.json(result);
  } catch (err) {
    return c.json(serverError("Failed to analyze congestion", String(err)), 500);
  }
}
