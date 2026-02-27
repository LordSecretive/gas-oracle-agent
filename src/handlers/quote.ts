import type { Context } from "hono";
import { QuoteInput, type QuoteOutput } from "../schemas/quote.js";
import { Cache } from "../services/cache.js";
import { estimateGas } from "../services/gas-estimator.js";
import {
  calculateInclusionProbability,
  getTargetBlocksForUrgency,
} from "../services/inclusion-calculator.js";
import { computeConfidence, makeFreshness } from "../services/confidence.js";
import { badRequest, serverError } from "../utils/errors.js";
import { CACHE_TTL_MS } from "../config.js";
import type { Chain, Urgency, TxType } from "../config.js";

const cache = new Cache<QuoteOutput>(CACHE_TTL_MS);

export async function handleQuote(c: Context): Promise<Response> {
  const raw = {
    chain: c.req.query("chain"),
    urgency: c.req.query("urgency") || undefined,
    txType: c.req.query("txType") || undefined,
    targetBlocks: c.req.query("targetBlocks") || undefined,
    recentFailureTolerance: c.req.query("recentFailureTolerance") || undefined,
  };

  const parsed = QuoteInput.safeParse(raw);
  if (!parsed.success) {
    return c.json(badRequest("Invalid parameters", parsed.error.issues), 400);
  }

  const { chain, urgency, txType, targetBlocks, recentFailureTolerance } = parsed.data;
  const effectiveTargetBlocks = targetBlocks ?? getTargetBlocksForUrgency(urgency as Urgency);
  const cacheKey = Cache.makeKey(chain, urgency, txType, effectiveTargetBlocks);

  const cached = cache.get(cacheKey);
  if (cached) {
    const result: QuoteOutput = {
      ...cached.value,
      freshness: { ...cached.value.freshness, ageMs: cached.ageMs },
    };
    return c.json(result);
  }

  try {
    const estimate = estimateGas(chain as Chain, urgency as Urgency, txType as TxType);
    const fetchedAt = Date.now();

    const inclusionCurve = calculateInclusionProbability(
      estimate.recommendedMaxFee,
      estimate.baseFee,
      estimate.priorityFee,
      effectiveTargetBlocks,
    );

    const result: QuoteOutput = {
      chain: chain as any,
      txType: txType as any,
      urgency: urgency as any,
      recommended_max_fee: estimate.recommendedMaxFee,
      priority_fee: estimate.priorityFee,
      base_fee: estimate.baseFee,
      inclusion_probability_curve: inclusionCurve,
      estimated_cost_usd: estimate.estimatedCostUsd,
      estimated_gas_units: estimate.gasUnits,
      confidence: computeConfidence(0, inclusionCurve.length),
      freshness: makeFreshness(fetchedAt),
    };

    cache.set(cacheKey, result);
    return c.json(result);
  } catch (err) {
    return c.json(serverError("Failed to generate gas quote", String(err)), 500);
  }
}
