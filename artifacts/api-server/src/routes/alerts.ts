import { Router, type IRouter } from "express";
import { alertRepository } from "../repositories/alert.repository.js";
import { ListAlertsQueryParams, CreateAlertBody, UpdateAlertParams, UpdateAlertBody, DeleteAlertParams } from "@workspace/api-zod";

const router: IRouter = Router();

function formatAlert(a: Awaited<ReturnType<typeof alertRepository.create>>) {
  return {
    ...a,
    triggeredAt: a.triggeredAt instanceof Date ? a.triggeredAt.toISOString() : (a.triggeredAt ?? null),
    createdAt: a.createdAt instanceof Date ? a.createdAt.toISOString() : String(a.createdAt),
  };
}

router.get("/alerts", async (req, res): Promise<void> => {
  const query = ListAlertsQueryParams.safeParse(req.query);
  const filter = query.success ? {
    isActive: query.data.isActive,
    symbol: query.data.symbol,
  } : {};

  const alerts = await alertRepository.findAll(filter);
  res.json(alerts.map(formatAlert));
});

router.post("/alerts", async (req, res): Promise<void> => {
  const body = CreateAlertBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }

  const alert = await alertRepository.create({
    ...body.data,
    isActive: true,
  });
  res.status(201).json(formatAlert(alert));
});

router.patch("/alerts/:id", async (req, res): Promise<void> => {
  const params = UpdateAlertParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const body = UpdateAlertBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }

  const updated = await alertRepository.update(params.data.id, body.data);
  if (!updated) { res.status(404).json({ error: "Alert not found" }); return; }

  res.json(formatAlert(updated));
});

router.delete("/alerts/:id", async (req, res): Promise<void> => {
  const params = DeleteAlertParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const deleted = await alertRepository.delete(params.data.id);
  if (!deleted) { res.status(404).json({ error: "Alert not found" }); return; }

  res.sendStatus(204);
});

export default router;
