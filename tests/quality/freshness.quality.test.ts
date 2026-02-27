import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createTestApp } from "../helpers/test-app.js";
import type { Hono } from "hono";
import { isStale, degradeConfidence, makeFreshness } from "../../src/services/confidence.js";
import { FreshnessMeta } from "../../src/schemas/common.js";

describe("Freshness Quality Tests", () => {
  let app: Hono;

  beforeEach(() => {
    app = createTestApp();
  });

  describe("Response freshness metadata", () => {
    it("should include freshness in quote response", async () => {
      const res = await app.request("/v1/gas/quote?chain=ethereum");
      const body = await res.json();
      expect(body.freshness).toBeDefined();
      const parsed = FreshnessMeta.safeParse(body.freshness);
      expect(parsed.success).toBe(true);
    });

    it("should include freshness in forecast response", async () => {
      const res = await app.request("/v1/gas/forecast?chain=ethereum");
      const body = await res.json();
      expect(body.freshness).toBeDefined();
      const parsed = FreshnessMeta.safeParse(body.freshness);
      expect(parsed.success).toBe(true);
    });

    it("should include freshness in congestion response", async () => {
      const res = await app.request("/v1/gas/congestion?chain=ethereum");
      const body = await res.json();
      expect(body.freshness).toBeDefined();
      const parsed = FreshnessMeta.safeParse(body.freshness);
      expect(parsed.success).toBe(true);
    });

    it("should have recent timestamp in responses", async () => {
      const before = Date.now() - 50; // small tolerance for timing
      const res = await app.request("/v1/gas/quote?chain=ethereum");
      const after = Date.now() + 50;
      const body = await res.json();
      expect(body.freshness.timestampMs).toBeGreaterThanOrEqual(before);
      expect(body.freshness.timestampMs).toBeLessThanOrEqual(after);
    });

    it("should have small ageMs for fresh requests", async () => {
      const res = await app.request("/v1/gas/quote?chain=ethereum");
      const body = await res.json();
      expect(body.freshness.ageMs).toBeLessThan(1000);
    });

    it("should identify source as gas-oracle", async () => {
      const res = await app.request("/v1/gas/congestion?chain=ethereum");
      const body = await res.json();
      expect(body.freshness.source).toBe("gas-oracle");
    });
  });

  describe("Staleness detection", () => {
    it("should detect stale data beyond threshold", () => {
      const staleData = { timestampMs: Date.now() - 120_000, ageMs: 120_000, source: "test" };
      expect(isStale(staleData, 60_000)).toBe(true);
    });

    it("should not flag fresh data as stale", () => {
      const freshData = makeFreshness(Date.now());
      expect(isStale(freshData, 60_000)).toBe(false);
    });

    it("should correctly handle boundary age", () => {
      const boundaryData = { timestampMs: Date.now() - 60_000, ageMs: 60_000, source: "test" };
      expect(isStale(boundaryData, 60_000)).toBe(false);
      const overData = { timestampMs: Date.now() - 60_001, ageMs: 60_001, source: "test" };
      expect(isStale(overData, 60_000)).toBe(true);
    });
  });

  describe("Confidence degradation", () => {
    it("should maintain full confidence for age 0", () => {
      expect(degradeConfidence(0.95, 0, 60_000)).toBe(0.95);
    });

    it("should degrade confidence proportionally", () => {
      const half = degradeConfidence(1.0, 30_000, 60_000);
      const full = degradeConfidence(1.0, 60_000, 60_000);
      expect(half).toBeGreaterThan(full);
    });

    it("should never produce negative confidence", () => {
      const result = degradeConfidence(0.5, 500_000, 60_000);
      expect(result).toBeGreaterThanOrEqual(0);
    });
  });
});
