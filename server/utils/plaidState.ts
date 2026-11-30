/** Ephemeral sandbox state, partitioned by authenticated application user. */
export class PlaidState {
  private connections = new Map<number, string>();
  private imported = new Map<number, Set<string>>();
  private busy = new Set<number>();

  getToken(userId: number): string | undefined {
    return this.connections.get(userId);
  }

  setToken(userId: number, token: string): void {
    this.connections.set(userId, token);
  }

  /** Prevent concurrent exchanges/imports from racing for the same user. */
  async exclusive<T>(userId: number, operation: () => Promise<T>): Promise<T | undefined> {
    if (this.busy.has(userId)) return undefined;
    this.busy.add(userId);
    try { return await operation(); }
    finally { this.busy.delete(userId); }
  }

  unimported<T extends { transaction_id: string }>(userId: number, transactions: T[]): T[] {
    const seen = new Set(this.imported.get(userId));
    return transactions.filter(transaction => {
      if (seen.has(transaction.transaction_id)) return false;
      seen.add(transaction.transaction_id);
      return true;
    });
  }

  markImported(userId: number, ids: string[]): void {
    const seen = this.imported.get(userId) ?? new Set<string>();
    for (const id of ids) seen.add(id);
    this.imported.set(userId, seen);
  }
}
