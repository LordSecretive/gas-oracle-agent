import type { Context } from "hono";
import { ForecastInput, type ForecastOutput } from "../schemas/forecast.js";
import { Cache } from "../services/cache.js";
import { generateForecast } from "../services/forecast-service.js";
import { simulateBaseFee, calculatePriorityFee } from "../services/gas-estimator.js";
import { analyzeCongestion } from "../services/congestion-analyzer.js";
import { computeConfidence, makeFreshness } from "../services/confidence.js";
import { badRequest, serverError } from "../utils/errors.js";
import { CACHE_TTL_MS } from "../config.js";
import type { Chain } from "../config.js";

const cache = new Cache<ForecastOutput>(CACHE_TTL_MS);

export async function handleForecast(c: Context): Promise<Response> {
  const raw = {
    chain: c.req.query("chain"),
    blocks: c.req.query("blocks") || undefined,
    granularity: c.req.query("granularity") || undefined,
  };

  const parsed = ForecastInput.safeParse(raw);
  if (!parsed.success) {
    return c.json(badRequest("Invalid parameters", parsed.error.issues), 400);
  }

  const { chain, blocks, granularity } = parsed.data;
  const cacheKey = Cache.makeKey(chain, blocks, granularity);

  const cached = cache.get(cacheKey);
  if (cached) {
    const result: ForecastOutput = {
      ...cached.value,
      freshness: { ...cached.value.freshness, ageMs: cached.ageMs },
    };
    return c.json(result);
  }

  try {
    const currentBaseFee = simulateBaseFee(chain as Chain);
    const currentPriorityFee = calculatePriorityFee(chain as Chain, "medium");
    const congestion = analyzeCongestion(chain as Chain);

    const forecastData = generateForecast(
      chain as Chain,
      blocks,
      currentBaseFee,
      currentPriorityFee,
      congestion.baseFeeTrend,
    );

    const fetchedAt = Date.now();

    const result: ForecastOutput = {
      chain: chain as any,
      current_block: forecastData.currentBlock,
      forecasts: forecastData.forecasts,
      trend: forecastData.trend,
      confidence: computeConfidence(0, forecastData.forecasts.length),
      freshness: makeFreshness(fetchedAt),
    };

    cache.set(cacheKey, result);
    return c.json(result);
  } catch (err) {
    return c.json(serverError("Failed to generate gas forecast", String(err)), 500);
  }
}
