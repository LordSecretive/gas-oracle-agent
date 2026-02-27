import { describe, it, expect } from "vitest";
import { calculateInclusionProbability } from "../../src/services/inclusion-calculator.js";
import { estimateGas } from "../../src/services/gas-estimator.js";
import { generateForecast } from "../../src/services/forecast-service.js";

describe("Monotonicity Quality Tests", () => {
  describe("Inclusion probability monotonicity", () => {
    it("should be monotonically non-decreasing over blocks", () => {
      const curve = calculateInclusionProbability(50, 25, 2, 20);
      for (let i = 1; i < curve.length; i++) {
        expect(curve[i].probability).toBeGreaterThanOrEqual(curve[i - 1].probability);
      }
    });

    it("should be monotonically non-decreasing for all chains", () => {
      const chains = ["ethereum", "base", "arbitrum", "polygon", "optimism"] as const;
      for (const chain of chains) {
        const estimate = estimateGas(chain, "medium", "transfer", 42);
        const curve = calculateInclusionProbability(
          estimate.recommendedMaxFee,
          estimate.baseFee,
          estimate.priorityFee,
          10,
        );
        for (let i = 1; i < curve.length; i++) {
          expect(curve[i].probability).toBeGreaterThanOrEqual(curve[i - 1].probability);
        }
      }
    });

    it("should be monotonically non-decreasing for all urgency levels", () => {
      const urgencies = ["low", "medium", "high", "urgent"] as const;
      for (const urgency of urgencies) {
        const estimate = estimateGas("ethereum", urgency, "transfer", 42);
        const curve = calculateInclusionProbability(
          estimate.recommendedMaxFee,
          estimate.baseFee,
          estimate.priorityFee,
          10,
        );
        for (let i = 1; i < curve.length; i++) {
          expect(curve[i].probability).toBeGreaterThanOrEqual(curve[i - 1].probability);
        }
      }
    });
  });

  describe("Priority fee monotonicity across urgencies", () => {
    it("should produce increasing priority fees for increasing urgency", () => {
      const urgencies = ["low", "medium", "high", "urgent"] as const;
      const fees = urgencies.map((u) => estimateGas("ethereum", u, "transfer", 42).priorityFee);
      for (let i = 1; i < fees.length; i++) {
        expect(fees[i]).toBeGreaterThan(fees[i - 1]);
      }
    });
  });

  describe("Max fee monotonicity across urgencies", () => {
    it("should produce increasing max fees for increasing urgency", () => {
      const urgencies = ["low", "medium", "high", "urgent"] as const;
      const fees = urgencies.map((u) => estimateGas("ethereum", u, "transfer", 42).recommendedMaxFee);
      for (let i = 1; i < fees.length; i++) {
        expect(fees[i]).toBeGreaterThan(fees[i - 1]);
      }
    });
  });

  describe("Forecast block number monotonicity", () => {
    it("should have strictly increasing block numbers", () => {
      const data = generateForecast("ethereum", 20, 25, 2, "stable");
      for (let i = 1; i < data.forecasts.length; i++) {
        expect(data.forecasts[i].block_number).toBeGreaterThan(
          data.forecasts[i - 1].block_number,
        );
      }
    });

    it("should have strictly increasing timestamps", () => {
      const data = generateForecast("ethereum", 20, 25, 2, "stable");
      for (let i = 1; i < data.forecasts.length; i++) {
        expect(data.forecasts[i].timestamp_est).toBeGreaterThan(
          data.forecasts[i - 1].timestamp_est,
        );
      }
    });
  });
});
