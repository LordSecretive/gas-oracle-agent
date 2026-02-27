import { describe, it, expect } from "vitest";
import {
  computeConfidence,
  makeFreshness,
  isStale,
  degradeConfidence,
} from "../../src/services/confidence.js";

describe("Confidence Logic Tests", () => {
  describe("computeConfidence", () => {
    it("should return 1.0 for fresh data with many points", () => {
      const c = computeConfidence(0, 10);
      expect(c).toBe(1);
    });

    it("should degrade with data age", () => {
      const fresh = computeConfidence(0, 5);
      const stale = computeConfidence(30_000, 5);
      expect(stale).toBeLessThan(fresh);
    });

    it("should be lower with fewer data points", () => {
      const many = computeConfidence(0, 10);
      const few = computeConfidence(0, 1);
      expect(few).toBeLessThan(many);
    });

    it("should return 0 for very old data with no points", () => {
      const c = computeConfidence(120_000, 0);
      expect(c).toBe(0);
    });

    it("should be between 0 and 1", () => {
      const c = computeConfidence(15_000, 3);
      expect(c).toBeGreaterThanOrEqual(0);
      expect(c).toBeLessThanOrEqual(1);
    });
  });

  describe("makeFreshness", () => {
    it("should create valid freshness metadata", () => {
      const now = Date.now();
      const f = makeFreshness(now);
      expect(f.timestampMs).toBe(now);
      expect(f.ageMs).toBeGreaterThanOrEqual(0);
      expect(f.source).toBe("gas-oracle");
    });

    it("should use custom source", () => {
      const f = makeFreshness(Date.now(), "custom-source");
      expect(f.source).toBe("custom-source");
    });

    it("should have non-negative ageMs", () => {
      const f = makeFreshness(Date.now());
      expect(f.ageMs).toBeGreaterThanOrEqual(0);
    });
  });

  describe("isStale", () => {
    it("should return false for fresh data", () => {
      const f = makeFreshness(Date.now());
      expect(isStale(f, 60_000)).toBe(false);
    });

    it("should return true for old data", () => {
      const f = { timestampMs: Date.now() - 120_000, ageMs: 120_000, source: "test" };
      expect(isStale(f, 60_000)).toBe(true);
    });

    it("should use provided max age", () => {
      const f = { timestampMs: Date.now() - 5000, ageMs: 5000, source: "test" };
      expect(isStale(f, 10_000)).toBe(false);
      expect(isStale(f, 3_000)).toBe(true);
    });
  });

  describe("degradeConfidence", () => {
    it("should return base confidence for age 0", () => {
      expect(degradeConfidence(0.9, 0, 60_000)).toBe(0.9);
    });

    it("should degrade over time", () => {
      const base = 0.9;
      const degraded = degradeConfidence(base, 30_000, 60_000);
      expect(degraded).toBeLessThan(base);
      expect(degraded).toBeGreaterThan(0);
    });

    it("should not go below 0", () => {
      const result = degradeConfidence(0.5, 200_000, 60_000);
      expect(result).toBeGreaterThanOrEqual(0);
    });

    it("should be between 0 and base confidence", () => {
      const base = 0.85;
      const result = degradeConfidence(base, 15_000, 60_000);
      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThanOrEqual(base);
    });
  });
});
