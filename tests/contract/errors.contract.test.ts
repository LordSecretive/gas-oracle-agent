import { describe, it, expect } from "vitest";
import { ErrorEnvelope, makeError, badRequest, notFound, paymentRequired, serverError } from "../../src/utils/errors.js";

describe("Error Envelope Contract Tests", () => {
  describe("ErrorEnvelope schema", () => {
    it("should accept valid error envelope", () => {
      const result = ErrorEnvelope.safeParse({
        error: { code: 400, message: "Bad request" },
      });
      expect(result.success).toBe(true);
    });

    it("should accept error with details", () => {
      const result = ErrorEnvelope.safeParse({
        error: { code: 400, message: "Validation failed", details: [{ field: "chain" }] },
      });
      expect(result.success).toBe(true);
    });

    it("should reject missing error code", () => {
      const result = ErrorEnvelope.safeParse({
        error: { message: "Bad request" },
      });
      expect(result.success).toBe(false);
    });

    it("should reject missing error message", () => {
      const result = ErrorEnvelope.safeParse({
        error: { code: 400 },
      });
      expect(result.success).toBe(false);
    });

    it("should reject empty message", () => {
      const result = ErrorEnvelope.safeParse({
        error: { code: 400, message: "" },
      });
      expect(result.success).toBe(false);
    });
  });

  describe("Error factory functions", () => {
    it("makeError should produce valid envelope", () => {
      const err = makeError(500, "Server error");
      const result = ErrorEnvelope.safeParse(err);
      expect(result.success).toBe(true);
      expect(err.error.code).toBe(500);
      expect(err.error.message).toBe("Server error");
    });

    it("makeError should include details when provided", () => {
      const err = makeError(400, "Bad request", { field: "chain" });
      expect(err.error.details).toEqual({ field: "chain" });
    });

    it("makeError should exclude details when not provided", () => {
      const err = makeError(400, "Bad request");
      expect(err.error).not.toHaveProperty("details");
    });

    it("badRequest should produce 400 code", () => {
      const err = badRequest("Invalid input");
      expect(err.error.code).toBe(400);
    });

    it("notFound should produce 404 code", () => {
      const err = notFound("Not found");
      expect(err.error.code).toBe(404);
    });

    it("paymentRequired should produce 402 code", () => {
      const err = paymentRequired("Payment required");
      expect(err.error.code).toBe(402);
    });

    it("serverError should produce 500 code", () => {
      const err = serverError("Internal error");
      expect(err.error.code).toBe(500);
    });
  });
});
