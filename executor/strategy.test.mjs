import test from "node:test";
import assert from "node:assert/strict";
import { evaluateOrbVwap } from "./strategy.mjs";

function candles(lastClose, lastHigh, lastLow, lastVolume) {
  const rows = [];
  const start = Date.parse("2026-12-09T03:45:00.000Z");
  for (let i = 0; i < 13; i += 1) {
    rows.push({
      timestamp: new Date(start + i * 5 * 60_000).toISOString(),
      open: 100.2, high: 101.5, low: 99.8, close: 100.5, volume: 1000,
    });
  }
  rows.push({
    timestamp: new Date(start + 13 * 5 * 60_000).toISOString(),
    open: Math.min(lastHigh, Math.max(lastLow, 101)), high: lastHigh, low: lastLow, close: lastClose, volume: lastVolume,
  });
  return rows;
}

test("returns BUY only for breakout above opening range and VWAP with volume confirmation", () => {
  const result = evaluateOrbVwap(candles(103, 103.5, 100.8, 1800));
  assert.equal(result.signal, "BUY");
  assert.equal(result.reason, "ORB_BREAKOUT_ABOVE_VWAP_WITH_VOLUME");
});

test("returns SELL only for breakdown below opening range and VWAP with volume confirmation", () => {
  const result = evaluateOrbVwap(candles(98, 100.5, 97.5, 1800));
  assert.equal(result.signal, "SELL");
});

test("waits when there are not enough completed candles", () => {
  assert.equal(evaluateOrbVwap([]).reason, "INSUFFICIENT_CANDLES");
});

test("waits when price does not break the opening range", () => {
  const result = evaluateOrbVwap(candles(100.7, 101.2, 100, 1800));
  assert.equal(result.signal, "WAIT");
});

test("rejects out-of-order timestamps", () => {
  const rows = candles(103, 103.5, 100.8, 1800);
  rows[2].timestamp = rows[1].timestamp;
  assert.throws(() => evaluateOrbVwap(rows), /strictly increasing timestamp/);
});
