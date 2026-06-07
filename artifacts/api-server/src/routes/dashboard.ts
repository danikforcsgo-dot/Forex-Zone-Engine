import { Router, type IRouter } from "express";
import { db, forexPairsTable } from "@workspace/db";
import { zoneRepository } from "../repositories/zone.repository.js";
import { signalRepository } from "../repositories/signal.repository.js";
import { journalRepository } from "../repositories/journal.repository.js";
import { getCurrentPrice, get24hChange, getSessionBias } from "../services/market-data.js";
import { getCurrentSession, isKillZone } from "../core/signal-generator.js";

const router: IRouter = Router();

const SESSION_CONFIG = {
  london: { displayName: "London", startHour: 8, endHour: 16, killZoneStart: 8, killZoneEnd: 10, pairs: ["EURUSD", "GBPUSD", "EURGBP"], color: "#3b82f6" },
  newyork: { displayName: "New York", startHour: 13, endHour: 21, killZoneStart: 13, killZoneEnd: 15, pairs: ["EURUSD", "GBPUSD", "USDCAD"], color: "#f59e0b" },
  tokyo: { displayName: "Tokyo", startHour: 0, endHour: 8, killZoneStart: 0, killZoneEnd: 2, pairs: ["USDJPY", "AUDUSD", "NZDUSD"], color: "#ef4444" },
  sydney: { displayName: "Sydney", startHour: 21, endHour: 5, killZoneStart: 21, killZoneEnd: 23, pairs: ["AUDUSD", "NZDUSD", "AUDJPY"], color: "#10b981" },
};

function buildSessionResponse(name: keyof typeof SESSION_CONFIG, hour: number) {
  const cfg = SESSION_CONFIG[name];
  const isActive = hour >= cfg.startHour && hour < cfg.endHour;
  const kz = isKillZone(name);
  return {
    name,
    displayName: cfg.displayName,
    startHour: cfg.startHour,
    endHour: cfg.endHour,
    isActive,
    isKillZone: kz,
    killZoneStart: cfg.killZoneStart,
    killZoneEnd: cfg.killZoneEnd,
    pairs: cfg.pairs,
    color: cfg.color,
  };
}

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const pairs = await db.select().from(forexPairsTable);
  const activeZones = await zoneRepository.countAll();
  const highProbabilityZones = await zoneRepository.countHighProbability(70);
  const activeSignals = await signalRepository.countActive();
  const recentSignals = await signalRepository.findRecent(5);
  const journalStats = await journalRepository.getStats();

  const currentSessionName = getCurrentSession() as keyof typeof SESSION_CONFIG;
  const hour = new Date().getUTCHours();
  const currentSession = buildSessionResponse(currentSessionName, hour);

  const topPairs = await Promise.all(pairs.slice(0, 5).map(async (p) => {
    const change = get24hChange(p.symbol);
    const az = await zoneRepository.countActiveBySymbol(p.symbol);
    const as_ = (await signalRepository.findBySymbol(p.symbol)).filter(s => s.status === "active").length;
    return {
      ...p,
      currentPrice: getCurrentPrice(p.symbol),
      change24h: change.change,
      change24hPct: change.pct,
      activeZones: az,
      activeSignals: as_,
      sessionBias: getSessionBias(p.symbol),
    };
  }));

  res.json({
    totalPairs: pairs.length,
    activeZones,
    highProbabilityZones,
    activeSignals,
    recentSignals: recentSignals.map(s => ({
      ...s,
      triggeredAt: s.triggeredAt ? s.triggeredAt.toISOString() : null,
      createdAt: s.createdAt.toISOString(),
    })),
    journalStats,
    currentSession,
    topPairs,
  });
});

router.get("/sessions/current", (_req, res): void => {
  const hour = new Date().getUTCHours();
  const name = getCurrentSession() as keyof typeof SESSION_CONFIG;
  res.json(buildSessionResponse(name, hour));
});

router.get("/sessions", (_req, res): void => {
  const hour = new Date().getUTCHours();
  const sessions = Object.keys(SESSION_CONFIG).map(name =>
    buildSessionResponse(name as keyof typeof SESSION_CONFIG, hour)
  );
  res.json(sessions);
});

export default router;
