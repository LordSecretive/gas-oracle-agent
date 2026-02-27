import { describe, it, expect } from "vitest";
import { ForecastInput, ForecastOutput, ForecastPoint } from "../../src/schemas/forecast.js";

describe("Forecast Contract Tests", () => {
  describe("ForecastInput schema", () => {
    it("should accept valid input with all fields", () => {
      const result = ForecastInput.safeParse({
        chain: "ethereum",
        blocks: 20,
        granularity: "block",
      });
      expect(result.success).toBe(true);
    });

    it("should accept minimal input with only chain", () => {
      const result = ForecastInput.safeParse({ chain: "base" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.blocks).toBe(10);
        expect(result.data.granularity).toBe("block");
      }
    });

    it("should reject missing chain", () => {
      const result = ForecastInput.safeParse({ blocks: 10 });
      expect(result.success).toBe(false);
    });

    it("should reject invalid chain", () => {
      const result = ForecastInput.safeParse({ chain: "avalanche" });
      expect(result.success).toBe(false);
    });

    it("should reject blocks > 100", () => {
      const result = ForecastInput.safeParse({ chain: "ethereum", blocks: 101 });
      expect(result.success).toBe(false);
    });

    it("should reject blocks < 1", () => {
      const result = ForecastInput.safeParse({ chain: "ethereum", blocks: 0 });
      expect(result.success).toBe(false);
    });

    it("should reject invalid granularity", () => {
      const result = ForecastInput.safeParse({ chain: "ethereum", granularity: "hour" });
      expect(result.success).toBe(false);
    });

    it("should accept minute granularity", () => {
      const result = ForecastInput.safeParse({ chain: "ethereum", granularity: "minute" });
      expect(result.success).toBe(true);
    });

    it("should coerce string blocks to number", () => {
      const result = ForecastInput.safeParse({ chain: "ethereum", blocks: "15" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.blocks).toBe(15);
      }
    });

    it("should accept all supported chains", () => {
      const chains = ["ethereum", "base", "arbitrum", "polygon", "optimism"];
      for (const chain of chains) {
        const result = ForecastInput.safeParse({ chain });
        expect(result.success).toBe(true);
      }
    });
  });

  describe("ForecastOutput schema", () => {
    const validOutput = {
      chain: "ethereum",
      current_block: 19500000,
      forecasts: [
        {
          block_number: 19500001,
          timestamp_est: 1709000000,
          base_fee_gwei: 25.5,
          priority_fee_gwei: 2.0,
          congestion_level: "moderate",
        },
      ],
      trend: "stable",
      confidence: 0.9,
      freshness: { timestampMs: Date.now(), ageMs: 0, source: "gas-oracle" },
    };

    it("should accept valid output", () => {
      const result = ForecastOutput.safeParse(validOutput);
      expect(result.success).toBe(true);
    });

    it("should reject output missing forecasts", () => {
      const { forecasts, ...incomplete } = validOutput;
      const result = ForecastOutput.safeParse(incomplete);
      expect(result.success).toBe(false);
    });

    it("should reject empty forecasts array", () => {
      const result = ForecastOutput.safeParse({ ...validOutput, forecasts: [] });
      expect(result.success).toBe(false);
    });

    it("should reject invalid trend", () => {
      const result = ForecastOutput.safeParse({ ...validOutput, trend: "skyrocketing" });
      expect(result.success).toBe(false);
    });

    it("should accept all trend values", () => {
      for (const trend of ["rising", "falling", "stable"]) {
        const result = ForecastOutput.safeParse({ ...validOutput, trend });
        expect(result.success).toBe(true);
      }
    });
  });

  describe("ForecastPoint schema", () => {
    it("should accept valid forecast point", () => {
      const result = ForecastPoint.safeParse({
        block_number: 19500001,
        timestamp_est: 1709000000,
        base_fee_gwei: 25.5,
        priority_fee_gwei: 2.0,
        congestion_level: "moderate",
      });
      expect(result.success).toBe(true);
    });

    it("should reject negative base_fee_gwei", () => {
      const result = ForecastPoint.safeParse({
        block_number: 19500001,
        timestamp_est: 1709000000,
        base_fee_gwei: -1,
        priority_fee_gwei: 2.0,
        congestion_level: "moderate",
      });
      expect(result.success).toBe(false);
    });

    it("should reject invalid congestion level", () => {
      const result = ForecastPoint.safeParse({
        block_number: 19500001,
        timestamp_est: 1709000000,
        base_fee_gwei: 25.5,
        priority_fee_gwei: 2.0,
        congestion_level: "extreme",
      });
      expect(result.success).toBe(false);
    });

    it("should accept all congestion levels", () => {
      for (const level of ["low", "moderate", "high", "critical"]) {
        const result = ForecastPoint.safeParse({
          block_number: 19500001,
          timestamp_est: 1709000000,
          base_fee_gwei: 25.5,
          priority_fee_gwei: 2.0,
          congestion_level: level,
        });
        expect(result.success).toBe(true);
      }
    });
  });
});
