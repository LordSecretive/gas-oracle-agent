import { describe, it, expect, beforeEach } from "vitest";
import { createTestApp } from "../helpers/test-app.js";
import type { Hono } from "hono";

describe("Health Endpoint Integration Tests", () => {
  let app: Hono;

  beforeEach(() => {
    app = createTestApp();
  });

  it("should return 200 on health check", async () => {
    const res = await app.request("/health");
    expect(res.status).toBe(200);
  });

  it("should return status ok", async () => {
    const res = await app.request("/health");
    const body = await res.json();
    expect(body.status).toBe("ok");
  });

  it("should include timestamp", async () => {
    const res = await app.request("/health");
    const body = await res.json();
    expect(body.timestamp).toBeGreaterThan(0);
  });
});
