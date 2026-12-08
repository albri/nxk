import assert from "node:assert/strict";
import { test } from "node:test";
import { agreementOf, agrees, strengthOfRead, type ReadPair } from "./agreement.ts";
import type { Pair } from "./run.ts";

const pair = { product: "toy", dimension: "age", higher: "a", lower: "b", published: [20, 10] } as Pair;
const of = (...odds: number[]): ReadPair => ({ pair, readings: odds.map((o) => ({ up: o > 1, odds: o })) });

test("a reading's strength is read whichever way round it puts the pair", () => {
  assert.equal(strengthOfRead({ up: true, odds: 2.5 }), "strong");
  assert.equal(strengthOfRead({ up: false, odds: 1 / 2.5 }), "strong");
  assert.equal(strengthOfRead({ up: true, odds: 1.05 }), "none");
});

test("readings agree only when every one puts the pair the same way round", () => {
  assert.ok(agrees(of(2, 1.2, 1.01)));
  assert.ok(agrees(of(0.5, 0.9)));
  assert.ok(!agrees(of(2, 0.9)));
});

test("pairs are split by the primary reading's strength and by whether the others agree", () => {
  const rows = agreementOf([of(2.5, 1.3), of(2.5, 0.8), of(0.4, 0.7), of(0.4, 1.2), of(1.6, 1.1)], 0);
  const strong = rows.find((r) => r.strength === "strong")!;
  // Two strong readings agreed with (one right, one wrong) and two contradicted (one right, one wrong).
  assert.deepEqual(strong.agree, [1, 2]);
  assert.deepEqual(strong.disagree, [1, 2]);
  assert.deepEqual(rows.find((r) => r.strength === "lead")!.agree, [1, 1]);
  // The primary reading picks the row even when another reading is stronger.
  const first = agreementOf([of(1.05, 3)], 0).find((r) => r.agree[1] || r.disagree[1]);
  assert.equal(first?.strength, "none");
});
