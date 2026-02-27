import { describe, it, expect } from "vitest";
import {
  simulateMempoolDepth,
  simulateUtilization,
  categorizeCongestion,
  getBaseFeeTrend,
  estimateWaitBlocks,
  analyzeCongestion,
} from "../../src/services/congestion-analyzer.js";

describe("Congestion Analyzer Logic Tests", () => {
  describe("simulateMempoolDepth", () => {
    it("should return positive integer", () => {
      const depth = simulateMempoolDepth("ethereum", 42);
      expect(depth).toBeGreaterThan(0);
      expect(Number.isInteger(depth)).toBe(true);
    });

    it("should be deterministic with seed", () => {
      const d1 = simulateMempoolDepth("ethereum", 42);
      const d2 = simulateMempoolDepth("ethereum", 42);
      expect(d1).toBe(d2);
    });

    it("should vary by chain", () => {
      const eth = simulateMempoolDepth("ethereum", 42);
      const optimism = simulateMempoolDepth("optimism", 42);
      expect(eth).not.toBe(optimism);
    });
  });

  describe("simulateUtilization", () => {
    it("should return value between 0 and 100", () => {
      const util = simulateUtilization("ethereum", 42);
      expect(util).toBeGreaterThanOrEqual(0);
      expect(util).toBeLessThanOrEqual(100);
    });

    it("should be deterministic with seed", () => {
      const u1 = simulateUtilization("ethereum", 42);
      const u2 = simulateUtilization("ethereum", 42);
      expect(u1).toBe(u2);
    });
  });

  describe("categorizeCongestion", () => {
    it("should return 'low' for utilization < 30", () => {
      expect(categorizeCongestion(10)).toBe("low");
      expect(categorizeCongestion(29)).toBe("low");
    });

    it("should return 'moderate' for utilization 30-59", () => {
      expect(categorizeCongestion(30)).toBe("moderate");
      expect(categorizeCongestion(59)).toBe("moderate");
    });

    it("should return 'high' for utilization 60-84", () => {
      expect(categorizeCongestion(60)).toBe("high");
      expect(categorizeCongestion(84)).toBe("high");
    });

    it("should return 'critical' for utilization >= 85", () => {
      expect(categorizeCongestion(85)).toBe("critical");
      expect(categorizeCongestion(100)).toBe("critical");
    });

    it("should handle boundary values", () => {
      expect(categorizeCongestion(0)).toBe("low");
      expect(categorizeCongestion(30)).toBe("moderate");
      expect(categorizeCongestion(60)).toBe("high");
      expect(categorizeCongestion(85)).toBe("critical");
    });
  });

  describe("getBaseFeeTrend", () => {
    it("should return 'rising' for increasing fees", () => {
      const trend = getBaseFeeTrend([10, 15, 20, 25, 30, 35]);
      expect(trend).toBe("rising");
    });

    it("should return 'falling' for decreasing fees", () => {
      const trend = getBaseFeeTrend([35, 30, 25, 20, 15, 10]);
      expect(trend).toBe("falling");
    });

    it("should return 'stable' for flat fees", () => {
      const trend = getBaseFeeTrend([25, 25, 25, 25, 25, 25]);
      expect(trend).toBe("stable");
    });

    it("should return 'stable' for less than 2 data points", () => {
      expect(getBaseFeeTrend([25])).toBe("stable");
      expect(getBaseFeeTrend([])).toBe("stable");
    });

    it("should handle small variations as stable", () => {
      const trend = getBaseFeeTrend([25, 25.5, 24.8, 25.2, 25.1, 25.3]);
      expect(trend).toBe("stable");
    });
  });

  describe("estimateWaitBlocks", () => {
    it("should return wait blocks for all urgencies", () => {
      const waits = estimateWaitBlocks("low");
      expect(waits).toHaveProperty("low");
      expect(waits).toHaveProperty("medium");
      expect(waits).toHaveProperty("high");
      expect(waits).toHaveProperty("urgent");
    });

    it("should have urgent <= high <= medium <= low", () => {
      const waits = estimateWaitBlocks("moderate");
      expect(waits.urgent).toBeLessThanOrEqual(waits.high);
      expect(waits.high).toBeLessThanOrEqual(waits.medium);
      expect(waits.medium).toBeLessThanOrEqual(waits.low);
    });

    it("should have higher waits for higher congestion", () => {
      const low = estimateWaitBlocks("low");
      const critical = estimateWaitBlocks("critical");
      expect(critical.medium).toBeGreaterThan(low.medium);
      expect(critical.low).toBeGreaterThan(low.low);
    });

    it("should return non-negative values", () => {
      const states = ["low", "moderate", "high", "critical"] as const;
      for (const state of states) {
        const waits = estimateWaitBlocks(state);
        expect(waits.low).toBeGreaterThanOrEqual(0);
        expect(waits.medium).toBeGreaterThanOrEqual(0);
        expect(waits.high).toBeGreaterThanOrEqual(0);
        expect(waits.urgent).toBeGreaterThanOrEqual(0);
      }
    });
  });

  describe("analyzeCongestion", () => {
    it("should return complete congestion data", () => {
      const data = analyzeCongestion("ethereum", 42);
      expect(data).toHaveProperty("congestionState");
      expect(data).toHaveProperty("mempoolDepth");
      expect(data).toHaveProperty("utilizationPct");
      expect(data).toHaveProperty("baseFeeGwei");
      expect(data).toHaveProperty("baseFeeTrend");
      expect(data).toHaveProperty("estimatedWaitBlocks");
    });

    it("should be deterministic with seed", () => {
      const d1 = analyzeCongestion("ethereum", 42);
      const d2 = analyzeCongestion("ethereum", 42);
      expect(d1).toEqual(d2);
    });

    it("should return valid congestion state", () => {
      const data = analyzeCongestion("ethereum", 42);
      expect(["low", "moderate", "high", "critical"]).toContain(data.congestionState);
    });

    it("should return valid trend", () => {
      const data = analyzeCongestion("ethereum", 42);
      expect(["rising", "falling", "stable"]).toContain(data.baseFeeTrend);
    });
  });
});
