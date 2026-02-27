import { describe, it, expect, beforeEach } from "vitest";
import { createTestApp } from "../helpers/test-app.js";
import type { Hono } from "hono";
import { ForecastOutput } from "../../src/schemas/forecast.js";
import { ErrorEnvelope } from "../../src/utils/errors.js";

describe("Forecast Integration Tests", () => {
  let app: Hono;

  beforeEach(() => {
    app = createTestApp();
  });

  it("should return valid forecast for ethereum", async () => {
    const res = await app.request("/v1/gas/forecast?chain=ethereum");
    expect(res.status).toBe(200);
    const body = await res.json();
    const parsed = ForecastOutput.safeParse(body);
    expect(parsed.success).toBe(true);
  });

  it("should return specified number of blocks", async () => {
    const res = await app.request("/v1/gas/forecast?chain=ethereum&blocks=5");
    const body = await res.json();
    expect(body.forecasts.length).toBe(5);
  });

  it("should default to 10 blocks", async () => {
    const res = await app.request("/v1/gas/forecast?chain=ethereum");
    const body = await res.json();
    expect(body.forecasts.length).toBe(10);
  });

  it("should return 400 for missing chain", async () => {
    const res = await app.request("/v1/gas/forecast");
    expect(res.status).toBe(400);
    const body = await res.json();
    const parsed = ErrorEnvelope.safeParse(body);
    expect(parsed.success).toBe(true);
  });

  it("should return 400 for blocks > 100", async () => {
    const res = await app.request("/v1/gas/forecast?chain=ethereum&blocks=101");
    expect(res.status).toBe(400);
  });

  it("should include trend in response", async () => {
    const res = await app.request("/v1/gas/forecast?chain=ethereum");
    const body = await res.json();
    expect(["rising", "falling", "stable"]).toContain(body.trend);
  });

  it("should include current_block", async () => {
    const res = await app.request("/v1/gas/forecast?chain=ethereum");
    const body = await res.json();
    expect(body.current_block).toBeGreaterThan(0);
  });

  it("should have sequential block numbers in forecasts", async () => {
    const res = await app.request("/v1/gas/forecast?chain=ethereum&blocks=5");
    const body = await res.json();
    for (let i = 1; i < body.forecasts.length; i++) {
      expect(body.forecasts[i].block_number).toBe(body.forecasts[i - 1].block_number + 1);
    }
  });

  it("should include freshness metadata", async () => {
    const res = await app.request("/v1/gas/forecast?chain=ethereum");
    const body = await res.json();
    expect(body.freshness).toBeDefined();
    expect(body.freshness.source).toBe("gas-oracle");
  });

  it("should include confidence", async () => {
    const res = await app.request("/v1/gas/forecast?chain=ethereum");
    const body = await res.json();
    expect(body.confidence).toBeGreaterThan(0);
    expect(body.confidence).toBeLessThanOrEqual(1);
  });

  it("should work for all supported chains", async () => {
    const chains = ["ethereum", "base", "arbitrum", "polygon", "optimism"];
    for (const chain of chains) {
      const res = await app.request(`/v1/gas/forecast?chain=${chain}`);
      expect(res.status).toBe(200);
    }
  });

  it("should have non-negative fees in forecasts", async () => {
    const res = await app.request("/v1/gas/forecast?chain=ethereum&blocks=10");
    const body = await res.json();
    for (const point of body.forecasts) {
      expect(point.base_fee_gwei).toBeGreaterThanOrEqual(0);
      expect(point.priority_fee_gwei).toBeGreaterThanOrEqual(0);
    }
  });
});
