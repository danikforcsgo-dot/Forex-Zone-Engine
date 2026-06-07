import { Router, type IRouter } from "express";
import { signalRepository } from "../repositories/signal.repository.js";
import { ListSignalsQueryParams, GetSignalParams, UpdateSignalStatusParams, UpdateSignalStatusBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/signals", async (req, res): Promise<void> => {
  const query = ListSignalsQueryParams.safeParse(req.query);
  const filter = query.success ? {
    status: query.data.status,
    symbol: query.data.symbol,
    session: query.data.session,
  } : {};

  const signals = await signalRepository.findAll(filter);
  res.json(signals.map(s => ({
    ...s,
    triggeredAt: s.triggeredAt ? s.triggeredAt.toISOString() : null,
    createdAt: s.createdAt.toISOString(),
  })));
});

router.get("/signals/:id", async (req, res): Promise<void> => {
  const params = GetSignalParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const signal = await signalRepository.findById(params.data.id);
  if (!signal) { res.status(404).json({ error: "Signal not found" }); return; }

  res.json({
    ...signal,
    triggeredAt: signal.triggeredAt ? signal.triggeredAt.toISOString() : null,
    createdAt: signal.createdAt.toISOString(),
  });
});

router.patch("/signals/:id/status", async (req, res): Promise<void> => {
  const params = UpdateSignalStatusParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const body = UpdateSignalStatusBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }

  const updated = await signalRepository.updateStatus(params.data.id, body.data.status, body.data.notes);
  if (!updated) { res.status(404).json({ error: "Signal not found" }); return; }

  res.json({
    ...updated,
    triggeredAt: updated.triggeredAt ? updated.triggeredAt.toISOString() : null,
    createdAt: updated.createdAt.toISOString(),
  });
});

export default router;
