import { describe, it, expect, beforeEach } from "vitest";
import { createTestApp } from "../helpers/test-app.js";
import type { Hono } from "hono";
import { ENDPOINT_PRICES } from "../../src/config.js";

describe("Paywall Quality Tests", () => {
  let app: Hono;

  beforeEach(() => {
    app = createTestApp();
  });

  describe("Endpoint pricing configuration", () => {
    it("should have quote price configured", () => {
      expect(ENDPOINT_PRICES.quote).toBeGreaterThan(0);
    });

    it("should have forecast price configured", () => {
      expect(ENDPOINT_PRICES.forecast).toBeGreaterThan(0);
    });

    it("should have congestion price configured", () => {
      expect(ENDPOINT_PRICES.congestion).toBeGreaterThan(0);
    });

    it("should have forecast more expensive than quote", () => {
      expect(ENDPOINT_PRICES.forecast).toBeGreaterThan(ENDPOINT_PRICES.quote);
    });
  });

  describe("Paid endpoint behavior", () => {
    it("should return valid data for quote endpoint (test mode)", async () => {
      const res = await app.request("/v1/gas/quote?chain=ethereum");
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.recommended_max_fee).toBeDefined();
    });

    it("should return valid data for forecast endpoint (test mode)", async () => {
      const res = await app.request("/v1/gas/forecast?chain=ethereum");
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.forecasts).toBeDefined();
    });

    it("should return valid data for congestion endpoint (test mode)", async () => {
      const res = await app.request("/v1/gas/congestion?chain=ethereum");
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.congestion_state).toBeDefined();
    });
  });

  describe("Error responses for paid endpoints", () => {
    it("should return error envelope for bad quote request", async () => {
      const res = await app.request("/v1/gas/quote");
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toBeDefined();
      expect(body.error.code).toBe(400);
    });

    it("should return error envelope for bad forecast request", async () => {
      const res = await app.request("/v1/gas/forecast");
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toBeDefined();
    });

    it("should return error envelope for bad congestion request", async () => {
      const res = await app.request("/v1/gas/congestion");
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toBeDefined();
    });
  });
});
