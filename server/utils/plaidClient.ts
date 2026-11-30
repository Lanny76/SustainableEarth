import { Configuration, PlaidApi, PlaidEnvironments } from "plaid";

/** Only synthetic sandbox accounts are supported by this local prototype. */
export function getPlaidClient(): PlaidApi | undefined {
  if (!process.env.PLAID_CLIENT_ID || !process.env.PLAID_SECRET ||
      (process.env.PLAID_ENV && process.env.PLAID_ENV !== "sandbox")) return undefined;
  return new PlaidApi(new Configuration({
    basePath: PlaidEnvironments.sandbox,
    baseOptions: {
      timeout: 15000,
      headers: {
        "PLAID-CLIENT-ID": process.env.PLAID_CLIENT_ID,
        "PLAID-SECRET": process.env.PLAID_SECRET,
      },
    },
  }));
}
