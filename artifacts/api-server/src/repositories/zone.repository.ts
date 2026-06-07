import { db, zonesTable } from "@workspace/db";
import { eq, and, gte, lte, desc } from "drizzle-orm";

export interface ZoneFilter {
  symbol?: string;
  type?: string;
  timeframe?: string;
  minStrength?: number;
  minProbability?: number;
  isActive?: boolean;
}

export const zoneRepository = {
  async findAll(filter: ZoneFilter = {}) {
    const conditions = [];
    if (filter.symbol) conditions.push(eq(zonesTable.symbol, filter.symbol));
    if (filter.type) conditions.push(eq(zonesTable.type, filter.type));
    if (filter.timeframe) conditions.push(eq(zonesTable.timeframe, filter.timeframe));
    if (filter.minStrength !== undefined) conditions.push(gte(zonesTable.strength, filter.minStrength));
    if (filter.minProbability !== undefined) conditions.push(gte(zonesTable.probabilityScore, filter.minProbability));
    if (filter.isActive !== undefined) conditions.push(eq(zonesTable.isActive, filter.isActive));

    return db.select().from(zonesTable)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(zonesTable.probabilityScore));
  },

  async findById(id: number) {
    const [zone] = await db.select().from(zonesTable).where(eq(zonesTable.id, id));
    return zone ?? null;
  },

  async findBySymbol(symbol: string) {
    return db.select().from(zonesTable)
      .where(and(eq(zonesTable.symbol, symbol), eq(zonesTable.isActive, true)))
      .orderBy(desc(zonesTable.probabilityScore));
  },

  async countActiveBySymbol(symbol: string) {
    const zones = await db.select().from(zonesTable)
      .where(and(eq(zonesTable.symbol, symbol), eq(zonesTable.isActive, true)));
    return zones.length;
  },

  async countAll() {
    const zones = await db.select().from(zonesTable).where(eq(zonesTable.isActive, true));
    return zones.length;
  },

  async countHighProbability(threshold = 70) {
    const zones = await db.select().from(zonesTable)
      .where(and(eq(zonesTable.isActive, true), gte(zonesTable.probabilityScore, threshold)));
    return zones.length;
  },
};
