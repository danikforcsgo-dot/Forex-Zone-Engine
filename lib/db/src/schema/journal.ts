import { pgTable, text, real, integer, timestamp, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const journalEntriesTable = pgTable("journal_entries", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull(),
  direction: text("direction").notNull(),
  entry: real("entry").notNull(),
  exit: real("exit"),
  stopLoss: real("stop_loss").notNull(),
  takeProfit: real("take_profit").notNull(),
  pnlPips: real("pnl_pips"),
  pnlPercent: real("pnl_percent"),
  rrActual: real("rr_actual"),
  rrPlanned: real("rr_planned"),
  result: text("result").notNull().default("open"),
  session: text("session").notNull().default("london"),
  notes: text("notes"),
  tags: text("tags").array().notNull().default([]),
  screenshotUrl: text("screenshot_url"),
  signalId: integer("signal_id"),
  openedAt: timestamp("opened_at", { withTimezone: true }).notNull().defaultNow(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertJournalEntrySchema = createInsertSchema(journalEntriesTable).omit({ id: true, createdAt: true });
export type InsertJournalEntry = z.infer<typeof insertJournalEntrySchema>;
export type JournalEntry = typeof journalEntriesTable.$inferSelect;
