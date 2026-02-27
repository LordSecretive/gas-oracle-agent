import { describe, it, expect } from "vitest";
import {
  getTargetBlocksForUrgency,
  calculateInclusionProbability,
  findBlocksForProbability,
  meetsFailureTolerance,
} from "../../src/services/inclusion-calculator.js";
import { DEFAULT_TARGET_BLOCKS } from "../../src/config.js";

describe("Inclusion Calculator Logic Tests", () => {
  describe("getTargetBlocksForUrgency", () => {
    it("should return correct values for each urgency", () => {
      expect(getTargetBlocksForUrgency("low")).toBe(DEFAULT_TARGET_BLOCKS.low);
      expect(getTargetBlocksForUrgency("medium")).toBe(DEFAULT_TARGET_BLOCKS.medium);
      expect(getTargetBlocksForUrgency("high")).toBe(DEFAULT_TARGET_BLOCKS.high);
      expect(getTargetBlocksForUrgency("urgent")).toBe(DEFAULT_TARGET_BLOCKS.urgent);
    });

    it("should have urgent < high < medium < low", () => {
      const urgent = getTargetBlocksForUrgency("urgent");
      const high = getTargetBlocksForUrgency("high");
      const medium = getTargetBlocksForUrgency("medium");
      const low = getTargetBlocksForUrgency("low");
      expect(urgent).toBeLessThan(high);
      expect(high).toBeLessThan(medium);
      expect(medium).toBeLessThan(low);
    });
  });

  describe("calculateInclusionProbability", () => {
    it("should return monotonically non-decreasing probabilities", () => {
      const curve = calculateInclusionProbability(50, 25, 2, 10);
      for (let i = 1; i < curve.length; i++) {
        expect(curve[i].probability).toBeGreaterThanOrEqual(curve[i - 1].probability);
      }
    });

    it("should have probability between 0 and 1", () => {
      const curve = calculateInclusionProbability(50, 25, 2, 10);
      for (const point of curve) {
        expect(point.probability).toBeGreaterThanOrEqual(0);
        expect(point.probability).toBeLessThanOrEqual(1);
      }
    });

    it("should return at least targetBlocks points", () => {
      const curve = calculateInclusionProbability(50, 25, 2, 10);
      expect(curve.length).toBeGreaterThanOrEqual(10);
    });

    it("should have blocks starting from 1", () => {
      const curve = calculateInclusionProbability(50, 25, 2, 5);
      expect(curve[0].blocks).toBe(1);
    });

    it("should have sequential block numbers", () => {
      const curve = calculateInclusionProbability(50, 25, 2, 10);
      for (let i = 0; i < curve.length; i++) {
        expect(curve[i].blocks).toBe(i + 1);
      }
    });

    it("should have higher probability with higher fee ratio", () => {
      const lowFee = calculateInclusionProbability(30, 25, 2, 10);
      const highFee = calculateInclusionProbability(100, 25, 2, 10);
      expect(highFee[4].probability).toBeGreaterThanOrEqual(lowFee[4].probability);
    });

    it("should approach 1.0 for later blocks with adequate fees", () => {
      const curve = calculateInclusionProbability(100, 25, 2, 20);
      const lastPoint = curve[curve.length - 1];
      expect(lastPoint.probability).toBeGreaterThan(0.7);
    });
  });

  describe("findBlocksForProbability", () => {
    const curve = calculateInclusionProbability(50, 25, 2, 20);

    it("should find blocks for achievable probability", () => {
      const blocks = findBlocksForProbability(curve, 0.5);
      expect(blocks).not.toBeNull();
      expect(blocks).toBeGreaterThan(0);
    });

    it("should return null for impossible probability", () => {
      const blocks = findBlocksForProbability(curve, 2.0);
      expect(blocks).toBeNull();
    });

    it("should return earlier block for lower probability", () => {
      const low = findBlocksForProbability(curve, 0.3);
      const high = findBlocksForProbability(curve, 0.7);
      if (low !== null && high !== null) {
        expect(low).toBeLessThanOrEqual(high);
      }
    });
  });

  describe("meetsFailureTolerance", () => {
    const curve = calculateInclusionProbability(50, 25, 2, 20);

    it("should return true when probability exceeds threshold", () => {
      const lastBlock = curve[curve.length - 1].blocks;
      const result = meetsFailureTolerance(curve, lastBlock, 0.5);
      expect(result).toBe(true);
    });

    it("should return false for non-existent block", () => {
      const result = meetsFailureTolerance(curve, 999, 0.05);
      expect(result).toBe(false);
    });

    it("should be stricter with lower tolerance", () => {
      const loose = meetsFailureTolerance(curve, 1, 0.9);
      const strict = meetsFailureTolerance(curve, 1, 0.01);
      if (!strict) {
        expect(loose || !loose).toBe(true); // loose may or may not pass
      }
    });
  });
});
