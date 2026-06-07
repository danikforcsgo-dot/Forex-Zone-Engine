import { pgTable, text, boolean, real, timestamp, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const forexPairsTable = pgTable("forex_pairs", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull().unique(),
  name: text("name").notNull(),
  category: text("category").notNull().default("major"),
  isFavorite: boolean("is_favorite").notNull().default(false),
  currentPrice: real("current_price").notNull().default(0),
  change24h: real("change_24h").notNull().default(0),
  change24hPct: real("change_24h_pct").notNull().default(0),
  spread: real("spread"),
  sessionBias: text("session_bias"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertForexPairSchema = createInsertSchema(forexPairsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertForexPair = z.infer<typeof insertForexPairSchema>;
export type ForexPair = typeof forexPairsTable.$inferSelect;
