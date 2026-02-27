import { describe, it, expect } from "vitest";
import {
  ChainEnum,
  UrgencyEnum,
  TxTypeEnum,
  CongestionStateEnum,
  TrendEnum,
  FreshnessMeta,
  ConfidenceScore,
} from "../../src/schemas/common.js";

describe("Common Schema Contract Tests", () => {
  describe("ChainEnum", () => {
    it("should accept all supported chains", () => {
      const chains = ["ethereum", "base", "arbitrum", "polygon", "optimism"];
      for (const chain of chains) {
        expect(ChainEnum.safeParse(chain).success).toBe(true);
      }
    });

    it("should reject unsupported chains", () => {
      expect(ChainEnum.safeParse("solana").success).toBe(false);
      expect(ChainEnum.safeParse("bitcoin").success).toBe(false);
      expect(ChainEnum.safeParse("").success).toBe(false);
    });
  });

  describe("UrgencyEnum", () => {
    it("should accept all urgency levels", () => {
      const levels = ["low", "medium", "high", "urgent"];
      for (const level of levels) {
        expect(UrgencyEnum.safeParse(level).success).toBe(true);
      }
    });

    it("should reject invalid urgency", () => {
      expect(UrgencyEnum.safeParse("critical").success).toBe(false);
    });
  });

  describe("TxTypeEnum", () => {
    it("should accept all tx types", () => {
      const types = ["transfer", "swap", "contract_deploy", "nft_mint"];
      for (const type of types) {
        expect(TxTypeEnum.safeParse(type).success).toBe(true);
      }
    });

    it("should reject invalid tx type", () => {
      expect(TxTypeEnum.safeParse("bridge").success).toBe(false);
    });
  });

  describe("CongestionStateEnum", () => {
    it("should accept all states", () => {
      const states = ["low", "moderate", "high", "critical"];
      for (const state of states) {
        expect(CongestionStateEnum.safeParse(state).success).toBe(true);
      }
    });

    it("should reject invalid state", () => {
      expect(CongestionStateEnum.safeParse("extreme").success).toBe(false);
    });
  });

  describe("TrendEnum", () => {
    it("should accept all trends", () => {
      const trends = ["rising", "falling", "stable"];
      for (const trend of trends) {
        expect(TrendEnum.safeParse(trend).success).toBe(true);
      }
    });

    it("should reject invalid trend", () => {
      expect(TrendEnum.safeParse("crashing").success).toBe(false);
    });
  });

  describe("FreshnessMeta", () => {
    it("should accept valid freshness", () => {
      const result = FreshnessMeta.safeParse({
        timestampMs: Date.now(),
        ageMs: 0,
        source: "gas-oracle",
      });
      expect(result.success).toBe(true);
    });

    it("should reject negative timestampMs", () => {
      const result = FreshnessMeta.safeParse({
        timestampMs: -1,
        ageMs: 0,
        source: "gas-oracle",
      });
      expect(result.success).toBe(false);
    });

    it("should reject empty source", () => {
      const result = FreshnessMeta.safeParse({
        timestampMs: Date.now(),
        ageMs: 0,
        source: "",
      });
      expect(result.success).toBe(false);
    });

    it("should reject negative ageMs", () => {
      const result = FreshnessMeta.safeParse({
        timestampMs: Date.now(),
        ageMs: -100,
        source: "gas-oracle",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("ConfidenceScore", () => {
    it("should accept values between 0 and 1", () => {
      expect(ConfidenceScore.safeParse(0).success).toBe(true);
      expect(ConfidenceScore.safeParse(0.5).success).toBe(true);
      expect(ConfidenceScore.safeParse(1).success).toBe(true);
    });

    it("should reject values > 1", () => {
      expect(ConfidenceScore.safeParse(1.1).success).toBe(false);
    });

    it("should reject values < 0", () => {
      expect(ConfidenceScore.safeParse(-0.1).success).toBe(false);
    });
  });
});
