import { Router, type Request, type Response } from "express";
import { CountryCode, Products, type Transaction as PlaidTransaction } from "plaid";
import { z } from "zod";
import { getPlaidClient } from "./plaidClient";
import { PlaidState } from "./plaidState";
import { processTransactions } from "./sustainabilityCalculator";
import { storage } from "../storage";

const plaidRouter = Router();
const state = new PlaidState();

// Passport has already populated req.user; never accept a user ID from the request body.
plaidRouter.use((req, res, next) => {
  if (!req.isAuthenticated() || !req.user) return res.status(401).json({ error: "Authentication required" });
  next();
});

plaidRouter.post("/create_link_token", async (req, res) => {
  const client = getPlaidClient();
  if (!client) return res.status(503).json({ error: "Plaid sandbox is not configured" });
  try {
    const response = await client.linkTokenCreate({
      user: { client_user_id: String(req.user!.id) },
      client_name: "Sustainable Earth (Sandbox)",
      products: [Products.Transactions],
      country_codes: [CountryCode.Us],
      language: "en",
    });
    res.json({ link_token: response.data.link_token });
  } catch {
    res.status(502).json({ error: "Unable to create a sandbox link token" });
  }
});

plaidRouter.post("/exchange_public_token", async (req, res) => {
  const client = getPlaidClient();
  if (!client) return res.status(503).json({ error: "Plaid sandbox is not configured" });
  const parsed = z.object({ public_token: z.string().min(1).max(512) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid public token" });
  const userId = req.user!.id;
  try {
    const exchanged = await state.exclusive(userId, async () => {
      const response = await client.itemPublicTokenExchange(parsed.data);
      state.setToken(userId, response.data.access_token);
      return true;
    });
    if (!exchanged) return res.status(409).json({ error: "Another bank operation is in progress" });
    res.json({ success: true });
  } catch {
    res.status(502).json({ error: "Unable to exchange sandbox token" });
  }
});

plaidRouter.get("/accounts", async (req, res) => {
  const token = state.getToken(req.user!.id);
  if (!token) return res.status(400).json({ error: "Connect a sandbox account first" });
  const client = getPlaidClient();
  if (!client) return res.status(503).json({ error: "Plaid sandbox is not configured" });
  try {
    const response = await client.accountsGet({ access_token: token });
    res.json({ accounts: response.data.accounts.map(account => ({ account_id: account.account_id, name: account.name, type: account.type })) });
  } catch {
    res.status(502).json({ error: "Unable to retrieve sandbox accounts" });
  }
});

// Importing changes application state, so it is a POST rather than a GET.
plaidRouter.post("/transactions/import", async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const client = getPlaidClient();
  if (!client) return res.status(503).json({ error: "Plaid sandbox is not configured" });
  try {
    const result = await state.exclusive(userId, async () => {
      const token = state.getToken(userId);
      if (!token) return { status: 400, body: { error: "Connect a sandbox account first" } };
      const now = new Date();
      const start = new Date(now.getTime() - 30 * 86400000).toISOString().slice(0, 10);
      const end = now.toISOString().slice(0, 10);
      const transactions: PlaidTransaction[] = [];
      // Bound the request size and skip pending transactions, whose IDs may change.
      for (let offset = 0; offset < 1000;) {
        const response = await client.transactionsGet({ access_token: token, start_date: start, end_date: end, options: { count: 100, offset } });
        const page = response.data.transactions;
        transactions.push(...page);
        offset += page.length;
        if (!page.length || offset >= response.data.total_transactions) break;
        if (offset >= 1000) return { status: 422, body: { error: "Too many transactions for this demo import" } };
      }
      const fresh = state.unimported(userId, transactions.filter(tx => !tx.pending && tx.amount > 0));
      if (fresh.length) {
        const rows = fresh.map(tx => ({ date: tx.date, merchant: tx.merchant_name || tx.name, category: tx.personal_finance_category?.primary || tx.category?.[0] || "Unknown", amount: String(tx.amount) }));
        const processed = processTransactions(rows, userId);
        await storage.createTransactions(processed.transactions);
        state.markImported(userId, fresh.map(tx => tx.transaction_id));
        // Recompute the dashboard from all stored spending, rather than only the new batch.
        const all = await storage.getTransactions(userId);
        const snapshot = processTransactions(all.map(tx => ({ date: tx.date.toISOString(), merchant: tx.merchant, category: tx.category, amount: String(tx.amount) })), userId);
        await storage.createSustainabilityScore(snapshot.sustainabilityScore);
        await storage.replaceCategoryBreakdowns(userId, snapshot.categoryBreakdowns);
      }
      return { status: 200, body: { importedCount: fresh.length } };
    });
    if (!result) return res.status(409).json({ error: "Another bank operation is in progress" });
    res.status(result.status).json(result.body);
  } catch {
    res.status(502).json({ error: "Unable to import sandbox transactions; try again shortly" });
  }
});

export default plaidRouter;
