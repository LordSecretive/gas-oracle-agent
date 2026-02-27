import { describe, it, expect, beforeEach } from "vitest";
import { createTestApp } from "../helpers/test-app.js";
import type { Hono } from "hono";
import { CongestionOutput } from "../../src/schemas/congestion.js";
import { ErrorEnvelope } from "../../src/utils/errors.js";

describe("Congestion Integration Tests", () => {
  let app: Hono;

  beforeEach(() => {
    app = createTestApp();
  });

  it("should return valid congestion data for ethereum", async () => {
    const res = await app.request("/v1/gas/congestion?chain=ethereum");
    expect(res.status).toBe(200);
    const body = await res.json();
    const parsed = CongestionOutput.safeParse(body);
    expect(parsed.success).toBe(true);
  });

  it("should return 400 for missing chain", async () => {
    const res = await app.request("/v1/gas/congestion");
    expect(res.status).toBe(400);
    const body = await res.json();
    const parsed = ErrorEnvelope.safeParse(body);
    expect(parsed.success).toBe(true);
  });

  it("should return 400 for invalid chain", async () => {
    const res = await app.request("/v1/gas/congestion?chain=solana");
    expect(res.status).toBe(400);
  });

  it("should include congestion_state", async () => {
    const res = await app.request("/v1/gas/congestion?chain=ethereum");
    const body = await res.json();
    expect(["low", "moderate", "high", "critical"]).toContain(body.congestion_state);
  });

  it("should include mempool_depth", async () => {
    const res = await app.request("/v1/gas/congestion?chain=ethereum");
    const body = await res.json();
    expect(body.mempool_depth).toBeGreaterThanOrEqual(0);
  });

  it("should include utilization_pct between 0 and 100", async () => {
    const res = await app.request("/v1/gas/congestion?chain=ethereum");
    const body = await res.json();
    expect(body.utilization_pct).toBeGreaterThanOrEqual(0);
    expect(body.utilization_pct).toBeLessThanOrEqual(100);
  });

  it("should include base_fee_trend", async () => {
    const res = await app.request("/v1/gas/congestion?chain=ethereum");
    const body = await res.json();
    expect(["rising", "falling", "stable"]).toContain(body.base_fee_trend);
  });

  it("should include estimated_wait_blocks for all urgencies", async () => {
    const res = await app.request("/v1/gas/congestion?chain=ethereum");
    const body = await res.json();
    expect(body.estimated_wait_blocks).toBeDefined();
    expect(body.estimated_wait_blocks.low).toBeDefined();
    expect(body.estimated_wait_blocks.medium).toBeDefined();
    expect(body.estimated_wait_blocks.high).toBeDefined();
    expect(body.estimated_wait_blocks.urgent).toBeDefined();
  });

  it("should include freshness metadata", async () => {
    const res = await app.request("/v1/gas/congestion?chain=ethereum");
    const body = await res.json();
    expect(body.freshness).toBeDefined();
    expect(body.freshness.source).toBe("gas-oracle");
  });

  it("should include confidence", async () => {
    const res = await app.request("/v1/gas/congestion?chain=ethereum");
    const body = await res.json();
    expect(body.confidence).toBeGreaterThan(0);
    expect(body.confidence).toBeLessThanOrEqual(1);
  });

  it("should work for all supported chains", async () => {
    const chains = ["ethereum", "base", "arbitrum", "polygon", "optimism"];
    for (const chain of chains) {
      const res = await app.request(`/v1/gas/congestion?chain=${chain}`);
      expect(res.status).toBe(200);
    }
  });
});
