import { db, journalEntriesTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import type { InsertJournalEntry } from "@workspace/db";

export const journalRepository = {
  async findAll(filter: { symbol?: string; result?: string; session?: string } = {}) {
    const conditions = [];
    if (filter.symbol) conditions.push(eq(journalEntriesTable.symbol, filter.symbol));
    if (filter.result && filter.result !== "all") conditions.push(eq(journalEntriesTable.result, filter.result));
    if (filter.session && filter.session !== "all") conditions.push(eq(journalEntriesTable.session, filter.session));

    return db.select().from(journalEntriesTable)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(journalEntriesTable.openedAt));
  },

  async findById(id: number) {
    const [entry] = await db.select().from(journalEntriesTable).where(eq(journalEntriesTable.id, id));
    return entry ?? null;
  },

  async create(data: InsertJournalEntry) {
    const [entry] = await db.insert(journalEntriesTable).values(data).returning();
    return entry!;
  },

  async update(id: number, data: Partial<InsertJournalEntry>) {
    const [updated] = await db.update(journalEntriesTable).set(data).where(eq(journalEntriesTable.id, id)).returning();
    return updated ?? null;
  },

  async delete(id: number) {
    const [deleted] = await db.delete(journalEntriesTable).where(eq(journalEntriesTable.id, id)).returning();
    return deleted ?? null;
  },

  async getStats() {
    const all = await db.select().from(journalEntriesTable).orderBy(desc(journalEntriesTable.openedAt));
    const closed = all.filter(e => e.result !== "open");
    const wins = closed.filter(e => e.result === "win").length;
    const losses = closed.filter(e => e.result === "loss").length;
    const breakevens = closed.filter(e => e.result === "breakeven").length;
    const winRate = closed.length > 0 ? (wins / closed.length) * 100 : 0;
    const totalPnlPips = closed.reduce((s, e) => s + (e.pnlPips ?? 0), 0);
    const avgRR = closed.length > 0 ? closed.reduce((s, e) => s + (e.rrActual ?? e.rrPlanned ?? 0), 0) / closed.length : 0;
    const pnls = closed.map(e => e.pnlPips ?? 0);
    const bestTrade = pnls.length ? Math.max(...pnls) : null;
    const worstTrade = pnls.length ? Math.min(...pnls) : null;

    const sessions = ["london", "newyork", "tokyo", "sydney"];
    const sessionBreakdown: Record<string, { wins: number; losses: number; winRate: number }> = {};
    for (const session of sessions) {
      const sessionTrades = closed.filter(e => e.session === session);
      const sw = sessionTrades.filter(e => e.result === "win").length;
      const sl = sessionTrades.filter(e => e.result === "loss").length;
      sessionBreakdown[session] = {
        wins: sw,
        losses: sl,
        winRate: sessionTrades.length > 0 ? (sw / sessionTrades.length) * 100 : 0,
      };
    }

    const symbolMap: Record<string, { trades: number; wins: number; pnlPips: number }> = {};
    for (const e of closed) {
      if (!symbolMap[e.symbol]) symbolMap[e.symbol] = { trades: 0, wins: 0, pnlPips: 0 };
      symbolMap[e.symbol]!.trades++;
      if (e.result === "win") symbolMap[e.symbol]!.wins++;
      symbolMap[e.symbol]!.pnlPips += e.pnlPips ?? 0;
    }
    const symbolBreakdown: Record<string, { trades: number; winRate: number; pnlPips: number }> = {};
    for (const [sym, data] of Object.entries(symbolMap)) {
      symbolBreakdown[sym] = {
        trades: data.trades,
        winRate: data.trades > 0 ? (data.wins / data.trades) * 100 : 0,
        pnlPips: data.pnlPips,
      };
    }

    return {
      totalTrades: closed.length,
      wins,
      losses,
      breakevens,
      winRate: parseFloat(winRate.toFixed(1)),
      totalPnlPips: parseFloat(totalPnlPips.toFixed(1)),
      avgRR: parseFloat(avgRR.toFixed(2)),
      bestTrade,
      worstTrade,
      sessionBreakdown,
      symbolBreakdown,
    };
  },
};
