import { describe, it, expect, beforeEach } from "vitest";
import { createTestApp } from "../helpers/test-app.js";
import type { Hono } from "hono";
import { QuoteOutput } from "../../src/schemas/quote.js";
import { ErrorEnvelope } from "../../src/utils/errors.js";

describe("Quote Integration Tests", () => {
  let app: Hono;

  beforeEach(() => {
    app = createTestApp();
  });

  it("should return valid quote for ethereum transfer", async () => {
    const res = await app.request("/v1/gas/quote?chain=ethereum");
    expect(res.status).toBe(200);
    const body = await res.json();
    const parsed = QuoteOutput.safeParse(body);
    expect(parsed.success).toBe(true);
  });

  it("should return valid quote with all parameters", async () => {
    const res = await app.request(
      "/v1/gas/quote?chain=ethereum&urgency=high&txType=swap&targetBlocks=3&recentFailureTolerance=0.1"
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.chain).toBe("ethereum");
    expect(body.urgency).toBe("high");
    expect(body.txType).toBe("swap");
  });

  it("should return 400 for missing chain", async () => {
    const res = await app.request("/v1/gas/quote");
    expect(res.status).toBe(400);
    const body = await res.json();
    const parsed = ErrorEnvelope.safeParse(body);
    expect(parsed.success).toBe(true);
  });

  it("should return 400 for invalid chain", async () => {
    const res = await app.request("/v1/gas/quote?chain=solana");
    expect(res.status).toBe(400);
  });

  it("should return default urgency when not specified", async () => {
    const res = await app.request("/v1/gas/quote?chain=ethereum");
    const body = await res.json();
    expect(body.urgency).toBe("medium");
  });

  it("should return default txType when not specified", async () => {
    const res = await app.request("/v1/gas/quote?chain=ethereum");
    const body = await res.json();
    expect(body.txType).toBe("transfer");
  });

  it("should include inclusion probability curve", async () => {
    const res = await app.request("/v1/gas/quote?chain=ethereum&urgency=medium");
    const body = await res.json();
    expect(body.inclusion_probability_curve).toBeDefined();
    expect(body.inclusion_probability_curve.length).toBeGreaterThan(0);
  });

  it("should include freshness metadata", async () => {
    const res = await app.request("/v1/gas/quote?chain=ethereum");
    const body = await res.json();
    expect(body.freshness).toBeDefined();
    expect(body.freshness.timestampMs).toBeGreaterThan(0);
    expect(body.freshness.source).toBe("gas-oracle");
  });

  it("should include confidence score", async () => {
    const res = await app.request("/v1/gas/quote?chain=ethereum");
    const body = await res.json();
    expect(body.confidence).toBeGreaterThan(0);
    expect(body.confidence).toBeLessThanOrEqual(1);
  });

  it("should return higher priority fee for urgent than low", async () => {
    const lowRes = await app.request("/v1/gas/quote?chain=ethereum&urgency=low");
    const urgentRes = await app.request("/v1/gas/quote?chain=ethereum&urgency=urgent");
    const lowBody = await lowRes.json();
    const urgentBody = await urgentRes.json();
    // Priority fee is deterministic per urgency level (not affected by random base fee)
    expect(urgentBody.priority_fee).toBeGreaterThan(lowBody.priority_fee);
  });

  it("should work for all supported chains", async () => {
    const chains = ["ethereum", "base", "arbitrum", "polygon", "optimism"];
    for (const chain of chains) {
      const res = await app.request(`/v1/gas/quote?chain=${chain}`);
      expect(res.status).toBe(200);
    }
  });

  it("should return positive estimated_cost_usd", async () => {
    const res = await app.request("/v1/gas/quote?chain=ethereum&txType=swap");
    const body = await res.json();
    expect(body.estimated_cost_usd).toBeGreaterThan(0);
  });

  it("should return correct gas units for tx type", async () => {
    const res = await app.request("/v1/gas/quote?chain=ethereum&txType=transfer");
    const body = await res.json();
    expect(body.estimated_gas_units).toBe(21000);
  });
});
