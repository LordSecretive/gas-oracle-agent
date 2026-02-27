import { Hono } from "hono";
import { handleQuote } from "../../src/handlers/quote.js";
import { handleForecast } from "../../src/handlers/forecast.js";
import { handleCongestion } from "../../src/handlers/congestion.js";

export function createTestApp(): Hono {
  const app = new Hono();
  app.get("/v1/gas/quote", handleQuote);
  app.get("/v1/gas/forecast", handleForecast);
  app.get("/v1/gas/congestion", handleCongestion);
  app.get("/health", (c) => c.json({ status: "ok", timestamp: Date.now() }));
  return app;
}
