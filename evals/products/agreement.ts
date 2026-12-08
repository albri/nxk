#!/usr/bin/env node
// Whether a lead is more often right when other readings of the same answers agree with it. Each of the 32 products
// with published figures was scanned asking about every field (answers/every-fact/). The same answers are read through
// different sets of fields, each giving every clear published pair (run.ts pairsOf) a direction and a strength. A pair
// is "agreed" when every reading puts it the same way round. The question: is an agreed lead right more often than a
// lead another reading contradicts, at the same strength?
//
//   node evals/products/agreement.ts      reads the saved answers; sends nothing
//
// Two sets of readings:
//   full    the six, ten general and the six (what a scan asks), every field: the benchmark version, which needs a scan
//           of every field (about 1,000 questions a product against about 80)
//   cheap   the six, the ten general, ten general and the six: all inside what a scan already asks, so free
// The reading a scan reports is ten general and the six in both, and its strength is what each row is split by.
// The pairs were looked at before this rule was written down, so a gap here is a lead to test on new products.
import { isMain } from "../../scripts/cli.ts";
import { roomOf, scoresOf, type Room } from "../../scripts/corners.ts";
import { conditionsOf } from "../../scripts/groups.ts";
import { loadPeople } from "../../scripts/population.ts";
import { strengthOf, type Strength } from "../../scripts/product.ts";
import { GENERAL_FIELDS } from "../../scripts/scan-answers.ts";
import { loadProducts, pairsOf, SIX, type Pair, type Product } from "./run.ts";
import { answersOf } from "./strength.ts";

/** One reading of one pair: whether it puts the published higher group higher, and its odds between the two. */
export interface PairRead {
  up: boolean;
  /** The higher group's odds over the lower's, as the reading sees them (above 1 when it puts them the right way). */
  odds: number;
}

/** A pair with every reading of it; `readings[primary]` is the one a scan reports. */
export interface ReadPair {
  pair: Pair;
  readings: PairRead[];
}

export const STRENGTHS: Strength[] = ["strong", "lead", "faint", "none"];

/** Right and of, for pairs whose readings agree and for pairs another reading contradicts. */
export interface AgreementRow {
  strength: Strength;
  agree: [number, number];
  disagree: [number, number];
}

/** The strength of a reading, whichever way round it puts the pair. */
export const strengthOfRead = (read: PairRead): Strength => strengthOf(Math.max(read.odds, 1 / read.odds));

/** Whether every reading of a pair puts it the same way round. */
export const agrees = (pair: ReadPair): boolean => pair.readings.every((r) => r.up === pair.readings[0].up);

/** The primary reading's pairs by its strength, split by whether the other readings agree: how many it puts right. */
export function agreementOf(pairs: ReadPair[], primary: number): AgreementRow[] {
  return STRENGTHS.map((strength) => {
    const at = pairs.filter((p) => strengthOfRead(p.readings[primary]) === strength);
    const count = (list: ReadPair[]): [number, number] => [
      list.filter((p) => p.readings[primary].up).length,
      list.length,
    ];
    return { strength, agree: count(at.filter(agrees)), disagree: count(at.filter((p) => !agrees(p))) };
  });
}

/** A group's mean log-odds and mean answer, as one reading sees it. */
interface GroupRead {
  l: number;
  p: number;
}

/** Every product's groups read from the answers to `fields` (null: every field), keyed "product|dimension|label". */
function readGroups(
  room: Room,
  products: Product[],
  answers: Map<string, Map<string, number>>,
  listOf: (cond: string) => number[],
  fields: Set<string> | null,
): Map<string, GroupRead> {
  const out = new Map<string, GroupRead>();
  for (const product of products) {
    const all = answers.get(product.id) as Map<string, number>;
    const only = fields
      ? new Map([...all].filter(([id]) => id === "base" || fields.has(id.split("=")[0].split(".").pop() as string)))
      : all;
    const s = scoresOf(room, only);
    for (const group of product.groups) {
      const list = listOf(group.cond);
      let l = 0,
        p = 0;
      for (const i of list) {
        l += s.l[i];
        p += s.p[i];
      }
      out.set(`${product.id}|${group.dimension}|${group.label}`, { l: l / list.length, p: p / list.length });
    }
  }
  return out;
}

/** A pair as one reading sees it. */
function pairRead(read: Map<string, GroupRead>, pair: Pair): PairRead {
  const hi = read.get(`${pair.product}|${pair.dimension}|${pair.higher}`) as GroupRead,
    lo = read.get(`${pair.product}|${pair.dimension}|${pair.lower}`) as GroupRead;
  return { up: hi.p > lo.p, odds: Math.exp(hi.l - lo.l) };
}

const share = ([n, of]: [number, number]) => (of ? `${n} of ${of} (${Math.round((100 * n) / of)}%)` : "none");
const NAMES: Record<Strength, string> = {
  strong: "x2 or more (strong)",
  lead: "x1.5 to x2 (lead)",
  faint: "x1.15 to x1.5 (faint)",
  none: "under x1.15 (none)",
};

/** The pairs a reported lead (x1.5 or more) gets wrong while another reading contradicts it, by breakdown. */
function wrongContradicted(pairs: ReadPair[], primary: number): Map<string, number> {
  const by = new Map<string, number>();
  for (const p of pairs) {
    const r = p.readings[primary];
    if (agrees(p) || r.up || !["strong", "lead"].includes(strengthOfRead(r))) continue;
    by.set(p.pair.dimension, (by.get(p.pair.dimension) ?? 0) + 1);
  }
  return by;
}

function main() {
  const products = loadProducts();
  const { map, people } = loadPeople("uk");
  const room = roomOf(map.fields, people);
  const memo = new Map<string, number[]>();
  const listOf = (cond: string) => {
    if (!memo.has(cond)) {
      const test = conditionsOf(map.fields, cond.split(","));
      memo.set(
        cond,
        people.flatMap((row, i) => (test.every((c) => c.test(row)) ? [i] : [])),
      );
    }
    return memo.get(cond) as number[];
  };
  const answers = new Map(products.map((product) => [product.id, answersOf(product)]));
  const pairs = pairsOf(products);
  const six = new Set(SIX),
    general = new Set(GENERAL_FIELDS),
    scan = new Set([...GENERAL_FIELDS, ...SIX]);
  const reads = {
    six: readGroups(room, products, answers, listOf, six),
    general: readGroups(room, products, answers, listOf, general),
    scan: readGroups(room, products, answers, listOf, scan),
    every: readGroups(room, products, answers, listOf, null),
  };
  console.log(
    `The 32 products scanned asking about every field: ${pairs.length} clear published pairs. The reading a scan reports is ten general and the six.`,
  );
  const sets: [string, Map<string, GroupRead>[]][] = [
    [
      "full: the six, the scan's fields, every field (needs a scan of every field)",
      [reads.scan, reads.six, reads.every],
    ],
    ["cheap: the six, the ten general, the scan's fields (free in any scan)", [reads.scan, reads.six, reads.general]],
  ];
  for (const [name, set] of sets) {
    const read: ReadPair[] = pairs.map((pair) => ({ pair, readings: set.map((r) => pairRead(r, pair)) }));
    const all = read.filter((p) => p.readings[0].up).length;
    console.log(`\n${name}`);
    console.log(
      `  the scan's reading alone: ${all} of ${read.length} right; readings agree on ${read.filter(agrees).length}`,
    );
    console.log("  by the scan's strength: right when the readings agree; right when another contradicts it");
    for (const row of agreementOf(read, 0))
      console.log(
        `    ${NAMES[row.strength].padEnd(24)} agree ${share(row.agree).padEnd(16)} contradicted ${share(row.disagree)}`,
      );
    const wrong = wrongContradicted(read, 0);
    console.log(
      `  wrong leads (x1.5 or more) another reading contradicts, by breakdown: ${[...wrong].map(([d, n]) => `${d} ${n}`).join("; ") || "none"}`,
    );
  }
  return 0;
}

if (isMain(import.meta.url)) process.exit(main());
