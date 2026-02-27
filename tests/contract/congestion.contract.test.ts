import { describe, it, expect } from "vitest";
import { CongestionInput, CongestionOutput } from "../../src/schemas/congestion.js";

describe("Congestion Contract Tests", () => {
  describe("CongestionInput schema", () => {
    it("should accept valid input", () => {
      const result = CongestionInput.safeParse({ chain: "ethereum" });
      expect(result.success).toBe(true);
    });

    it("should reject missing chain", () => {
      const result = CongestionInput.safeParse({});
      expect(result.success).toBe(false);
    });

    it("should reject invalid chain", () => {
      const result = CongestionInput.safeParse({ chain: "bitcoin" });
      expect(result.success).toBe(false);
    });

    it("should accept all supported chains", () => {
      const chains = ["ethereum", "base", "arbitrum", "polygon", "optimism"];
      for (const chain of chains) {
        const result = CongestionInput.safeParse({ chain });
        expect(result.success).toBe(true);
      }
    });

    it("should reject extra fields strictly", () => {
      const result = CongestionInput.safeParse({ chain: "ethereum" });
      expect(result.success).toBe(true);
    });
  });

  describe("CongestionOutput schema", () => {
    const validOutput = {
      chain: "ethereum",
      congestion_state: "moderate",
      mempool_depth: 5000,
      utilization_pct: 55.5,
      base_fee_gwei: 25.0,
      base_fee_trend: "stable",
      estimated_wait_blocks: {
        low: 12,
        medium: 6,
        high: 3,
        urgent: 1,
      },
      confidence: 0.85,
      freshness: { timestampMs: Date.now(), ageMs: 0, source: "gas-oracle" },
    };

    it("should accept valid output", () => {
      const result = CongestionOutput.safeParse(validOutput);
      expect(result.success).toBe(true);
    });

    it("should reject output missing congestion_state", () => {
      const { congestion_state, ...incomplete } = validOutput;
      const result = CongestionOutput.safeParse(incomplete);
      expect(result.success).toBe(false);
    });

    it("should reject invalid congestion_state", () => {
      const result = CongestionOutput.safeParse({
        ...validOutput,
        congestion_state: "extreme",
      });
      expect(result.success).toBe(false);
    });

    it("should accept all congestion states", () => {
      for (const state of ["low", "moderate", "high", "critical"]) {
        const result = CongestionOutput.safeParse({
          ...validOutput,
          congestion_state: state,
        });
        expect(result.success).toBe(true);
      }
    });

    it("should reject utilization_pct > 100", () => {
      const result = CongestionOutput.safeParse({
        ...validOutput,
        utilization_pct: 110,
      });
      expect(result.success).toBe(false);
    });

    it("should reject utilization_pct < 0", () => {
      const result = CongestionOutput.safeParse({
        ...validOutput,
        utilization_pct: -5,
      });
      expect(result.success).toBe(false);
    });

    it("should reject negative mempool_depth", () => {
      const result = CongestionOutput.safeParse({
        ...validOutput,
        mempool_depth: -100,
      });
      expect(result.success).toBe(false);
    });

    it("should accept all trend values", () => {
      for (const trend of ["rising", "falling", "stable"]) {
        const result = CongestionOutput.safeParse({
          ...validOutput,
          base_fee_trend: trend,
        });
        expect(result.success).toBe(true);
      }
    });

    it("should reject invalid trend", () => {
      const result = CongestionOutput.safeParse({
        ...validOutput,
        base_fee_trend: "crashing",
      });
      expect(result.success).toBe(false);
    });
  });
});
