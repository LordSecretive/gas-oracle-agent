# Gas Oracle Agent

Real-time gas and inclusion probability oracle selling chain-specific fee recommendations with inclusion probability by latency target.

Built as a [Lucid Agent](https://www.npmjs.com/package/@lucid-agents/core) with paid HTTP endpoints (x402 pattern).

## Endpoints

### `GET /v1/gas/quote`

Fee recommendations with inclusion probability curve.

**Parameters:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `chain` | string | *required* | `ethereum`, `base`, `arbitrum`, `polygon`, `optimism` |
| `urgency` | string | `medium` | `low`, `medium`, `high`, `urgent` |
| `txType` | string | `transfer` | `transfer`, `swap`, `contract_deploy`, `nft_mint` |
| `targetBlocks` | number | auto | Override target blocks for inclusion |
| `recentFailureTolerance` | number | `0.05` | Acceptable failure probability (0-1) |

**Example:**

```
GET /v1/gas/quote?chain=ethereum&urgency=high&txType=swap
```

```json
{
  "chain": "ethereum",
  "txType": "swap",
  "urgency": "high",
  "recommended_max_fee": 78.5,
  "priority_fee": 3.0,
  "base_fee": 25.2,
  "inclusion_probability_curve": [
    { "blocks": 1, "probability": 0.42 },
    { "blocks": 5, "probability": 0.89 },
    { "blocks": 10, "probability": 0.98 }
  ],
  "estimated_cost_usd": 29.44,
  "estimated_gas_units": 150000,
  "confidence": 0.95,
  "freshness": { "timestampMs": 1709000000, "ageMs": 0, "source": "gas-oracle" }
}
```

### `GET /v1/gas/forecast`

Predict future gas prices for upcoming blocks.

**Parameters:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `chain` | string | *required* | Target chain |
| `blocks` | number | `10` | Number of blocks to forecast (1-100) |
| `granularity` | string | `block` | `block` or `minute` |

**Example:**

```
GET /v1/gas/forecast?chain=ethereum&blocks=5
```

```json
{
  "chain": "ethereum",
  "current_block": 19500000,
  "forecasts": [
    {
      "block_number": 19500001,
      "timestamp_est": 1709000012,
      "base_fee_gwei": 25.6,
      "priority_fee_gwei": 2.0,
      "congestion_level": "moderate"
    }
  ],
  "trend": "stable",
  "confidence": 0.92,
  "freshness": { "timestampMs": 1709000000, "ageMs": 0, "source": "gas-oracle" }
}
```

### `GET /v1/gas/congestion`

Real-time network congestion state.

**Parameters:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `chain` | string | *required* | Target chain |

**Example:**

```
GET /v1/gas/congestion?chain=ethereum
```

```json
{
  "chain": "ethereum",
  "congestion_state": "moderate",
  "mempool_depth": 5000,
  "utilization_pct": 55.5,
  "base_fee_gwei": 25.0,
  "base_fee_trend": "stable",
  "estimated_wait_blocks": {
    "low": 12,
    "medium": 6,
    "high": 3,
    "urgent": 1
  },
  "confidence": 0.85,
  "freshness": { "timestampMs": 1709000000, "ageMs": 0, "source": "gas-oracle" }
}
```

### `GET /health`

Health check endpoint.

## Supported Chains

- Ethereum (L1)
- Base (L2)
- Arbitrum (L2)
- Polygon
- Optimism (L2)

## Setup

```bash
npm install
```

## Running Tests

```bash
npm test                    # Run all tests
npm run test:contract       # Contract tests only
npm run test:logic          # Logic tests only
npm run test:integration    # Integration tests only
npm run test:quality        # Quality tests only
```

## Test Coverage

- **281 tests** across 19 test files
- **Contract tests** (84): Schema validation, error envelopes, input/output contracts
- **Logic tests** (116): Gas estimation, inclusion probability, congestion analysis, caching, confidence scoring
- **Integration tests** (39): Full endpoint handler tests with Hono
- **Quality tests** (42): Freshness, monotonicity, calibration, paywall behavior

## Running the Agent

```bash
bun run dev    # Development mode (requires bun)
bun run start  # Production mode
```

## Configuration

Copy `.env.example` to `.env` and set:

- `AGENT_NAME` - Agent display name
- `AGENT_VERSION` - Version string
- `PRIVATE_KEY` - Wallet private key for payments
- `CACHE_TTL_MS` - Cache TTL in milliseconds (default: 15000)

## Pricing

| Endpoint | Price |
|----------|-------|
| `/v1/gas/quote` | $0.05 |
| `/v1/gas/forecast` | $0.10 |
| `/v1/gas/congestion` | $0.05 |

## Architecture

```
src/
  config.ts              # Chain configs, pricing, constants
  schemas/
    common.ts            # Shared enums and types (Zod v4)
    quote.ts             # Quote endpoint schemas
    forecast.ts          # Forecast endpoint schemas
    congestion.ts        # Congestion endpoint schemas
  services/
    cache.ts             # Generic TTL cache
    gas-estimator.ts     # Base fee, priority fee, max fee calculation
    inclusion-calculator.ts  # Inclusion probability curves
    congestion-analyzer.ts   # Congestion state analysis
    forecast-service.ts  # Block-ahead gas forecasting
    confidence.ts        # Confidence scoring and freshness
  handlers/
    quote.ts             # Quote endpoint handler
    forecast.ts          # Forecast endpoint handler
    congestion.ts        # Congestion endpoint handler
  utils/
    errors.ts            # Structured error envelopes
  lib/
    agent.ts             # Lucid agent composition
  index.ts               # Server entry point
tests/
  contract/              # Schema and contract tests
  logic/                 # Business logic unit tests
  integration/           # Full handler integration tests
  quality/               # Freshness, monotonicity, calibration tests
  helpers/               # Test utilities
```

## TaskMarket

- **Task ID:** `0xfa39926bffd839fe742a76772fda159b649f88c82d303abb045edea545818815`
- **GitHub Issue:** [daydreamsai/lucid-agents#178](https://github.com/daydreamsai/lucid-agents/issues/178)
