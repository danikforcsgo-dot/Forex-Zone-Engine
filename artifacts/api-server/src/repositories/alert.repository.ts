import { db, alertsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import type { InsertAlert } from "@workspace/db";

export const alertRepository = {
  async findAll(filter: { isActive?: boolean; symbol?: string } = {}) {
    const conditions = [];
    if (filter.isActive !== undefined) conditions.push(eq(alertsTable.isActive, filter.isActive));
    if (filter.symbol) conditions.push(eq(alertsTable.symbol, filter.symbol));

    return db.select().from(alertsTable)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(alertsTable.createdAt));
  },

  async create(data: InsertAlert) {
    const [alert] = await db.insert(alertsTable).values(data).returning();
    return alert!;
  },

  async update(id: number, data: Partial<InsertAlert>) {
    const [updated] = await db.update(alertsTable).set(data).where(eq(alertsTable.id, id)).returning();
    return updated ?? null;
  },

  async delete(id: number) {
    const [deleted] = await db.delete(alertsTable).where(eq(alertsTable.id, id)).returning();
    return deleted ?? null;
  },
};
