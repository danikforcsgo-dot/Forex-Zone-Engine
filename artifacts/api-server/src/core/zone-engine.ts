import type { Candle } from "./volume-profile.js";
import { calculateVolumeProfile } from "./volume-profile.js";

export interface ZoneCandidate {
  symbol: string;
  type: "supply" | "demand";
  high: number;
  low: number;
  timeframe: string;
  strength: number;
  ageDays: number;
  testCount: number;
  htfConfluenceScore: number;
  pocPrice: number | null;
  probabilityScore: number;
  isActive: boolean;
  mitigated: boolean;
}

interface ZoneConfig {
  minStrength: number;
  maxAgeDays: number;
  maxTestCount: number;
  htfWeight: number;
  volumeWeight: number;
  ageWeight: number;
  strengthWeight: number;
}

const DEFAULT_CONFIG: ZoneConfig = {
  minStrength: 40,
  maxAgeDays: 30,
  maxTestCount: 3,
  htfWeight: 0.3,
  volumeWeight: 0.2,
  ageWeight: 0.2,
  strengthWeight: 0.3,
};

export class ZoneEngine {
  private config: ZoneConfig;

  constructor(config: Partial<ZoneConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  detectZones(candles: Candle[], symbol: string, timeframe: string): ZoneCandidate[] {
    const zones: ZoneCandidate[] = [];
    const lookback = Math.min(candles.length - 1, 100);

    for (let i = 5; i < lookback; i++) {
      const slice = candles.slice(Math.max(0, i - 4), i + 1);
      const supply = this.detectSupplyZone(slice, candles.slice(i), symbol, timeframe, candles[i]!.timestamp);
      if (supply) zones.push(supply);

      const demand = this.detectDemandZone(slice, candles.slice(i), symbol, timeframe, candles[i]!.timestamp);
      if (demand) zones.push(demand);
    }

    return this.filterAndScore(zones, candles);
  }

  private detectSupplyZone(
    formationCandles: Candle[],
    futureCandles: Candle[],
    symbol: string,
    timeframe: string,
    timestamp: string
  ): ZoneCandidate | null {
    const base = formationCandles[formationCandles.length - 1]!;
    const isRallyBase = formationCandles.some(c => (c.high - c.low) > 0 && (c.close - c.open) / (c.high - c.low) < -0.5);
    if (!isRallyBase) return null;

    const high = Math.max(...formationCandles.map(c => c.high));
    const low = Math.min(...formationCandles.map(c => c.open));
    const ageDays = this.calculateAgeDays(timestamp);
    const testCount = this.countTests(futureCandles, high, low, "supply");

    if (testCount >= this.config.maxTestCount) return null;

    const strength = this.calculateStrength(formationCandles, "supply");

    return {
      symbol,
      type: "supply",
      high,
      low,
      timeframe,
      strength,
      ageDays,
      testCount,
      htfConfluenceScore: 0,
      pocPrice: null,
      probabilityScore: 0,
      isActive: true,
      mitigated: testCount > 0,
    };
  }

  private detectDemandZone(
    formationCandles: Candle[],
    futureCandles: Candle[],
    symbol: string,
    timeframe: string,
    timestamp: string
  ): ZoneCandidate | null {
    const isDropBase = formationCandles.some(c => (c.high - c.low) > 0 && (c.close - c.open) / (c.high - c.low) > 0.5);
    if (!isDropBase) return null;

    const high = Math.max(...formationCandles.map(c => c.open));
    const low = Math.min(...formationCandles.map(c => c.low));
    const ageDays = this.calculateAgeDays(timestamp);
    const testCount = this.countTests(futureCandles, high, low, "demand");

    if (testCount >= this.config.maxTestCount) return null;

    const strength = this.calculateStrength(formationCandles, "demand");

    return {
      symbol,
      type: "demand",
      high,
      low,
      timeframe,
      strength,
      ageDays,
      testCount,
      htfConfluenceScore: 0,
      pocPrice: null,
      probabilityScore: 0,
      isActive: true,
      mitigated: testCount > 0,
    };
  }

  private calculateStrength(candles: Candle[], type: "supply" | "demand"): number {
    const avgBody = candles.reduce((sum, c) => sum + Math.abs(c.close - c.open), 0) / candles.length;
    const avgRange = candles.reduce((sum, c) => sum + (c.high - c.low), 0) / candles.length;
    const bodyRatio = avgRange > 0 ? avgBody / avgRange : 0;
    const volumeStrength = Math.min(100, (candles.reduce((s, c) => s + c.volume, 0) / candles.length) / 100);
    const impulseStrength = bodyRatio * 60 + volumeStrength * 40;
    return Math.min(100, Math.max(0, impulseStrength));
  }

  private calculateAgeDays(timestamp: string): number {
    const formed = new Date(timestamp).getTime();
    const now = Date.now();
    return (now - formed) / (1000 * 60 * 60 * 24);
  }

  private countTests(candles: Candle[], high: number, low: number, type: "supply" | "demand"): number {
    let count = 0;
    for (const c of candles) {
      if (type === "supply" && c.high >= low && c.high <= high) count++;
      if (type === "demand" && c.low >= low && c.low <= high) count++;
    }
    return count;
  }

  scoreProbability(zone: ZoneCandidate, vpResult: ReturnType<typeof calculateVolumeProfile>): number {
    const strengthScore = (zone.strength / 100) * this.config.strengthWeight;
    const ageScore = Math.max(0, 1 - zone.ageDays / this.config.maxAgeDays) * this.config.ageWeight;
    const htfScore = (zone.htfConfluenceScore / 100) * this.config.htfWeight;

    const midZone = (zone.high + zone.low) / 2;
    const nearHVN = vpResult.hvnLevels.some(h => Math.abs(h - midZone) / midZone < 0.001);
    const nearPOC = Math.abs(vpResult.poc - midZone) / midZone < 0.002;
    const volumeScore = (nearHVN ? 0.8 : nearPOC ? 0.6 : 0.2) * this.config.volumeWeight;

    const testPenalty = zone.testCount * 10;
    const total = (strengthScore + ageScore + htfScore + volumeScore) * 100 - testPenalty;

    return Math.min(100, Math.max(0, total));
  }

  calculateHTFConfluence(zone: ZoneCandidate, htfZones: ZoneCandidate[]): number {
    const matching = htfZones.filter(hz =>
      hz.type === zone.type &&
      ((hz.high >= zone.low && hz.low <= zone.high))
    );
    return Math.min(100, matching.length * 35);
  }

  private filterAndScore(zones: ZoneCandidate[], candles: Candle[]): ZoneCandidate[] {
    const vpResult = calculateVolumeProfile(candles);

    return zones
      .filter(z => z.strength >= this.config.minStrength && z.ageDays <= this.config.maxAgeDays)
      .map(z => {
        const pocPrice = this.findZonePOC(z, vpResult);
        const probability = this.scoreProbability({ ...z, pocPrice }, vpResult);
        return { ...z, pocPrice, probabilityScore: probability };
      })
      .sort((a, b) => b.probabilityScore - a.probabilityScore)
      .slice(0, 20);
  }

  private findZonePOC(zone: ZoneCandidate, vpResult: ReturnType<typeof calculateVolumeProfile>): number | null {
    const mid = (zone.high + zone.low) / 2;
    const nearHvn = vpResult.hvnLevels.find(h => Math.abs(h - mid) / mid < 0.003);
    if (nearHvn) return nearHvn;
    if (Math.abs(vpResult.poc - mid) / mid < 0.005) return vpResult.poc;
    return null;
  }
}
