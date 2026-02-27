import { describe, it, expect } from "vitest";
import {
  simulateBaseFee,
  calculatePriorityFee,
  calculateMaxFee,
  getGasUnits,
  calculateCostUsd,
  estimateGas,
} from "../../src/services/gas-estimator.js";
import { BASE_FEE_RANGES, GAS_LIMITS } from "../../src/config.js";

describe("Gas Estimator Logic Tests", () => {
  describe("simulateBaseFee", () => {
    it("should return a value within chain range for ethereum", () => {
      const fee = simulateBaseFee("ethereum", 42);
      expect(fee).toBeGreaterThanOrEqual(BASE_FEE_RANGES.ethereum.min);
      expect(fee).toBeLessThanOrEqual(BASE_FEE_RANGES.ethereum.max);
    });

    it("should return a value within chain range for base", () => {
      const fee = simulateBaseFee("base", 42);
      expect(fee).toBeGreaterThanOrEqual(BASE_FEE_RANGES.base.min);
      expect(fee).toBeLessThanOrEqual(BASE_FEE_RANGES.base.max);
    });

    it("should be deterministic with same seed", () => {
      const fee1 = simulateBaseFee("ethereum", 100);
      const fee2 = simulateBaseFee("ethereum", 100);
      expect(fee1).toBe(fee2);
    });

    it("should produce different values with different seeds", () => {
      const fee1 = simulateBaseFee("ethereum", 1);
      const fee2 = simulateBaseFee("ethereum", 2);
      expect(fee1).not.toBe(fee2);
    });

    it("should return a positive number", () => {
      const fee = simulateBaseFee("polygon", 99);
      expect(fee).toBeGreaterThan(0);
    });

    it("should work for all chains", () => {
      const chains = ["ethereum", "base", "arbitrum", "polygon", "optimism"] as const;
      for (const chain of chains) {
        const fee = simulateBaseFee(chain, 42);
        expect(fee).toBeGreaterThan(0);
        expect(fee).toBeLessThanOrEqual(BASE_FEE_RANGES[chain].max);
      }
    });
  });

  describe("calculatePriorityFee", () => {
    it("should return higher fee for higher urgency", () => {
      const low = calculatePriorityFee("ethereum", "low");
      const medium = calculatePriorityFee("ethereum", "medium");
      const high = calculatePriorityFee("ethereum", "high");
      const urgent = calculatePriorityFee("ethereum", "urgent");
      expect(low).toBeLessThan(medium);
      expect(medium).toBeLessThan(high);
      expect(high).toBeLessThan(urgent);
    });

    it("should return positive values", () => {
      const fee = calculatePriorityFee("ethereum", "low");
      expect(fee).toBeGreaterThan(0);
    });

    it("should vary by chain", () => {
      const ethFee = calculatePriorityFee("ethereum", "medium");
      const baseFee = calculatePriorityFee("base", "medium");
      expect(ethFee).not.toBe(baseFee);
    });
  });

  describe("calculateMaxFee", () => {
    it("should be greater than base fee + priority fee", () => {
      const baseFee = 25;
      const priorityFee = 2;
      const maxFee = calculateMaxFee(baseFee, priorityFee, "medium");
      expect(maxFee).toBeGreaterThan(baseFee + priorityFee);
    });

    it("should increase with urgency", () => {
      const baseFee = 25;
      const priorityFee = 2;
      const low = calculateMaxFee(baseFee, priorityFee, "low");
      const high = calculateMaxFee(baseFee, priorityFee, "high");
      expect(high).toBeGreaterThan(low);
    });

    it("should be positive for zero fees", () => {
      const maxFee = calculateMaxFee(0, 0, "medium");
      expect(maxFee).toBe(0);
    });
  });

  describe("getGasUnits", () => {
    it("should return 21000 for transfer", () => {
      expect(getGasUnits("transfer")).toBe(21_000);
    });

    it("should return higher gas for swap", () => {
      expect(getGasUnits("swap")).toBeGreaterThan(getGasUnits("transfer"));
    });

    it("should return highest gas for contract_deploy", () => {
      const types = ["transfer", "swap", "nft_mint"] as const;
      for (const type of types) {
        expect(getGasUnits("contract_deploy")).toBeGreaterThan(getGasUnits(type));
      }
    });

    it("should match config values", () => {
      const types = ["transfer", "swap", "contract_deploy", "nft_mint"] as const;
      for (const type of types) {
        expect(getGasUnits(type)).toBe(GAS_LIMITS[type]);
      }
    });
  });

  describe("calculateCostUsd", () => {
    it("should return positive value for non-zero inputs", () => {
      const cost = calculateCostUsd(25, 21000);
      expect(cost).toBeGreaterThan(0);
    });

    it("should increase with higher gas fee", () => {
      const low = calculateCostUsd(10, 21000);
      const high = calculateCostUsd(50, 21000);
      expect(high).toBeGreaterThan(low);
    });

    it("should increase with more gas units", () => {
      const small = calculateCostUsd(25, 21000);
      const large = calculateCostUsd(25, 150000);
      expect(large).toBeGreaterThan(small);
    });

    it("should use custom ETH price", () => {
      const cost1 = calculateCostUsd(25, 21000, 2000);
      const cost2 = calculateCostUsd(25, 21000, 4000);
      expect(cost2).toBe(cost1 * 2);
    });

    it("should return 0 for zero fee", () => {
      const cost = calculateCostUsd(0, 21000);
      expect(cost).toBe(0);
    });
  });

  describe("estimateGas (integration)", () => {
    it("should return complete gas estimate", () => {
      const estimate = estimateGas("ethereum", "medium", "transfer", 42);
      expect(estimate).toHaveProperty("baseFee");
      expect(estimate).toHaveProperty("priorityFee");
      expect(estimate).toHaveProperty("recommendedMaxFee");
      expect(estimate).toHaveProperty("estimatedCostUsd");
      expect(estimate).toHaveProperty("gasUnits");
    });

    it("should have maxFee >= baseFee", () => {
      const estimate = estimateGas("ethereum", "medium", "transfer", 42);
      expect(estimate.recommendedMaxFee).toBeGreaterThanOrEqual(estimate.baseFee);
    });

    it("should be deterministic with seed", () => {
      const e1 = estimateGas("ethereum", "high", "swap", 99);
      const e2 = estimateGas("ethereum", "high", "swap", 99);
      expect(e1).toEqual(e2);
    });
  });
});
