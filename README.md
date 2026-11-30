# Sustainable Earth (EcoFinance)

**Best Sustainability Hack — Bitcamp 2025** · [Original Devpost submission](https://devpost.com/software/sustainable-earth-eco-finance)

Sustainable Earth is a personal finance and sustainability prototype. It connects spending data to illustrative environmental scores, category breakdowns, and suggestions for more sustainable purchases. The project was built by a four-person team at Bitcamp 2025; the v1.1 maintenance update focuses on security, maintainability, and reproducible local setup rather than adding new financial features.

## Demo

Try the dashboard with the included synthetic CSV to explore spending and estimated environmental impact. No API keys are needed for the CSV demo.

![Dashboard with sustainability estimates and spending breakdown](docs/screenshots/dashboard.png)

## Features

- Register and sign in to a local account.
- Import synthetic credit card transactions from CSV or connect a Plaid Sandbox account.
- Explore spending categories and heuristic sustainability metrics.
- Browse sustainability recommendations and optionally use Gemini-powered product search.
- Explore simulated cashback, investment profiles, and risk assessments. No real funds are moved.

## Architecture

```mermaid
flowchart LR
    subgraph Browser[Browser]
        UI["React + TypeScript"]
        Link["Plaid Link"]
        UI --> Link
    end
    subgraph Backend["Node.js / Express"]
        API["Authenticated API routes"]
        Auth["Passport + sessions"]
        Import["CSV and Plaid import handlers"]
        Score["Sustainability calculator"]
        Store[("In-memory storage")]
        Search["Eco Search handler"]
        API --> Auth
        API --> Import
        Import --> Score
        Import --> Store
        API --> Store
        API --> Search
    end
    UI <-->|HTTP / JSON| API
    Link -->|Public token| API
    Import <-->|Sandbox requests| Plaid["Plaid Sandbox"]
    Search <-->|Optional product search| Gemini["Gemini API"]
```

The Express server handles authentication, import processing, and data access. Plaid access tokens stay on the server and are scoped to the signed-in user. Gemini is an optional product-search integration, not a requirement for sustainability scoring.

| Directory | Responsibility |
| --- | --- |
| `client/src/` | React pages, reusable UI, routing and TanStack Query |
| `server/` | Express routes, Passport authentication and in-memory storage |
| `server/utils/` | CSV parsing, scoring, Plaid integration and eco search |
| `shared/schema.ts` | Shared Drizzle data definitions and Zod validation |
| `tests/` | Automated Plaid state-management tests |
| `examples/` | Synthetic CSV fixture |

The original standalone Python stock-tracker prototype (`stock_tracker.py`, `templates/`, and `attached_assets/`) is retained for historical context. It is not started by the main application and should not be exposed as a service.

## Transaction import flow

```mermaid
flowchart TD
    A["Signed-in user"] --> B{"Import method"}
    B -->|CSV upload| C["Parse CSV rows"]
    B -->|Bank connection| D["Plaid Link in Sandbox"]
    D --> E["Exchange public token on server"]
    E --> F["Fetch transactions; skip pending and duplicates"]
    F --> G["Map to common transaction fields"]
    C --> H["Process transactions and calculate heuristic scores"]
    G --> H
    H --> I["Store transactions, scores and category totals"]
    I --> J["Refresh dashboard queries"]
    J --> K["Eco-score, estimated footprint and water usage"]
    J --> L["Spending breakdown and transaction history"]
```

CSV and Plaid imports share the scoring function. The CSV path calculates metrics for the uploaded batch; the Plaid path recalculates the dashboard from stored transactions after importing new records. The estimates are illustrative, not scientifically validated measurements.

## Application screenshots

### Transaction history
![Transaction history with merchants, amounts and eco-scores](docs/screenshots/transactions.png)

### Insights
![Illustrative sustainability trends and spending analysis](docs/screenshots/insights.png)

### Bank connection
![Plaid Sandbox bank connection interface](docs/screenshots/plaid-sandbox.png)

## Local setup

Use Node.js 24 and npm. From the repository root:

```sh
npm ci
npm run dev
```

Open <http://localhost:5000>, register a test account, and import [`examples/demo-transactions.csv`](examples/demo-transactions.csv) from the dashboard. CSV and basic local account features do not require API credentials. The sample has eight fictional transactions totaling $369.50.

For optional integrations, copy `.env.example` to `.env` (PowerShell: `Copy-Item .env.example .env`; macOS/Linux: `cp .env.example .env`). Fill in only the values you need. Restart the server after changes.

| Variable | Purpose |
| --- | --- |
| `PORT` | Local server port (default 5000) |
| `SESSION_SECRET` | At least 32 characters; generated temporarily in development, required for `npm start` |
| `COOKIE_SECURE` | Leave `false` for local HTTP |
| `PLAID_CLIENT_ID`, `PLAID_SECRET` | Optional Plaid Sandbox credentials |
| `PLAID_ENV` | `sandbox` only |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Optional credentials and an available model identifier from your Google account |

Never commit `.env` or use real bank credentials. The server binds to loopback only. For a local production-build check, set `SESSION_SECRET` in `.env`, then run `npm run build` and `npm start`.

## Checks

```sh
npm run check
npm run build
npm test
npm audit
```

The tests cover per-user Plaid token isolation, transaction deduplication and concurrent-operation protection. GitHub Actions runs the type check, build and unit tests on Node.js 24. These are not a substitute for end-to-end testing with a configured Sandbox account.

## Limitations

- This is a local hackathon demo, not a production financial application. Accounts, transactions, sessions and Plaid state are in memory and reset when the server restarts.
- The CSV parser expects a simple comma-separated format with `date,merchant,category,amount` headers; quoted fields containing commas are not supported. Use the example format and avoid reimporting the same CSV.
- Eco-scores, carbon footprint and water usage are heuristic estimates, not validated measurements. Historical trend points are simulated from the latest score, and date-range controls are illustrative.
- Cashback and investments are simulations, not financial services or investment advice. AI-generated product suggestions are not independently verified.

## Team and project history

Original Bitcamp 2025 team: Yiyang Liu, Suchith Rao, Bhavesh Mantrabuddi, and Kaushal Gorla. See the [Devpost submission](https://devpost.com/software/sustainable-earth-eco-finance) for original project context and contributions. Yiyang implemented the original Plaid frontend and backend integration for transaction retrieval.

The post-hackathon maintenance update removes exposed credentials from reachable branch history, updates dependencies, improves session and Plaid user isolation, removes platform-specific tooling, and adds repeatable checks. The original authorship and project history are retained; the current maintenance work is distinct from the hackathon submission.
