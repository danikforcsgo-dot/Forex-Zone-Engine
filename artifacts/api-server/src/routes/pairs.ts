import { Router, type IRouter } from "express";
import { db, forexPairsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { zoneRepository } from "../repositories/zone.repository.js";
import { signalRepository } from "../repositories/signal.repository.js";
import { generateCandles, getCurrentPrice, get24hChange, getPairsConfig, getSessionBias } from "../services/market-data.js";
import { calculateVolumeProfile } from "../core/volume-profile.js";
import { analyzeMarketStructure } from "../core/market-structure.js";
import { calculateMarketBias } from "../services/bias.js";
import { ListPairsQueryParams, GetPairParams, ToggleFavoriteParams, GetPairBiasParams, GetPairSignalsParams, GetMarketStructureParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/pairs", async (req, res): Promise<void> => {
  const query = ListPairsQueryParams.safeParse(req.query);
  const pairs = await db.select().from(forexPairsTable);

  let filtered = pairs;
  if (query.success && query.data.category && query.data.category !== "all") {
    filtered = filtered.filter(p => p.category === query.data.category);
  }
  if (query.success && query.data.favorites) {
    filtered = filtered.filter(p => p.isFavorite);
  }

  const result = await Promise.all(filtered.map(async (p) => {
    const change = get24hChange(p.symbol);
    const activeZones = await zoneRepository.countActiveBySymbol(p.symbol);
    const activeSignals = (await signalRepository.findBySymbol(p.symbol)).filter(s => s.status === "active").length;
    return {
      ...p,
      currentPrice: getCurrentPrice(p.symbol),
      change24h: change.change,
      change24hPct: change.pct,
      activeZones,
      activeSignals,
      sessionBias: p.sessionBias ?? getSessionBias(p.symbol),
    };
  }));

  res.json(result);
});

router.get("/pairs/:symbol", async (req, res): Promise<void> => {
  const params = GetPairParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [pair] = await db.select().from(forexPairsTable).where(eq(forexPairsTable.symbol, params.data.symbol));
  if (!pair) { res.status(404).json({ error: "Pair not found" }); return; }

  const candles = generateCandles(pair.symbol, 100, 4);
  const h1Candles = generateCandles(pair.symbol, 50, 1);
  const zones = await zoneRepository.findBySymbol(pair.symbol);
  const vpResult = calculateVolumeProfile(candles);
  const structureResult = analyzeMarketStructure(h1Candles);
  const biasResult = calculateMarketBias(pair.symbol);
  const change = get24hChange(pair.symbol);
  const activeZones = zones.filter(z => z.isActive).length;
  const activeSignals = (await signalRepository.findBySymbol(pair.symbol)).filter(s => s.status === "active").length;

  res.json({
    pair: {
      ...pair,
      currentPrice: getCurrentPrice(pair.symbol),
      change24h: change.change,
      change24hPct: change.pct,
      activeZones,
      activeSignals,
      sessionBias: getSessionBias(pair.symbol),
    },
    zones: zones.map(z => ({
      ...z,
      createdAt: z.createdAt.toISOString(),
      updatedAt: z.updatedAt ? z.updatedAt.toISOString() : null,
    })),
    volumeProfile: vpResult,
    candles: candles.slice(-50),
    marketBias: biasResult,
    marketStructure: { symbol: pair.symbol, timeframe: "H1", ...structureResult },
  });
});

router.patch("/pairs/:symbol/favorite", async (req, res): Promise<void> => {
  const params = ToggleFavoriteParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [pair] = await db.select().from(forexPairsTable).where(eq(forexPairsTable.symbol, params.data.symbol));
  if (!pair) { res.status(404).json({ error: "Pair not found" }); return; }

  const [updated] = await db.update(forexPairsTable)
    .set({ isFavorite: !pair.isFavorite })
    .where(eq(forexPairsTable.symbol, params.data.symbol))
    .returning();

  const change = get24hChange(updated!.symbol);
  const activeZones = await zoneRepository.countActiveBySymbol(updated!.symbol);
  const activeSignals = (await signalRepository.findBySymbol(updated!.symbol)).filter(s => s.status === "active").length;

  res.json({
    ...updated,
    currentPrice: getCurrentPrice(updated!.symbol),
    change24h: change.change,
    change24hPct: change.pct,
    activeZones,
    activeSignals,
    sessionBias: getSessionBias(updated!.symbol),
  });
});

router.get("/pairs/:symbol/bias", async (req, res): Promise<void> => {
  const params = GetPairBiasParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  res.json(calculateMarketBias(params.data.symbol));
});

router.get("/pairs/:symbol/signals", async (req, res): Promise<void> => {
  const params = GetPairSignalsParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const signals = await signalRepository.findBySymbol(params.data.symbol);
  res.json(signals.map(s => ({
    ...s,
    triggeredAt: s.triggeredAt ? s.triggeredAt.toISOString() : null,
    createdAt: s.createdAt.toISOString(),
  })));
});

router.get("/pairs/:symbol/market-structure", async (req, res): Promise<void> => {
  const params = GetMarketStructureParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const candles = generateCandles(params.data.symbol, 60, 4);
  const result = analyzeMarketStructure(candles);
  res.json({ symbol: params.data.symbol, timeframe: "H4", ...result });
});

export default router;
