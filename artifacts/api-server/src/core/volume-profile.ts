export interface Candle {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface VolumeProfileResult {
  poc: number;
  vah: number;
  val: number;
  hvnLevels: number[];
  lvnLevels: number[];
  totalVolume: number;
  valuAreaPercent: number;
}

const NUM_BINS = 100;
const VALUE_AREA_PCT = 0.7;

export function calculateVolumeProfile(candles: Candle[]): VolumeProfileResult {
  if (!candles.length) {
    return { poc: 0, vah: 0, val: 0, hvnLevels: [], lvnLevels: [], totalVolume: 0, valuAreaPercent: 70 };
  }

  const low = Math.min(...candles.map(c => c.low));
  const high = Math.max(...candles.map(c => c.high));
  const range = high - low;
  const binSize = range / NUM_BINS;

  const bins = Array(NUM_BINS).fill(0) as number[];

  for (const candle of candles) {
    const startBin = Math.max(0, Math.floor((candle.low - low) / binSize));
    const endBin = Math.min(NUM_BINS - 1, Math.floor((candle.high - low) / binSize));
    const binsCount = Math.max(1, endBin - startBin + 1);
    const volumePerBin = candle.volume / binsCount;
    for (let b = startBin; b <= endBin; b++) {
      bins[b] = (bins[b] ?? 0) + volumePerBin;
    }
  }

  const totalVolume = bins.reduce((a, b) => a + b, 0);
  const pocIdx = bins.indexOf(Math.max(...bins));
  const poc = low + (pocIdx + 0.5) * binSize;

  const targetVolume = totalVolume * VALUE_AREA_PCT;
  let accumulated = bins[pocIdx] ?? 0;
  let upperIdx = pocIdx;
  let lowerIdx = pocIdx;

  while (accumulated < targetVolume) {
    const upVol = upperIdx < NUM_BINS - 1 ? (bins[upperIdx + 1] ?? 0) : -1;
    const downVol = lowerIdx > 0 ? (bins[lowerIdx - 1] ?? 0) : -1;
    if (upVol < 0 && downVol < 0) break;
    if (upVol >= downVol) {
      upperIdx++;
      accumulated += upVol;
    } else {
      lowerIdx--;
      accumulated += downVol;
    }
  }

  const vah = low + (upperIdx + 1) * binSize;
  const val = low + lowerIdx * binSize;

  const mean = totalVolume / NUM_BINS;
  const hvnThreshold = mean * 1.5;
  const lvnThreshold = mean * 0.5;

  const hvnLevels: number[] = [];
  const lvnLevels: number[] = [];

  for (let i = 0; i < NUM_BINS; i++) {
    const price = low + (i + 0.5) * binSize;
    const vol = bins[i] ?? 0;
    if (vol >= hvnThreshold) hvnLevels.push(parseFloat(price.toFixed(5)));
    if (vol <= lvnThreshold && vol > 0) lvnLevels.push(parseFloat(price.toFixed(5)));
  }

  const mergedHvn = mergeCloseLevels(hvnLevels, binSize * 3);
  const mergedLvn = mergeCloseLevels(lvnLevels, binSize * 2);

  return {
    poc: parseFloat(poc.toFixed(5)),
    vah: parseFloat(vah.toFixed(5)),
    val: parseFloat(val.toFixed(5)),
    hvnLevels: mergedHvn.slice(0, 5),
    lvnLevels: mergedLvn.slice(0, 5),
    totalVolume,
    valuAreaPercent: VALUE_AREA_PCT * 100,
  };
}

function mergeCloseLevels(levels: number[], threshold: number): number[] {
  if (!levels.length) return [];
  const sorted = [...levels].sort((a, b) => a - b);
  const merged: number[] = [sorted[0]!];
  for (let i = 1; i < sorted.length; i++) {
    const prev = merged[merged.length - 1]!;
    const curr = sorted[i]!;
    if (curr - prev > threshold) merged.push(curr);
  }
  return merged;
}

export function isNearHVN(price: number, hvnLevels: number[], tolerance: number): boolean {
  return hvnLevels.some(h => Math.abs(price - h) <= tolerance);
}
