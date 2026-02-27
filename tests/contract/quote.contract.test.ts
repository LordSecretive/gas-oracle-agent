import { describe, it, expect } from "vitest";
import { QuoteInput, QuoteOutput, InclusionPoint } from "../../src/schemas/quote.js";

describe("Quote Contract Tests", () => {
  describe("QuoteInput schema", () => {
    it("should accept valid input with all fields", () => {
      const input = {
        chain: "ethereum",
        urgency: "high",
        txType: "swap",
        targetBlocks: 5,
        recentFailureTolerance: 0.1,
      };
      const result = QuoteInput.safeParse(input);
      expect(result.success).toBe(true);
    });

    it("should accept minimal input with only chain", () => {
      const result = QuoteInput.safeParse({ chain: "ethereum" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.urgency).toBe("medium");
        expect(result.data.txType).toBe("transfer");
        expect(result.data.recentFailureTolerance).toBe(0.05);
      }
    });

    it("should reject missing chain", () => {
      const result = QuoteInput.safeParse({ urgency: "high" });
      expect(result.success).toBe(false);
    });

    it("should reject invalid chain", () => {
      const result = QuoteInput.safeParse({ chain: "solana" });
      expect(result.success).toBe(false);
    });

    it("should reject invalid urgency", () => {
      const result = QuoteInput.safeParse({ chain: "ethereum", urgency: "super_fast" });
      expect(result.success).toBe(false);
    });

    it("should reject invalid txType", () => {
      const result = QuoteInput.safeParse({ chain: "ethereum", txType: "bridge" });
      expect(result.success).toBe(false);
    });

    it("should reject negative targetBlocks", () => {
      const result = QuoteInput.safeParse({ chain: "ethereum", targetBlocks: -1 });
      expect(result.success).toBe(false);
    });

    it("should reject recentFailureTolerance > 1", () => {
      const result = QuoteInput.safeParse({ chain: "ethereum", recentFailureTolerance: 1.5 });
      expect(result.success).toBe(false);
    });

    it("should reject recentFailureTolerance < 0", () => {
      const result = QuoteInput.safeParse({ chain: "ethereum", recentFailureTolerance: -0.1 });
      expect(result.success).toBe(false);
    });

    it("should accept all supported chains", () => {
      const chains = ["ethereum", "base", "arbitrum", "polygon", "optimism"];
      for (const chain of chains) {
        const result = QuoteInput.safeParse({ chain });
        expect(result.success).toBe(true);
      }
    });

    it("should accept all urgency levels", () => {
      const levels = ["low", "medium", "high", "urgent"];
      for (const urgency of levels) {
        const result = QuoteInput.safeParse({ chain: "ethereum", urgency });
        expect(result.success).toBe(true);
      }
    });

    it("should accept all tx types", () => {
      const types = ["transfer", "swap", "contract_deploy", "nft_mint"];
      for (const txType of types) {
        const result = QuoteInput.safeParse({ chain: "ethereum", txType });
        expect(result.success).toBe(true);
      }
    });

    it("should coerce string targetBlocks to number", () => {
      const result = QuoteInput.safeParse({ chain: "ethereum", targetBlocks: "5" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.targetBlocks).toBe(5);
      }
    });
  });

  describe("QuoteOutput schema", () => {
    const validOutput = {
      chain: "ethereum",
      txType: "transfer",
      urgency: "medium",
      recommended_max_fee: 37.5,
      priority_fee: 2.0,
      base_fee: 25.0,
      inclusion_probability_curve: [
        { blocks: 1, probability: 0.6 },
        { blocks: 5, probability: 0.95 },
      ],
      estimated_cost_usd: 1.97,
      estimated_gas_units: 21000,
      confidence: 0.85,
      freshness: { timestampMs: Date.now(), ageMs: 0, source: "gas-oracle" },
    };

    it("should accept valid output", () => {
      const result = QuoteOutput.safeParse(validOutput);
      expect(result.success).toBe(true);
    });

    it("should reject output missing required fields", () => {
      const { recommended_max_fee, ...incomplete } = validOutput;
      const result = QuoteOutput.safeParse(incomplete);
      expect(result.success).toBe(false);
    });

    it("should reject confidence > 1", () => {
      const result = QuoteOutput.safeParse({ ...validOutput, confidence: 1.5 });
      expect(result.success).toBe(false);
    });

    it("should reject negative fees", () => {
      const result = QuoteOutput.safeParse({ ...validOutput, recommended_max_fee: -1 });
      expect(result.success).toBe(false);
    });

    it("should require at least one inclusion point", () => {
      const result = QuoteOutput.safeParse({
        ...validOutput,
        inclusion_probability_curve: [],
      });
      expect(result.success).toBe(false);
    });
  });

  describe("InclusionPoint schema", () => {
    it("should accept valid point", () => {
      const result = InclusionPoint.safeParse({ blocks: 1, probability: 0.95 });
      expect(result.success).toBe(true);
    });

    it("should reject probability > 1", () => {
      const result = InclusionPoint.safeParse({ blocks: 1, probability: 1.5 });
      expect(result.success).toBe(false);
    });

    it("should reject probability < 0", () => {
      const result = InclusionPoint.safeParse({ blocks: 1, probability: -0.1 });
      expect(result.success).toBe(false);
    });

    it("should reject non-positive blocks", () => {
      const result = InclusionPoint.safeParse({ blocks: 0, probability: 0.5 });
      expect(result.success).toBe(false);
    });
  });
});
