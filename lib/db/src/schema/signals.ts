import { pgTable, text, real, integer, timestamp, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const signalsTable = pgTable("signals", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull(),
  zoneId: integer("zone_id").notNull(),
  direction: text("direction").notNull(),
  entry: real("entry").notNull(),
  stopLoss: real("stop_loss").notNull(),
  takeProfit1: real("take_profit_1").notNull(),
  takeProfit2: real("take_profit_2"),
  takeProfit3: real("take_profit_3"),
  rrRatio: real("rr_ratio").notNull().default(2),
  confidence: real("confidence").notNull().default(50),
  session: text("session").notNull().default("london"),
  status: text("status").notNull().default("active"),
  notes: text("notes"),
  triggeredAt: timestamp("triggered_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertSignalSchema = createInsertSchema(signalsTable).omit({ id: true, createdAt: true });
export type InsertSignal = z.infer<typeof insertSignalSchema>;
export type Signal = typeof signalsTable.$inferSelect;
