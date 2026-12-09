/**
 * QuantPilot ORB + VWAP signal evaluator.
 *
 * This module only evaluates completed candles and returns a signal.
 * It never places, modifies, or cancels broker orders.
 */
export function evaluateOrbVwap(bars, options = {}) {
  const openingRangeBars = options.openingRangeBars ?? 3;
  const volumeLookback = options.volumeLookback ?? 10;
  const volumeMultiplier = options.volumeMultiplier ?? 1.5;

  if (!Array.isArray(bars)) throw new TypeError("bars must be an array");
  if (!Number.isInteger(openingRangeBars) || openingRangeBars < 1) {
    throw new RangeError("openingRangeBars must be a positive integer");
  }
  if (!Number.isInteger(volumeLookback) || volumeLookback < 2) {
    throw new RangeError("volumeLookback must be an integer >= 2");
  }
  if (!Number.isFinite(volumeMultiplier) || volumeMultiplier <= 0) {
    throw new RangeError("volumeMultiplier must be positive");
  }

  const minimumBars = openingRangeBars + volumeLookback + 1;
  if (bars.length < minimumBars) {
    return { signal: "WAIT", reason: "INSUFFICIENT_CANDLES", requiredBars: minimumBars };
  }

  let previousTime = -Infinity;
  for (const [index, bar] of bars.entries()) {
    const values = ["open", "high", "low", "close", "volume"].map((key) => Number(bar?.[key]));
    const [open, high, low, close, volume] = values;
    const time = Date.parse(bar?.timestamp);
    if (!Number.isFinite(time) || time <= previousTime) {
      throw new TypeError(`bar ${index} must have a valid, strictly increasing timestamp`);
    }
    previousTime = time;
    if (values.some((value) => !Number.isFinite(value)) ||
        low <= 0 || volume < 0 || high < Math.max(open, close, low) ||
        low > Math.min(open, close, high)) {
      throw new TypeError(`bar ${index} contains invalid OHLCV values`);
    }
  }

  const opening = bars.slice(0, openingRangeBars);
  const openingHigh = Math.max(...opening.map((bar) => Number(bar.high)));
  const openingLow = Math.min(...opening.map((bar) => Number(bar.low)));
  const last = bars[bars.length - 1];
  const priorVolumes = bars.slice(-volumeLookback - 1, -1).map((bar) => Number(bar.volume));
  const averagePriorVolume = priorVolumes.reduce((sum, value) => sum + value, 0) / priorVolumes.length;

  let cumulativePriceVolume = 0;
  let cumulativeVolume = 0;
  for (const bar of bars) {
    const typicalPrice = (Number(bar.high) + Number(bar.low) + Number(bar.close)) / 3;
    const volume = Number(bar.volume);
    cumulativePriceVolume += typicalPrice * volume;
    cumulativeVolume += volume;
  }
  if (cumulativeVolume === 0 || averagePriorVolume === 0) {
    return { signal: "WAIT", reason: "ZERO_VOLUME", openingHigh, openingLow };
  }

  const vwap = cumulativePriceVolume / cumulativeVolume;
  const volumeRatio = Number(last.volume) / averagePriorVolume;
  const close = Number(last.close);

  if (close > openingHigh && close > vwap && volumeRatio >= volumeMultiplier) {
    return {
      signal: "BUY",
      reason: "ORB_BREAKOUT_ABOVE_VWAP_WITH_VOLUME",
      openingHigh,
      openingLow,
      vwap: Number(vwap.toFixed(4)),
      volumeRatio: Number(volumeRatio.toFixed(2)),
      candleTimestamp: last.timestamp,
    };
  }
  if (close < openingLow && close < vwap && volumeRatio >= volumeMultiplier) {
    return {
      signal: "SELL",
      reason: "ORB_BREAKDOWN_BELOW_VWAP_WITH_VOLUME",
      openingHigh,
      openingLow,
      vwap: Number(vwap.toFixed(4)),
      volumeRatio: Number(volumeRatio.toFixed(2)),
      candleTimestamp: last.timestamp,
    };
  }
  return {
    signal: "WAIT",
    reason: "NO_CONFIRMED_BREAKOUT",
    openingHigh,
    openingLow,
    vwap: Number(vwap.toFixed(4)),
    volumeRatio: Number(volumeRatio.toFixed(2)),
    candleTimestamp: last.timestamp,
  };
}
