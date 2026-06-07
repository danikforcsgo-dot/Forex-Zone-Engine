import { Router, type IRouter } from "express";
import { journalRepository } from "../repositories/journal.repository.js";
import {
  ListJournalEntriesQueryParams,
  CreateJournalEntryBody,
  GetJournalEntryParams,
  UpdateJournalEntryParams,
  UpdateJournalEntryBody,
  DeleteJournalEntryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function formatEntry(e: Awaited<ReturnType<typeof journalRepository.findById>>) {
  if (!e) return null;
  return {
    ...e,
    openedAt: e.openedAt instanceof Date ? e.openedAt.toISOString() : String(e.openedAt),
    closedAt: e.closedAt instanceof Date ? e.closedAt.toISOString() : (e.closedAt ?? null),
    createdAt: e.createdAt instanceof Date ? e.createdAt.toISOString() : String(e.createdAt),
  };
}

router.get("/journal/stats", async (_req, res): Promise<void> => {
  const stats = await journalRepository.getStats();
  res.json(stats);
});

router.get("/journal", async (req, res): Promise<void> => {
  const query = ListJournalEntriesQueryParams.safeParse(req.query);
  const filter = query.success ? {
    symbol: query.data.symbol,
    result: query.data.result,
    session: query.data.session,
  } : {};

  const entries = await journalRepository.findAll(filter);
  res.json(entries.map(formatEntry));
});

router.post("/journal", async (req, res): Promise<void> => {
  const body = CreateJournalEntryBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }

  const entry = await journalRepository.create({
    ...body.data,
    openedAt: body.data.openedAt ? new Date(body.data.openedAt) : new Date(),
    closedAt: body.data.closedAt ? new Date(body.data.closedAt) : null,
    tags: body.data.tags ?? [],
  });
  res.status(201).json(formatEntry(entry));
});

router.get("/journal/:id", async (req, res): Promise<void> => {
  const params = GetJournalEntryParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const entry = await journalRepository.findById(params.data.id);
  if (!entry) { res.status(404).json({ error: "Journal entry not found" }); return; }

  res.json(formatEntry(entry));
});

router.patch("/journal/:id", async (req, res): Promise<void> => {
  const params = UpdateJournalEntryParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const body = UpdateJournalEntryBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }

  const updateData: Record<string, unknown> = { ...body.data };
  if (body.data.closedAt) updateData.closedAt = new Date(body.data.closedAt);

  const updated = await journalRepository.update(params.data.id, updateData as Parameters<typeof journalRepository.update>[1]);
  if (!updated) { res.status(404).json({ error: "Journal entry not found" }); return; }

  res.json(formatEntry(updated));
});

router.delete("/journal/:id", async (req, res): Promise<void> => {
  const params = DeleteJournalEntryParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const deleted = await journalRepository.delete(params.data.id);
  if (!deleted) { res.status(404).json({ error: "Journal entry not found" }); return; }

  res.sendStatus(204);
});

export default router;
