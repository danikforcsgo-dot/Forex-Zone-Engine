import { pgTable, text, boolean, real, integer, timestamp, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const zonesTable = pgTable("zones", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull(),
  type: text("type").notNull(),
  high: real("high").notNull(),
  low: real("low").notNull(),
  strength: real("strength").notNull().default(0),
  ageDays: real("age_days").notNull().default(0),
  testCount: integer("test_count").notNull().default(0),
  htfConfluenceScore: real("htf_confluence_score").notNull().default(0),
  pocPrice: real("poc_price"),
  probabilityScore: real("probability_score").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  mitigated: boolean("mitigated").notNull().default(false),
  timeframe: text("timeframe").notNull().default("H4"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertZoneSchema = createInsertSchema(zonesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertZone = z.infer<typeof insertZoneSchema>;
export type Zone = typeof zonesTable.$inferSelect;
