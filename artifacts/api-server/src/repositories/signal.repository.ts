import { db, signalsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

export const signalRepository = {
  async findAll(filter: { status?: string; symbol?: string; session?: string } = {}) {
    const conditions = [];
    if (filter.status && filter.status !== "all") conditions.push(eq(signalsTable.status, filter.status));
    if (filter.symbol) conditions.push(eq(signalsTable.symbol, filter.symbol));
    if (filter.session && filter.session !== "all") conditions.push(eq(signalsTable.session, filter.session));

    return db.select().from(signalsTable)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(signalsTable.createdAt));
  },

  async findById(id: number) {
    const [signal] = await db.select().from(signalsTable).where(eq(signalsTable.id, id));
    return signal ?? null;
  },

  async findBySymbol(symbol: string) {
    return db.select().from(signalsTable)
      .where(eq(signalsTable.symbol, symbol))
      .orderBy(desc(signalsTable.createdAt));
  },

  async countActive() {
    const signals = await db.select().from(signalsTable).where(eq(signalsTable.status, "active"));
    return signals.length;
  },

  async findRecent(limit = 5) {
    return db.select().from(signalsTable)
      .orderBy(desc(signalsTable.createdAt))
      .limit(limit);
  },

  async updateStatus(id: number, status: string, notes?: string) {
    const updateData: Record<string, unknown> = { status };
    if (notes) updateData.notes = notes;
    if (status === "triggered") updateData.triggeredAt = new Date();
    const [updated] = await db.update(signalsTable).set(updateData).where(eq(signalsTable.id, id)).returning();
    return updated ?? null;
  },
};
