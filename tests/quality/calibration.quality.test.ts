import { describe, it, expect } from "vitest";
import { estimateGas } from "../../src/services/gas-estimator.js";
import { calculateInclusionProbability } from "../../src/services/inclusion-calculator.js";
import { analyzeCongestion, estimateWaitBlocks } from "../../src/services/congestion-analyzer.js";
import { computeConfidence } from "../../src/services/confidence.js";
import { BASE_FEE_RANGES } from "../../src/config.js";

describe("Calibration Quality Tests", () => {
  describe("Fee range calibration", () => {
    it("should produce base fees within expected ranges for all chains", () => {
      const chains = ["ethereum", "base", "arbitrum", "polygon", "optimism"] as const;
      for (const chain of chains) {
        for (let seed = 0; seed < 10; seed++) {
          const estimate = estimateGas(chain, "medium", "transfer", seed);
          expect(estimate.baseFee).toBeGreaterThanOrEqual(BASE_FEE_RANGES[chain].min);
          expect(estimate.baseFee).toBeLessThanOrEqual(BASE_FEE_RANGES[chain].max);
        }
      }
    });

    it("should have L2 base fees significantly lower than L1", () => {
      const ethEstimate = estimateGas("ethereum", "medium", "transfer", 42);
      const baseEstimate = estimateGas("base", "medium", "transfer", 42);
      expect(baseEstimate.baseFee).toBeLessThan(ethEstimate.baseFee);
    });
  });

  describe("Inclusion probability calibration", () => {
    it("should approach high probability for adequate fee within target blocks", () => {
      const estimate = estimateGas("ethereum", "high", "transfer", 42);
      const curve = calculateInclusionProbability(
        estimate.recommendedMaxFee,
        estimate.baseFee,
        estimate.priorityFee,
        5,
      );
      const atTarget = curve.find((p) => p.blocks === 5);
      expect(atTarget).toBeDefined();
      expect(atTarget!.probability).toBeGreaterThan(0.5);
    });

    it("should have lower 1-block probability than 10-block probability", () => {
      const estimate = estimateGas("ethereum", "medium", "transfer", 42);
      const curve = calculateInclusionProbability(
        estimate.recommendedMaxFee,
        estimate.baseFee,
        estimate.priorityFee,
        10,
      );
      const oneBlock = curve.find((p) => p.blocks === 1);
      const tenBlock = curve.find((p) => p.blocks === 10);
      expect(oneBlock!.probability).toBeLessThan(tenBlock!.probability);
    });

    it("should cap probability at 1.0", () => {
      const curve = calculateInclusionProbability(1000, 10, 1, 30);
      for (const point of curve) {
        expect(point.probability).toBeLessThanOrEqual(1.0);
      }
    });
  });

  describe("Cost calibration", () => {
    it("should produce reasonable USD costs for simple transfers", () => {
      const estimate = estimateGas("ethereum", "medium", "transfer", 42);
      expect(estimate.estimatedCostUsd).toBeGreaterThan(0);
      expect(estimate.estimatedCostUsd).toBeLessThan(100);
    });

    it("should have swap cost higher than transfer cost", () => {
      const transfer = estimateGas("ethereum", "medium", "transfer", 42);
      const swap = estimateGas("ethereum", "medium", "swap", 42);
      expect(swap.estimatedCostUsd).toBeGreaterThan(transfer.estimatedCostUsd);
    });

    it("should have contract_deploy as most expensive", () => {
      const txTypes = ["transfer", "swap", "nft_mint"] as const;
      const deploy = estimateGas("ethereum", "medium", "contract_deploy", 42);
      for (const type of txTypes) {
        const other = estimateGas("ethereum", "medium", type, 42);
        expect(deploy.estimatedCostUsd).toBeGreaterThan(other.estimatedCostUsd);
      }
    });
  });

  describe("Congestion calibration", () => {
    it("should produce valid congestion states", () => {
      const validStates = ["low", "moderate", "high", "critical"];
      for (let seed = 0; seed < 10; seed++) {
        const data = analyzeCongestion("ethereum", seed);
        expect(validStates).toContain(data.congestionState);
      }
    });

    it("should have wait blocks increase with congestion severity", () => {
      const low = estimateWaitBlocks("low");
      const critical = estimateWaitBlocks("critical");
      expect(critical.medium).toBeGreaterThan(low.medium);
    });
  });

  describe("Confidence calibration", () => {
    it("should produce confidence between 0 and 1", () => {
      for (let age = 0; age < 120_000; age += 10_000) {
        for (let points = 0; points <= 10; points++) {
          const c = computeConfidence(age, points);
          expect(c).toBeGreaterThanOrEqual(0);
          expect(c).toBeLessThanOrEqual(1);
        }
      }
    });

    it("should produce maximum confidence for fresh data with many points", () => {
      const c = computeConfidence(0, 10);
      expect(c).toBe(1);
    });
  });
});
