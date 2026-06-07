import { Router, type IRouter } from "express";
import { zoneRepository } from "../repositories/zone.repository.js";
import { signalRepository } from "../repositories/signal.repository.js";
import { ListZonesQueryParams, GetZoneParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/zones", async (req, res): Promise<void> => {
  const query = ListZonesQueryParams.safeParse(req.query);
  const filter = query.success ? {
    symbol: query.data.symbol,
    type: query.data.type,
    timeframe: query.data.timeframe,
    minStrength: query.data.minStrength,
    minProbability: query.data.minProbability,
    isActive: true,
  } : { isActive: true };

  const zones = await zoneRepository.findAll(filter);
  res.json(zones.map(z => ({
    ...z,
    createdAt: z.createdAt.toISOString(),
    updatedAt: z.updatedAt ? z.updatedAt.toISOString() : null,
  })));
});

router.get("/zones/:id", async (req, res): Promise<void> => {
  const params = GetZoneParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const zone = await zoneRepository.findById(params.data.id);
  if (!zone) { res.status(404).json({ error: "Zone not found" }); return; }

  const nearbySignals = await signalRepository.findBySymbol(zone.symbol);
  const filtered = nearbySignals.filter(s => s.zoneId === zone.id || s.status === "active").slice(0, 5);

  const scoreBreakdown = {
    strengthScore: zone.strength * 0.3,
    ageScore: Math.max(0, 1 - zone.ageDays / 30) * 20,
    htfScore: zone.htfConfluenceScore * 0.3,
    volumeScore: zone.pocPrice ? 20 : 5,
    testCountScore: Math.max(0, 30 - zone.testCount * 10),
    total: zone.probabilityScore,
  };

  res.json({
    zone: {
      ...zone,
      createdAt: zone.createdAt.toISOString(),
      updatedAt: zone.updatedAt ? zone.updatedAt.toISOString() : null,
    },
    scoreBreakdown,
    nearbySignals: filtered.map(s => ({
      ...s,
      triggeredAt: s.triggeredAt ? s.triggeredAt.toISOString() : null,
      createdAt: s.createdAt.toISOString(),
    })),
  });
});

export default router;
