import { createAgentApp } from "@lucid-agents/hono";
import { createAgent } from "@lucid-agents/core";
import { http } from "@lucid-agents/http";
import { payments, paymentsFromEnv } from "@lucid-agents/payments";
import { handleQuote } from "../handlers/quote.js";
import { handleForecast } from "../handlers/forecast.js";
import { handleCongestion } from "../handlers/congestion.js";

const agent = await createAgent({
  name: process.env.AGENT_NAME ?? "gas-oracle-agent",
  version: process.env.AGENT_VERSION ?? "1.0.0",
  description:
    "Real-time gas and inclusion probability oracle selling chain-specific fee recommendations with inclusion probability by latency target.",
})
  .use(http())
  .use(payments({ config: paymentsFromEnv() }))
  .build();

const { app } = await createAgentApp(agent);

// Gas oracle endpoints
app.get("/v1/gas/quote", handleQuote);
app.get("/v1/gas/forecast", handleForecast);
app.get("/v1/gas/congestion", handleCongestion);

// Health check
app.get("/health", (c) => c.json({ status: "ok", timestamp: Date.now() }));

export { app };
