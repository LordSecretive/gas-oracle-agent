import { describe, it, expect } from "vitest";
import {
  simulateCurrentBlock,
  getBlockTimeSeconds,
  extrapolateFees,
  determineTrend,
  generateForecast,
} from "../../src/services/forecast-service.js";
import { BASE_FEE_RANGES } from "../../src/config.js";

describe("Forecast Service Logic Tests", () => {
  describe("simulateCurrentBlock", () => {
    it("should return a positive integer", () => {
      const block = simulateCurrentBlock("ethereum");
      expect(block).toBeGreaterThan(0);
      expect(Number.isInteger(block)).toBe(true);
    });

    it("should return different values for different chains", () => {
      const eth = simulateCurrentBlock("ethereum");
      const arb = simulateCurrentBlock("arbitrum");
      expect(eth).not.toBe(arb);
    });
  });

  describe("getBlockTimeSeconds", () => {
    it("should return 12 for ethereum", () => {
      expect(getBlockTimeSeconds("ethereum")).toBe(12);
    });

    it("should return 2 for base", () => {
      expect(getBlockTimeSeconds("base")).toBe(2);
    });

    it("should return positive values for all chains", () => {
      const chains = ["ethereum", "base", "arbitrum", "polygon", "optimism"] as const;
      for (const chain of chains) {
        expect(getBlockTimeSeconds(chain)).toBeGreaterThan(0);
      }
    });
  });

  describe("extrapolateFees", () => {
    it("should return value within chain range", () => {
      const fee = extrapolateFees(25, "stable", 5, "ethereum");
      expect(fee).toBeGreaterThanOrEqual(BASE_FEE_RANGES.ethereum.min);
      expect(fee).toBeLessThanOrEqual(BASE_FEE_RANGES.ethereum.max);
    });

    it("should increase for rising trend", () => {
      const current = extrapolateFees(25, "rising", 0, "ethereum");
      const future = extrapolateFees(25, "rising", 10, "ethereum");
      expect(future).toBeGreaterThan(current);
    });

    it("should decrease for falling trend", () => {
      const current = extrapolateFees(25, "falling", 0, "ethereum");
      const future = extrapolateFees(25, "falling", 10, "ethereum");
      expect(future).toBeLessThan(current);
    });

    it("should stay near current for stable trend", () => {
      const fee = extrapolateFees(25, "stable", 1, "ethereum");
      expect(Math.abs(fee - 25)).toBeLessThan(5);
    });

    it("should clamp to min/max bounds", () => {
      const fee = extrapolateFees(1, "falling", 100, "ethereum");
      expect(fee).toBeGreaterThanOrEqual(BASE_FEE_RANGES.ethereum.min);
    });
  });

  describe("determineTrend", () => {
    it("should return 'rising' for increasing base fees", () => {
      const forecasts = [
        { block_number: 1, timestamp_est: 1, base_fee_gwei: 20, priority_fee_gwei: 2, congestion_level: "moderate" as const },
        { block_number: 2, timestamp_est: 2, base_fee_gwei: 30, priority_fee_gwei: 2, congestion_level: "high" as const },
      ];
      expect(determineTrend(forecasts)).toBe("rising");
    });

    it("should return 'falling' for decreasing base fees", () => {
      const forecasts = [
        { block_number: 1, timestamp_est: 1, base_fee_gwei: 30, priority_fee_gwei: 2, congestion_level: "high" as const },
        { block_number: 2, timestamp_est: 2, base_fee_gwei: 20, priority_fee_gwei: 2, congestion_level: "moderate" as const },
      ];
      expect(determineTrend(forecasts)).toBe("falling");
    });

    it("should return 'stable' for flat fees", () => {
      const forecasts = [
        { block_number: 1, timestamp_est: 1, base_fee_gwei: 25, priority_fee_gwei: 2, congestion_level: "moderate" as const },
        { block_number: 2, timestamp_est: 2, base_fee_gwei: 25, priority_fee_gwei: 2, congestion_level: "moderate" as const },
      ];
      expect(determineTrend(forecasts)).toBe("stable");
    });

    it("should return 'stable' for single forecast", () => {
      const forecasts = [
        { block_number: 1, timestamp_est: 1, base_fee_gwei: 25, priority_fee_gwei: 2, congestion_level: "moderate" as const },
      ];
      expect(determineTrend(forecasts)).toBe("stable");
    });
  });

  describe("generateForecast", () => {
    it("should return correct number of forecast points", () => {
      const data = generateForecast("ethereum", 10, 25, 2, "stable");
      expect(data.forecasts.length).toBe(10);
    });

    it("should have sequential block numbers", () => {
      const data = generateForecast("ethereum", 5, 25, 2, "stable");
      for (let i = 1; i < data.forecasts.length; i++) {
        expect(data.forecasts[i].block_number).toBe(data.forecasts[i - 1].block_number + 1);
      }
    });

    it("should have increasing timestamps", () => {
      const data = generateForecast("ethereum", 5, 25, 2, "stable");
      for (let i = 1; i < data.forecasts.length; i++) {
        expect(data.forecasts[i].timestamp_est).toBeGreaterThan(data.forecasts[i - 1].timestamp_est);
      }
    });

    it("should have non-negative fees", () => {
      const data = generateForecast("ethereum", 10, 25, 2, "rising");
      for (const point of data.forecasts) {
        expect(point.base_fee_gwei).toBeGreaterThanOrEqual(0);
        expect(point.priority_fee_gwei).toBeGreaterThanOrEqual(0);
      }
    });

    it("should return valid congestion levels", () => {
      const data = generateForecast("ethereum", 10, 25, 2, "stable");
      const validLevels = ["low", "moderate", "high", "critical"];
      for (const point of data.forecasts) {
        expect(validLevels).toContain(point.congestion_level);
      }
    });

    it("should return a valid trend", () => {
      const data = generateForecast("ethereum", 10, 25, 2, "rising");
      expect(["rising", "falling", "stable"]).toContain(data.trend);
    });

    it("should work with 1 block", () => {
      const data = generateForecast("ethereum", 1, 25, 2, "stable");
      expect(data.forecasts.length).toBe(1);
    });
  });
});
